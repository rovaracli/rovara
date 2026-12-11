import { z } from "zod";
export declare const BROWSER_TRACE_LIMITS: Readonly<{
    consoleLines: 8;
    requests: 8;
    text: 160;
    path: 120;
    count: 1000000;
}>;
export declare const BROWSER_TRACE_LEVELS: readonly ["error", "warning"];
export type BrowserTraceLevel = (typeof BROWSER_TRACE_LEVELS)[number];
/** The unit of the failed request count a browser-evidence page carries in the check's `measures` (base: before, head: after), beside the console error count. */
export declare const BROWSER_EVIDENCE_FAILED_REQUESTS_UNIT = "failed requests";
export type BrowserTraceConsole = {
    level: BrowserTraceLevel;
    text: string;
    count: number;
};
/** `status` 0 is a request that failed without an answer (the connection dropped, the host refused). */
export type BrowserTraceRequest = {
    method: string;
    path: string;
    status: number;
    count: number;
};
export type BrowserTrace = {
    consoleLines: BrowserTraceConsole[];
    requests: BrowserTraceRequest[];
    /** Every console error the page printed, listed or not (the page's own origin; an uncaught page error counts as one). */
    consoleErrors: number;
    consoleWarnings: number;
    /** Every response of 400 or more and every failed request of the app's origin, listed or not. */
    failedRequests: number;
    /** More distinct entries happened than the lists hold. */
    truncated: boolean;
};
/** Console text made fit to keep: one line, no control or format character, no query string or fragment in an address, redacted, cut. Never throws. */
export declare function safeTraceText(text: unknown, max?: number): string;
/** The path of an address on the app's origin, without its query or fragment; id-like pieces (long digits, uuids, long hex or token-like names) become `:id`. A value that is no address reads as "/". */
export declare function safeTracePath(address: unknown): string;
/** A request with a status the trace keeps: 400 and above, or 0 for a request that failed with no answer. */
export declare const isFailedStatus: (status: number) => boolean;
/** The trace as the wire, the store and the pack carry it. Strict about shape and bounds; the text and the path are made safe again on every read (a producer that forgot cannot put a query string in the pack). */
export declare const BrowserTraceSchema: z.ZodType<BrowserTrace, unknown>;
/** The before and after traces of one page. */
export type BrowserTracePair = {
    before: BrowserTrace;
    after: BrowserTrace;
};
export declare const BrowserTracePairSchema: z.ZodType<BrowserTracePair, unknown>;
export declare const EMPTY_BROWSER_TRACE: BrowserTrace;
/** What one page visit collects: the driver feeds it the page's events and reads the trace once, after the load and before the page is frozen. */
export type BrowserTraceRecorder = {
    /** A console message of the app's own origin (or an uncaught page error, with `level` "error"). Other levels are ignored. */
    consoleMessage(level: string, text: unknown): void;
    /** A response or a failed request of the app's origin. `status` 0: no answer. A status below 400 is ignored. */
    request(method: string, address: string, status: number): void;
    /** Stops recording: what the page does while it is frozen and cut off is not the change's. Later calls are ignored. */
    stop(): void;
    trace(): BrowserTrace;
};
export declare function createBrowserTraceRecorder(): BrowserTraceRecorder;
/** What the after visit shows that the before visit did not: the console lines and the failed requests that are new, and how many times. A line or request in both is not new. */
export type BrowserTraceFindings = {
    newConsole: BrowserTraceConsole[];
    newRequests: BrowserTraceRequest[];
    newConsoleErrors: number;
    newFailedRequests: number;
};
export declare function browserTraceFindings(before: BrowserTrace, after: BrowserTrace): BrowserTraceFindings;
/** The new findings of a page in words and numbers only (never the page's own text): "1 new console error, 2 new failed requests", or undefined when there is nothing new. */
export declare function browserTraceWords(findings: Pick<BrowserTraceFindings, "newConsoleErrors" | "newFailedRequests">): string | undefined;
/** `{ trace }` when there is one, else nothing: for spreading into an object that carries a trace only when the page has one. */
export declare function traceField<T>(trace: T | undefined): {
    trace?: T;
};
/** `{ traces }` when the list is not empty, else nothing. */
export declare function tracesField<T>(traces: readonly T[]): {
    traces?: T[];
};
/** The pair a v2 pack holds for one page (`traces[].id` is the route), read through the strict schema; a pair that does not read is left out, never a reason to drop the page. */
export declare function readHeldTrace(traces: ReadonlyArray<{
    id: string;
    before?: unknown;
    after?: unknown;
}> | undefined, id: string): BrowserTracePair | undefined;
/** The console error counts of a page's trace (the pack stores the trace, so the counts come back from it); a page with no trace has none. */
export declare const traceErrorCounts: (trace: BrowserTracePair | undefined) => {
    before: number;
    after: number;
};
export type BrowserTracePanelRow = {
    route: string;
    before: BrowserTrace;
    after: BrowserTrace;
    words?: string;
};
/** The panel's rows: each page that has a trace, with the new findings in words. */
export declare function tracePanelRows(routes: ReadonlyArray<{
    route: string;
    trace?: BrowserTracePair | undefined;
}>): BrowserTracePanelRow[];
