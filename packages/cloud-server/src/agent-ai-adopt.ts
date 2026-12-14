// AI-ALLOWANCE 1214 (owner 12-14): once a company connects its OWN AI, Rovara's AI is never its silent payer. When a company admin connects a company AI account
// (Admin > Models and spending > Connect company AI, which the setup step's "Connect your own AI" opens) and the company has no explicit choice of its agents'
// AI other than Rovara's, the new account becomes "AI for your agents" in the same request. A task paused at a used-up Rovara AI allowance then continues on
// the company's own key when its owner presses Continue, and pauses no second time. The Models page can still change the choice.
//
// Never on a rotation (the account was already connected; the choice made since stands), never over an explicit choice of another own source, and only for a
// source this install switched on (the gateway refuses the others). A failure to save it (a choice changed meanwhile, the store down) never fails the connect:
// it is logged, and the answer simply names no new source.
import { recordCloudAction } from "./audit-log.js";
import { agentSourceSwitchedOn, CompanyStoreConflict, explicitAgentChoice, type AgentAiSource } from "./company-store.js";
import type { RouteAnswer, RouteContext } from "./routes.js";

/**
 * The agent source each company account becomes. A provider with none (Gemini: learning only) is never adopted. Own Bedrock is adopted too (owner 12-14, replacing DEC 254zzz525 for a
 * connect): connecting the company's own AWS Bedrock role makes it the agents' AI under the same rules (no explicit own choice or the choice is Rovara's, the kind switched on, audited).
 * With no connect (the default read), a Bedrock role still never becomes the default (DEC 254zzz525 stands for the read: company-store.ts effectiveAgentSource).
 */
export const AGENT_SOURCE_OF_ACCOUNT: Readonly<Partial<Record<string, AgentAiSource>>> = Object.freeze({ anthropic: "anthropic_key", openai: "openai_key", openrouter: "openrouter_key", bedrock: "bedrock_byo" });
/** The provider's name in the confirmation line. */
export const AGENT_SOURCE_NAME: Readonly<Record<string, string>> = Object.freeze({ anthropic_key: "Anthropic", openai_key: "OpenAI", openrouter_key: "OpenRouter", bedrock_byo: "your own Bedrock" });
/** The one-line confirmation the app shows: "Your agents now use OpenAI." */
export const adoptedWords = (source: AgentAiSource): string => `Your agents now use ${AGENT_SOURCE_NAME[source] ?? source}.`;

export interface AdoptingAdmin { companyId: string; developerId: string; name: string }

/**
 * Makes the just-connected account the company's agents' AI when the company has no explicit choice other than Rovara's. Returns the source it saved, or undefined
 * (nothing to adopt, a choice of another own source stands, the kind is not switched on here, or the save did not happen). Never throws.
 */
export async function adoptConnectedAccount(context: RouteContext, who: AdoptingAdmin, account: string): Promise<AgentAiSource | undefined> {
  const source = AGENT_SOURCE_OF_ACCOUNT[account];
  const store = context.company?.store;
  if (source === undefined || store === undefined || !agentSourceSwitchedOn(source, context.company?.aiSourceKinds ?? new Set())) return undefined;
  try {
    const stored = await store.agentAi(who.companyId);
    const saved = explicitAgentChoice(stored);
    if (saved !== undefined && saved.source !== "rovara") return undefined;
    // Controller R-1: with no saved choice the gateway already runs the agents on a connected Anthropic key, so nothing is written (the default stays a default); the line is still said.
    if (saved === undefined && source === "anthropic_key") return source;
    // Rovara's AI stays in the saved order after the new first choice only if the company had put it there; the old first choice "rovara" is dropped (it was the silent payer).
    const kept = stored?.fallback?.filter((other) => other !== source && other !== "rovara");
    await store.putAgentAi({ companyId: who.companyId, source, updatedAt: context.now().toISOString(), updatedBy: who.developerId, ...(kept === undefined || kept.length === 0 ? {} : { fallback: kept }) }, stored?.version ?? 0);
  } catch (error) {
    console.log(JSON.stringify({ event: error instanceof CompanyStoreConflict ? "cloud.agent_ai_adopt_stale" : "cloud.agent_ai_adopt_failed", companyId: who.companyId }));
    return undefined;
  }
  if (context.audit !== undefined) {
    try {
      await recordCloudAction(context.audit, { companyId: who.companyId, actor: { developerId: who.developerId, name: who.name, type: "person" }, action: "agent_ai.source.changed", via: "web", subject: `agent_ai:${source}`, detail: "connected:own_account" });
    } catch { console.log(JSON.stringify({ event: "cloud.audit_failed", action: "agent_ai.source.changed", companyId: who.companyId })); }
  }
  return source;
}

/** A connect's answer with the source it made the agents' AI and the confirmation line (`agentAiAdopted`), when it made one; else the answer as it was. */
export function withAdopted(answer: RouteAnswer, source: AgentAiSource | undefined): RouteAnswer {
  if (source === undefined || answer.status !== 200 || answer.body === null || typeof answer.body !== "object" || Array.isArray(answer.body)) return answer;
  return { ...answer, body: { ...(answer.body as Record<string, unknown>), agentAiAdopted: { source, words: adoptedWords(source) } } };
}
