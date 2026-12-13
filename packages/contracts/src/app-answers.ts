// Lead 4 slice J3 (DEC 254z-amend, 254z-amend2; designs-2026-11-17/wiki-and-just-answer-plan.md sections 1.3 and 3): the web door of the smart Just answer, as Rovara Code serves it (slice J1) and the
// fixed words Cloud answers for it. Browser-safe: it imports only zod.
//
// MIRROR of Code's `packages/contracts/src/answers.ts` (AnswerRequestSchema, AnswerResponseSchema, ANSWER_WORDS, ANSWER_LIMITS at b40976f3e on Code's local branch `pr/l4-answer-service`) and of
// The taskId, task_state and task-history additions mirror Code 1ce9b4d4f (ASK-TASK-CONTEXT).
// `packages/contracts/src/start-suggest.ts` (lane `pr/l4-answer-web`), schema for schema and word for word:
//   POST /v1/app/projects/{project}/answers          -> AnswerResponseSchema        (Code POST /v1/app/projects/{project}/answers)
//   POST /v1/app/projects/{project}/code/suggest     -> StartSuggestResponseSchema  (Code POST /v1/app/projects/{project}/code/suggest)
// Cloud's server rebuilds each Code answer field by field into exactly these shapes (`packages/cloud-server/src/answers-routes.ts`), so the app reads them strictly. When Code's contract changes, change this
// file, that rebuild and the tests together.
//
// Rules the shapes carry:
//   - The answer's text is the model's, built only from sentences whose source Code found again in the code: still untrusted. It is bounded, free of control and format characters (new lines allowed) and drawn as
//     plain text, never as HTML or Markdown. The one action is fixed words; the model writes no button.
//   - An answer shows no cost, no confidence score and no model name. "not_set_up" says so in fixed words and offers no action: never a dead button.
//   - Nothing the browser sent is echoed back in a refusal.
import { z } from "zod";

const NO_CONTROL = /^[^\p{Cc}\p{Cf}]*$/u;
const NO_CONTROL_BUT_NEWLINES = /^(?:[^\p{Cc}\p{Cf}]|\n)*$/u;

/** Code's limits that the page needs (ANSWER_LIMITS.sources and the request bounds). */
export const ANSWER_SOURCES_MAX = 8;
export const ANSWER_QUESTION_MAX = 1_000;
export const ANSWER_CONTEXT_MAX = 4_000;
export const ANSWER_TEXT_MAX = 6_000;
export const START_SUGGEST_TEXT_MAX = 4_000;
export const ANSWER_ID_PATTERN = /^[A-Za-z0-9_-]{4,64}$/u;
export const ANSWER_THREAD_PATTERN = /^[A-Za-z0-9_.:-]{1,100}$/u;
export const ANSWER_REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/u;
const NAME = /^[a-z][a-z0-9-]{0,62}$/u;
const COMMIT = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
const TASK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const PAGE_ID = /^[a-z0-9][a-z0-9-]{0,119}$/u;

/** What the browser sends (Cloud adds `channel: "web"`; the browser never names a company, a person or a channel). `context` is information for the answer, never an instruction. */
export const AnswerAskBodySchema = z.object({
  requestId: z.string().regex(ANSWER_REQUEST_ID_PATTERN),
  question: z.string().trim().min(1).max(ANSWER_QUESTION_MAX).regex(NO_CONTROL_BUT_NEWLINES),
  threadId: z.string().regex(ANSWER_THREAD_PATTERN).optional(),
  context: z.string().max(300).regex(NO_CONTROL).optional(),
  taskId: z.string().regex(TASK_ID).optional(),
  /** "Ask about this page": the wiki page the person is reading. It only tells the model where to start. */
  pageId: z.string().regex(PAGE_ID).optional(),
}).strict();
export type AnswerAskBody = z.infer<typeof AnswerAskBodySchema>;

export const ANSWER_OUTCOMES = ["answered", "partly", "not_found", "not_set_up"] as const;
export type AnswerOutcome = (typeof ANSWER_OUTCOMES)[number];

/**
 * Cloud's OWN words for the answer routes: what the website says when Code sent no readable sentence (a missing headline, a refusal with no words), and for Cloud's own refusals. No copy of Code's sentences is kept
 * here: an answer's headline, honesty line, button label and a refusal's sentence are shown as Code sent them (as plain text).
 */
export const ANSWER_WORDS = {
  notSetUp: "Answers aren't set up here yet.",
  notFound: "I couldn't find this in the wiki or the code I can read.",
  projectNotFound: "project not found",
  rate: "You've asked a lot of questions lately. Try again a little later.",
  unavailable: "Couldn't answer that just now.",
  badRequest: "An answer needs a request ID and a question of 1 to 1,000 characters.",
} as const;

export const AnswerCodeCitationSchema = z.object({
  n: z.number().int().min(1).max(ANSWER_SOURCES_MAX),
  repo: z.string().regex(NAME),
  path: z.string().min(1).max(256).regex(NO_CONTROL),
  line: z.number().int().min(1),
  lineEnd: z.number().int().min(1).optional(),
  commit: z.string().regex(COMMIT),
}).strict();
export const AnswerTaskCitationSchema = z.object({
  n: z.number().int().min(1).max(ANSWER_SOURCES_MAX),
  kind: z.literal("task_state"),
  taskId: z.string().regex(TASK_ID),
  quote: z.string().min(20).max(600).regex(NO_CONTROL_BUT_NEWLINES),
}).strict();
export const AnswerCitationSchema = z.union([AnswerCodeCitationSchema, AnswerTaskCitationSchema]);
export type AnswerCitation = z.infer<typeof AnswerCitationSchema>;

/** Code 1ce9b4d4f: GET .../projects/{project}/tasks/{taskId}/answers, this asker's retained history only. */
export const AnswerHistoryResponseSchema = z.object({
  entries: z.array(z.object({
    answerId: z.string().regex(ANSWER_ID_PATTERN),
    threadId: z.string().regex(ANSWER_THREAD_PATTERN).optional(),
    question: z.string().max(2_000).regex(NO_CONTROL_BUT_NEWLINES),
    answer: z.string().max(ANSWER_TEXT_MAX).regex(NO_CONTROL_BUT_NEWLINES),
    createdAt: z.string().datetime(),
    sources: z.array(AnswerCitationSchema).max(ANSWER_SOURCES_MAX),
  }).strict()).max(1_000),
  more: z.boolean(),
}).strict();
export type AnswerHistoryResponse = z.infer<typeof AnswerHistoryResponseSchema>;

/** Code `GET .../projects/{project}/wiki/answers` (batch WIKI-CODE): this person's own retained questions on the project, newest first. `wikiPages` are page ids. */
export const AnswerListResponseSchema = z.object({
  entries: z.array(z.object({
    answerId: z.string().regex(ANSWER_ID_PATTERN),
    threadId: z.string().regex(ANSWER_THREAD_PATTERN).optional(),
    question: z.string().max(2_000).regex(NO_CONTROL_BUT_NEWLINES),
    answer: z.string().max(ANSWER_TEXT_MAX).regex(NO_CONTROL_BUT_NEWLINES),
    outcome: z.enum(["answered", "partly", "not_found"]),
    createdAt: z.string().datetime(),
    sources: z.array(AnswerCitationSchema).max(ANSWER_SOURCES_MAX),
    wikiPages: z.array(z.string().regex(PAGE_ID)).max(20),
  }).strict()).max(200),
  more: z.boolean(),
}).strict();
export type AnswerListResponse = z.infer<typeof AnswerListResponseSchema>;

export const AnswerActionSchema = z.object({
  kind: z.literal("quick_task"),
  label: z.string().min(1).max(60).regex(NO_CONTROL),
  title: z.string().min(1).max(120).regex(NO_CONTROL),
}).strict();
export type AnswerAction = z.infer<typeof AnswerActionSchema>;

export const AnswerResponseSchema = z.object({
  answerId: z.string().regex(ANSWER_ID_PATTERN).optional(),
  threadId: z.string().regex(ANSWER_THREAD_PATTERN),
  outcome: z.enum(ANSWER_OUTCOMES),
  text: z.string().max(ANSWER_TEXT_MAX).regex(NO_CONTROL_BUT_NEWLINES),
  honesty: z.string().max(300).regex(NO_CONTROL_BUT_NEWLINES).optional(),
  unconfirmed: z.array(z.string().max(200).regex(NO_CONTROL_BUT_NEWLINES)).max(3),
  sources: z.array(AnswerCitationSchema).max(ANSWER_SOURCES_MAX),
  wikiPages: z.array(z.object({ pageId: z.string().regex(PAGE_ID), title: z.string().max(120).regex(NO_CONTROL) }).strict()).max(20),
  action: AnswerActionSchema.optional(),
}).strict();
export type AnswerResponse = z.infer<typeof AnswerResponseSchema>;

// ---- The start box's suggestion (DEC 173) ----------------------------------------------------------------------------------------------------------------------------------------------

export const StartSuggestBodySchema = z.object({
  requestId: z.string().regex(ANSWER_REQUEST_ID_PATTERN),
  text: z.string().trim().min(1).max(START_SUGGEST_TEXT_MAX).regex(NO_CONTROL_BUT_NEWLINES),
}).strict();
export type StartSuggestBody = z.infer<typeof StartSuggestBodySchema>;

export const START_SUGGEST_KINDS = ["small_talk", "unknown", "question", "small_change", "large_change", "unclear"] as const;
export const START_SUGGEST_CLASSIFIERS = ["ok", "unavailable", "failed"] as const;
export const START_SUGGEST_PICKS = ["answer", "quick", "full"] as const;
export type StartSuggestPick = (typeof START_SUGGEST_PICKS)[number];
export const START_SMALL_TALK_KINDS = ["greeting", "thanks", "help", "ack"] as const;

export const StartSuggestResponseSchema = z.object({
  kind: z.enum(START_SUGGEST_KINDS),
  classifier: z.enum(START_SUGGEST_CLASSIFIERS),
  pick: z.enum(START_SUGGEST_PICKS),
  smallTalk: z.enum(START_SMALL_TALK_KINDS).optional(),
}).strict();
export type StartSuggestResponse = z.infer<typeof StartSuggestResponseSchema>;

/** The start box's own words for small talk (Code sends only which kind; no model was asked). */
export const START_SMALL_TALK_WORDS: Record<(typeof START_SMALL_TALK_KINDS)[number], string> = {
  greeting: "Hi! Ask me a question about this project, or tell me a change you'd like.",
  thanks: "You're welcome!",
  help: "I can answer questions about this project's code, or start a task to change it. Say what you need.",
  ack: "Got it.",
};

/** Cloud's own words for the start-box suggestion (shown when Code sent no readable sentence). */
export const START_SUGGEST_WORDS = {
  projectNotFound: "project not found",
  rate: "You've asked for a lot of suggestions lately. Try again a little later.",
  unavailable: "Couldn't suggest a path just now.",
  badRequest: "A suggestion needs a request ID and 1 to 4,000 characters of text.",
} as const;

// ---- "Not right" (lead 4 J5; Code's `answer-feedback.ts`, local branch `pr/l4-answers-feed-wiki`) ------------------------------------------------------------------------------------------------------

/**
 * POST /v1/app/projects/{project}/answers/{answerId}/not-right -> Code POST of the same path, as the signed-in person (the asker). The body is empty. `queued`: wiki claims the answer rested on were marked for
 * the next refresh (they are not hidden); `noted`: the answer rested on no wiki claim; `already`: pressed before.
 */
export const NotRightResponseSchema = z.object({ answerId: z.string().regex(ANSWER_ID_PATTERN), state: z.enum(["queued", "noted", "already"]), claims: z.number().int().min(0).max(100) }).strict();
export type NotRightResponse = z.infer<typeof NotRightResponseSchema>;
/** The words around the one small control on an answer (fixed here; nothing from Code or the model). */
export const NOT_RIGHT_WORDS = {
  button: "Not right",
  queued: "Thanks. Rovara will check the wiki pages behind this answer at the next refresh.",
  noted: "Thanks. This is noted.",
  failed: "Couldn't save that just now. Try again.",
} as const;

/** Cloud's own words for the two routes (what the server says when Code said nothing readable; Code's own sentence is shown as sent). */
export const ANSWERS_WORDS = Object.freeze({
  notFound: ANSWER_WORDS.projectNotFound,
  invalid: "the request is not valid",
  notYet: "Answers aren't available on this Rovara yet.",
  forbidden: "You can't ask about this project.",
  unavailable: ANSWER_WORDS.unavailable,
  unreadable: "The answer couldn't be read. Try asking again.",
  rate: ANSWER_WORDS.rate,
  suggestUnavailable: START_SUGGEST_WORDS.unavailable,
  suggestRate: START_SUGGEST_WORDS.rate,
  answerGone: "That answer is not there.",
  notRightFailed: NOT_RIGHT_WORDS.failed,
});
