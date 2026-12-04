import { z } from "zod";
/** A CHECKS run that asks for the eval is sent the project's prompt locations (`evalPromptLocations`) only to a worker whose /ping lists this; the dispatcher drops the field for an older worker (the eval then runs as before: the AI-related walk still decides which calls count as changed). */
export declare const EVAL_PROMPT_LOCATIONS_FEATURE: "task.evalPromptLocations.v1";
/** At most this many locations in one project's setup. */
export declare const PROMPT_LOCATIONS_MAX = 40;
export declare const PROMPT_LOCATION_KINDS: readonly ["file", "function", "variable", "decorator", "yaml_key"];
export type PromptLocationKind = (typeof PROMPT_LOCATION_KINDS)[number];
/** An identifier, or a dotted path of them (`Agent.system_prompt`, `agents.support.system_prompt`). */
export declare const PROMPT_SYMBOL_PATTERN: RegExp;
export declare const PromptLocationSchema: z.ZodObject<{
    repo: z.ZodString;
    path: z.ZodString;
    kind: z.ZodEnum<{
        function: "function";
        file: "file";
        variable: "variable";
        decorator: "decorator";
        yaml_key: "yaml_key";
    }>;
    symbol: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PromptLocation = z.infer<typeof PromptLocationSchema>;
export declare const promptLocationKey: (location: PromptLocation) => string;
/** The stored setting: unique locations, at most `PROMPT_LOCATIONS_MAX`. */
export declare const PromptLocationsSchema: z.ZodArray<z.ZodObject<{
    repo: z.ZodString;
    path: z.ZodString;
    kind: z.ZodEnum<{
        function: "function";
        file: "file";
        variable: "variable";
        decorator: "decorator";
        yaml_key: "yaml_key";
    }>;
    symbol: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>;
/** A stored or sent value read at run time. Anything that does not check is NO location (never a partial list). */
export declare function promptLocationsOf(raw: unknown): PromptLocation[];
/** The locations a changed file may be in. A change that names no repository (`repo` undefined) matches by path alone: more hints, never fewer. */
export declare function promptLocationsInFile(locations: readonly PromptLocation[], file: {
    repo?: string | undefined;
    path: string;
}): PromptLocation[];
type Region = string | undefined;
/** The text of the location's region in `text`, whole, or undefined when it cannot be found, the read ran out of its work bound, or this module does not read the language. Never throws. */
export declare function promptRegionOf(text: string, location: PromptLocation): Region;
/**
 * Whether a change to `path` touches the location. A different file, never. The same file: yes, unless BOTH sides' regions were found whole and are identical (region level). A file that is added or removed, a side
 * that is missing, a region that is not found on either side, or a language not read here is a touch (file level). Never throws; anything unreadable is a touch.
 */
export declare function promptLocationTouched(location: PromptLocation, change: {
    repo?: string | undefined;
    path: string;
    before?: string | undefined;
    after?: string | undefined;
}): boolean;
export {};
