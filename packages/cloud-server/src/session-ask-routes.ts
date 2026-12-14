// HOSTED ASK (12-14): "Ask about this task" on the task page's side panel. `POST /v1/web/sessions/{ses}/ask` and `GET /v1/web/sessions/{ses}/asks/{askId}` are passed to Rovara Code's session Ask
// (`POST /v1/app/sessions/{codeSession}/ask`, `GET .../asks/{askId}`) as the signed-in person, with that person's own token. Cloud is a pass-through and holds no model, no key and no answer:
// Code decides who may ask (the task's session levels: a reader who may not ask is refused, a stranger reads "no such session"), how often (per person and task, per task per day, per person across tasks), what the answer
// may say (the task's own data, read-only, the task's text framed as untrusted) and what it costs (the company's own model; the company pays). Its refusals reach the page unchanged. What Cloud adds:
//   - the Code session id is worked out from Cloud's own record of the session (`ses_...` in the path), never from the browser;
//   - the body is checked before it reaches Code (exactly a request id and a question of 1 to 1,000 characters; anything else is refused in fixed words and reaches Code never);
//   - Code's answer is read against the shape the page expects (an Ask id, one of three states, a text) and nothing else is passed on; an answer that does not read is a fixed refusal, never echoed.
// A write under /v1/web, so the handler's CSRF check covers the question already. The answer is plain text, bounded here, and the page draws it as text, never as markup.
import { codeSessionIdOf } from "./inbox-routes.js";
import type { Route, RouteAnswer } from "./routes.js";

const SESSION = "(ses_[0-9a-z]{20})";
const ASK_ID = /^ask_[0-9a-z]{20}$/u;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
/** Code's `ASK_QUESTION_MAX_CHARS` and `ASK_ANSWER_MAX_CHARS`. */
const QUESTION_MAX = 1_000;
const ANSWER_MAX = 8_000;
const STATES: readonly string[] = ["queued", "answered", "failed"];

const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const badBody: RouteAnswer = { status: 400, body: { error: { code: "CONFIG_INVALID", message: "That question isn't in the shape this page sends." } } };
/** Code answered something Cloud cannot read as an Ask: fixed words, nothing echoed. */
const unreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent an answer Cloud couldn't read." } } };

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);

/** The request body as the page sends it: exactly `requestId` (a UUID) and a `question` of 1 to 1,000 characters with something in it. */
export function readAskBody(value: unknown): { requestId: string; question: string } | undefined {
  if (!isObj(value) || Object.keys(value).length !== 2) return undefined;
  const { requestId, question } = value;
  if (typeof requestId !== "string" || !UUID.test(requestId) || typeof question !== "string" || question.trim() === "" || question.length > QUESTION_MAX) return undefined;
  return { requestId, question };
}

/** Code's Ask status as the page reads it: the Ask's id, its state, and an answer's text (bounded), or undefined when it is not one. Nothing else is kept. */
export function projectAsk(value: unknown): { askId: string; state: string; answer?: string } | undefined {
  if (!isObj(value) || typeof value["askId"] !== "string" || !ASK_ID.test(value["askId"]) || typeof value["state"] !== "string" || !STATES.includes(value["state"])) return undefined;
  const answer = value["answer"];
  if (answer !== undefined && typeof answer !== "string") return undefined;
  return { askId: value["askId"], state: value["state"], ...(answer === undefined || answer === "" ? {} : { answer: answer.length <= ANSWER_MAX ? answer : `${answer.slice(0, ANSWER_MAX - 1)}…` }) };
}

export const SESSION_ASK_ROUTES: Route[] = [
  {
    // POST /v1/web/sessions/{id}/ask {requestId, question}: asks Code, which answers inside the request (answered or failed) or says it is queued; the same request id is the same Ask.
    method: "POST", path: new RegExp(`^/sessions/${SESSION}/ask$`, "u"),
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const body = readAskBody(context.body);
      if (body === undefined) return badBody;
      const raw = await context.client.json<unknown>(context.session, `/v1/app/sessions/${codeSessionIdOf(record.taskId)}/ask`, { method: "POST", body });
      const ask = projectAsk(raw);
      return ask === undefined ? unreadable : { status: 200, body: ask };
    },
  },
  {
    // GET /v1/web/sessions/{id}/asks/{askId}: where an Ask is, for the person who asked (Code answers nobody else).
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/asks/(ask_[0-9a-z]{20})$`, "u"),
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const raw = await context.client.json<unknown>(context.session, `/v1/app/sessions/${codeSessionIdOf(record.taskId)}/asks/${context.params[1]!}`);
      const ask = projectAsk(raw);
      return ask === undefined ? unreadable : { status: 200, body: ask };
    },
  },
];
