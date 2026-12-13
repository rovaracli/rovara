// CONNECTIONS-CLOUD (design CONNECTOR-FRAMEWORK-DESIGN-1213 section 3.9): the company's generic Connections cards, passed to Rovara Code as the signed-in person. ONE proxy for every source connector (Jira first):
//
//   GET    /company/connections               -> Code GET    /v1/app/company/connections               { cards: [one per source: manifest facts + live status + what this reader may do] }
//   PUT    /company/connections/<connector>   { fields } -> Code PUT /v1/app/company/connections/<connector>   (connect or reconnect; Code checks the credential live BEFORE it saves anything)
//   DELETE /company/connections/<connector>   -> Code DELETE /v1/app/company/connections/<connector>   (owner only; frees the site and removes the credential)
//   GET    /company/connections/jira/link     -> Code GET    /v1/dev/company/sources/jira/link          (any member: their OWN Jira link: is there one, who made it, whether it may decide)
//   POST   /company/connections/jira/link/confirm -> Code POST /v1/dev/company/sources/jira/link/confirm (any member: confirm their OWN link that an admin made; no body, nobody else's link)
//
// Rules (the private package token route's, because a connect form carries a pasted credential too):
//   - A read needs a company (Code's access answer now); Code decides what the reader may do and says so in each card's `may`. A connect needs a company owner or admin, a disconnect a company owner: Cloud asks Code for the
//     person's role NOW and answers one fixed 403 without asking Code otherwise. Code decides again on its live membership.
//   - The browser sends exactly the form's fields (`{ fields: { id: value } }`). The connector in the path is a short lower-case id. Nothing else is forwarded (no company, person, role or query); any other body or any query is
//     refused in fixed words without asking Code. Which fields a source takes, and which are secret, is Code's manifest: Cloud holds no per-source knowledge.
//   - The answer is rebuilt from the known fields; an unknown field of Code's is never passed on. A card that does not read is left out of the list (one source never hides the others).
//   - Code's refusal WORDS reach the page as Code gave them, chosen by the error's `code` (never by matching a sentence), and only when they carry none of the values that were sent and nothing token-shaped.
//   - The credential is in the PUT body to Code and nowhere else: not in an answer (the card never carries one), a log line, a URL or an error. The webhook secret a connect returns is passed on ONCE, in that answer, and is not kept.
//     The log says who did what (connected or disconnected, which source, by their id), never what the person wrote.
import { CONNECTION_CODE_KEYS, CONNECTION_WORDS, ConfirmLinkResultSchema, ConnectBodySchema, ConnectResultSchema, ConnectionCardSchema, ConnectionLinkSchema, DisconnectResultSchema, type ConnectBody } from "@agentx/contracts";
import { CodeError, isCodeOutcomeUnknown } from "./code-client.js";
import { companyCaller, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

const CODE_PATH = "/v1/app/company/connections";
/** Code serves the person's own Jira link under its developer routes (there is no app alias). */
const CODE_LINK_PATH = "/v1/dev/company/sources/jira/link";
const MESSAGE_MAX = 600;
/** Text that looks like a token of the tools Rovara connects to (GitHub, npm, Atlassian) or a long secret-looking run. */
const TOKEN_SHAPED = /\bgh[pousr]_[A-Za-z0-9]{6,}|github_pat_[A-Za-z0-9_]{6,}|\bnpm_[A-Za-z0-9]{6,}|\bATATT[A-Za-z0-9_=-]{6,}|\bxox[a-z]-[A-Za-z0-9-]{6,}/u;
const CONTROL = /[\p{Cc}\p{Cf}]/u;
/** A sent value shorter than this is not searched for in Code's words (an email or a site name may be said back by Code on purpose; a credential is longer). */
const ECHO_MIN = 12;

export { CONNECTION_WORDS };
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const CONNECTION_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", CONNECTION_WORDS.notAdmin),
  notOwner: answer(403, "FORBIDDEN", CONNECTION_WORDS.notOwner),
  invalid: answer(400, "CONFIG_INVALID", CONNECTION_WORDS.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", CONNECTION_WORDS.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", CONNECTION_WORDS.unavailable),
});
const WORDS_FROM_CODE: ReadonlySet<string> = new Set(CONNECTION_CODE_KEYS);

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const CONNECTOR = /^[a-z][a-z0-9_-]{0,31}$/u;

/** The connect body, rebuilt (exactly `{ fields }`), or undefined. */
export function connectionConnectBody(body: unknown): ConnectBody | undefined {
  if (!plain(body)) return undefined;
  const parsed = ConnectBodySchema.safeParse(body);
  return parsed.success ? { fields: { ...parsed.data.fields } } : undefined;
}

/** Code's list, rebuilt card by card; a card that does not read is dropped (and counted for the log). undefined when the answer is not a list at all. */
export function connectionCardsAnswer(value: unknown): { cards: ConnectBodyCards; dropped: number } | undefined {
  if (!plain(value) || !Array.isArray(value["cards"]) || value["cards"].length > 32) return undefined;
  const cards: ConnectBodyCards = [];
  let dropped = 0;
  for (const raw of value["cards"] as unknown[]) {
    const parsed = ConnectionCardSchema.safeParse(raw);
    if (parsed.success) cards.push(parsed.data); else dropped += 1;
  }
  return { cards, dropped };
}
type ConnectBodyCards = Array<ReturnType<typeof ConnectionCardSchema.parse>>;

/** The connect answer rebuilt, or undefined. */
export function connectionConnectAnswer(value: unknown): ReturnType<typeof ConnectResultSchema.parse> | undefined {
  const parsed = ConnectResultSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

/** Code's refusal for the page: its own words when they are safe to show (by the error's code), else Cloud's fixed words. `sent` are the values of a connect, so words that repeat a long one never pass. */
export function connectionRefusal(error: CodeError, method: string, sent: readonly string[] = []): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  // Code's unknown-route 404 (an older Rovara), or the 501 Cloud's own client makes when a legacy Code has no /v1/app routes at all. A delete's own 404 is "not connected": Code's words, by the same rule below.
  if ((error.status === 404 && method !== "DELETE" && method !== "PUT" && method !== "POST") || error.status === 501) return CONNECTION_ANSWERS.notYet;
  const body = error.body;
  const inner = plain(body) && plain(body["error"]) ? body["error"] : undefined;
  const code = inner?.["code"], message = inner?.["message"];
  if (error.status < 400 || error.status > 599 || typeof code !== "string" || !WORDS_FROM_CODE.has(code) || typeof message !== "string") return CONNECTION_ANSWERS.unavailable;
  const echoes = sent.some((value) => value.length >= ECHO_MIN && message.includes(value));
  const safe = message.length >= 1 && message.length <= MESSAGE_MAX && !CONTROL.test(message) && !TOKEN_SHAPED.test(message) && !echoes;
  return safe ? answer(error.status, code, message) : CONNECTION_ANSWERS.unavailable;
}

/** A refusal, or the person's id (and role) for the log. `need` is who may: any company member (a read), an owner or admin (a connect) or an owner (a disconnect). */
async function authorised(context: RouteContext, need: "member" | "admin" | "owner"): Promise<{ refusal: RouteAnswer } | { developerId: string }> {
  if ([...context.query.keys()].length > 0) return { refusal: CONNECTION_ANSWERS.invalid };
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { refusal: { status: error.status, body: error.body } };
    if (error instanceof CodeError) return { refusal: CONNECTION_ANSWERS.unavailable };
    throw error;
  }
  if (refused(who)) return { refusal: who };
  if (need === "owner" && who.companyRole !== "owner") return { refusal: CONNECTION_ANSWERS.notOwner };
  if (need === "admin" && who.companyRole !== "owner" && who.companyRole !== "admin") return { refusal: CONNECTION_ANSWERS.notAdmin };
  return { developerId: who.developerId };
}

type Asked = { ok: true; value: unknown } | { ok: false; refusal: RouteAnswer };
async function ask(context: RouteContext, path: string, method: "GET" | "PUT" | "DELETE" | "POST", body?: ConnectBody): Promise<Asked> {
  const sent = body === undefined ? [] : Object.values(body.fields);
  try {
    return { ok: true, value: await context.client.json<unknown>(context.session, path, { method, ...(body === undefined ? (method === "POST" ? { body: {} } : {}) : { body }) }) };
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return { ok: false, refusal: connectionRefusal(error, method, sent) };
    throw error;
  }
}

const connectorOf = (context: RouteContext): string | undefined => { const one = context.params[0]; return one !== undefined && CONNECTOR.test(one) ? one : undefined; };
/** Who and what was done: the person's id, the action and the source, never the fields. */
const logged = (context: RouteContext, action: "connected" | "disconnected" | "link_confirmed", connector: string, developerId: string): void => { (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.connection", action, connector, developerId }); };

/** The person's own link, rebuilt from the known fields (an unknown field of Code's is never passed on), or undefined. */
export function connectionLinkAnswer(value: unknown): ReturnType<typeof ConnectionLinkSchema.parse> | undefined {
  const parsed = ConnectionLinkSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export const CONNECTION_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/company\/connections$/u,
    answer: async (context) => {
      const who = await authorised(context, "member");
      if ("refusal" in who) return who.refusal;
      const got = await ask(context, CODE_PATH, "GET");
      if (!got.ok) return got.refusal;
      const view = connectionCardsAnswer(got.value);
      if (view === undefined) return CONNECTION_ANSWERS.unavailable;
      if (view.dropped > 0) (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.connection_cards_dropped", count: view.dropped });
      return { status: 200, body: { cards: view.cards } };
    },
  },
  {
    method: "PUT", path: /^\/company\/connections\/([^/]+)$/u,
    answer: async (context) => {
      const connector = connectorOf(context);
      if (connector === undefined) return CONNECTION_ANSWERS.invalid;
      const who = await authorised(context, "admin");
      if ("refusal" in who) return who.refusal;
      const sent = connectionConnectBody(context.body);
      if (sent === undefined) return CONNECTION_ANSWERS.invalid;
      const got = await ask(context, `${CODE_PATH}/${connector}`, "PUT", sent);
      if (!got.ok) return got.refusal;
      const result = connectionConnectAnswer(got.value);
      if (result === undefined) return CONNECTION_ANSWERS.unavailable;
      logged(context, "connected", connector, who.developerId);
      return { status: 200, body: result };
    },
  },
  {
    method: "DELETE", path: /^\/company\/connections\/([^/]+)$/u,
    answer: async (context) => {
      const connector = connectorOf(context);
      if (connector === undefined) return CONNECTION_ANSWERS.invalid;
      const who = await authorised(context, "owner");
      if ("refusal" in who) return who.refusal;
      if (context.body !== undefined && context.body !== null && !(plain(context.body) && Object.keys(context.body).length === 0)) return CONNECTION_ANSWERS.invalid;
      const got = await ask(context, `${CODE_PATH}/${connector}`, "DELETE");
      if (!got.ok) return got.refusal;
      const result = DisconnectResultSchema.safeParse(got.value);
      if (!result.success) return CONNECTION_ANSWERS.unavailable;
      logged(context, "disconnected", connector, who.developerId);
      return { status: 200, body: result.data };
    },
  },
  {
    method: "GET", path: /^\/company\/connections\/jira\/link$/u,
    answer: async (context) => {
      const who = await authorised(context, "member");
      if ("refusal" in who) return who.refusal;
      const got = await ask(context, CODE_LINK_PATH, "GET");
      if (!got.ok) return got.refusal;
      const link = connectionLinkAnswer(got.value);
      return link === undefined ? CONNECTION_ANSWERS.unavailable : { status: 200, body: link };
    },
  },
  {
    method: "POST", path: /^\/company\/connections\/jira\/link\/confirm$/u,
    answer: async (context) => {
      const who = await authorised(context, "member");
      if ("refusal" in who) return who.refusal;
      // Nothing but the caller's own link is confirmed: Code reads the person from the sign-in, so no body is forwarded and none is accepted.
      if (context.body !== undefined && context.body !== null && !(plain(context.body) && Object.keys(context.body).length === 0)) return CONNECTION_ANSWERS.invalid;
      const got = await ask(context, `${CODE_LINK_PATH}/confirm`, "POST");
      if (!got.ok) return got.refusal;
      const result = ConfirmLinkResultSchema.safeParse(got.value);
      if (!result.success) return CONNECTION_ANSWERS.unavailable;
      logged(context, "link_confirmed", "jira", who.developerId);
      return { status: 200, body: result.data };
    },
  },
];
