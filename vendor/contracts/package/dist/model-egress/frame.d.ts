import { z } from "zod";
import type { ModelEgressRefusal } from "./refusals.js";
export declare const MODEL_EGRESS_BODY_MAX_BYTES: number;
/** The longest path or query the schema will hold; `families.ts` refuses anything over its own, smaller limits (`too_large`). */
export declare const MODEL_EGRESS_PATH_PARSE_MAX = 4096;
export declare const MODEL_EGRESS_HEADERS_MAX = 64;
export declare const MODEL_EGRESS_HEADER_NAME_PARSE_MAX = 256;
export declare const MODEL_EGRESS_HEADER_VALUE_PARSE_MAX = 8192;
export declare const ModelEgressFrameSchema: z.ZodObject<{
    row: z.ZodString;
    method: z.ZodString;
    path: z.ZodString;
    query: z.ZodString;
    headers: z.ZodArray<z.ZodTuple<[z.ZodString, z.ZodString], null>>;
    body: z.ZodInstanceOf<Uint8Array<ArrayBuffer>>;
}, z.core.$strict>;
export type ModelEgressFrame = z.infer<typeof ModelEgressFrameSchema>;
export type ModelEgressFrameParse = {
    readonly ok: true;
    readonly frame: ModelEgressFrame;
} | {
    readonly ok: false;
    readonly refusal: Extract<ModelEgressRefusal, "bad_request" | "too_large">;
};
/** A frame, or the refusal word for why not: `too_large` for a body, path or query over its bound, `bad_request` for everything else. Never throws and never echoes the input. */
export declare function parseModelEgressFrame(input: unknown): ModelEgressFrameParse;
