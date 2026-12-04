import type { SseLineEnding } from "./model-family-common.js";
export declare const NAMED_SSE_PARSE_MAX_CHARS: number;
export interface NamedSseEvent {
    /** The event name (no newline). */
    readonly event: string;
    /** The payload: JSON text, which never holds a raw newline. */
    readonly data: string;
}
/** One SSE body: `event: <name>`, `data: <payload>`, then a blank line, for each event. The name and the payload must not hold a newline (JSON text and the fixed event names never do). */
export declare function sseNamedBody(events: readonly NamedSseEvent[], lineEnding: SseLineEnding): string;
export type ParsedNamedSse = {
    ok: true;
    events: NamedSseEvent[];
    complete: boolean;
} | {
    ok: false;
    reason: "too_large";
};
/**
 * The events of a named-SSE text the way a client reads it: events end at a blank line (`\n\n`, `\r\r` or `\r\n\r\n`); `event:` sets the name, `data:` lines are joined with a newline. `complete` is false when the text
 * does not end at a blank line (a cut-off stream). Used by the tests and the helper's own checks; bounded.
 */
export declare function parseNamedSseText(text: string): ParsedNamedSse;
