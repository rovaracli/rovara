// TE-H1: a project's browser-evidence recipe (how Rovara opens the project's pages before and after a change and keeps the pictures), read, saved and taken away through Rovara Code's own route as the signed-in person.
//
//   GET    /v1/app/projects/{p}/browser-evidence   Code GET    the same path   { version, recipe?, updatedAt? }   (`version` 0: nothing is saved)
//   PUT    /v1/app/projects/{p}/browser-evidence   Code PUT    the same path   { requestId, expectedVersion, recipe }
//   DELETE /v1/app/projects/{p}/browser-evidence   Code DELETE the same path   { requestId, expectedVersion }
//
// Rules (the eval check's and the wiki setup's):
//   - Code decides who may: only a live company owner or admin. Cloud adds no rule that could widen it: it refuses earlier, in fixed words, a person who is not a company owner or admin, and asks Code again, live.
//     No person, company or role is sent; the body is rebuilt here from its known members, and Code's own strict schema decides what is a valid recipe (its refusal reaches the app in Code's sentence).
//   - A refusal reaches the app in the words Code fixed (an exact member of Code's list of sentences for this route), else in Cloud's own fixed words; never an echo of the browser's input. Until Code serves the
//     route (its unknown-route 404), the answer is 501 NOT_ON_CODE_YET.
//   - The recipe holds no secret (a sign-in is a form and the NAME of a saved sign-in). The logs say what was done and where (action, project), never the recipe.
import { CodeError, isCodeOutcomeUnknown } from "./code-client.js";
import { engineRefusal } from "./engine-text.js";
import { companyOf, isCompanyAdmin } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
import { PROJECT_NAME, plain, scope, whole } from "./wiki-routes.js";

export const BROWSER_EVIDENCE_WORDS = Object.freeze({
  invalid: "That recipe is not valid. Check the start command, the port and the pages.",
  notFound: "project not found",
  notYet: "Browser evidence isn't available on this Rovara yet.",
  unavailable: "The browser evidence recipe could not be reached just now. Nothing was changed. Try again in a moment.",
  notAllowed: "Only a company owner or admin can read or change a project's browser evidence recipe.",
  unreadable: "Rovara answered in an unexpected way. Read the recipe again.",
});
const W = BROWSER_EVIDENCE_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const BROWSER_EVIDENCE_ANSWERS = Object.freeze({
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  notFound: answer(404, "NOT_FOUND", W.notFound),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
  notAllowed: answer(403, "FORBIDDEN", W.notAllowed),
  unreadable: answer(502, "RUNTIME_UNAVAILABLE", W.unreadable),
});
const A = BROWSER_EVIDENCE_ANSWERS;

/** The members of a recipe the app may send or read (Code's strict schema decides the rest). Keep in step with Code's recipe schema (`BrowserEvidenceRecipeSchema`, contracts browser-evidence.ts): a member Code adds is refused here until it is listed, and tests/web/browser-evidence-recipe-wire.test.ts reads a recipe through Code's vendored schemas. */
export const RECIPE_MEMBERS = Object.freeze(["startCommand", "port", "readyPath", "framework", "repository", "routes", "mask", "signIn", "video"] as const);
/** A recipe is small (50 pages of 20 globs): this keeps a body from being anything else. */
export const RECIPE_BYTES_MAX = 65_536;
const REQUEST_ID = /^[A-Za-z0-9_.:-]{8,100}$/u;
const hasOnly = (value: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(value).every((key) => keys.includes(key));

/** A recipe as the app sent it, kept to its known members; undefined when it is not a recipe-shaped object or is too large. */
export function recipeBody(value: unknown): Record<string, unknown> | undefined {
  if (!plain(value) || !hasOnly(value, RECIPE_MEMBERS) || JSON.stringify(value).length > RECIPE_BYTES_MAX) return undefined;
  if (typeof value["startCommand"] !== "string" || !whole(value["port"]) || !Array.isArray(value["routes"])) return undefined;
  return Object.fromEntries(RECIPE_MEMBERS.filter((member) => Object.hasOwn(value, member)).map((member) => [member, value[member]]));
}

/** The PUT body: a request id, the version the person opened, and the recipe. Undefined: not a request. */
export function saveBody(body: unknown): Record<string, unknown> | undefined {
  if (!plain(body) || !hasOnly(body, ["requestId", "expectedVersion", "recipe"]) || typeof body["requestId"] !== "string" || !REQUEST_ID.test(body["requestId"]) || !whole(body["expectedVersion"], 0)) return undefined;
  const recipe = recipeBody(body["recipe"]);
  return recipe === undefined ? undefined : { requestId: body["requestId"], expectedVersion: body["expectedVersion"], recipe };
}
/** The DELETE body: a request id and the version the person opened (at least 1). */
export function deleteBody(body: unknown): Record<string, unknown> | undefined {
  if (!plain(body) || !hasOnly(body, ["requestId", "expectedVersion"]) || typeof body["requestId"] !== "string" || !REQUEST_ID.test(body["requestId"]) || !whole(body["expectedVersion"], 1)) return undefined;
  return { requestId: body["requestId"], expectedVersion: body["expectedVersion"] };
}

/** Code's view: its version, the saved recipe (when one is) and when it was saved; anything else of it is left out. Undefined: unreadable. */
export function viewOf(value: unknown): Record<string, unknown> | undefined {
  if (!plain(value) || !whole(value["version"], 0)) return undefined;
  const recipe = value["recipe"] === undefined ? undefined : recipeBody(value["recipe"]);
  if (value["recipe"] !== undefined && recipe === undefined) return undefined;
  if ((value["version"] === 0) !== (recipe === undefined)) return undefined;
  return { version: value["version"], ...(recipe === undefined ? {} : { recipe }), ...(typeof value["updatedAt"] === "string" && value["updatedAt"].length <= 40 ? { updatedAt: value["updatedAt"] } : {}) };
}

/** Code's refusal: its exact unknown-route 404 is "not yet"; its sentence for a 400, 403, 409 or 503 is shown as sent with its status; any other 404 is the missing project. */
export function browserEvidenceRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  const inner = plain(error.body) && plain(error.body["error"]) ? error.body["error"] : undefined;
  if (error.status === 501) return A.notYet;
  if (error.status === 404 && inner?.["code"] === "NOT_FOUND" && inner["message"] === "route not found") return A.notYet;
  if (error.status === 404) return A.notFound;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.notAllowed;
  if (error.status === 400) return A.invalid;
  return A.unavailable;
}

const path = (project: string) => `/v1/app/projects/${encodeURIComponent(project)}/browser-evidence`;
const logged = (action: string, project: string): void => { console.log(JSON.stringify({ event: "cloud.browser_evidence", action, project })); };

/** A company owner or admin, from Code's access check; Cloud refuses everyone else before Code is asked, and Code decides again. */
const mayManage = (context: RouteContext): boolean => {
  const membership = companyOf(context.session.access);
  return membership !== undefined && isCompanyAdmin(membership.companyRole);
};

async function target(context: RouteContext): Promise<{ project: string } | { refusal: RouteAnswer }> {
  const project = context.params[0];
  if (project === undefined || !PROJECT_NAME.test(project)) return { refusal: A.notFound };
  if ([...context.query.keys()].length > 0) return { refusal: A.invalid };
  const at = await scope(context);
  if ("refusal" in at) return at;
  return mayManage(context) ? at : { refusal: A.notAllowed };
}

async function viaCode(context: RouteContext, project: string, init: { method?: string; body?: unknown } = {}): Promise<RouteAnswer> {
  let value: unknown;
  try {
    value = await context.client.json<unknown>(context.session, path(project), init);
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return browserEvidenceRefusal(error);
    throw error;
  }
  const view = viewOf(value);
  return view === undefined ? A.unreadable : { status: 200, body: view };
}

export const BROWSER_EVIDENCE_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/browser-evidence$/u,
    answer: async (context) => {
      const at = await target(context);
      return "refusal" in at ? at.refusal : viaCode(context, at.project);
    },
  },
  {
    method: "PUT", path: /^\/projects\/([^/]+)\/browser-evidence$/u,
    answer: async (context) => {
      const at = await target(context);
      if ("refusal" in at) return at.refusal;
      const sent = saveBody(context.body);
      if (sent === undefined) return A.invalid;
      const out = await viaCode(context, at.project, { method: "PUT", body: sent });
      if (out.status === 200) logged("browser_evidence_saved", at.project);
      return out;
    },
  },
  {
    method: "DELETE", path: /^\/projects\/([^/]+)\/browser-evidence$/u,
    answer: async (context) => {
      const at = await target(context);
      if ("refusal" in at) return at.refusal;
      const sent = deleteBody(context.body);
      if (sent === undefined) return A.invalid;
      const out = await viaCode(context, at.project, { method: "DELETE", body: sent });
      if (out.status === 200) logged("browser_evidence_removed", at.project);
      return out;
    },
  },
];
