// "Your Slack account" on a person's own Account page, Cloud's half, the confirm page's two calls, and the company admin's "People linked" for Slack. A Slack user who messages Rovara and is not yet known gets a
// one-time link; it opens THIS app (`/app/account/slack/link/<token>`), where the signed-in person sees which Slack account it is and confirms, once. Rovara Code owns every rule (the single-use token, its ten
// minutes, the company the Slack workspace belongs to, first link wins, one Slack account per person per workspace, who may remove); Cloud passes the calls through as the person, with this web app's own sign-in (Code
// only serves these routes to the web app's own client), and shows Code's answers in its own fixed words. Cloud stores nothing about the link and runs no round trip through Slack, so there is no cookie binding.
//
//   GET    /v1/app/me/slack-links                          Code's read as the person: { links: [{ teamId, workspaceName, slackUserMasked, slackDisplayName?, linkedAt }] }
//   GET    /v1/app/me/slack-links/pending/{token}          the confirm page's preview: { workspaceName, slackDisplayName?, slackUserMasked, companyName, expiresAt, emailMatch }; reads nothing, changes nothing
//   POST   /v1/app/me/slack-links/pending/{token}/confirm  the confirm, once: { linked: true, workspaceName, slackDisplayName? } (a non-GET, so the handler's x-rovara-csrf check covers it)
//   DELETE /v1/app/me/slack-links/{teamId}/{slackUser}     unlink one of the person's own Slack accounts (`slackUser` is the masked handle the list showed)
//   GET    /v1/app/company/slack/people                    company owner or admin: who linked: { people: [{ personId, name, slackUserMasked, slackDisplayName?, linkedAt }] }
//   DELETE /v1/app/company/slack/people/{personId}         company owner or admin: remove one member's link
//
// Rules: the browser names no person and no company (Code reads both from the sign-in); nobody links someone else (an admin can only list and remove); the token is 32 URL-safe characters, checked here before Code is
// asked, and never logged; Code's own sentences never pass through (a refusal is one of Cloud's fixed ones, chosen by Code's word and status). The confirm and the unlink take no body.
import { isCodeOutcomeUnknown, CodeError, type CodeClient } from "./code-client.js";
import { codeRefusal, connectRefusal, displayName, isObject, type ConnectAnswer } from "./connect-flow.js";
import type { CodeSession } from "./sessions.js";

/** The words Code answers a pending link with, and the app's code and HTTP status for each. */
export const SLACK_LINK_REFUSALS = Object.freeze({
  expired_or_used: { code: "EXPIRED_OR_USED", status: 410 },
  wrong_company: { code: "WRONG_COMPANY", status: 409 },
  no_company: { code: "NO_COMPANY", status: 409 },
  linked_to_other: { code: "LINKED_TO_OTHER", status: 409 },
  already_yours: { code: "ALREADY_YOURS", status: 409 },
  already_have_other: { code: "ALREADY_HAVE_OTHER", status: 409 },
  workspace_removed: { code: "WORKSPACE_REMOVED", status: 409 },
  not_set_up: { code: "NOT_SET_UP", status: 503 },
});
export type SlackLinkRefusalWord = keyof typeof SLACK_LINK_REFUSALS;
const REFUSAL_WORDS = Object.keys(SLACK_LINK_REFUSALS) as SlackLinkRefusalWord[];

/** Cloud's fixed sentences. Cloud shows only these. A name is added only when Code sent one that reads as a name. */
export const SLACK_LINK_WORDS = Object.freeze({
  expiredOrUsed: "This link has expired or was already used. Go back to Slack and send Rovara a new message to get a fresh link.",
  wrongCompany: (workspaceCompany?: string, signedInCompany?: string) => workspaceCompany !== undefined && signedInCompany !== undefined
    ? `This Slack workspace belongs to ${workspaceCompany}. You are signed in to ${signedInCompany}. Sign in with your ${workspaceCompany} account to link it.`
    : "This Slack workspace belongs to a different company than the one you are signed in to. Sign in with your account for that company to link it.",
  noCompany: "You're not in a company yet, so there is nothing to link. Ask a company admin for an invite.",
  linkedToOther: "That Slack account is already linked to another person in your company. Ask a company owner or admin to remove the old link.",
  alreadyYours: "This Slack account is already linked to you.",
  alreadyHaveOther: (name?: string) => name === undefined
    ? "You already have a different Slack account linked in this workspace. Unlink it first, then use this link."
    : `You already have ${name} linked in this workspace. Unlink it first, then use this link.`,
  workspaceRemoved: "Rovara was removed from this Slack workspace, so it can't be linked. Ask a company owner to add Rovara to Slack again.",
  notSetUp: "Linking Slack isn't set up on this Rovara yet. Ask the Rovara team.",
  temporary: "Linking didn't go through and nothing changed. Try again, or send Rovara a new message in Slack.",
  notAvailable: "Linking your Slack account isn't available yet.",
  signedOut: "Sign in to continue.",
  readUnavailable: "Your Slack link could not be read just now; try again.",
  unlinkUnavailable: "Your Slack account could not be unlinked just now; try again.",
  noDetails: "Linking your Slack account takes no details.",
  badToken: "This link is not one Rovara can read. Go back to Slack and send Rovara a new message to get a fresh link.",
  adminOnly: "Only a company owner or admin can see or remove Slack links.",
  peopleUnavailable: "The company's Slack links could not be read just now; try again.",
  removeUnavailable: "That Slack link could not be removed just now; try again.",
  personNotFound: "That person isn't in this company's list.",
  linkNotFound: "That Slack account isn't linked to you any more.",
});

const CODE_ME = "/v1/dev/me/slack-links";
const CODE_PEOPLE = "/v1/dev/company/slack/people";
const PEOPLE_MAX = 500;
const LINKS_MAX = 50;
const TOKEN = /^[A-Za-z0-9_-]{32}$/u;
const TEAM_ID = /^[A-Z0-9]{6,16}$/u;
const PERSON_ID = /^[a-f0-9]{64}$/u;
const MASKED = /^[^\p{Cc}\p{Cf}/?#\\]{1,64}$/u;
const EMAIL_MATCH = ["match", "different", "unknown"] as const;
const NO_CODE_YET = (status: number) => status === 404 || status === 405 || status === 501;

const validInstant = (value: unknown): value is string => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value));
const masked = (value: unknown): string | undefined => (typeof value === "string" && MASKED.test(value) ? value : undefined);

/** The refusal word in a Code body (`{ error: "expired_or_used" }` or `{ error: { code } }`), by value only; undefined when it is none of the eight. */
function refusalWord(body: unknown): SlackLinkRefusalWord | undefined {
  if (!isObject(body)) return undefined;
  const raw = typeof body.error === "string" ? body.error : codeRefusal(body).code;
  const word = typeof raw === "string" ? raw.toLowerCase() : undefined;
  return REFUSAL_WORDS.find((known) => known === word);
}

export interface SlackPersonLinkDeps {
  client: CodeClient;
  log: (event: Record<string, unknown>) => void;
}

export function createSlackPersonLink(deps: SlackPersonLinkDeps) {
  const unreadable = (session: CodeSession, what: string, words: string = SLACK_LINK_WORDS.temporary) => {
    deps.log({ event: "cloud.slack_link_unreadable", what, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", words);
  };
  const noBody = (body: unknown) => body === undefined || (isObject(body) && Object.keys(body).length === 0);

  /** A pending link's refusal in Cloud's fixed words. Names are Code's own optional ones, kept only when they read as a name. */
  function refused(session: CodeSession, word: SlackLinkRefusalWord, source: unknown): ConnectAnswer {
    const extra = isObject(source) ? source : {};
    const nested = isObject(extra.error) ? extra.error : {};
    const named = (key: string) => displayName(extra[key] ?? nested[key], 80);
    const words: Record<SlackLinkRefusalWord, string> = {
      expired_or_used: SLACK_LINK_WORDS.expiredOrUsed,
      wrong_company: SLACK_LINK_WORDS.wrongCompany(named("companyName"), displayName(session.access.companyName, 80)),
      no_company: SLACK_LINK_WORDS.noCompany,
      linked_to_other: SLACK_LINK_WORDS.linkedToOther,
      already_yours: SLACK_LINK_WORDS.alreadyYours,
      already_have_other: SLACK_LINK_WORDS.alreadyHaveOther(named("slackDisplayName")),
      workspace_removed: SLACK_LINK_WORDS.workspaceRemoved,
      not_set_up: SLACK_LINK_WORDS.notSetUp,
    };
    const { code, status } = SLACK_LINK_REFUSALS[word];
    deps.log({ event: "cloud.slack_link_refused", reason: word, developerId: session.access.developerId });
    return connectRefusal(status, code, words[word]);
  }

  type Operation = "list" | "preview" | "confirm" | "unlink" | "people" | "remove";
  const FAILED: Record<Operation, string> = {
    list: SLACK_LINK_WORDS.readUnavailable, preview: SLACK_LINK_WORDS.temporary, confirm: SLACK_LINK_WORDS.temporary, unlink: SLACK_LINK_WORDS.unlinkUnavailable,
    people: SLACK_LINK_WORDS.peopleUnavailable, remove: SLACK_LINK_WORDS.removeUnavailable,
  };

  /** Code's refusal, in Cloud's fixed words chosen by Code's word, status and code. */
  function refusalOf(session: CodeSession, error: CodeError, operation: Operation): ConnectAnswer {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", SLACK_LINK_WORDS.signedOut);
    if (operation === "preview" || operation === "confirm") {
      const word = refusalWord(error.body);
      if (word !== undefined) return refused(session, word, error.body);
    }
    if (operation === "people" || operation === "remove") {
      if (error.status === 403) return connectRefusal(403, "FORBIDDEN", SLACK_LINK_WORDS.adminOnly);
      if (error.status === 404 && operation === "remove" && codeRefusal(error.body).code === "NOT_FOUND" && codeRefusal(error.body).message === "not found") return connectRefusal(404, "NOT_FOUND", SLACK_LINK_WORDS.personNotFound);
    }
    if (operation === "unlink" && error.status === 404 && codeRefusal(error.body).code === "NOT_FOUND" && codeRefusal(error.body).message === "not found") return connectRefusal(404, "NOT_FOUND", SLACK_LINK_WORDS.linkNotFound);
    if (NO_CODE_YET(error.status)) return connectRefusal(501, "NOT_ON_CODE_YET", SLACK_LINK_WORDS.notAvailable);
    deps.log({ event: "cloud.slack_link_failed", operation, status: error.status, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", FAILED[operation]);
  }

  async function ask(session: CodeSession, operation: Operation, init: { method: string; body?: unknown }, path: string): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, path, init) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(session, error, operation) };
    }
  }

  const routes = {
    /** GET /v1/app/me/slack-links */
    async list(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, "list", { method: "GET" }, CODE_ME);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      if (!isObject(a) || !Array.isArray(a.links) || a.links.length > LINKS_MAX) return unreadable(session, "list", SLACK_LINK_WORDS.readUnavailable);
      const links = [];
      for (const row of a.links as unknown[]) {
        const workspaceName = isObject(row) ? displayName(row.workspaceName) : undefined, slackUserMasked = isObject(row) ? masked(row.slackUserMasked) : undefined;
        if (!isObject(row) || typeof row.teamId !== "string" || !TEAM_ID.test(row.teamId) || workspaceName === undefined || slackUserMasked === undefined || !validInstant(row.linkedAt)) return unreadable(session, "list", SLACK_LINK_WORDS.readUnavailable);
        const slackDisplayName = displayName(row.slackDisplayName);
        links.push({ teamId: row.teamId, workspaceName, slackUserMasked, ...(slackDisplayName === undefined ? {} : { slackDisplayName }), linkedAt: row.linkedAt });
      }
      return { status: 200, body: { links } };
    },

    /** GET /v1/app/me/slack-links/pending/{token}: what the link would do, for the person to read. Changes nothing. */
    async preview(session: CodeSession, token: string): Promise<ConnectAnswer> {
      if (!TOKEN.test(token)) return connectRefusal(410, "EXPIRED_OR_USED", SLACK_LINK_WORDS.badToken);
      const asked = await ask(session, "preview", { method: "GET" }, `${CODE_ME}/pending/${token}`);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      const word = refusalWord(a);
      if (word !== undefined && isObject(a) && a.workspaceName === undefined) return refused(session, word, a);
      const workspaceName = isObject(a) ? displayName(a.workspaceName) : undefined, companyName = isObject(a) ? displayName(a.companyName) : undefined, slackUserMasked = isObject(a) ? masked(a.slackUserMasked) : undefined;
      if (!isObject(a) || workspaceName === undefined || companyName === undefined || slackUserMasked === undefined || !validInstant(a.expiresAt)) return unreadable(session, "preview");
      const slackDisplayName = displayName(a.slackDisplayName);
      // An answer that says nothing of the email, or a word Cloud does not know, is "unknown": no hint is better than a wrong one.
      const emailMatch = EMAIL_MATCH.find((known) => known === a.emailMatch) ?? "unknown";
      return { status: 200, body: { workspaceName, ...(slackDisplayName === undefined ? {} : { slackDisplayName }), slackUserMasked, companyName, expiresAt: a.expiresAt, emailMatch } };
    },

    /** POST /v1/app/me/slack-links/pending/{token}/confirm: the person's one deliberate click. The browser sends nothing but the token in the path. */
    async confirm(session: CodeSession, token: string, body: unknown): Promise<ConnectAnswer> {
      if (!TOKEN.test(token)) return connectRefusal(410, "EXPIRED_OR_USED", SLACK_LINK_WORDS.badToken);
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SLACK_LINK_WORDS.noDetails);
      const asked = await ask(session, "confirm", { method: "POST", body: {} }, `${CODE_ME}/pending/${token}/confirm`);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      const word = refusalWord(a);
      if (word !== undefined && isObject(a) && a.linked !== true) return refused(session, word, a);
      const workspaceName = isObject(a) ? displayName(a.workspaceName) : undefined;
      if (!isObject(a) || a.linked !== true || workspaceName === undefined) return unreadable(session, "confirm");
      const slackDisplayName = displayName(a.slackDisplayName);
      deps.log({ event: "cloud.slack_linked", developerId: session.access.developerId });
      return { status: 200, body: { linked: true, workspaceName, ...(slackDisplayName === undefined ? {} : { slackDisplayName }) } };
    },

    /** DELETE /v1/app/me/slack-links/{teamId}/{slackUser}: the person unlinks their own. */
    async unlink(session: CodeSession, teamId: string, slackUser: string, body: unknown): Promise<ConnectAnswer> {
      if (!TEAM_ID.test(teamId) || masked(slackUser) === undefined) return connectRefusal(404, "NOT_FOUND", SLACK_LINK_WORDS.linkNotFound);
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SLACK_LINK_WORDS.noDetails);
      const asked = await ask(session, "unlink", { method: "DELETE" }, `${CODE_ME}/${teamId}/${encodeURIComponent(slackUser)}`);
      if (!asked.ok) return asked.refusal;
      // Code answers `{ unlinked: boolean }` or `{ ok: true }`-like bodies; only a clear "no" is reported as not unlinked.
      const unlinked = isObject(asked.answer) && asked.answer.unlinked === false ? false : true;
      deps.log({ event: "cloud.slack_unlinked", developerId: session.access.developerId });
      return { status: 200, body: { unlinked } };
    },

    /** GET /v1/app/company/slack/people: Code checks the person is a company owner or admin. */
    async people(session: CodeSession): Promise<ConnectAnswer> {
      const asked = await ask(session, "people", { method: "GET" }, CODE_PEOPLE);
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      if (!isObject(a) || !Array.isArray(a.people) || a.people.length > PEOPLE_MAX) return unreadable(session, "people", SLACK_LINK_WORDS.peopleUnavailable);
      const people = [];
      for (const row of a.people as unknown[]) {
        const slackUserMasked = isObject(row) ? masked(row.slackUserMasked) : undefined;
        if (!isObject(row) || typeof row.personId !== "string" || !PERSON_ID.test(row.personId) || slackUserMasked === undefined || !validInstant(row.linkedAt)) return unreadable(session, "people", SLACK_LINK_WORDS.peopleUnavailable);
        const name = displayName(row.name), slackDisplayName = displayName(row.slackDisplayName);
        people.push({ personId: row.personId, ...(name === undefined ? {} : { name }), slackUserMasked, ...(slackDisplayName === undefined ? {} : { slackDisplayName }), linkedAt: row.linkedAt });
      }
      return { status: 200, body: { people } };
    },

    /** DELETE /v1/app/company/slack/people/{personId}: Code checks the person is a company owner or admin, removes the link and writes an audit row naming them. */
    async remove(session: CodeSession, person: string, body: unknown): Promise<ConnectAnswer> {
      if (!PERSON_ID.test(person)) return connectRefusal(404, "NOT_FOUND", SLACK_LINK_WORDS.personNotFound);
      if (!noBody(body)) return connectRefusal(400, "CONFIG_INVALID", SLACK_LINK_WORDS.noDetails);
      const asked = await ask(session, "remove", { method: "DELETE" }, `${CODE_PEOPLE}/${person}`);
      if (!asked.ok) return asked.refusal;
      const unlinked = isObject(asked.answer) && asked.answer.unlinked === false ? false : true;
      deps.log({ event: "cloud.slack_link_removed_by_admin", developerId: session.access.developerId });
      return { status: 200, body: { unlinked } };
    },
  };

  return {
    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      if (apiPath === "/me/slack-links" && method === "GET") return (session) => routes.list(session);
      const pending = /^\/me\/slack-links\/pending\/([^/]{1,200})(\/confirm)?$/u.exec(apiPath);
      if (pending !== null && pending[2] === undefined && method === "GET") return (session) => routes.preview(session, pending[1]!);
      if (pending !== null && pending[2] !== undefined && method === "POST") return (session, _id, body) => routes.confirm(session, pending[1]!, body);
      const mine = /^\/me\/slack-links\/([^/]{1,40})\/([^/]{1,300})$/u.exec(apiPath);
      if (mine !== null && method === "DELETE") {
        let slackUser: string;
        try { slackUser = decodeURIComponent(mine[2]!); } catch { return () => Promise.resolve(connectRefusal(404, "NOT_FOUND", SLACK_LINK_WORDS.linkNotFound)); }
        return (session, _id, body) => routes.unlink(session, mine[1]!, slackUser, body);
      }
      if (apiPath === "/company/slack/people" && method === "GET") return (session) => routes.people(session);
      const person = /^\/company\/slack\/people\/([^/]{1,200})$/u.exec(apiPath)?.[1];
      if (person !== undefined && method === "DELETE") return (session, _id, body) => routes.remove(session, person, body);
      return undefined;
    },
  };
}

export type SlackPersonLink = ReturnType<typeof createSlackPersonLink>;
