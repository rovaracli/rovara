import { z } from "zod";
/** The most steps an item argument path may have, so resolving one is bounded. */
export declare const ITEM_PATH_MAX_STEPS = 4;
/**
 * Where a connector's tools name an existing item (feature 014): an argument name (`id`), a name
 * inside an object argument (`fields.key`), or a name inside each object of an array argument
 * (`tasks[].task`). A step is 1 to 64 of A-Z, a-z, 0-9, `_` and `-`; a path has at most
 * ITEM_PATH_MAX_STEPS steps (the `{0,3}` below); `[]` only ever comes before a `.`, so the named
 * value itself is never an array.
 */
export declare const ItemPathSchema: z.ZodString;
/** One step of a path. `each` means the value at this step is an array whose objects the next step reads. */
export interface ItemPathStep {
    name: string;
    each: boolean;
}
/** The steps of a well-formed path, or undefined for a malformed one. */
export declare function parseItemPath(path: string): ItemPathStep[] | undefined;
/** Why a connector's declared item arguments cannot be used: malformed, duplicated, none or more than 16. */
export declare function itemPathProblems(paths: readonly string[] | undefined): string[];
/**
 * The objects that hold a path's last step in a call's arguments: the arguments themselves for a
 * name, the object at `a` for `a.b`, and each object of the array at `a` for `a[].b`. A value of any
 * other shape, and a malformed path, holds nothing. It never reads deeper than the path's own steps.
 */
export declare function itemPathHolders(args: Record<string, unknown>, path: string): Array<Record<string, unknown>>;
/** The present values a path names in a call's arguments; empty when it is missing, empty or malformed. */
export declare function itemPathValues(args: Record<string, unknown>, path: string): unknown[];
/** Whether a tool's input schema offers a path: each step a declared property, read through `items` after `[]`. */
export declare function schemaHasItemPath(inputSchema: Record<string, unknown>, path: string): boolean;
