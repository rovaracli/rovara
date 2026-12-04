import { UNKNOWN } from "./forward-reader.js";
const defOf = (schema) => schema._zod.def;
const isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** Whether `value`, read by `forwardReader(schema)` (or a reader built from the same shape), holds the reader's "unknown" marker anywhere the marker can be. */
export function readsAsUnknown(schema, value) {
    if (value === undefined)
        return false;
    const def = defOf(schema);
    switch (def.type) {
        case "enum":
            return value === UNKNOWN && !schema.options.includes(UNKNOWN);
        case "object": {
            if (!isRecord(value))
                return false;
            const shape = schema.shape;
            return Object.entries(shape).some(([key, field]) => readsAsUnknown(field, value[key]));
        }
        case "array":
            return Array.isArray(value) && value.some((item) => readsAsUnknown(def.element, item));
        case "record":
            return isRecord(value) && Object.values(value).some((item) => readsAsUnknown(def.valueType, item));
        case "optional":
        case "nullable":
        case "default":
        case "prefault":
        case "readonly":
            return readsAsUnknown(def.innerType, value);
        case "union": {
            const options = def.options;
            if (typeof def.discriminator === "string")
                return isRecord(value) && value[def.discriminator] === UNKNOWN;
            return options.some((option) => readsAsUnknown(option, value));
        }
        default:
            return false;
    }
}
