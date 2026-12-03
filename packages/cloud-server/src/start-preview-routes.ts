// Start preview (advisory, never a reservation): `POST /v1/app/projects/{p}/start-preview` -> answered here: 200 { orgId, project, kind: "unknown" } (TaskStopStartPreviewSchema), or the cost comparison of a v2 request.
// Rovara Code keeps no per-task spending stop (its calculator has no stored company default, ceiling, project or agent stop), and the budget engine and its caps stay Cloud's, so Cloud answers `unknown` until it computes
// the stop from its own spend settings. The page shows that plainly. Only a person who may use the project (Code's access check, made now, names it) gets an answer: any other project is the one 404; the company in the
// answer is the one Code's access check names, never the browser's. The body is `{}` (a request id and a path word are accepted, nothing else).
// (This file was saved-env-routes.ts: its saved-environment panel and test-environment routes went with the Setup tab, 2026-11-29.)
import { memberPreview } from "@agentx/contracts";
import { parsePreviewRequestV2, parsePreviewV2, restrictPreviewV2 } from "./start-estimates.js";
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companyCaller, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

/** Cloud's own project name pattern (the start preview is answered from the person's project list). */
const PROJECT_NAME = /^[a-z][a-z0-9-]{0,62}$/u;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
const A = Object.freeze({
  invalid: answer(400, "CONFIG_INVALID", "the request is not valid"),
  projectNotFound: answer(404, "PROJECT_NOT_FOUND", "That project doesn't exist, or you can't use it."),
});

/** Code's 404 messages that mean "this Code does not serve the route yet" (an older Code's unknown route, the core host's "not on the core engine on this install yet"). */
const CODE_NOT_YET: ReadonlySet<string> = new Set(["route not found", "That is not on the core engine on this install yet."]);
function notYetFromCode(error: CodeError): boolean {
  if (error.status === 501) return true;
  if (error.status !== 404) return false;
  const body = isRecord(error.body) && isRecord(error.body["error"]) ? error.body["error"] : undefined;
  return body !== undefined && body["code"] === "NOT_FOUND" && typeof body["message"] === "string" && CODE_NOT_YET.has(body["message"]);
}
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const oneOf = (value: unknown, words: readonly string[]): boolean => typeof value === "string" && words.includes(value);
const exactly = (value: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(value).every((key) => keys.includes(key));

/**
 * Asks Code for the quote. A request that carries `scopeLabels` (the caller reads a Full path that prices planning alone) goes as it is; a Code from before the label refuses the unknown word (400), and the same request then goes without
 * it, so the quote still comes (its stages say what a Full path covers). Any other answer, or a refusal of a request that never carried the word, is not retried.
 */
async function askCodeForQuote(context: Pick<RouteContext, "client" | "session">, project: string, request: NonNullable<ReturnType<typeof parsePreviewRequestV2>>): Promise<unknown> {
  const path = `/v1/dev/projects/${encodeURIComponent(project)}/start-estimates`;
  try {
    return await context.client.json<unknown>(context.session, path, { method: "POST", body: request });
  } catch (error) {
    if (request.scopeLabels === true && error instanceof CodeError && error.status === 400) {
      const { scopeLabels: _label, ...older } = request;
      void _label;
      return await context.client.json<unknown>(context.session, path, { method: "POST", body: older });
    }
    throw error;
  }
}

export const START_PREVIEW_ROUTES: Route[] = [
  {
    method: "POST", path: /^\/projects\/([^/]+)\/start-preview$/u,
    answer: async (context) => {
      const project = context.params[0]!;
      if (!PROJECT_NAME.test(project)) return A.projectNotFound;
      const body = context.body === undefined || context.body === null ? {} : context.body;
      const v2 = isRecord(body) && body["quoteVersion"] === 2 ? parsePreviewRequestV2(body) : undefined;
      if (v2 === undefined && (!isRecord(body) || !exactly(body, ["requestId", "path"]) || (body["requestId"] !== undefined && !(typeof body["requestId"] === "string" && UUID.test(body["requestId"]))) || (body["path"] !== undefined && !oneOf(body["path"], ["QUICK", "FULL"])))) return A.invalid;
      const who = await companyCaller(context);
      if (refused(who)) return who;
      // Only a project the person may use (their project list, from Code's access check made now); anything else is the one 404.
      if (!who.access.projects.some((one) => one.name === project)) return A.projectNotFound;
      if (v2 !== undefined) {
        try {
          const raw = await askCodeForQuote(context, project, v2);
          const quote = parsePreviewV2(raw);
          if (quote === undefined || quote.orgId !== who.companyId || quote.project !== project || Date.parse(quote.expiresAt) <= context.now().getTime() || Date.parse(quote.asOf) > context.now().getTime()) return answer(502, "RUNTIME_UNAVAILABLE", "The cost comparison could not be read just now.");
          return { status: 200, body: who.companyRole === "owner" || who.companyRole === "admin" ? quote : memberPreview(restrictPreviewV2(quote), quote) };
        } catch (error) {
          if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
          if (error instanceof CodeError && error.status === 404 && !notYetFromCode(error)) return A.projectNotFound;
          return answer(502, "RUNTIME_UNAVAILABLE", "The cost comparison is unavailable. It does not reserve money or authorize spending.");
        }
      }
      return { status: 200, body: { orgId: who.companyId, project, kind: "unknown" } };
    },
  },
];
