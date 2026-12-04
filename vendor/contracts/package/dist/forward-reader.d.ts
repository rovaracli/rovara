import { z } from "zod";
export declare const UNKNOWN: "unknown";
/**
 * A value of an enum that reads a string a newer server added as "unknown". A missing or non-string value stays an error.
 * Plan 4 and Plan 5 each had their own: Plan 4's was `z.enum(values).catch("unknown")`, which also turned a missing or malformed value into "unknown";
 * this one (Plan 5's) is the shared definition, so a value that is missing stays an error for both.
 */
export declare function openEnum<const T extends readonly [string, ...string[]]>(values: T): z.ZodType<T[number] | typeof UNKNOWN>;
/** What a reader gives for a strict type: objects keep unknown fields, and a string-literal union may read as "unknown". */
export type ForwardReader<T> = T extends string ? string extends T ? T : T | typeof UNKNOWN : T extends readonly (infer Item)[] ? Array<ForwardReader<Item>> : T extends object ? {
    [Key in keyof T]: ForwardReader<T[Key]>;
} & {
    [other: string]: unknown;
} : T;
/**
 * The reader for a strict schema: objects become `looseObject`s, enums become `openEnum`s, an object variant of a discriminated union with a
 * kind the schema doesn't know is read with `kind: "unknown"` and its other fields kept, and everything else (strings, numbers, literals,
 * arrays, optionals) is rebuilt around the same pieces. Length and pattern rules on plain values are kept.
 */
export declare function forwardReader<S extends z.ZodType>(schema: S): z.ZodType<ForwardReader<z.output<S>>>;
export declare function readerOf(schema: z.ZodType): z.ZodType;
/** What a reader prints when evidence has parts, kinds, values or a version it does not know. */
export declare const NEWER_EVIDENCE_WORDS = "Newer evidence, open in Rovara";
/** The own keys of `value` (when it is an object) that are not in `known`. Unknown keys are kept by a forward-compatible reader and reported with this. */
export declare function unknownKeysOf(value: unknown, known: readonly string[]): string[];
/**
 * What `tolerantRead` gives for a value of an enum it does not know. It is NOT "unknown": that is a real value of some enums (a check outcome), so a reader could not tell the two apart.
 * Nothing in the evidence pack has a real value "newer".
 */
export declare const NEWER_VALUE: "newer";
/** What a tolerant reader gives for a strict type: objects keep unknown fields, and a string-literal union may read as `NEWER_VALUE`. */
export type TolerantRead<T> = T extends string ? string extends T ? T : T | typeof NEWER_VALUE : T extends readonly (infer Item)[] ? Array<TolerantRead<Item>> : T extends object ? {
    [Key in keyof T]: TolerantRead<T[Key]>;
} & {
    [other: string]: unknown;
} : T;
/** What a tolerant read met that its strict schema does not know. `note` is called once per place, with the path. */
export interface TolerantReport {
    /** A key the schema does not have (kept in the value). */
    unknownKey(path: string): void;
    /** A value of an enum the schema does not know (read as `NEWER_VALUE`). */
    newerValue(path: string): void;
    /** An optional part that could not be read at all and was left out. */
    unreadable(path: string): void;
}
/** A key of untrusted data as it may appear in a reported path: cut, and every character that is not a letter, digit, `_`, `$` or `-` written as `_`, so a path can carry no markup, mention or link. */
export declare function safePathKey(key: string): string;
/** Sets an own property without ever running a setter: a `__proto__` key becomes an ordinary own property and never changes the prototype. */
export declare function setOwnProperty(target: Record<string, unknown>, key: string, value: unknown): void;
export type TolerantResult = {
    ok: true;
    value: unknown;
} | {
    ok: false;
};
/**
 * Reads `value` by the strict `schema` as far as it can be read, for a reader of data a NEWER writer may have extended. A value the strict schema accepts is returned as the schema gives it. Otherwise the schema is walked:
 *   - an object keeps its unknown keys (reported by path, and never able to change a prototype: `__proto__` is an ordinary own key) and reads its known keys; an optional key that cannot be read is left out and reported,
 *     a required one makes the object unreadable;
 *   - an enum value the schema does not know reads as `NEWER_VALUE` and is reported;
 *   - an array keeps the strict length limits, and one element that cannot be read makes the array unreadable (never a silently shorter list);
 *   - everything else (strings, numbers, literals) is read by the strict schema itself, so every bound and pattern holds.
 * Refinements (`superRefine`) are not run on a walked object: a caller that needs a cross-check makes it on the result.
 */
export declare function tolerantRead(schema: z.ZodType, value: unknown, path: string, report: TolerantReport): TolerantResult;
