// "Your Slack account": the Slack account a person links to themselves, so Rovara knows their Slack messages are them. A Slack user who messages Rovara and is not known yet gets a one-time link that opens
// `/app/account/slack/link/<token>`; the person confirms there, once. Read and changed through Cloud's routes (Cloud passes them to Rovara Code as the person); the admin's list of who linked is under /company.
//   GET    /v1/app/me/slack-links                         -> { links: [{ linkId, teamId, workspaceName, slackUserMasked, slackDisplayName?, linkedAt }] }
//   GET    /v1/app/me/slack-links/pending/{token}         -> { workspaceName, slackDisplayName?, slackUserMasked, companyName, expiresAt, emailMatch }   (changes nothing)
//   POST   /v1/app/me/slack-links/pending/{token}/confirm -> { linked: true, workspaceName, slackDisplayName? }
//   DELETE /v1/app/me/slack-links/{teamId}/{linkId}       -> { unlinked: boolean }   (`linkId`: the opaque id the list gave)
//   GET    /v1/app/company/slack/people                   -> { people: [{ personId, name?, slackUserMasked, slackDisplayName?, linkedAt }] }   (company owner or admin)
//   DELETE /v1/app/company/slack/people/{personId}        -> { unlinked: boolean }                                                       (company owner or admin)
// Every reader is total over untrusted data. Words shown for a refusal are Cloud's fixed sentences (by the error's code); everything else is written in this file.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export const MY_SLACK_LINKS_PATH = "/v1/app/me/slack-links";
export const slackPendingPath = (token: string) => `${MY_SLACK_LINKS_PATH}/pending/${encodeURIComponent(token)}`;
export const slackConfirmPath = (token: string) => `${slackPendingPath(token)}/confirm`;
export const mySlackLinkPath = (teamId: string, linkId: string) => `${MY_SLACK_LINKS_PATH}/${encodeURIComponent(teamId)}/${encodeURIComponent(linkId)}`;
export const SLACK_PEOPLE_PATH = "/v1/app/company/slack/people";
export const slackPersonPath = (personId: string) => `${SLACK_PEOPLE_PATH}/${encodeURIComponent(personId)}`;
/** Where the confirm page lives; the token is only ever in the address on arrival. */
export const SLACK_LINK_PAGE = "/app/account/slack/link";

const LINK_ID = /^[A-Za-z0-9_-]{8,128}$/u;
const PERSON_ID = /^[a-f0-9]{64}$/u;
const TEAM_ID = /^[A-Z0-9]{6,16}$/u;
const text = (value: unknown, max = 200): string | undefined => typeof value === "string" && value.length > 0 && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
const instant = (value: unknown): string | undefined => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value)) ? value : undefined;

export interface SlackLink { linkId: string; teamId: string; workspaceName: string; slackUserMasked: string; slackDisplayName?: string; linkedAt: string }
export type MySlackLinks = { links: SlackLink[] };
export function readMySlackLinks(body: unknown): MySlackLinks {
 if (isRecord(body) && Array.isArray(body["links"]) && body["links"].length <= 50) {
  const links: SlackLink[] = [];
  for (const row of body["links"] as unknown[]) {
   const linkId = isRecord(row) ? row["linkId"] : undefined, team = isRecord(row) ? row["teamId"] : undefined, workspace = isRecord(row) ? text(row["workspaceName"]) : undefined, masked = isRecord(row) ? text(row["slackUserMasked"], 64) : undefined, at = isRecord(row) ? instant(row["linkedAt"]) : undefined;
   if (!isRecord(row) || typeof linkId !== "string" || !LINK_ID.test(linkId) || typeof team !== "string" || !TEAM_ID.test(team) || workspace === undefined || masked === undefined || at === undefined) throw new Error("not a Slack link list");
   const display = text(row["slackDisplayName"]);
   links.push({ linkId, teamId: team, workspaceName: workspace, slackUserMasked: masked, ...(display === undefined ? {} : { slackDisplayName: display }), linkedAt: at });
  }
  return { links };
 }
 throw new Error("not a Slack link list");
}

export const EMAIL_MATCHES = ["match", "different", "unknown"] as const;
export type EmailMatch = (typeof EMAIL_MATCHES)[number];
export interface PendingSlackLink { workspaceName: string; slackDisplayName?: string; slackUserMasked: string; companyName: string; expiresAt: string; emailMatch: EmailMatch }
export function readPendingSlackLink(body: unknown): PendingSlackLink {
 const workspace = isRecord(body) ? text(body["workspaceName"]) : undefined, masked = isRecord(body) ? text(body["slackUserMasked"], 64) : undefined, company = isRecord(body) ? text(body["companyName"]) : undefined, expires = isRecord(body) ? instant(body["expiresAt"]) : undefined;
 if (!isRecord(body) || workspace === undefined || masked === undefined || company === undefined || expires === undefined) throw new Error("not a pending Slack link");
 const display = text(body["slackDisplayName"]);
 return { workspaceName: workspace, ...(display === undefined ? {} : { slackDisplayName: display }), slackUserMasked: masked, companyName: company, expiresAt: expires, emailMatch: EMAIL_MATCHES.find(known => known === body["emailMatch"]) ?? "unknown" };
}

export interface SlackLinked { workspaceName: string; slackDisplayName?: string }
export function readSlackLinked(body: unknown): SlackLinked {
 const workspace = isRecord(body) ? text(body["workspaceName"]) : undefined;
 if (!isRecord(body) || body["linked"] !== true || workspace === undefined) throw new Error("not a linked answer");
 const display = text(body["slackDisplayName"]);
 return { workspaceName: workspace, ...(display === undefined ? {} : { slackDisplayName: display }) };
}

export interface SlackPerson { personId: string; name?: string; slackUserMasked: string; slackDisplayName?: string; linkedAt: string }
export type SlackPeople = { people: SlackPerson[] };
export function readSlackPeople(body: unknown): SlackPeople {
 if (isRecord(body) && Array.isArray(body["people"]) && body["people"].length <= 500) {
  const people: SlackPerson[] = [];
  for (const row of body["people"] as unknown[]) {
   const id = isRecord(row) ? row["personId"] : undefined, masked = isRecord(row) ? text(row["slackUserMasked"], 64) : undefined, at = isRecord(row) ? instant(row["linkedAt"]) : undefined;
   if (!isRecord(row) || typeof id !== "string" || !PERSON_ID.test(id) || masked === undefined || at === undefined) throw new Error("not a Slack people list");
   const name = text(row["name"]), display = text(row["slackDisplayName"]);
   people.push({ personId: id, ...(name === undefined ? {} : { name }), slackUserMasked: masked, ...(display === undefined ? {} : { slackDisplayName: display }), linkedAt: at });
  }
  return { people };
 }
 throw new Error("not a Slack people list");
}

export function readSlackUnlinked(body: unknown): { unlinked: boolean } {
 if (isRecord(body) && typeof body["unlinked"] === "boolean") return { unlinked: body["unlinked"] };
 throw new Error("not an unlink answer");
}

/** The refusal codes Cloud gives a pending link, each with the state the confirm page shows. */
export const SLACK_LINK_ERROR_CODES = ["EXPIRED_OR_USED", "WRONG_COMPANY", "NO_COMPANY", "LINKED_TO_OTHER", "ALREADY_YOURS", "ALREADY_HAVE_OTHER", "WORKSPACE_REMOVED", "NOT_SET_UP"] as const;
export type SlackLinkErrorCode = (typeof SLACK_LINK_ERROR_CODES)[number];
export const isSlackLinkErrorCode = (value: string): value is SlackLinkErrorCode => (SLACK_LINK_ERROR_CODES as readonly string[]).includes(value);

/** The words for a link that has no token (the page was reloaded after the token was removed from the address), or one that has run out. */
export const EXPIRED_WORDS = "This link has expired or was already used. To get a new link, send any message to Rovara in Slack.";
export const TEMPORARY_WORDS = "Linking didn't go through and nothing changed. Try again, or send Rovara a new message in Slack.";
export const NOT_AVAILABLE_WORDS = "Linking your Slack account isn't available yet.";

/** What the Account page is told after a confirm (carried in the router's history state, never in the address). Anything else is nothing. */
export interface SlackLinkedState { name: string; workspace: string }
export function readSlackLinkedState(state: unknown): SlackLinkedState | undefined {
 const inner = isRecord(state) ? state["slackLinked"] : undefined;
 const name = isRecord(inner) ? text(inner["name"]) : undefined, workspace = isRecord(inner) ? text(inner["workspace"]) : undefined;
 return name === undefined || workspace === undefined ? undefined : { name, workspace };
}
export const slackLinkedNotice = (linked: SlackLinkedState) => `Slack user ${linked.name} in ${linked.workspace} is now linked to your Rovara account. Go back to Slack and send your message again.`;
/** "Not me": Account is told nothing was linked (carried in the router's history state, like the linked notice). */
export const SLACK_DECLINED_NOTICE = "Nothing was linked. That Slack account is not connected to your Rovara account, and the link stops working on its own when its time is up.";
export const readSlackDeclinedState = (state: unknown): boolean => isRecord(state) && state["slackDeclined"] === true;

/** "expires in N minutes", from the instant Code gave and the moment this page was opened. undefined: it has run out already. */
export function expiresIn(expiresAt: string, now: number): string | undefined {
 const left = Date.parse(expiresAt) - now;
 if (!Number.isFinite(left) || left <= 0) return undefined;
 const minutes = Math.ceil(left / 60_000);
 return minutes <= 1 ? "expires in less than a minute" : `expires in ${String(minutes)} minutes`;
}
