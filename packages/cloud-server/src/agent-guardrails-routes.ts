// "What Rovara may do": the company's maximum autonomy (the agent guardrails' `maxAutonomy`), passed to Rovara Code as the signed-in person, with their own token.
//
//   GET /v1/app/org/agent-guardrails   -> Code GET /v1/app/org/agent-guardrails   { maxAutonomy, revision, canChange }   (any member of the company)
//   PUT /v1/app/org/agent-guardrails   { requestId, expectedRevision, maxAutonomy }  -> Code PUT /v1/app/org/agent-guardrails   (owner or admin)
//
// Rules (as system-runs-routes.ts):
//   - The browser never names a company. Code takes it from the person's live membership; the role is Code's access check now, never the stored sign-in, a cookie or the browser.
//   - Cloud refuses first where it can tell (no company; a change by a plain member), so Code is not asked. Code decides again on its live membership: Cloud adds no rule that could widen it.
//   - A change forwards exactly a request id, the revision the person opened and the level (`suggest`, `prepare` or `run`), rebuilt; an extra field, a malformed body or any query is refused without asking Code.
//   - Code's answer is rebuilt from its three members and must read; anything else is "couldn't be read". `canChange` is Code's answer AND the role Cloud just read.
//   - Code's refusals reach the app as Cloud's own fixed words, never Code's text and never an echo of the browser's input. Until Code serves the route, its fixed unknown-route 404 reads "isn't available on this Rovara yet".
//   - The logs say what was done (the level), never anything the person wrote. The audit entry is Code's, written with the change.
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
import { Unreadable, need, plain, rec } from "./wiki-routes.js";

export const AGENT_GUARDRAILS_CODE_PATH = "/v1/app/org/agent-guardrails";
/** The levels Code's guardrails accept (its `AutonomySchema`), weakest first. */
export const AUTONOMY_LEVELS = Object.freeze(["suggest", "prepare", "run"] as const);
export type AutonomyLevel = (typeof AUTONOMY_LEVELS)[number];

export const AGENT_GUARDRAILS_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can change what Rovara may do.",
  invalid: "Choose Suggest only, Prepare or Run.",
  stale: "This changed since you opened it. Reload it and try again.",
  notYet: "What Rovara may do isn't available on this Rovara yet.",
  unavailable: "What Rovara may do couldn't be read or saved just now. Nothing was changed. Try again in a moment.",
});
const W = AGENT_GUARDRAILS_WORDS;
const answer = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const AGENT_GUARDRAILS_ANSWERS = Object.freeze({
  notAdmin: answer(403, "FORBIDDEN", W.notAdmin),
  invalid: answer(400, "CONFIG_INVALID", W.invalid),
  stale: answer(409, "CHANGE_STALE", W.stale),
  notYet: answer(501, "NOT_ON_CODE_YET", W.notYet),
  unavailable: answer(503, "RUNTIME_UNAVAILABLE", W.unavailable),
});
const A = AGENT_GUARDRAILS_ANSWERS;

const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const REVISION_MAX = 1_000_000_000;
const isLevel = (value: unknown): value is AutonomyLevel => typeof value === "string" && (AUTONOMY_LEVELS as readonly string[]).includes(value);

/** The PUT body: exactly a request id, the revision opened and the level, rebuilt (nothing else is passed on). */
export function agentGuardrailsBody(body: unknown): { requestId: string; expectedRevision: number; maxAutonomy: AutonomyLevel } | undefined {
  if (!plain(body)) return undefined;
  const keys = Object.keys(body);
  if (keys.length !== 3 || !["requestId", "expectedRevision", "maxAutonomy"].every((key) => keys.includes(key))) return undefined;
  const { requestId, expectedRevision, maxAutonomy } = body;
  if (typeof requestId !== "string" || !REQUEST_ID.test(requestId) || !Number.isSafeInteger(expectedRevision) || (expectedRevision as number) < 0 || (expectedRevision as number) > REVISION_MAX || !isLevel(maxAutonomy)) return undefined;
  return { requestId, expectedRevision: expectedRevision as number, maxAutonomy };
}

/** Code's view rebuilt from its members; throws `Unreadable` for anything else. `canChange` is what Code says AND what the role Cloud read allows. */
export function agentGuardrailsView(value: unknown, mayChange: boolean): { maxAutonomy: AutonomyLevel; revision: number; canChange: boolean } {
  const f = rec(value);
  const level = need(isLevel(f["maxAutonomy"]), f["maxAutonomy"]) as AutonomyLevel;
  const revision = need(Number.isSafeInteger(f["revision"]) && (f["revision"] as number) >= 0 && (f["revision"] as number) <= REVISION_MAX, f["revision"]) as number;
  const canChange = need(typeof f["canChange"] === "boolean", f["canChange"]) as boolean;
  return { maxAutonomy: level, revision, canChange: canChange && mayChange };
}

/** Code's refusal in Cloud's fixed words. A 404 (a Code that doesn't serve the route yet) reads "not available yet"; anything else is Cloud's own sentence. */
export function agentGuardrailsRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 403) return A.notAdmin;
  if (error.status === 404) return A.notYet;
  if (error.status === 400) return A.invalid;
  if (error.status === 409) return A.stale;
  return A.unavailable;
}

const logged = (level: AutonomyLevel): void => { console.log(JSON.stringify({ event: "cloud.agent_guardrails", action: "set", level })); };

async function forward(context: RouteContext, mayChange: boolean, init: { method?: string; body?: unknown } = {}): Promise<RouteAnswer> {
  let got: unknown;
  try {
    got = await context.client.json<unknown>(context.session, AGENT_GUARDRAILS_CODE_PATH, init);
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return agentGuardrailsRefusal(error);
    throw error;
  }
  try { return { status: 200, body: agentGuardrailsView(got, mayChange) }; } catch (error) { if (error instanceof Unreadable) return A.unavailable; throw error; }
}

/** The caller from Code's access check now, or the refusal. A query of any kind is refused first. */
async function who(context: RouteContext): Promise<Awaited<ReturnType<typeof companyCaller>>> {
  if ([...context.query.keys()].length > 0) return A.invalid;
  try {
    return await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (error instanceof CodeError) return A.unavailable;
    throw error;
  }
}

export const AGENT_GUARDRAILS_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/org\/agent-guardrails$/u,
    answer: async (context) => {
      const caller = await who(context);
      return refused(caller) ? caller : forward(context, isCompanyAdmin(caller.companyRole));
    },
  },
  {
    method: "PUT", path: /^\/org\/agent-guardrails$/u,
    answer: async (context) => {
      const caller = await who(context);
      if (refused(caller)) return caller;
      // The role first (as Code does): a plain member learns nothing more, and Code is not asked.
      if (!isCompanyAdmin(caller.companyRole)) return A.notAdmin;
      const sent = agentGuardrailsBody(context.body);
      if (sent === undefined) return A.invalid;
      const out = await forward(context, true, { method: "PUT", body: sent });
      if (out.status === 200) logged(sent.maxAutonomy);
      return out;
    },
  },
];
