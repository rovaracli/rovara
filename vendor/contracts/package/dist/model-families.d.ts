import { type HeaderBag, type ModelReply, type SseLineEnding } from "./model-family-common.js";
import { type ModelHelperRequest, type ServableRow } from "./model-serve.js";
import { type FailureContext, type FailureSpec } from "./model-failure-pack.js";
import { type ModelAnswer, type ModelStreamKind, type ModelWire } from "./model-render.js";
import type { ModelRequestFacts } from "./model-request-facts.js";
import type { ServedModelFamily } from "./model-served-family.js";
export type ModelCredentialKind = "x-goog-api-key" | "x-api-key" | "api-key" | "authorization" | "query_key" | "none";
export interface FamilyRouteInput {
    readonly method: string;
    /** The path after `/p/<rowId>`. */
    readonly path: string;
    readonly query: string;
    readonly headers: HeaderBag;
    readonly pathPrefix: string | undefined;
    /** The body said `"stream": true` (OpenAI, Anthropic, Cohere). Gemini decides from the path and query. */
    readonly streamRequested: boolean;
}
export interface FamilyRouteOk {
    readonly ok: true;
    readonly wire: ModelWire;
    readonly operation: string;
    /** The model in the path (Gemini); undefined when it is in the body. */
    readonly model: string | undefined;
    readonly stream: ModelStreamKind;
    readonly enumEncoding: "string" | "int";
    /** Which credential the client sent, by kind (never its value). */
    readonly credential: ModelCredentialKind;
}
export type FamilyRoute = FamilyRouteOk | {
    readonly ok: false;
    readonly status: 404 | 405;
    readonly reason: string;
};
export interface ScriptedEnv {
    readonly rows: readonly ServableRow[];
    readonly request: ModelHelperRequest;
    readonly facts: ModelRequestFacts;
    readonly requestBytes: number;
    readonly seed: string;
    readonly lineEnding: SseLineEnding;
    readonly created: number;
}
export interface ModelFamilyShape {
    readonly family: ServedModelFamily;
    route(input: FamilyRouteInput, row: ServableRow): FamilyRoute;
    /** The scripted answer for a matched reply, or undefined when this operation is not built here. */
    scripted(route: FamilyRouteOk, reply: ModelReply, env: ScriptedEnv): ModelAnswer | undefined;
    failure(spec: FailureSpec, context: FailureContext): ModelAnswer;
}
export declare const MODEL_FAMILY_REGISTRY: Readonly<Record<ServedModelFamily, ModelFamilyShape>>;
