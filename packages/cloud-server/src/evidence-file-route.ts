// The file behind a link of the task page's evidence (TE-H1 before and after pictures, a check's output tail): `GET /v1/app/tasks/{t}/evidence/{sha256}`, passed through from Rovara Code's route of the same
// path (core-host/task-evidence-file-routes.ts) as the signed-in person. The page draws these as `<img src>` links, so the bytes must come from this origin with the person's own sign-in.
//
// Rules:
//   - Code decides everything: who may read the task, whether the digest is a link of the task's CURRENT evidence, retention, and an audit line before any byte leaves. Cloud adds no rule that could widen it and
//     answers a task or digest it cannot read as Code did (404, 403, 5xx all reach the page as Code worded them). No cached answer.
//   - Not an open proxy: only this one path shape (a task id and a 64-digit digest) is ever asked of Code; the browser's query, headers and body never reach Code.
//   - Only a picture (`image/jpeg`) or command output (`text/plain`) is passed on, by the content type Code names; any other type, or a body past the cap, is refused. Cloud's own headers fix the rest: `no-store`,
//     `nosniff`, a content policy with no script and no framing, and a fixed file name. Nothing of Code's other headers is copied.
import { CodeError, CodeResponseDeadline, CodeResponseTooLarge, SignInEnded } from "./code-client.js";
import type { Route, RouteAnswer } from "./routes.js";

const TASK_ID = "([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})";
/** The most bytes one file may be: Code's own caps are 512 KiB for a picture and 64 KiB for output; this leaves room and stays far under a function's response limit. */
export const EVIDENCE_FILE_MAX_BYTES = 1_048_576;
/** How long Code gets to send one file. */
export const EVIDENCE_FILE_CALL_MS = 15_000;

export const EVIDENCE_FILE_WORDS = Object.freeze({
  unreadable: "Rovara couldn't read this file just now. Try again in a minute.",
  tooLarge: "This file is too large to show.",
  notShown: "This file is not available.",
});
const refused = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });

const SERVED: ReadonlyArray<{ type: RegExp; contentType: string; extension: string }> = [
  { type: /^image\/jpeg$/iu, contentType: "image/jpeg", extension: "jpg" },
  { type: /^text\/plain(?:\s*;\s*charset=utf-?8)?$/iu, contentType: "text/plain; charset=utf-8", extension: "txt" },
];

export const EVIDENCE_FILE_ROUTES: Route[] = [
  {
    method: "GET", path: new RegExp(`^/tasks/${TASK_ID}/evidence/([0-9a-f]{64})$`, "u"),
    answer: async ({ client, session, params }) => {
      const taskId = params[0]!, sha = params[1]!;
      let file: Awaited<ReturnType<typeof client.bytes>>;
      try {
        file = await client.bytes(session, `/v1/app/tasks/${taskId}/evidence/${sha}`, { maxBytes: EVIDENCE_FILE_MAX_BYTES, deadlineMs: EVIDENCE_FILE_CALL_MS });
      } catch (error) {
        if (error instanceof CodeResponseTooLarge) return refused(502, "RUNTIME_UNAVAILABLE", EVIDENCE_FILE_WORDS.tooLarge);
        if (error instanceof CodeResponseDeadline) return refused(503, "RUNTIME_UNAVAILABLE", EVIDENCE_FILE_WORDS.unreadable);
        // Code's own refusal (CodeError) and an ended sign-in are the handler's.
        if (error instanceof CodeError || error instanceof SignInEnded) throw error;
        return refused(502, "RUNTIME_UNAVAILABLE", EVIDENCE_FILE_WORDS.unreadable);
      }
      const served = SERVED.find((kind) => file.contentType !== undefined && kind.type.test(file.contentType.trim()));
      if (served === undefined || file.bytes.byteLength === 0) return refused(502, "RUNTIME_UNAVAILABLE", EVIDENCE_FILE_WORDS.notShown);
      // A picture is a JPEG by its first bytes too (FF D8 FF): a body that says image/jpeg and is something else is never passed on.
      if (served.extension === "jpg" && !(file.bytes[0] === 0xff && file.bytes[1] === 0xd8 && file.bytes[2] === 0xff)) return refused(502, "RUNTIME_UNAVAILABLE", EVIDENCE_FILE_WORDS.notShown);
      return {
        status: 200, body: undefined,
        file: {
          contentType: served.contentType, bytes: file.bytes,
          headers: {
            "x-content-type-options": "nosniff", "cache-control": "no-store", "content-security-policy": "default-src 'none'; sandbox; frame-ancestors 'none'",
            "referrer-policy": "no-referrer", "x-frame-options": "DENY", "content-disposition": `inline; filename="evidence-${sha.slice(0, 12)}.${served.extension}"`,
          },
        },
      };
    },
  },
];
