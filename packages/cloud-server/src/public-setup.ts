import { agentSourceAvailability } from "./agent-ai-routes.js";
import { explicitAgentChoice } from "./company-store.js";
import type { RouteContext } from "./routes.js";

/** Use the same credential checks for the picker and the write. A saved choice can outlive its key. */
export async function publicSetup(context: RouteContext, companyId: string) {
  const store = context.company?.store;
  if (!store?.publicAccess) return { state: "paused", ownKey: false, allowed: false };
  const state = await store.publicAccess.status(companyId, context.now());
  if (state !== "used" && state !== "byok" && state !== "granted") return { state, ownKey: false, allowed: false };
  const source = explicitAgentChoice(await store.agentAi(companyId))?.source;
  if (!source || source === "rovara") return { state, ownKey: false, allowed: state === "granted" };
  const sources = await agentSourceAvailability(context, companyId);
  const active = sources.some(s => s.source === source && s.available && s.connected === true);
  return { state: active ? state : "disconnected", ownKey: active, allowed: active };
}
