import { z } from "zod";
export declare const DISPUTED_CHECK_PREFIX = "Disputed check:";
/** The most disputes kept, and the most characters of the coder's reason. */
export declare const DISPUTED_CHECKS_MAX = 8;
export declare const DISPUTED_CHECK_REASON_MAX = 300;
/** One check the coder disputes: the plan's check id and the coder's words. */
export declare const StatedCheckDisputeSchema: z.ZodObject<{
    checkId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>;
export type StatedCheckDispute = z.infer<typeof StatedCheckDisputeSchema>;
export declare const StatedCheckDisputesSchema: z.ZodArray<z.ZodObject<{
    checkId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>>;
/** The disputes in a coder's final message, one per `Disputed check: <id> :: <why>` line (at most 8, one per id). Anything else in the message is ignored. */
export declare function statedDisputesOf(message: string | undefined): StatedCheckDispute[];
