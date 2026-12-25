// AI-ALLOWANCE 1214: a new company's ONE-TIME Rovara AI allowance, as the app shows it (the setup step, the banner, Admin > Models).
//
//   GET /org/ai-allowance   any member of the company
//     200 { state: "none" }                                      the company has no allowance (made before it, or the install's default is off)
//     200 { state: "set", warn, usedUp, agentsUse?, allowanceUsdMicros, spentMicros? }   owners and admins get the figures; a member gets only warn, usedUp and agentsUse (Z117: a member sees no company figures)
//         agentsUse: the company's own AI its agents now use ("OpenAI"), when warn and they no longer run on Rovara's AI
//
// READ ONLY. No route writes the allowance: Cloud saves the install's default when a company is created (onboarding-routes.ts) and only the operator tool changes it (rovara-ai-allowance-operator.ts, no route).
// The gateway enforces it on every call Rovara bills to the company; this only reports it. Spend is the gateway meter's allowance row (gateway-meter-read.ts rovaraAllowanceSpent).
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import { anthropicKeyConnected } from "./agent-ai-routes.js";
import { effectiveAgentSource, explicitAgentChoice, rovaraAiAllowanceDefault } from "./company-store.js";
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

/**
 * The install's default, for a company with no allowance item whose settings carry a set-up time (Cloud keeps one only from this change on, so every such company was set up after the cutoff): what the gateway holds it to.
 * Undefined for a company set up before it, or when the install's default is off.
 */
import { isPublicCompany } from "./public-access.js";
async function defaultHeld(context: RouteContext, companyId: string): Promise<{ allowanceUsdMicros: number } | undefined> {
  if (isPublicCompany(companyId)) return undefined;
  const amount = context.company?.rovaraAiAllowanceMicros === undefined ? rovaraAiAllowanceDefault(undefined) : context.company.rovaraAiAllowanceMicros ?? undefined;
  if (amount === undefined) return undefined;
  const settings = await context.company!.store.settings(companyId);
  return typeof settings?.createdAt === "string" ? { allowanceUsdMicros: amount } : undefined;
}

/** The name the app gives the company's own agents' AI. */
export const OWN_AGENT_AI_NAME: Readonly<Record<string, string>> = Object.freeze({ anthropic_key: "Anthropic", openai_key: "OpenAI", openrouter_key: "OpenRouter", bedrock_byo: "your own Bedrock", custom_endpoint: "your own AI endpoint" });
/**
 * The company's own AI its agents now use (the gateway's resolution: a saved choice, else a connected Anthropic key), or undefined when they use Rovara's AI or it cannot be told (the banner then keeps the allowance words).
 * Never throws.
 */
async function ownAgentAi(context: RouteContext, companyId: string): Promise<string | undefined> {
  try {
    const saved = explicitAgentChoice(await context.company!.store.agentAi(companyId));
    const effective = effectiveAgentSource({ saved: saved?.source, exempt: false, keyConnected: saved === undefined ? await anthropicKeyConnected(context, companyId) : false });
    return effective.source === null || effective.source === "rovara" ? undefined : OWN_AGENT_AI_NAME[effective.source];
  } catch { return undefined; }
}

async function readAllowance(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  if (context.query.size !== 0) return failure(400, "CONFIG_INVALID", "This page does not accept selectors.");
  const backend = context.company;
  if (backend === undefined) return unavailable();
  try {
    const stored = await backend.store.rovaraAiAllowance(who.companyId);
    // A company set up by this Cloud with no allowance item (its save failed or was never reached) is held by the gateway to the install's default: say that, never "none".
    const allowance = stored ?? await defaultHeld(context, who.companyId);
    if (allowance === undefined) return { status: 200, body: { state: "none" } };
    // No meter configured: the amount alone, never a guessed spend.
    if (backend.allowanceSpend === undefined) return { status: 200, body: { state: "set", warn: false, usedUp: false, ...(isCompanyAdmin(who.companyRole) ? { allowanceUsdMicros: allowance.allowanceUsdMicros } : {}) } };
    const spentMicros = await backend.allowanceSpend.rovaraAllowanceSpent(who.companyId);
    const state = allowanceState(allowance.allowanceUsdMicros, spentMicros);
    // Once the agents run on the company's own AI, nothing is paused: the app says which AI they use instead (only when there is something to say).
    const own = state.warn ? await ownAgentAi(context, who.companyId) : undefined;
    return { status: 200, body: { state: "set", ...state, ...(own === undefined ? {} : { agentsUse: own }), ...(isCompanyAdmin(who.companyRole) ? { allowanceUsdMicros: allowance.allowanceUsdMicros, spentMicros } : {}) } };
  } catch { return unavailable(); }
}

export const AI_ALLOWANCE_ROUTES: Route[] = [{ method: "GET", path: /^\/org\/ai-allowance$/u, answer: readAllowance }];
