import { WorkflowDesignReviewSchema } from "./design-review.js";
// Forward-compatible readers, shared by the chain session views (chain-session.ts) and the agent session views (session-views.ts).
import { z } from "zod";
export const UNKNOWN = "unknown";
/**
 * A value of an enum that reads a string a newer server added as "unknown". A missing or non-string value stays an error.
 * Plan 4 and Plan 5 each had their own: Plan 4's was `z.enum(values).catch("unknown")`, which also turned a missing or malformed value into "unknown";
 * this one (Plan 5's) is the shared definition, so a value that is missing stays an error for both.
 */
export function openEnum(values) {
    return z.string().transform((value) => (values.includes(value) ? value : UNKNOWN));
}
const defOf = (schema) => schema._zod.def;
/**
 * The reader for a strict schema: objects become `looseObject`s, enums become `openEnum`s, an object variant of a discriminated union with a
 * kind the schema doesn't know is read with `kind: "unknown"` and its other fields kept, and everything else (strings, numbers, literals,
 * arrays, optionals) is rebuilt around the same pieces. Length and pattern rules on plain values are kept.
 */
export function forwardReader(schema) {
    return readerOf(schema);
}
// A design review's read projection may omit money at every depth. Keep that
// omission through the outer task/session reader; the Design tab validates the
// rest of the review exactly before rendering it. Stored schemas are unchanged.
function designReviewReader(schema) {
    const def = defOf(schema);
    switch (def.type) {
        case "object": return z.looseObject(Object.fromEntries(Object.entries(schema.shape).map(([key, field]) => {
            const read = designReviewReader(field);
            return [key, /Usd(?:PerTask)?$/u.test(key) ? read.optional() : read];
        })));
        case "array": return z.array(designReviewReader(def.element));
        case "optional": return designReviewReader(def.innerType).optional();
        case "union": return z.union(def.options.map(designReviewReader));
        default: return readerOf(schema);
    }
}
export function readerOf(schema) {
    if (schema === WorkflowDesignReviewSchema)
        return designReviewReader(schema);
    const def = defOf(schema);
    switch (def.type) {
        case "object": {
            const shape = schema.shape;
            return z.looseObject(Object.fromEntries(Object.entries(shape).map(([key, field]) => [key, readerOf(field)])));
        }
        case "enum":
            return openEnum(schema.options);
        case "array":
            return z.array(readerOf(def.element));
        case "optional":
            return readerOf(def.innerType).optional();
        case "union": {
            const options = def.options;
            if (typeof def.discriminator !== "string") {
                // RULING Q41: an open enum must not swallow a valid sibling ID or another known enum value.
                const known = options.map(option => defOf(option).type === "enum" ? option : readerOf(option));
                const fallbacks = options.filter(option => defOf(option).type === "enum").map(readerOf);
                return z.union([...known, ...fallbacks]);
            }
            const discriminator = def.discriminator;
            const known = options.flatMap((option) => [...option.shape[discriminator].values]);
            const unknownVariant = z.looseObject({ [discriminator]: z.string().refine((value) => !known.includes(value)).transform(() => UNKNOWN) });
            return z.union([...options.map(readerOf), unknownVariant]);
        }
        default:
            return schema;
    }
}
// ---- newer evidence (TE-A2): the reader rule for the evidence pack's later versions.
/** What a reader prints when evidence has parts, kinds, values or a version it does not know. */
export const NEWER_EVIDENCE_WORDS = "Newer evidence, open in Rovara";
/** The own keys of `value` (when it is an object) that are not in `known`. Unknown keys are kept by a forward-compatible reader and reported with this. */
export function unknownKeysOf(value, known) {
    if (typeof value !== "object" || value === null || Array.isArray(value))
        return [];
    return Object.keys(value).filter((key) => !known.includes(key));
}
/**
 * What `tolerantRead` gives for a value of an enum it does not know. It is NOT "unknown": that is a real value of some enums (a check outcome), so a reader could not tell the two apart.
 * Nothing in the evidence pack has a real value "newer".
 */
export const NEWER_VALUE = "newer";
const isPlainRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const KEY_SHOWN_MAX = 60;
/** A key of untrusted data as it may appear in a reported path: cut, and every character that is not a letter, digit, `_`, `$` or `-` written as `_`, so a path can carry no markup, mention or link. */
export function safePathKey(key) {
    const shown = key.slice(0, KEY_SHOWN_MAX).replace(/[^\w$-]/gu, "_");
    return key.length > KEY_SHOWN_MAX ? `${shown}...` : shown;
}
function lengthLimits(def) {
    let min = 0;
    let max = Number.POSITIVE_INFINITY;
    for (const check of def.checks ?? []) {
        const rule = check._zod.def;
        if (rule.check === "max_length" && rule.maximum !== undefined)
            max = Math.min(max, rule.maximum);
        if (rule.check === "min_length" && rule.minimum !== undefined)
            min = Math.max(min, rule.minimum);
    }
    return { min, max };
}
/** Sets an own property without ever running a setter: a `__proto__` key becomes an ordinary own property and never changes the prototype. */
export function setOwnProperty(target, key, value) {
    Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
}
/**
 * Reads `value` by the strict `schema` as far as it can be read, for a reader of data a NEWER writer may have extended. A value the strict schema accepts is returned as the schema gives it. Otherwise the schema is walked:
 *   - an object keeps its unknown keys (reported by path, and never able to change a prototype: `__proto__` is an ordinary own key) and reads its known keys; an optional key that cannot be read is left out and reported,
 *     a required one makes the object unreadable;
 *   - an enum value the schema does not know reads as `NEWER_VALUE` and is reported;
 *   - an array keeps the strict length limits, and one element that cannot be read makes the array unreadable (never a silently shorter list);
 *   - everything else (strings, numbers, literals) is read by the strict schema itself, so every bound and pattern holds.
 * Refinements (`superRefine`) are not run on a walked object: a caller that needs a cross-check makes it on the result.
 */
export function tolerantRead(schema, value, path, report) {
    const def = defOf(schema);
    switch (def.type) {
        case "optional":
            return value === undefined ? { ok: true, value: undefined } : tolerantRead(def.innerType, value, path, report);
        case "nullable":
            return value === null ? { ok: true, value: null } : tolerantRead(def.innerType, value, path, report);
        case "enum": {
            const options = schema.options;
            if (typeof value !== "string")
                return { ok: false };
            if (options.includes(value))
                return { ok: true, value };
            report.newerValue(path);
            return { ok: true, value: NEWER_VALUE };
        }
        case "object": {
            const strict = schema.safeParse(value);
            if (strict.success)
                return { ok: true, value: strict.data };
            if (!isPlainRecord(value))
                return { ok: false };
            const shape = schema.shape;
            const out = {};
            for (const [key, field] of Object.entries(shape)) {
                const present = Object.hasOwn(value, key) ? value[key] : undefined;
                const read = tolerantRead(field, present, path === "" ? key : `${path}.${key}`, report);
                if (read.ok) {
                    if (read.value !== undefined)
                        setOwnProperty(out, key, read.value);
                }
                else if (defOf(field).type === "optional" && present !== undefined)
                    report.unreadable(path === "" ? key : `${path}.${key}`);
                else
                    return { ok: false };
            }
            for (const key of Object.keys(value)) {
                if (Object.hasOwn(shape, key))
                    continue;
                setOwnProperty(out, key, value[key]);
                report.unknownKey(`${path === "" ? "" : `${path}.`}${safePathKey(key)}`);
            }
            return { ok: true, value: out };
        }
        case "array": {
            const strict = schema.safeParse(value);
            if (strict.success)
                return { ok: true, value: strict.data };
            if (!Array.isArray(value))
                return { ok: false };
            const { min, max } = lengthLimits(def);
            if (value.length > max || value.length < min)
                return { ok: false };
            const out = [];
            for (const [index, item] of value.entries()) {
                const read = tolerantRead(def.element, item, `${path}[${String(index)}]`, report);
                if (!read.ok)
                    return { ok: false };
                out.push(read.value);
            }
            return { ok: true, value: out };
        }
        default: {
            const strict = schema.safeParse(value);
            return strict.success ? { ok: true, value: strict.data } : { ok: false };
        }
    }
}
