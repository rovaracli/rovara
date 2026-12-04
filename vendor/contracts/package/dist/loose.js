// Internal helper shared by the wire schemas (developer.ts, admin.ts). Not re-exported from
// index.ts: it is a building block for schemas, not part of the contract.
import { z } from "zod";
/**
 * F6: rebuilds a zod object schema so every nested object accepts unknown keys, not only the
 * outermost one (a plain `.passthrough()` only loosens the schema it is called on; a strict
 * sub-object such as `DeveloperTaskPolicySchema.shareMode`, wrapped in `.default()`, stays
 * strict). Walks `.shape` recursively, unwrapping `.default()`/`.optional()`/`.nullable()` and
 * rewrapping the loosened inner type the same way, so the field list is still defined exactly
 * once, in the schema passed in.
 */
export function looseCopy(schema) {
    const def = schema._zod.def;
    if (def.type === "object") {
        const shape = schema.shape;
        const loosened = {};
        for (const [key, value] of Object.entries(shape))
            loosened[key] = looseCopy(value);
        return z.object(loosened).passthrough();
    }
    if (def.type === "default" && def.innerType) {
        return looseCopy(def.innerType).default(def.defaultValue);
    }
    if (def.type === "optional" && def.innerType) {
        return looseCopy(def.innerType).optional();
    }
    if (def.type === "nullable" && def.innerType) {
        return looseCopy(def.innerType).nullable();
    }
    return schema;
}
