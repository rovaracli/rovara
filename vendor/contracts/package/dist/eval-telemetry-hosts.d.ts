export interface EvalTelemetryEntry {
    /** What the PR shows (a name from this list only, never the host the code asked for). */
    readonly id: string;
    /** The exact domains: the name itself and every sub-domain of it. */
    readonly domains: readonly string[];
}
export declare const EVAL_TELEMETRY_HOSTS: readonly EvalTelemetryEntry[];
/** The most entries one run's result names. */
export declare const EVAL_TELEMETRY_NAMES_MAX: number;
/** Whether a text is one of the fixed list's entry names (what a result may carry). */
export declare const isEvalTelemetryId: (value: unknown) => value is string;
/** The entry a host belongs to, or undefined. Only the fixed list is read. A host that is an address, has a trailing dot, upper-case letters or anything but plain DNS characters is not an entry. */
export declare function evalTelemetryEntryOf(host: unknown): string | undefined;
/** The fixed answer of the stand-in to a telemetry call (any method, any path): 200 and `OK`. */
export declare const EVAL_TELEMETRY_ANSWER: Readonly<{
    status: 200;
    contentType: "text/plain";
    body: "OK";
}>;
/** The fixed class word the stand-in's header carries for it. */
export declare const EVAL_TELEMETRY_CLASS = "telemetry";
/** The PR words (fixed; the names come from the fixed list). */
export declare const evalTelemetryLine: (ids: readonly string[]) => string | undefined;
