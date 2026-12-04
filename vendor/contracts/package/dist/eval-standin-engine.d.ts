import { type OpenApiFake, type SerializedOpenApiFake } from "./openapi-fake.js";
import type { ServiceMockJsonSchema } from "./service-mocks.js";
/** The classes of an answer. `recorded` is the repository's own (a cassette): not a gap. The other three are made up by the stand-in, weakest last. */
export declare const EVAL_STAND_IN_CLASSES: readonly ["recorded", "generated", "generated_no_contract", "new_connection"];
export type EvalStandInClass = (typeof EVAL_STAND_IN_CLASSES)[number];
/** The classes that make a request a GAP: Rovara had no stored answer and made one up. */
export declare const EVAL_STAND_IN_GAP_CLASSES: readonly EvalStandInClass[];
export declare const isEvalStandInGap: (cls: EvalStandInClass) => boolean;
export declare const EVAL_STAND_IN_LABEL_HEADER = "x-rovara-label";
export declare const EVAL_STAND_IN_LABEL = "madeByRovara";
export declare const EVAL_STAND_IN_CLASS_HEADER = "x-rovara-standin";
export declare const EVAL_STAND_IN_BODY_MAX_BYTES: number;
/** What one round's book holds: past it an answer is still made (the same way, so still identical on both sides) but not stored, and the counts say "saturated". */
export declare const EVAL_STAND_IN_BOOK_MAX_ENTRIES = 4096;
export declare const EVAL_STAND_IN_BOOK_MAX_BYTES: number;
/** What a round's repository recordings may weigh in all (they travel in the set file). */
export declare const EVAL_STAND_IN_RECORDED_MAX_BYTES: number;
export declare const EVAL_STAND_IN_MAX_HOSTS = 32;
export declare const EVAL_STAND_IN_MAX_RECORDED = 2000;
export declare const EVAL_STAND_IN_MAX_TYPE_ROUTES = 256;
export declare const EVAL_STAND_IN_MAX_READ_FIELDS = 128;
export declare const EVAL_STAND_IN_COUNT_MAX = 1000000;
export declare const isEvalStandInHostName: (host: string) => boolean;
/**
 * A name the stand-in may STAND IN FOR (it goes in the box's host table): a plain name with at least one dot, and never `localhost` or a name under it, which would take the box's own loopback away from it. An outside vendor
 * has a dotted name; a one-word name is an internal service (the sealed DNS's job, lane E12), not an outside host.
 */
export declare const isEvalStandInPlanHost: (host: string) => boolean;
/** What the stand-in reads of a request. `query` is the raw query string without `?`; `body` is the text (a body past the limit is hashed as its first bytes by the caller). */
export interface EvalStandInRequest {
    readonly method: string;
    readonly host: string | null;
    readonly path: string;
    readonly query: string;
    readonly contentType: string;
    readonly body: string;
}
/** The query as sorted `name=value` pairs: the order a client builds it in never makes a different question. */
export declare function sortedQueryPairs(query: string): string[];
/** The key of a request: a hash that is the same on both sides of a comparison and on every re-ask. It holds no side, no time and no run id. */
export declare function evalStandInRequestKey(request: EvalStandInRequest): string;
/** The looser key a repository cassette matches by: method, host, path and sorted query (a recording rarely keeps the body a test sent). */
export declare function evalStandInRecordedKey(input: {
    method: string;
    host: string;
    path: string;
    query: string;
}): string;
export interface EvalStandInStoredAnswer {
    readonly status: number;
    readonly contentType: string;
    readonly body: string;
    readonly cls: EvalStandInClass;
}
export interface EvalStandInCounts {
    /** Answers the repository's own cassettes gave (not a gap). */
    readonly recorded: number;
    /** Distinct answers made up this round: the contract knew the operation / only the caller's fields or nothing did / the host was never named. */
    readonly generated: number;
    readonly generatedNoContract: number;
    readonly newConnections: number;
    /** Every call answered, repeats included. */
    readonly served: number;
    /** Calls answered with a made-up answer, repeats included: what a run "hit" of gaps. */
    readonly gapCalls: number;
    /** True when the book was full or a count reached its limit: every number is then a lower bound. */
    readonly saturated: boolean;
}
export declare const EMPTY_EVAL_STAND_IN_COUNTS: EvalStandInCounts;
/** One entry of the book as it travels: the key, the answer and where it came from. */
export interface EvalStandInBookEntry extends EvalStandInStoredAnswer {
    readonly key: string;
}
/**
 * The round's one answer book. Both sides of a comparison, and every re-ask, ask THIS book (the worker keeps it between the sandbox runs and gives each helper its entries), and the first answer for a key is the only
 * answer for that key: a second `resolve` of the same key never calls `make` and returns the same bytes. Counts are exact up to EVAL_STAND_IN_COUNT_MAX.
 */
export declare class EvalAnswerBook {
    private readonly entries;
    private readonly recordedIndex;
    private bytes;
    private recordedBytes;
    private servedCalls;
    private gapCallCount;
    private saturated;
    private readonly distinct;
    /** A repository cassette's answer, matched by method, host, path and query. Kept out of the count until a request uses it. First one wins. Refused (false) past the bounds. */
    preloadRecorded(input: {
        method: string;
        host: string;
        path: string;
        query: string;
        status: number;
        contentType: string;
        body: string;
    }): boolean;
    /** The recorded entries, for the set file the helper reads (the worker's own book is what holds them). */
    recordedEntries(): readonly (EvalStandInBookEntry)[];
    /** An entry stored earlier in the round (by a previous helper). Never replaces one. */
    restore(entry: EvalStandInBookEntry): boolean;
    private store;
    /**
     * The answer for a request: the stored one, else a recorded one, else the one `make` builds (stored and counted as a gap). `make` is called at most once per key. A key the book could not store (it is full) is answered by
     * `make` again each time; `make` is a pure function of the request, so the bytes are the same.
     */
    resolve(key: string, recordedKey: string | undefined, make: () => EvalStandInStoredAnswer): EvalStandInStoredAnswer;
    /** How many answers are stored. */
    size(): number;
    /** What is stored, in a stable order, for the worker to keep between runs. Recorded cassette answers that were never asked are not included. */
    snapshot(): readonly EvalStandInBookEntry[];
    counts(): EvalStandInCounts;
    /** A digest of what the book stores (keys and answers): a change in the stand-in set is a new version (the base cache keys on it; lane E4). */
    digest(): string;
    /** Calls answered with a made-up answer since the book was made. A run's own gap calls are the difference of two readings. */
    gapCalls(): number;
}
/** An answer type of an SDK or a contract: the operation (method and path template) and the schema of its answer. */
export interface EvalStandInTypeRoute {
    readonly method: string;
    readonly template: string;
    readonly schema: ServiceMockJsonSchema;
}
/** What the contract finder found for one host. Any mix; the first shape that can answer a request wins, in this order of strength: the OpenAPI description, the SDK types, the fields the caller reads. */
export interface EvalStandInHostPlan {
    readonly host: string;
    readonly openapi?: OpenApiFake | undefined;
    readonly types?: readonly EvalStandInTypeRoute[] | undefined;
    /** Field paths the caller reads in the answer: `data.user.display_name`, `items[].id`. The weakest shape. */
    readonly reads?: readonly string[] | undefined;
    /** L4-EINT (E7 into E6): the stand-in writer's sample answers for an operation. A request that matches picks one of them by hashing its key (same request, same answer, on both sides). Strongest, so first. */
    readonly pools?: readonly EvalStandInPoolRoute[] | undefined;
}
/** One operation's pool of written answers (each a JSON object). */
export interface EvalStandInPoolRoute {
    readonly method: string;
    readonly template: string;
    readonly answers: readonly Record<string, unknown>[];
}
export type EvalStandInPlan = readonly EvalStandInHostPlan[];
/** The storable form of one host's plan. */
export interface SerializedEvalStandInHostPlan {
    host: string;
    openapi?: SerializedOpenApiFake;
    types?: {
        method: string;
        template: string;
        schema: ServiceMockJsonSchema;
    }[];
    reads?: string[];
    pools?: {
        method: string;
        template: string;
        answers: Record<string, unknown>[];
    }[];
}
export declare function serializeEvalStandInPlan(plan: EvalStandInPlan): SerializedEvalStandInHostPlan[] | undefined;
/** The plan of a serialized form, or undefined: checked again (it came from a file). A bad entry refuses the whole plan. */
export declare function reviveEvalStandInPlan(value: unknown): EvalStandInPlan | undefined;
/**
 * The made-up answer for a request that has none: from the contract when the host's plan can answer the operation (class `generated`), else from the fields the caller reads or the weakest minimal answer built from the request
 * (`generated_no_contract`), and for a host the plan never named the minimal answer (`new_connection`). A pure function of the key, the plan and the request: the same on both sides. Never "cannot answer".
 */
export declare function generateEvalStandInAnswer(plan: EvalStandInPlan, request: EvalStandInRequest, key: string): EvalStandInStoredAnswer;
/** One call: the book's answer for a request (made and stored when it has none). The status of a HEAD answer keeps its headers; the caller drops the body. */
export declare function answerEvalStandInRequest(book: EvalAnswerBook, plan: EvalStandInPlan, request: EvalStandInRequest): EvalStandInStoredAnswer;
/**
 * Which questions are "not compared". `runs` are the sandbox runs of the round in order (each: the side, its questions, and whether the run hit any gap). A question is gap-affected when the LATEST run that asked it on
 * a side hit a gap: a later run of fewer questions (the re-ask) clears a question the big first run could not tell apart. A gap-affected question is dropped from BOTH sides only when it failed somewhere (the caller says
 * which questions failed in any sample): a gap in Rovara's stand-in is never the customer's regression, and a gap that did not change an outcome costs nothing. Pure.
 */
export declare function evalStandInNotCompared(runs: readonly {
    readonly side: "old" | "new";
    readonly ids: readonly string[];
    readonly hitGap: boolean;
}[], failed: ReadonlySet<string>): Set<string>;
/**
 * DEC 254zzz71: whether MOST of the failing questions were dropped as "not compared". `dropped` failing questions were dropped (counted once, whenever); `stillFailing` still fail. More than half dropped means what is left is
 * not a comparison of the failures that matter: the eval reads "Not run: outside calls were made up". Exactly half is not a majority. Pure.
 */
export declare const evalStandInMostDropped: (dropped: number, stillFailing: number) => boolean;
export declare const EVAL_STAND_IN_LIMITS: {
    readonly hosts: 32;
    readonly recorded: 2000;
    readonly book: 4096;
    readonly operations: 256;
};
