import { parsePreviewV2, type PreviewRequestV2 } from "@agentx/contracts/web";
import { INSTALL_PAUSED_WORDS, TaskStopStartPreviewSchema, PROCESS_START_REFUSED_MESSAGE, ProjectOverviewProjectSchema, SessionIdSchema, TaskResponseReaderSchema } from "@agentx/contracts/web";
import type { AppHost } from "../host.js";
import { createApiClient, type Reader, type SendResult } from "./client.js";
import { withoutRequestId } from "./without-request-id.js";
import { ApiError } from "./errors.js";

/** The longest request the route takes (the same limit the other start forms show). */
export const CODE_TEXT_MAX = 4000;

type Answer = ReturnType<typeof TaskResponseReaderSchema.parse>;
/** What starting work answers: the task, and the session to open (absent only on a legacy answer that has no session). */
export type StartedCode = Answer & { sessionId?: string; sessionUrl?: string; /** Code 1.21: every open-task place of the person was taken, so the task waits in line: its place and the titles ahead of it. Absent when the task started. */ queued?: { position: number; aheadOf: string[] } };

/** The place in line the start answered (`queued: true`, `position`, `aheadOf`), or nothing for a task that started. Only a whole, well-formed answer counts. */
function queuedOf(value: unknown): { queued?: { position: number; aheadOf: string[] } } {
 const body = value as { queued?: unknown; position?: unknown; aheadOf?: unknown };
 if (body.queued !== true || typeof body.position !== "number" || !Number.isInteger(body.position) || body.position < 1) return {};
 const ahead = Array.isArray(body.aheadOf) ? body.aheadOf.filter((title): title is string => typeof title === "string").slice(0, 20) : [];
 return { queued: { position: body.position, aheadOf: ahead } };
}

/** The route's answer: the task, plus `sessionId` and `sessionUrl` beside it. A session id that is not one is left out, never guessed. */
export const StartedCodeReader: Reader<StartedCode> = { parse(value: unknown): StartedCode {
 const answer = TaskResponseReaderSchema.parse(value), body = value as { sessionId?: unknown; sessionUrl?: unknown };
 const session = SessionIdSchema.safeParse(body.sessionId ?? (answer.task as { sessionId?: unknown }).sessionId);
 const waiting = queuedOf(value);
 if (!session.success) return { ...answer, ...waiting };
 return { ...answer, ...waiting, sessionId: session.data, ...(typeof body.sessionUrl === "string" && body.sessionUrl.length <= 2048 ? { sessionUrl: body.sessionUrl } : {}) };
} };

/** Plain words for the route's fixed error codes. Anything else keeps the (already length-limited) message the server sent. */
const MESSAGES: Readonly<Record<string, string>> = {
 PROCESS_UNAVAILABLE: PROCESS_START_REFUSED_MESSAGE,
 PROJECT_NOT_FOUND: "This project wasn't found, or you no longer have access.",
 NOT_FOUND: "This project wasn't found, or you no longer have access.",
 FORBIDDEN: "You don't have permission to start work on this project.",
 CONFIG_INVALID: "Rovara couldn't read that request. Describe the work in 4000 characters or fewer.",
 IDEMPOTENCY_CONFLICT: "That request was already sent with different text. Start it again.",
 RUNTIME_UNAVAILABLE: "Rovara can't start work right now. Try again shortly.",
};

/** Whether a refusal is the staff emergency stop (Code #2231): its typed stop names `install_paused`, whatever the status. */
export const isInstallPaused = (failure: ApiError): boolean => failure.stop?.limit === "install_paused";

/** `POST /v1/app/projects/{project}/code`: describe the work and the project's own process runs it. */
export function createCodeApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  /** A comparison asks with `scopeLabels`: this app reads a Full path that prices only planning (Code PR 1832). Cloud's route takes the word back off for a Code that does not know it. */
  async previewStart(project: string, signal?: AbortSignal, comparison?: PreviewRequestV2) {
   let timer: ReturnType<typeof setTimeout> | undefined, cancel: (() => void) | undefined;
   try {
    const name = ProjectOverviewProjectSchema.shape.name.parse(project);
    const response = await Promise.race([host.transport.request({ method: "POST", path: "/v1/app/projects/" + encodeURIComponent(name) + "/start-preview", body: comparison === undefined ? {} : { ...comparison, scopeLabels: true }, retry: "never" }), new Promise<never>((_, reject) => {
     cancel = () => { reject(new Error("preview cancelled")); };timer = setTimeout(cancel, 30_000);
     if (signal?.aborted === true) cancel();else signal?.addEventListener("abort", cancel, { once: true });
    })]);
    if (response.status === 200) {
     const quote = parsePreviewV2(withoutRequestId(response.body));
     if (quote !== undefined && comparison !== undefined && quote.project === name && Date.parse(quote.expiresAt) > Date.now() && Date.parse(quote.asOf) <= Date.now()) return quote;
    }
    const parsed = response.status === 200 ? TaskStopStartPreviewSchema.safeParse(withoutRequestId(response.body)) : undefined;
    // "captured" carries the stop; "unknown" (Rovara Code has no per-task stop to show yet) is passed on so the page can say so plainly; "disabled" and anything unreadable show nothing.
    return parsed?.success === true && parsed.data.project === name && (parsed.data.kind === "captured" || parsed.data.kind === "unknown") ? parsed.data : undefined;
   } catch { return undefined; }
   finally { clearTimeout(timer);if (cancel !== undefined) signal?.removeEventListener("abort", cancel); }
  },
  /** One request id per attempt at the same text: pass the same `requestId` to retry it. */
  async startCode(project: string, text: string, requestId: string = crypto.randomUUID(), path?: "quick" | "full"): Promise<SendResult<StartedCode>> {
   const name = ProjectOverviewProjectSchema.shape.name.parse(project);
   if (!text.trim() || text.length > CODE_TEXT_MAX) throw new ApiError(400, "INVALID_INPUT", "Describe the work in 4000 characters or fewer.");
   try { return await api.send("POST", "/v1/app/projects/" + encodeURIComponent(name) + "/code", { requestId, input: { text }, ...(path === undefined ? {} : { path }) }, StartedCodeReader, { retry: "never" }); }
   catch (failure) {
    // B3 (Code #2231): the staff emergency stop is 503 RUNTIME_UNAVAILABLE with the typed stop `install_paused` (no longer 402 ORG_BUDGET_EXCEEDED). It is said in its own words, never as a spending limit and never as the
    // generic "can't start right now".
    if (failure instanceof ApiError && isInstallPaused(failure)) throw new ApiError(failure.status, failure.code, INSTALL_PAUSED_WORDS, undefined, undefined, undefined, undefined, failure.stop);
    const message = failure instanceof ApiError ? MESSAGES[failure.code] : undefined;
    throw failure instanceof ApiError && message !== undefined ? new ApiError(failure.status, failure.code, message) : failure;
   }
  },
 };
}
