// Lead 4 slice J3 (DEC 254z-amend, 254z-amend2, DEC 173; designs-2026-11-17/wiki-and-just-answer-plan.md sections 1.3 and 3): the web door of the smart Just answer, answered from Rovara Code's answer service
// (slice J1) and its start-box suggestion (lane pr/l4-answer-web) as the signed-in person, with their own token.
//
//   POST /v1/app/projects/{p}/answers         -> Code POST /v1/app/projects/{p}/answers         { requestId, question, threadId?, channel: "web", context?, taskId? }   (AnswerResponse)
//   GET  /v1/app/projects/{p}/tasks/{taskId}/answers -> Code GET of the same path (the asker only); also proves taskId is served
//   POST /v1/app/projects/{p}/code/suggest    -> Code POST /v1/app/projects/{p}/code/suggest    { requestId, text }                                             (StartSuggestResponse)
//
// Rules:
//   - Always on: there is no deployment switch. A Code that does not serve a route answers "not available on this Rovara yet" (`A.notYet`), and the app shows that.
//   - Code decides who may ask: its live company and project role, on every call (any project role asks; anyone else, another company's project, a missing project and a malformed name all get Code's one 404).
//     Cloud adds no rule that could widen that. It only refuses earlier: a person Code names no company for gets NOT_IN_COMPANY; a malformed project name or body is refused without asking Code.
//   - The browser never names a company, a person, a channel or a Code id. The project name goes only into Code's path; the body is rebuilt from known fields (`channel` is always "web").
//   - Every answer is rebuilt from known fields and must read (bounds, no control or format characters, sources numbered 1..n at a commit pattern, every `[n]` in the text names a source, one fixed action only
//     when the outcome allows it). One that does not read is refused whole: "unreadable is refusal".
//   - The answer text is untrusted: it is kept to plain characters here and drawn as text, never as markup.
//   - Code's own sentence for a 400/403/429/503 refusal reaches the app as plain text (engine-text.ts); a 404, a 401 and any other 5xx are Cloud's fixed sentences. Never an echo of the browser's input or the cause.
// cloud-server takes no package dependency, so the shapes are checked here by hand against contracts app-answers.ts (its limits are repeated and a unit test pins them).
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { engineRefusal } from "./engine-text.js";
import { companyCaller, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

export const ANSWERS_WORDS = Object.freeze({
  notFound: "project not found",
  invalid: "the request is not valid",
  notYet: "Answers aren't available on this Rovara yet.",
  forbidden: "You can't ask about this project.",
  unavailable: "Couldn't answer that just now.",
  unreadable: "The answer couldn't be read. Try asking again.",
  rate: "You've asked a lot of questions lately. Try again a little later.",
  suggestUnavailable: "Couldn't suggest a path just now.",
  suggestRate: "You've asked for a lot of suggestions lately. Try again a little later.",
  answerGone: "That answer is not there.",
  notRightFailed: "Couldn't save that just now. Try again.",
});
const W = ANSWERS_WORDS;
/** What a Code whose core engine does not serve a route yet says (core-host/dev-routes.ts NOT_ON_THE_CORE_YET): the same as an unknown route, "not available on this Rovara yet". */
const CORE_NOT_YET = "That is not on the core engine on this install yet.";
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const ANSWERS_ANSWERS = Object.freeze({
  notFound: answer(404, "NOT_FOUND", W.notFound),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  forbidden: answer(403, "FORBIDDEN", W.forbidden),
  signIn: answer(401, "AUTH_REQUIRED", "Your Rovara sign-in ended. Sign in again."),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
  unreadable: answer(503, "RUNTIME_UNAVAILABLE", W.unreadable),
  rate: answer(429, "TOO_MANY_REQUESTS", W.rate),
  suggestUnavailable: answer(503, "RUNTIME_UNAVAILABLE", W.suggestUnavailable),
  suggestRate: answer(429, "TOO_MANY_REQUESTS", W.suggestRate),
  answerGone: answer(404, "NOT_FOUND", W.answerGone),
  notRightFailed: answer(503, "RUNTIME_UNAVAILABLE", W.notRightFailed),
});
const A = ANSWERS_ANSWERS;

const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
const TASK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/u;
const THREAD_ID = /^[A-Za-z0-9_.:-]{1,100}$/u;
const ANSWER_ID = /^[A-Za-z0-9_-]{4,64}$/u;
const PAGE_ID = /^[a-z0-9][a-z0-9-]{0,119}$/u;
const COMMIT = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const CONTROL = /[\p{Cc}\p{Cf}]/u;
const NEWLINES_OK = /^(?:[^\p{Cc}\p{Cf}]|\n)*$/u;
const OUTCOMES = ["answered", "partly", "not_found", "not_set_up"] as const;
const KINDS = ["small_talk", "unknown", "question", "small_change", "large_change", "unclear"] as const;
const CLASSIFIERS = ["ok", "unavailable", "failed"] as const;
const PICKS = ["answer", "quick", "full"] as const;
const SMALL_TALK = ["greeting", "thanks", "help", "ack"] as const;
const PICK_OF: Record<string, string> = { question: "answer", unclear: "answer", small_change: "quick", large_change: "full" };
const LIMITS = { question: 1_000, text: 4_000, context: 300, answer: 6_000, sources: 8, wikiPages: 20, unconfirmed: 3 } as const;

type Plain = Record<string, unknown>;
const plain = (value: unknown): value is Plain => value !== null && typeof value === "object" && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const whole = (value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const oneOf = <T extends string>(value: unknown, words: readonly T[]): value is T => typeof value === "string" && (words as readonly string[]).includes(value);
const line = (value: unknown, max: number, min = 1): value is string => typeof value === "string" && value.length >= min && value.length <= max && !CONTROL.test(value);
const prose = (value: unknown, max: number, min = 1): value is string => typeof value === "string" && value.length >= min && value.length <= max && NEWLINES_OK.test(value);
const safePath = (value: unknown): value is string => line(value, 256) && !value.startsWith("/") && !value.includes("\\") && !value.split("/").some((part) => part === ".." || part === "." || part === "");

/** Not a readable answer: the whole read is refused, never a part of it. */
export class Unreadable extends Error {}
function need<T>(ok: boolean, value: T): T { if (!ok) throw new Unreadable(); return value; }
const rec = (value: unknown): Plain => need(plain(value), value as Plain);
const keysOnly = (value: Plain, allowed: readonly string[]): void => { for (const key of Object.keys(value)) if (!allowed.includes(key)) throw new Unreadable(); };

/** Code's answer object, rebuilt from its known fields only; throws Unreadable on anything off. */
export function answerObject(value: unknown, taskId?: string): Plain {
  const v = rec(value);
  keysOnly(v, ["answerId", "threadId", "outcome", "text", "honesty", "unconfirmed", "sources", "wikiPages", "action"]);
  const outcome = need(oneOf(v["outcome"], OUTCOMES), v["outcome"]);
  let text = need(typeof v["text"] === "string" && (v["text"] === "" || prose(v["text"], LIMITS.answer)), v["text"] as string);
  // A repeat of a question whose answer was "not found" comes from Code's record as words in `text` (older Code; today's Code says them as `honesty`): the same one fixed line, kept as the honesty it always was
  // (B8). Nothing else about "not found" is relaxed: no sources, no other words, no second line.
  let words = v["honesty"];
  if (outcome === "not_found" && text !== "" && words === undefined && prose(text, 300)) { words = text; text = ""; }
  const rawSources = need(Array.isArray(v["sources"]) && v["sources"].length <= LIMITS.sources, v["sources"] as unknown[]);
  const sources = rawSources.map((one, index) => {
    const s = rec(one);
    if (s["kind"] === "task_state") {
      keysOnly(s, ["n", "kind", "taskId", "quote"]);
      need(taskId !== undefined && s["taskId"] === taskId, undefined);
      return { n: need(s["n"] === index + 1, s["n"]), kind: "task_state", taskId, quote: need(prose(s["quote"], 600, 20), s["quote"]) };
    }
    keysOnly(s, ["n", "repo", "path", "line", "lineEnd", "commit"]);
    const first = need(whole(s["line"], 1, 10_000_000), s["line"]) as number;
    return {
      n: need(s["n"] === index + 1, s["n"]), repo: need(typeof s["repo"] === "string" && PROJECT_NAME.test(s["repo"]), s["repo"]), path: need(safePath(s["path"]), s["path"]),
      line: first, ...(s["lineEnd"] === undefined ? {} : { lineEnd: need(whole(s["lineEnd"], first, 10_000_000), s["lineEnd"]) }), commit: need(typeof s["commit"] === "string" && COMMIT.test(s["commit"]), s["commit"]),
    };
  });
  // Every `[n]` marker in the text names a source of this answer.
  for (const marker of `${text}\n${typeof words === "string" ? words : ""}`.matchAll(/\[(\d{1,3})\]/gu)) need(Number(marker[1]) >= 1 && Number(marker[1]) <= sources.length, undefined);
  const unconfirmed = need(Array.isArray(v["unconfirmed"]) && v["unconfirmed"].length <= LIMITS.unconfirmed, v["unconfirmed"] as unknown[]).map((one) => need(prose(one, 200), one));
  const rawPages = need(Array.isArray(v["wikiPages"]) && v["wikiPages"].length <= LIMITS.wikiPages, v["wikiPages"] as unknown[]);
  const wikiPages = rawPages.map((one) => { const p = rec(one); keysOnly(p, ["pageId", "title"]); return { pageId: need(typeof p["pageId"] === "string" && PAGE_ID.test(p["pageId"]), p["pageId"]), title: need(line(p["title"], 120), p["title"]) }; });
  let action: Plain | undefined;
  if (v["action"] !== undefined) {
    const a = rec(v["action"]);
    keysOnly(a, ["kind", "label", "title"]);
    // The one action is a Quick task; `not_set_up` offers none.
    // The button's words are Code's own, shown as plain text (any wording reads); its kind is the one thing that must be known.
    need(outcome !== "not_set_up" && a["kind"] === "quick_task", undefined);
    action = { kind: "quick_task", label: need(line(a["label"], 60), a["label"]), title: need(line(a["title"], 120), a["title"]) };
  }
  if (outcome === "not_set_up" || outcome === "not_found") need(text === "" && sources.length === 0, undefined);
  return {
    ...(v["answerId"] === undefined ? {} : { answerId: need(typeof v["answerId"] === "string" && ANSWER_ID.test(v["answerId"]), v["answerId"]) }),
    threadId: need(typeof v["threadId"] === "string" && THREAD_ID.test(v["threadId"]), v["threadId"]), outcome, text,
    ...(words === undefined ? {} : { honesty: need(prose(words, 300), words) }), unconfirmed, sources, wikiPages, ...(action === undefined ? {} : { action }),
  };
}

/** Code's suggestion, rebuilt from its known fields only; throws Unreadable on anything off. */
export function suggestObject(value: unknown): Plain {
  const v = rec(value);
  keysOnly(v, ["kind", "classifier", "pick", "smallTalk"]);
  const kind = need(oneOf(v["kind"], KINDS), v["kind"]) as string, classifier = need(oneOf(v["classifier"], CLASSIFIERS), v["classifier"]) as string, pick = need(oneOf(v["pick"], PICKS), v["pick"]) as string;
  if (kind === "small_talk") need(classifier === "ok" && pick === "answer" && oneOf(v["smallTalk"], SMALL_TALK), undefined);
  else need(v["smallTalk"] === undefined, undefined);
  // A classification is `ok` and suggests exactly the path its kind names; no other kind is ever `ok`, and an unusable one never guesses Quick or Full.
  if (kind === "unknown") need(classifier !== "ok" && pick === "answer", undefined);
  else if (kind !== "small_talk") need(classifier === "ok" && PICK_OF[kind] === pick, undefined);
  return { kind, classifier, pick, ...(kind === "small_talk" ? { smallTalk: v["smallTalk"] } : {}) };
}

/** Code's answer to "Not right", rebuilt from its known fields only; throws Unreadable on anything off. */
export function notRightObject(value: unknown): Plain {
  const v = rec(value);
  keysOnly(v, ["answerId", "state", "claims"]);
  return { answerId: need(typeof v["answerId"] === "string" && ANSWER_ID.test(v["answerId"]), v["answerId"]), state: need(oneOf(v["state"], ["queued", "noted", "already"] as const), v["state"]), claims: need(whole(v["claims"], 0, 100), v["claims"]) };
}

type Kind = "answer" | "suggest" | "notRight";
/** Code's refusal: its own sentence for a 400/403/429/503 (as sent); Cloud's fixed words for the rest. Only Code's exact unknown-route 404 means "not on Code yet"; any other 404 is "not found". */
export function answersRefusal(kind: Kind, error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  const body = plain(error.body) && plain(error.body["error"]) ? error.body["error"] : undefined;
  if (error.status === 404) return body?.["code"] === "NOT_FOUND" && (body["message"] === "route not found" || body["message"] === CORE_NOT_YET) ? A.notYet : kind === "notRight" ? A.answerGone : A.notFound;
  if (error.status === 401) return A.signIn;
  // Code's own sentence for its 400/403/429/503 refusals (who may ask, the project's limit, the company's month paused, the person's rate limit, a fault it chose to word) is shown as sent, with Code's status and code;
  // a 403 stays a 403 and a 429 stays a 429. A refusal with no readable sentence, and any other 5xx, is Cloud's own fixed words.
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (kind === "notRight") return error.status === 403 ? A.forbidden : error.status === 400 ? A.invalid : A.notRightFailed;
  if (error.status === 403) return A.forbidden;
  if (error.status === 400) return A.invalid;
  if (error.status === 429) return kind === "suggest" ? A.suggestRate : A.rate;
  return kind === "suggest" ? A.suggestUnavailable : A.unavailable;
}

/** The project in the path, after Code's access check names the person's company now; or the route's refusal. */
async function scope(context: RouteContext, kind: Kind): Promise<{ project: string } | { refusal: RouteAnswer }> {
  const project = context.params[0];
  if (project === undefined || !PROJECT_NAME.test(project)) return { refusal: A.notFound };
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { refusal: { status: error.status, body: error.body } };
    if (error instanceof CodeError) {
      (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.answers_unavailable", code: "ACCESS_CHECK_FAILED" });
      return { refusal: kind === "suggest" ? A.suggestUnavailable : kind === "notRight" ? A.notRightFailed : A.unavailable };
    }
    throw error;
  }
  return refused(who) ? { refusal: who } : { project };
}

async function viaCode(context: RouteContext, kind: Kind, path: string, body: Plain, build: (value: unknown) => Plain): Promise<RouteAnswer> {
  let got: unknown;
  try {
    got = await context.client.json<unknown>(context.session, path, { method: "POST", body });
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) {
      if (error.status >= 500) (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.answers_unavailable", status: error.status });
      return answersRefusal(kind, error);
    }
    throw error;
  }
  try { return { status: 200, body: build(got) }; } catch (error) { if (error instanceof Unreadable) { (context.log ?? ((event) => { console.log(JSON.stringify(event)); }))({ event: "cloud.answers_unreadable" });return kind === "suggest" ? A.suggestUnavailable : kind === "notRight" ? A.notRightFailed : A.unreadable; } throw error; }
}

/** Strict rebuild of Code's published retained history; task sources cannot name another task. */
function historyObject(value: unknown, taskId: string): Plain {
  const v = rec(value);
  keysOnly(v, ["entries", "more"]);
  const entries = need(Array.isArray(v["entries"]) && v["entries"].length <= 1_000, v["entries"] as unknown[]).map(one => {
    const e = rec(one);
    keysOnly(e, ["answerId", "threadId", "question", "answer", "createdAt", "sources"]);
    const rebuilt = answerObject({ answerId: e["answerId"], threadId: e["threadId"] ?? "history", outcome: "answered", text: e["answer"], sources: e["sources"], wikiPages: [], unconfirmed: [] }, taskId);
    need(e["answerId"] !== undefined, undefined);
    const createdAt = need(typeof e["createdAt"] === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/u.test(e["createdAt"]) && Number.isFinite(Date.parse(e["createdAt"])) && new Date(e["createdAt"]).toISOString().slice(0, 19) === e["createdAt"].slice(0, 19), e["createdAt"]);
    return { answerId: rebuilt["answerId"], ...(e["threadId"] === undefined ? {} : { threadId: rebuilt["threadId"] }), question: need(prose(e["question"], 2_000, 0), e["question"]), answer: rebuilt["text"], createdAt, sources: rebuilt["sources"] };
  });
  return { entries, more: need(typeof v["more"] === "boolean", v["more"]) };
}
/** A successful feature-specific read proves the optional POST field is served. Never cache across callers or installs. */
async function taskHistory(context: RouteContext, project: string, taskId: string): Promise<RouteAnswer> {
  try {
    const got = await context.client.json<unknown>(context.session, projectPath(project, `/tasks/${encodeURIComponent(taskId)}/answers`));
    return { status: 200, body: historyObject(got, taskId) };
  } catch (error) {
    if (error instanceof CodeError) return answersRefusal("answer", error);
    if (error instanceof Unreadable) return A.unreadable;
    throw error;
  }
}

/** Code's list of this person's own retained questions on the project (any channel, not tied to a task): rebuilt from known fields only. */
export function answerListObject(value: unknown): Plain {
  const v = rec(value);
  keysOnly(v, ["entries", "more"]);
  const seen = new Set<string>();
  const entries = need(Array.isArray(v["entries"]) && v["entries"].length <= 200, v["entries"] as unknown[]).map(one => {
    const e = rec(one);
    keysOnly(e, ["answerId", "threadId", "question", "answer", "outcome", "createdAt", "sources", "wikiPages"]);
    const outcome = need(oneOf(e["outcome"], ["answered", "partly", "not_found"] as const), e["outcome"]);
    const rebuilt = answerObject({ answerId: e["answerId"], threadId: e["threadId"] ?? "history", outcome, text: e["answer"], sources: e["sources"], wikiPages: [], unconfirmed: [] });
    need(typeof e["answerId"] === "string" && !seen.has(e["answerId"]), undefined);
    seen.add(e["answerId"] as string);
    const createdAt = need(typeof e["createdAt"] === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/u.test(e["createdAt"]) && Number.isFinite(Date.parse(e["createdAt"])), e["createdAt"]);
    const pages = need(Array.isArray(e["wikiPages"]) && e["wikiPages"].length <= LIMITS.wikiPages, e["wikiPages"] as unknown[]).map(page => need(typeof page === "string" && PAGE_ID.test(page), page));
    return { answerId: rebuilt["answerId"], ...(e["threadId"] === undefined ? {} : { threadId: rebuilt["threadId"] }), question: need(prose(e["question"], 2_000, 0), e["question"]), answer: rebuilt["text"], outcome, createdAt, sources: rebuilt["sources"], wikiPages: pages };
  });
  return { entries, more: need(typeof v["more"] === "boolean", v["more"]) };
}

const projectPath = (project: string, tail: string) => `/v1/app/projects/${encodeURIComponent(project)}${tail}`;
const bodyOf = (context: RouteContext): Plain | undefined => (plain(context.body) ? context.body : undefined);
const hasQuery = (context: RouteContext): boolean => [...context.query.keys()].length > 0;

export const ANSWERS_ROUTES: Route[] = [
  {
    // WIKI-CLOUD: "your earlier questions" on the wiki reader: only the signed-in person's own, kept 30 days (Code's retention). Code decides who may read.
    method: "GET", path: /^\/projects\/([^/]+)\/wiki\/answers$/u,
    answer: async context => {
      const at = await scope(context, "answer");
      if ("refusal" in at) return at.refusal;
      if (hasQuery(context) || context.body !== undefined) return A.invalid;
      try { return { status: 200, body: answerListObject(await context.client.json<unknown>(context.session, projectPath(at.project, "/wiki/answers"))) }; }
      catch (error) { if (error instanceof CodeError) return answersRefusal("answer", error); if (error instanceof Unreadable) return A.unreadable; throw error; }
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/tasks\/([^/]+)\/answers$/u,
    answer: async context => {
      const at = await scope(context, "answer");
      if ("refusal" in at) return at.refusal;
      const taskId = context.params[1];
      if (hasQuery(context) || context.body !== undefined || typeof taskId !== "string" || !TASK_ID.test(taskId)) return A.invalid;
      return taskHistory(context, at.project, taskId);
    },
  },
  {
    // J5: the asker's "Not right" on an answer. Code decides who (only the asker, with a role now); Cloud passes the person's token with an EMPTY body and rebuilds the reply.
    method: "POST", path: /^\/projects\/([^/]+)\/answers\/([^/]+)\/not-right$/u,
    answer: async (context) => {
      const at = await scope(context, "notRight");
      if ("refusal" in at) return at.refusal;
      const given = context.body;
      const answerId = context.params[1];
      if (hasQuery(context) || (given !== undefined && (!plain(given) || Object.keys(given).length > 0)) || answerId === undefined || !ANSWER_ID.test(answerId)) return A.invalid;
      return viaCode(context, "notRight", projectPath(at.project, `/answers/${encodeURIComponent(answerId)}/not-right`), {}, notRightObject);
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/answers$/u,
    answer: async (context) => {
      const at = await scope(context, "answer");
      if ("refusal" in at) return at.refusal;
      const given = bodyOf(context);
      if (given === undefined || hasQuery(context) || Object.keys(given).some((key) => !["requestId", "question", "threadId", "context", "taskId", "pageId"].includes(key))) return A.invalid;
      const question = typeof given["question"] === "string" ? given["question"].trim() : "";
      const ok = typeof given["requestId"] === "string" && REQUEST_ID.test(given["requestId"]) && question.length >= 1 && prose(question, LIMITS.question)
        && (given["threadId"] === undefined || (typeof given["threadId"] === "string" && THREAD_ID.test(given["threadId"])))
        && (given["context"] === undefined || line(given["context"], LIMITS.context, 0))
        && (given["taskId"] === undefined || typeof given["taskId"] === "string" && TASK_ID.test(given["taskId"]))
        && (given["pageId"] === undefined || typeof given["pageId"] === "string" && PAGE_ID.test(given["pageId"]));
      if (!ok) return A.invalid;
      const forwarded: Plain = { requestId: given["requestId"], question, channel: "web", ...(given["threadId"] === undefined ? {} : { threadId: given["threadId"] }), ...(typeof given["context"] === "string" && given["context"] !== "" ? { context: given["context"] } : {}), ...(typeof given["pageId"] === "string" ? { pageId: given["pageId"] } : {}) };
      let taskId: string | undefined;
      if (typeof given["taskId"] === "string") {
        const support = await taskHistory(context, at.project, given["taskId"]);
        if (support.status === 200) { taskId = given["taskId"];forwarded["taskId"] = taskId; }
        else if (support !== A.notYet) return support;
      }
      return viaCode(context, "answer", projectPath(at.project, "/answers"), forwarded, value => answerObject(value, taskId));
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/code\/suggest$/u,
    answer: async (context) => {
      const at = await scope(context, "suggest");
      if ("refusal" in at) return at.refusal;
      const given = bodyOf(context);
      if (given === undefined || hasQuery(context) || Object.keys(given).some((key) => !["requestId", "text"].includes(key))) return A.invalid;
      const text = typeof given["text"] === "string" ? given["text"].trim() : "";
      if (!(typeof given["requestId"] === "string" && REQUEST_ID.test(given["requestId"]) && text.length >= 1 && prose(text, LIMITS.text))) return A.invalid;
      return viaCode(context, "suggest", projectPath(at.project, "/code/suggest"), { requestId: given["requestId"], text }, suggestObject);
    },
  },
];
