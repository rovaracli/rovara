import { z } from "zod";
/** Text shortened to `max` characters (code points), never refused for its length: an over-long headline loses its tail, not the card it sits on. */
export declare function shortText(max: number): z.ZodType<string, unknown>;
/** An optional member that never invalidates the whole: missing or malformed reads as `undefined`. */
export declare function maybe<T>(schema: z.ZodType<T, unknown>): z.ZodType<T | undefined, unknown>;
/** A list that never invalidates the whole: a missing or non-array value reads as empty, items that do not parse are dropped, and at most `max` items are kept. */
export declare function listOf<T>(item: z.ZodType<T, unknown>, max?: number): z.ZodType<T[], unknown>;
