// What the gateway answers when it probes a company's Bedrock role or Vertex credential (the gateway's bedrock-byo-sessions.ts BedrockProbe and
// product-vertex-token.ts ProbeResult): the shapes service-call.ts reads from the gateway's signed service calls.
import type { BedrockModelCheck } from "./bedrock-byo.js";

export interface BedrockProbe { result: "ok" | "too_open" | "refused" | "unavailable"; models?: Record<string, BedrockModelCheck> }
export type ProbeResult = "ok" | "too_open" | "refused" | "unavailable";
