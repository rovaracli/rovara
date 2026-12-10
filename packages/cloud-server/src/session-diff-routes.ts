// The Changes tab's "View diff for <repository> #<n>" (`GET /v1/app/sessions/{ses}/diff?repository=&number=&page=`), answered from Rovara Code's own task diff (`GET /v1/dev/tasks/{taskId}/diff`) as the signed-in person.
// Before this route the web app's path matched nothing in Cloud and fell through to the 501 NOT_ON_CODE_YET answer ("cloud.route_not_on_code"). Cloud is a pass-through; what it adds is only this:
//   - the task id comes from Cloud's own record of the session (`ses_...` in the path), never from the browser;
//   - the person must be able to read the task in Code first (Code's refusal passes through unchanged), and the pull request asked for must be one of that task's own (its `repository` and `number` in Code's task read),
//     which is also where the pull request's address comes from; a pull request the task did not open is a 404 and nothing is asked of Code for it;
//   - the query is checked before anything is sent (repository name, pull request number, page), and only the checked values go to Code;
//   - Code's page is read against the shape Cloud expects and rebuilt as the app's `SessionDiff` (packages/contracts/src/session-views.ts): a patch kept whole when it fits the app's bound, otherwise left out and marked
//     `too_large`; a file with no patch is marked `binary` (or `too_large` when it changed lines); `nextPage` when Code says more files follow.
// Code's diff answer carries no GitHub file status, so a file is `added` or `removed` only when its patch says so (a patch that starts `@@ -0,0` or ends at `+0,0`) and `modified` otherwise; a rename is not told apart.
// Cloud's server keeps no runtime dependency on zod or the contracts package, so the checks are written out; the app's reader is `SessionDiffReaderSchema` (a test reads every answer through it).
import type { Route, RouteAnswer } from "./routes.js";

const SESSION = "(ses_[0-9a-z]{20})";
const TASK_VIEW = { "x-agentx-task-view": "2" };
/** The same bounds as the app's `SessionDiffSchema` (DIFF_FILES_PAGE_MAX, DIFF_PATCH_MAX_BYTES). */
const FILES_MAX = 100;
const PATCH_MAX_BYTES = 65_536;
/** Code's own bounds on the request (task-code-routes.ts DiffQuerySchema, DIFF_PAGE_MAX). */
const REPOSITORY = /^[a-z][a-z0-9-]{0,62}$/u;
const NUMBER_MAX = 2_147_483_647;
const PAGE_MAX = 100;
/** The pull request's address as GitHub spells it, for the number asked for. */
const PULL_URL = /^https:\/\/github\.com\/[A-Za-z0-9._-]{1,100}\/[A-Za-z0-9._-]{1,100}\/pull\/([0-9]{1,10})$/u;
/** The words Code puts in place of a patch it will not show (task-code-routes.ts DIFF_PATCH_TOO_LONG). */
const CODE_PATCH_TOO_LONG = "This file's changes are too long to show here. Open the pull request to read them.";

const sessionNotFound: RouteAnswer = { status: 404, body: { error: { code: "SESSION_NOT_FOUND", message: "That session doesn't exist, or you can't see it." } } };
const pullNotFound: RouteAnswer = { status: 404, body: { error: { code: "NOT_FOUND", message: "No such pull request on this task." } } };
const badRequest = (message: string): RouteAnswer => ({ status: 400, body: { error: { code: "CONFIG_INVALID", message } } });
/** Code answered something Cloud cannot read as a diff page: fixed words, nothing echoed. */
const unreadable: RouteAnswer = { status: 502, body: { error: { code: "RUNTIME_UNAVAILABLE", message: "Rovara Code sent a diff Cloud couldn't read." } } };

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const count = (value: unknown): number | undefined => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined);
const whole = (raw: string | null): number | undefined => (raw !== null && /^[0-9]{1,10}$/u.test(raw) ? Number(raw) : undefined);

/** `added` or `removed` when the patch says the whole file appeared or went, else `modified`. */
function statusOf(patch: string | undefined): "added" | "removed" | "modified" {
  if (patch === undefined) return "modified";
  const first = patch.slice(0, patch.indexOf("\n") === -1 ? patch.length : patch.indexOf("\n"));
  if (/^@@ -0,0 \+/u.test(first)) return "added";
  if (/^@@ -[0-9]+(?:,[0-9]+)? \+0,0 @@/u.test(first)) return "removed";
  return "modified";
}

/** One of Code's files as the app reads it, or undefined for a file that does not read. */
function projectFile(value: unknown): Obj | undefined {
  if (!isObj(value)) return undefined;
  const path = value["path"], additions = count(value["additions"]), deletions = count(value["deletions"]);
  if (typeof path !== "string" || path.length === 0 || path.length > 4096 || additions === undefined || deletions === undefined) return undefined;
  const raw = value["patch"];
  if (raw !== undefined && typeof raw !== "string") return undefined;
  const base = { path, additions, deletions };
  if (raw === undefined || raw === "") return { ...base, status: "modified", patchOmitted: additions + deletions > 0 ? "too_large" : "binary" };
  if (raw === CODE_PATCH_TOO_LONG || new TextEncoder().encode(raw).length > PATCH_MAX_BYTES) return { ...base, status: "modified", patchOmitted: "too_large" };
  return { ...base, status: statusOf(raw), patch: raw };
}

/** Code's page as the app's `SessionDiff` for this pull request, or undefined when it is not a page of files. */
export function projectDiff(value: unknown, page: number, pullRequest: { repository: string; number: number; url: string }): Obj | undefined {
  if (!isObj(value) || !Array.isArray(value["files"]) || value["files"].length > FILES_MAX || typeof value["more"] !== "boolean" && value["more"] !== undefined) return undefined;
  const files: Obj[] = [];
  for (const entry of value["files"] as unknown[]) {
    const kept = projectFile(entry);
    if (kept === undefined) return undefined;
    files.push(kept);
  }
  return { files, ...(value["more"] === true && page < PAGE_MAX ? { nextPage: page + 1 } : {}), pullRequest };
}

export const SESSION_DIFF_ROUTES: Route[] = [
  {
    // GET /v1/app/sessions/{id}/diff?repository=&number=&page=: one page of the files of a pull request the session's task opened.
    method: "GET", path: new RegExp(`^/sessions/${SESSION}/diff$`, "u"),
    answer: async (context) => {
      const repository = context.query.get("repository"), number = whole(context.query.get("number"));
      const page = context.query.has("page") ? whole(context.query.get("page")) : 1;
      if (repository === null || !REPOSITORY.test(repository)) return badRequest("repository is not valid.");
      if (number === undefined || number < 1 || number > NUMBER_MAX) return badRequest("number must be a pull request number.");
      if (page === undefined || page < 1 || page > PAGE_MAX) return badRequest("page must be a page number.");
      const record = await context.work.get(context.params[0]!);
      if (record === undefined) return sessionNotFound;
      const taskId = encodeURIComponent(record.taskId);
      // Code lets the person read the task first (its refusal passes through), and names the pull requests the task opened.
      const read = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${taskId}?events=0`, { headers: TASK_VIEW });
      const task = isObj(read) && isObj(read["task"]) ? read["task"] : undefined;
      if (task === undefined) return unreadable;
      const opened = (Array.isArray(task["pullRequests"]) ? task["pullRequests"] as unknown[] : []).find((pull) => isObj(pull) && pull["repository"] === repository && pull["number"] === number);
      if (!isObj(opened)) return pullNotFound;
      const url = typeof opened["url"] === "string" ? opened["url"] : undefined;
      if (url === undefined || url.length > 2000 || PULL_URL.exec(url)?.[1] !== String(number)) return unreadable;
      const query = new URLSearchParams({ repository, number: String(number), page: String(page) });
      const raw = await context.client.json<unknown>(context.session, `/v1/dev/tasks/${taskId}/diff?${query.toString()}`);
      const projected = projectDiff(raw, page, { repository, number, url });
      return projected === undefined ? unreadable : { status: 200, body: projected };
    },
  },
];
