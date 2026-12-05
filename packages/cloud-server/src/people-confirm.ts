// The People confirmation page, in the app. A role or ownership change proposed from an AI tool or a script waits for a person to confirm it; the link used to open a bare page on Code's own address. It opens
// this app now (`/app/people/confirm/<token>`), with the app's sign-in and styling, and these two routes carry the page's reads to Rovara Code as the signed-in person. Rovara Code decides everything (that the
// request is the caller's, that it is still pending, the change itself); Cloud passes the calls through and shows Code's answers in fixed words.
//
//   GET  /v1/app/me/people-confirm/{token}   Code's GET /v1/dev/me/people-confirm/{token}: { status: "pending", effect, requestedBy?, companyName?, expiresAt } or { status: "complete" }
//   POST /v1/app/me/people-confirm/{token}   Code's POST of the same path, the confirmation (a non-GET, so the handler's x-rovara-csrf check covers it): { status: "COMMITTED" | "PENDING" }
//
// The token names the task and the request: `<task id>.<request id>`, two UUIDs. Cloud builds it (`peopleConfirmAddress`) and checks its shape before Code is asked. Rovara Code's wording for the effect ("Change Maya
// to Viewer.") is shown as plain text (engine-text.ts); every refusal is one of Cloud's own fixed sentences.
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { codeRefusal, connectRefusal, isObject, type ConnectAnswer } from "./connect-flow.js";
import type { CodeClient } from "./code-client.js";
import { engineText } from "./engine-text.js";
import type { CodeSession } from "./sessions.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const TOKEN = new RegExp(`^${UUID}\\.${UUID}$`, "iu");
const CODE_PATH = "/v1/dev/me/people-confirm";
const EFFECT_MAX = 300;
const NAME_MAX = 120;

/** Where a person confirms one People change: this app's own page. The token is the task id and the request id, lower case. */
export function peopleConfirmAddress(origin: string, taskId: string, requestId: string): string | undefined {
  const token = `${taskId.toLowerCase()}.${requestId.toLowerCase()}`;
  return TOKEN.test(token) ? `${new URL(origin).origin}/app/people/confirm/${token}` : undefined;
}

export const PEOPLE_CONFIRM_WORDS = Object.freeze({
  badToken: "This link is not one Rovara can read. Ask for a new one.",
  notYours: "You can't confirm this request.",
  changed: "This request changed or expired. Ask for a new one.",
  refused: "This request was refused. Open this page from the same browser you signed in with.",
  unavailable: "That did not go through. Try again shortly.",
  readUnavailable: "Rovara couldn't load this right now. Try again shortly.",
  notAvailable: "Confirming a People change here isn't available yet.",
  signedOut: "Sign in to continue.",
  noDetails: "Confirming takes no details.",
});

export interface PeopleConfirmDeps {
  client: CodeClient;
  log: (event: Record<string, unknown>) => void;
}

export function createPeopleConfirm(deps: PeopleConfirmDeps) {
  function refusalOf(session: CodeSession, error: CodeError, confirming: boolean): ConnectAnswer {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (error.status === 401) return connectRefusal(401, "AUTH_REQUIRED", PEOPLE_CONFIRM_WORDS.signedOut);
    deps.log({ event: "cloud.people_confirm_refused", confirming, status: error.status, code: codeRefusal(error.body).code, developerId: session.access.developerId });
    // Not yours and no such task answer alike, as Code's page did.
    if (error.status === 404 && codeRefusal(error.body).code !== "ROUTE_NOT_SERVED" && codeRefusal(error.body).message !== "route not found") return connectRefusal(404, "REQUEST_NOT_YOURS", PEOPLE_CONFIRM_WORDS.notYours);
    if (error.status === 404 || error.status === 405 || error.status === 501) return connectRefusal(501, "NOT_ON_CODE_YET", PEOPLE_CONFIRM_WORDS.notAvailable);
    if (error.status === 409) return connectRefusal(409, "REQUEST_CHANGED", PEOPLE_CONFIRM_WORDS.changed);
    if (error.status === 403) return connectRefusal(403, "REQUEST_REFUSED", PEOPLE_CONFIRM_WORDS.refused);
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", confirming ? PEOPLE_CONFIRM_WORDS.unavailable : PEOPLE_CONFIRM_WORDS.readUnavailable);
  }

  async function ask(session: CodeSession, token: string, method: "GET" | "POST"): Promise<{ ok: true; answer: unknown } | { ok: false; refusal: ConnectAnswer }> {
    try {
      return { ok: true, answer: await deps.client.json<unknown>(session, `${CODE_PATH}/${token.toLowerCase()}`, method === "GET" ? { method } : { method, body: {} }) };
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      return { ok: false, refusal: refusalOf(session, error, method === "POST") };
    }
  }
  const unreadable = (session: CodeSession, confirming: boolean) => {
    deps.log({ event: "cloud.people_confirm_unreadable", confirming, developerId: session.access.developerId });
    return connectRefusal(503, "RUNTIME_UNAVAILABLE", confirming ? PEOPLE_CONFIRM_WORDS.unavailable : PEOPLE_CONFIRM_WORDS.readUnavailable);
  };

  const routes = {
    async read(session: CodeSession, token: string): Promise<ConnectAnswer> {
      if (!TOKEN.test(token)) return connectRefusal(404, "REQUEST_NOT_YOURS", PEOPLE_CONFIRM_WORDS.badToken);
      const asked = await ask(session, token, "GET");
      if (!asked.ok) return asked.refusal;
      const a = asked.answer;
      if (isObject(a) && a.status === "complete") return { status: 200, body: { status: "complete" } };
      const effect = isObject(a) ? engineText(a.effect, EFFECT_MAX) : undefined;
      if (!isObject(a) || a.status !== "pending" || effect === undefined || typeof a.expiresAt !== "string" || !Number.isFinite(Date.parse(a.expiresAt)) || a.expiresAt.length > 40) return unreadable(session, false);
      // Who asked and which company are optional (Code gives them when it knows); plain text, bounded, or left out.
      const requestedBy = engineText(a.requestedBy, NAME_MAX), companyName = engineText(a.companyName, NAME_MAX);
      return { status: 200, body: { status: "pending", effect, ...(requestedBy === undefined ? {} : { requestedBy }), ...(companyName === undefined ? {} : { companyName }), expiresAt: a.expiresAt } };
    },
    async confirm(session: CodeSession, token: string, body: unknown): Promise<ConnectAnswer> {
      if (!TOKEN.test(token)) return connectRefusal(404, "REQUEST_NOT_YOURS", PEOPLE_CONFIRM_WORDS.badToken);
      if (!(body === undefined || (isObject(body) && Object.keys(body).length === 0))) return connectRefusal(400, "CONFIG_INVALID", PEOPLE_CONFIRM_WORDS.noDetails);
      const asked = await ask(session, token, "POST");
      if (!asked.ok) return asked.refusal;
      const status = isObject(asked.answer) ? asked.answer.status : undefined;
      if (status !== "COMMITTED" && status !== "PENDING") return unreadable(session, true);
      deps.log({ event: "cloud.people_confirmed", status, developerId: session.access.developerId });
      return { status: 200, body: { status } };
    },
  };

  return {
    /** The app routes this module answers (paths after /v1/web), or undefined. */
    route(method: string, apiPath: string): ((session: CodeSession, sessionCookie: string, body: unknown) => Promise<ConnectAnswer>) | undefined {
      const token = /^\/me\/people-confirm\/([^/]{1,200})$/u.exec(apiPath)?.[1];
      if (token === undefined) return undefined;
      if (method === "GET") return (session) => routes.read(session, token);
      if (method === "POST") return (session, _id, body) => routes.confirm(session, token, body);
      return undefined;
    },
  };
}

export type PeopleConfirm = ReturnType<typeof createPeopleConfirm>;
