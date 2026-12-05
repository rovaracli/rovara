// Batch 1204AE: a person messages Rovara while it builds (owner decision 2026-12-04). Rovara Code (#1883) keeps the message as a note the next step reads, or hands it to the running step, and lists it on the task
// read as `messages` (sent, then seen). Each route here is answered from Code as the signed-in person; Code decides who may send (the task's owner, or a People owner), the 2,000-character limit, the hourly limit and
// whether the task is still open, and its refusals pass through in its own sentences.
//
//   POST /v1/app/sessions/{id}/task-messages {requestId, text}  -> Code POST /v1/dev/tasks/{task}/messages {requestId, kind: "steer", text}   201 {message}
//   GET  /v1/app/sessions/{id}/task-messages                    -> READS Code's messages route with a GET (never a POST: finding out whether messages are supported must not be able to send one): 200 {supported: true} when the route
//                                                                  answers, 501 NOT_ON_CODE_YET when this Code has no such route (its unknown-route 404, the core's "not on the core engine yet", a 405 or a 501). The page shows no message box until then.
//
// This is NOT the session's own `/messages` (Cloud's comment store, which refuses a message to the agent by design).
import { TASK_MESSAGE_MAX_CHARS, TaskMessageViewSchema } from "@agentx/contracts/web";
import { CodeError } from "./code-client.js";
import { isCodeRouteMissing, isCoreNotYet } from "./core-task-actions.js";
import type { Route, RouteAnswer } from "./routes.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
export const TASK_MESSAGE_WORDS = Object.freeze({
  notYet: "Messages to Rovara during a build aren't available on this Rovara yet.",
  empty: "Write a message first.",
  tooLong: `A message can be up to ${String(TASK_MESSAGE_MAX_CHARS).replace(/\B(?=(\d{3})+$)/gu, ",")} characters. Shorten it and send again.`,
  requestId: "requestId must be a UUID.",
});
const answer = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const sessionNotFound = answer(404, "SESSION_NOT_FOUND", "That session doesn't exist, or you can't see it.");

/** Whether Code has no such route: its unknown-route 404, the core's "not on the core engine yet", or a 405 or 501. */
export function routeIsAbsent(error: unknown): boolean {
  return isCodeRouteMissing(error) || isCoreNotYet(error) || (error instanceof CodeError && (error.status === 405 || error.status === 501));
}

export const TASK_MESSAGE_ROUTES: readonly Route[] = [
  {
    method: "POST", path: /^\/sessions\/(ses_[0-9a-z]{20})\/task-messages$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const input = (context.body ?? {}) as { requestId?: unknown; text?: unknown };
      if (typeof input.requestId !== "string" || !UUID.test(input.requestId)) return answer(400, "CONFIG_INVALID", TASK_MESSAGE_WORDS.requestId);
      if (typeof input.text !== "string" || input.text.trim() === "") return answer(400, "CONFIG_INVALID", TASK_MESSAGE_WORDS.empty);
      if (input.text.length > TASK_MESSAGE_MAX_CHARS) return answer(400, "CONFIG_INVALID", TASK_MESSAGE_WORDS.tooLong);
      let sent: unknown;
      try { sent = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/messages`, { method: "POST", body: { requestId: input.requestId.toLowerCase(), kind: "steer", text: input.text } }); }
      catch (error) { if (routeIsAbsent(error)) return answer(501, "NOT_ON_CODE_YET", TASK_MESSAGE_WORDS.notYet); throw error; }
      const message = TaskMessageViewSchema.safeParse((sent as { message?: unknown } | null)?.message);
      return { status: 201, body: message.success ? { message: message.data } : {} };
    },
  },
  {
    method: "GET", path: /^\/sessions\/(ses_[0-9a-z]{20})\/task-messages$/u,
    answer: async (context) => {
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      // A read, never a send: a GET of the same path. A Code with no such route answers its unknown-route 404 (or 405 / 501 / the core's "not yet"): unsupported.
      try { await context.client.json<unknown>(context.session, `/v1/dev/tasks/${encodeURIComponent(record.taskId)}/messages`, { method: "GET" }); }
      catch (error) {
        if (routeIsAbsent(error)) return answer(501, "NOT_ON_CODE_YET", TASK_MESSAGE_WORDS.notYet);
        // Any other refusal is Code answering on the route (a task that is not yours, a closed task): the route is there.
        if (!(error instanceof CodeError) || error.status >= 500) throw error;
      }
      return { status: 200, body: { supported: true } };
    },
  },
];
