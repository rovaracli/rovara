// AI-ALLOWANCE 1214: a new company's ONE-TIME Rovara AI allowance, as the app shows it (the setup step, the banner, Admin > Models).
//
//   GET /org/ai-allowance   any member of the company
//     200 { state: "none" }                                      the company has no allowance (made before it, or the install's default is off)
//     200 { state: "set", warn, usedUp, allowanceUsdMicros, spentMicros? }   owners and admins get the figures; a member gets only warn and usedUp (Z117: a member sees no company figures)
//
// READ ONLY. No route writes the allowance: Cloud saves the install's default when a company is created (onboarding-routes.ts) and only the operator tool changes it (rovara-ai-allowance-operator.ts, no route).
// The gateway enforces it on every call Rovara bills to the company; this only reports it. Spend is the gateway meter's allowance row (gateway-meter-read.ts rovaraAllowanceSpent).
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";

/** The share of the allowance at which the app warns ("$40 of $50 Rovara AI used"). */
export const ALLOWANCE_WARN_SHARE = 0.8;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const unavailable = () => failure(503, "RUNTIME_UNAVAILABLE", "The Rovara AI allowance can't be read right now. Try again.");

/** Whether `spent` is at or past the warning share of `allowance`, and whether it is used up. An allowance of 0 is used up from the start. */
export function allowanceState(allowanceMicros: number, spentMicros: number): { warn: boolean; usedUp: boolean } {
  const usedUp = spentMicros >= allowanceMicros;
  return { usedUp, warn: usedUp || spentMicros >= Math.ceil(allowanceMicros * ALLOWANCE_WARN_SHARE) };
}

async function readAllowance(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  if (context.query.size !== 0) return failure(400, "CONFIG_INVALID", "This page does not accept selectors.");
  const backend = context.company;
  if (backend === undefined) return unavailable();
  try {
    const allowance = await backend.store.rovaraAiAllowance(who.companyId);
    if (allowance === undefined) return { status: 200, body: { state: "none" } };
    // No meter configured: the amount alone, never a guessed spend.
    if (backend.allowanceSpend === undefined) return { status: 200, body: { state: "set", warn: false, usedUp: false, ...(isCompanyAdmin(who.companyRole) ? { allowanceUsdMicros: allowance.allowanceUsdMicros } : {}) } };
    const spentMicros = await backend.allowanceSpend.rovaraAllowanceSpent(who.companyId);
    const state = allowanceState(allowance.allowanceUsdMicros, spentMicros);
    return { status: 200, body: { state: "set", ...state, ...(isCompanyAdmin(who.companyRole) ? { allowanceUsdMicros: allowance.allowanceUsdMicros, spentMicros } : {}) } };
  } catch { return unavailable(); }
}

export const AI_ALLOWANCE_ROUTES: Route[] = [{ method: "GET", path: /^\/org\/ai-allowance$/u, answer: readAllowance }];
