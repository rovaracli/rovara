import { z } from "zod";
/**
 * F6: rebuilds a zod object schema so every nested object accepts unknown keys, not only the
 * outermost one (a plain `.passthrough()` only loosens the schema it is called on; a strict
 * sub-object such as `DeveloperTaskPolicySchema.shareMode`, wrapped in `.default()`, stays
 * strict). Walks `.shape` recursively, unwrapping `.default()`/`.optional()`/`.nullable()` and
 * rewrapping the loosened inner type the same way, so the field list is still defined exactly
 * once, in the schema passed in.
 */
export declare function looseCopy<Output>(schema: z.ZodType<Output>): z.ZodType<Output>;
