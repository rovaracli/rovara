import type { z } from "zod";
/** Whether `value`, read by `forwardReader(schema)` (or a reader built from the same shape), holds the reader's "unknown" marker anywhere the marker can be. */
export declare function readsAsUnknown(schema: z.ZodType, value: unknown): boolean;
