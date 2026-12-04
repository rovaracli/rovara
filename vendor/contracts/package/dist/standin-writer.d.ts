import { z } from "zod";
/** The writer's name, kept on every set it writes. */
export declare const STANDIN_WRITER_VERSION: "rovara-standin-writer/1";
export declare const STANDIN_SET_SCHEMA_VERSION: 1;
export declare const STANDIN_LIMITS: {
    readonly tables: 20;
    readonly columnsPerTable: 30;
    readonly rowsPerTable: 50;
    readonly enumValues: 20;
    readonly operations: 20;
    readonly fieldsPerOperation: 60;
    readonly answersPerOperation: 20;
    /** Characters of one text cell (a column may ask for fewer). */
    readonly cellChars: 400;
    /** Bytes of one answer's JSON. */
    readonly answerBytes: 4096;
    /** Bytes of ALL the writer wrote (cells and answers, canonical JSON): the size of a stored set. */
    readonly setBytes: number;
    /** Bytes of the request the model reads (the shapes, as JSON). */
    readonly inputBytes: number;
    /** The most the model may write in one reply, in tokens: the output cap its session is opened with. */
    readonly outputTokens: 10000;
};
/** The words the writer is told, in bytes (a fixed text): part of the input side of the ceiling. */
export declare const STANDIN_PROMPT_FIXED_BYTES = 3072;
export declare const STANDIN_COLUMN_KINDS: readonly ["text", "integer", "number", "boolean", "timestamp"];
export type StandInColumnKind = (typeof STANDIN_COLUMN_KINDS)[number];
export declare const STANDIN_FIELD_KINDS: readonly ["string", "number", "integer", "boolean"];
/** What the writer is asked for. Shapes only: nothing here is a row, a task, a change or a secret. */
export declare const StandInWriterInputSchema: z.ZodObject<{
    tables: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        columns: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<{
                number: "number";
                boolean: "boolean";
                text: "text";
                integer: "integer";
                timestamp: "timestamp";
            }>;
            key: z.ZodBoolean;
            writable: z.ZodBoolean;
            maxChars: z.ZodOptional<z.ZodNumber>;
            oneOf: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        rows: z.ZodNumber;
    }, z.core.$strict>>;
    operations: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        host: z.ZodString;
        method: z.ZodEnum<{
            GET: "GET";
            POST: "POST";
            PUT: "PUT";
            PATCH: "PATCH";
            DELETE: "DELETE";
        }>;
        path: z.ZodString;
        fields: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            kind: z.ZodEnum<{
                string: "string";
                number: "number";
                boolean: "boolean";
                integer: "integer";
            }>;
            required: z.ZodBoolean;
        }, z.core.$strict>>;
        answers: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type StandInWriterInput = z.infer<typeof StandInWriterInputSchema>;
/** The part of an answer shape the writer needs (a structural subset of the contract finder's `AnswerShape`, so no import cycle and no provenance). */
export type StandInShape = {
    type: "object";
    fields: ReadonlyArray<{
        name: string;
        required: boolean;
        shape: StandInShape;
    }>;
} | {
    type: "array";
    items: StandInShape;
} | {
    type: "number" | "integer" | "string" | "boolean" | "null";
};
/**
 * The leaf fields of an answer shape, in a fixed order, as the writer's `fields`. A name that is not a plain path part, a shape nested deeper than 8 levels, or more than the field limit, gives `undefined`: the operation is
 * left out (never half described). A `null` leaf is skipped (nothing to write).
 */
export declare function standInFieldsOf(shape: StandInShape): StandInWriterInput["operations"][number]["fields"] | undefined;
/** One table as the schema reading (E3) describes it: names and kinds, never a value. */
export interface StandInTableSeam {
    name: string;
    columns: ReadonlyArray<{
        name: string;
        kind: StandInColumnKind;
        key: boolean;
        maxChars?: number | undefined;
        oneOf?: readonly string[] | undefined;
    }>;
    /** The rows the generator makes for this table. */
    rows: number;
}
/** One outside operation as the contract finder (E6) describes it. */
export interface StandInOperationSeam {
    id: string;
    host: string;
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    path: string;
    shape: StandInShape;
    answers?: number | undefined;
}
/** How many examples of one outside operation the writer is asked for when the seam names none. */
export declare const STANDIN_DEFAULT_ANSWERS = 10;
/**
 * The writer's request from what the two readers found, and what was left out. Tables are taken in name order and a table is whole or left out (more columns than the limit, nothing to write, a name the request refuses):
 * the generator fills what the writer does not, so a table left out is never half described. The rows asked for are the table's own count, at most the row limit. A key column is never writable. Operations whose shape
 * cannot be read as plain fields are left out the same way. Undefined when nothing is left to write. Pure.
 */
export declare function buildStandInRequest(tables: readonly StandInTableSeam[], operations: readonly StandInOperationSeam[]): {
    input: StandInWriterInput;
    leftOut: string[];
} | undefined;
export type StandInCell = string | number | boolean;
/** What the writer wrote, in the shape of the request. Rows are in order: row 0 of a table is the example E3's generator puts in its row 0. */
export interface StandInWriterSet {
    schemaVersion: typeof STANDIN_SET_SCHEMA_VERSION;
    writer: typeof STANDIN_WRITER_VERSION;
    /** The SHA-256 of the request (its canonical JSON) this set was written for, so a set is never used for another shape without notice. */
    requestDigest: string;
    tables: Record<string, Array<Record<string, StandInCell>>>;
    /** Per operation id, the answers (each a JSON value); a request picks one by hashing its key. */
    answers: Record<string, unknown[]>;
}
export declare const standInRequestDigest: (input: StandInWriterInput) => string;
/** The digest a stored set is pinned by: the canonical JSON of the set under a fixed domain. E4 puts this in the stand-in version. */
export declare function standInSetDigest(set: StandInWriterSet): string;
/**
 * The part the eval's stand-in version holds for the writer (E4): the set's digest, or the word `none` when there is no set. Added to the version's other parts (images, seeds, generator version, answer sets), so a new
 * set, or the loss of the old one, is a new version and the baseline is measured again inside the cap.
 */
export declare const standInVersionPart: (set: StandInWriterSet | undefined) => string;
export declare const STANDIN_REFUSALS: readonly ["unreadable", "too_large", "not_requested", "wrong_type", "too_many", "nothing_written", "not_for_this_request"];
export type StandInRefusal = (typeof STANDIN_REFUSALS)[number];
export type StandInParse = {
    ok: true;
    set: StandInWriterSet;
} | {
    ok: false;
    reason: StandInRefusal;
};
/** The model's reply as a JSON value: one object, optionally in one code fence; anything else is unreadable. */
export declare function standInJsonOf(text: string): unknown;
/**
 * Reads the model's reply against the request it was written for. Whole or refused, with one fixed word and never the model's text:
 *   unreadable: not one JSON object; too_large: over the bytes cap; not_requested: a table, column, operation or key the request did not name (or a key column); wrong_type: a value that is not of its column's or field's kind;
 *   too_many: more rows or answers than asked; nothing_written: no table and no answer at all.
 */
export declare function parseStandInWriterOutput(text: string, rawInput: unknown): StandInParse;
/** The stored form, read back: strict, bounded and with the writer's own name; used by the broker before it stores a set the worker sent and before it hands one out. */
export declare const StandInWriterSetSchema: z.ZodType<StandInWriterSet>;
/**
 * Which of `count` stored examples a request gets: a hash of its key (the username asked for, the id), so one request gets one example, the same on both sides and in every run. `count` below 1 is 0.
 */
export declare function pickStandInIndex(key: string, count: number): number;
export interface StandInModelPrice {
    inputPerMTok: number;
    outputPerMTok: number;
}
/** The tokens of the request the model reads: the fixed words plus the shapes. */
export declare const standInPromptTokens: (inputBytes: number) => number;
/**
 * The MOST one writer run can cost at a model's prices, in whole cents (rounded up): the longest request it may read plus the output cap, input priced as a cache write. It does not depend on the project, so it can be shown
 * on the setup card before any file is read, and the run reserves it from its cap: a writer whose ceiling does not fit in what is left of the cap is not started.
 */
export declare function standInWriterCeilingCents(price: StandInModelPrice): number;
/** The price the card uses when it does not know which model the run will use: the dearest of the models Rovara recommends on each provider (what an install uses unless an administrator chose another), else a mid-priced one. */
export declare function standInReferencePrice(): StandInModelPrice;
/** What this request is expected to cost (rounded up), for the run's own record; never more than the ceiling. */
export declare function standInWriterEstimateCents(input: StandInWriterInput, price: StandInModelPrice): number;
/** "$4" for 400 cents, "$0.57" for 57 (the setup cap's own format). */
export declare const standInDollars: (cents: number) => string;
/** The words that say what the writer does and costs, fixed (no input is echoed). */
export declare const STANDIN_WRITER_WORDS: {
    /** On the setup card, before the run: the cost shown first, inside the cap. */
    readonly card: (cents: number, capCents: number, exact?: boolean) => string;
    /** On the card when no AI is connected. */
    readonly noAi: "Rovara writes sample data for your tests with your own AI, and none is connected for this project. Connect your AI first; Rovara never pays for it. Nothing was written and nothing was spent.";
    readonly noRoom: "Rovara did not write sample data: this run's spending limit has no room left for it. Nothing more was spent.";
    /** On the card before the run: the limit is too low for the writer, so it will not run. */
    readonly cardNoRoom: "This run's spending limit is too low for Rovara to also write sample data for your tests, so it will not. Raise the limit to include it.";
    readonly nothingToWrite: "Rovara did not write sample data: it found no table or outside service to write it for.";
    readonly unusable: "Rovara did not use the sample data the AI wrote: it did not fit the tables and answers Rovara asked for. Nothing was stored.";
    readonly failed: "Rovara could not write sample data this time. Nothing was stored.";
    readonly written: "Rovara wrote sample data for your tests with your AI, and saved it for this project.";
};
export declare const STANDIN_SKIP_REASONS: readonly ["no_ai", "no_room", "nothing_to_write", "unusable", "failed"];
export type StandInSkipReason = (typeof STANDIN_SKIP_REASONS)[number];
export declare const STANDIN_SKIP_WORDS: Readonly<Record<StandInSkipReason, string>>;
/** What the setup card reads before the run (additive on the setup view; an older reader ignores it). */
export declare const StandInWriterCardSchema: z.ZodObject<{
    ceilingCents: z.ZodOptional<z.ZodNumber>;
    connected: z.ZodBoolean;
    words: z.ZodString;
}, z.core.$strict>;
export type StandInWriterCard = z.infer<typeof StandInWriterCardSchema>;
/**
 * The card's part, from what the broker knows: whether an AI is connected, the run's cap and the model's price when it is known. With the price it says "up to" (the ceiling is a true maximum for that model); without it, "about", at the
 * price of the model Rovara recommends. Either way the run itself holds the line: the writer starts only when ITS ceiling at the real model's price fits in what is left of the cap, and says so in words when it does not.
 */
export declare function standInWriterCard(input: {
    connected: boolean;
    capCents: number;
    price?: StandInModelPrice | undefined;
}): StandInWriterCard;
