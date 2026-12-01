import type { BedrockModelCheck } from "./bedrock-byo.js";
export type ProbeResult = "ok" | "too_open" | "refused" | "unavailable";
export declare const PROBE_RESULTS: readonly ProbeResult[];
export interface BedrockProbe {
    result: ProbeResult;
    models?: Record<string, BedrockModelCheck>;
}
