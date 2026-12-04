import type { ModelEgressFamily } from "./schemes.js";
/** The response headers that go back to the client. A retry hint is kept (the client's own retry logic reads it); account, organisation, rate-limit-quota and cookie headers are not. */
export declare const MODEL_EGRESS_RESPONSE_HEADERS: readonly ["content-type", "cache-control", "retry-after", "retry-after-ms", "x-should-retry", "x-request-id", "request-id"];
/**
 * The allow-listed response headers, lower-cased, each once; a value with a control character or non-ASCII is dropped. Anything named `x-rovara-*` is dropped: only our own answers carry it, and they add it AFTER this.
 * With `key` (the adapter's own credential for the call), a header whose value holds any spelling of the key (the body's needles: raw, JSON-escaped, percent-encoded, base64, hex, and the key's first and last four characters,
 * compared without regard to case) is dropped too: an allow-listed name is no promise about what a provider puts in the value (`x-request-id: echo-<key>`). A key too short to scan for throws, as `keyEchoNeedles` does.
 */
export declare function sanitizeResponseHeaders(headers: ReadonlyArray<readonly [string, string]>, options?: {
    readonly key?: string;
}): Array<[string, string]>;
/** Keys shorter than this cannot be scanned for safely: a four-character piece of a shorter key is most of the key, and the same text would match innocent bodies. The adapter refuses to use one. */
export declare const MODEL_EGRESS_MIN_KEY_CHARS = 12;
/** Every string a body must not contain: the key's spellings, and its first and last four characters. */
export declare function keyEchoNeedles(key: string): string[];
export declare const WITHHELD_SCRUB_SENTENCE = "The provider's answer was withheld because it could not be checked for the product key.";
export declare const WITHHELD_ECHO_SENTENCE = "The provider's answer was withheld because it appeared to contain the product key.";
/** A provider's 3xx is never followed (a redirect is where a host sends a call somewhere nobody checked): the adapter answers `ssrf` instead, and the `location` header is not on the response allow list. */
export declare const isRedirectStatus: (status: number) => boolean;
export type ScrubReason = "auth_status" | "key_echo" | "unscannable";
/** A fixed replacement body in the family's own error shape. */
export declare function withheldBody(family: ModelEgressFamily, status: number, reason: ScrubReason): Uint8Array;
export interface ScrubbedBody {
    readonly body: Uint8Array;
    readonly replaced: boolean;
    readonly reason?: ScrubReason;
}
/** Whether a response's `content-encoding` header says the body is not plain text. */
export declare function isCompressed(headers: ReadonlyArray<readonly [string, string]>): boolean;
/**
 * One whole body, scrubbed. 401 and 403: always replaced. A compressed body: replaced. Otherwise replaced only when it holds any of the key's needles. Never throws for a body; throws RangeError for a key too short to scan for.
 */
export declare function scrubResponseBody(args: {
    readonly family: ModelEgressFamily;
    readonly status: number;
    readonly headers: ReadonlyArray<readonly [string, string]>;
    readonly body: Uint8Array;
    readonly key: string;
}): ScrubbedBody;
export interface KeyEchoScanner {
    /** Feed one chunk. `safe` is what may go to the client now (the last characters that could begin a needle are held back until the next chunk); `hit` is true once any needle was seen, and nothing more is ever released. */
    push(chunk: Uint8Array): {
        safe: Uint8Array;
        hit: boolean;
    };
    /** The end of the stream: releases what was held back, unless a needle was seen. */
    finish(): {
        safe: Uint8Array;
        hit: boolean;
    };
}
/** A scanner for a streamed body: a key that straddles two chunks is still found, at the cost of holding back the longest needle's length minus one. */
export declare function createKeyEchoScanner(key: string): KeyEchoScanner;
/** The header an own answer carries to say why: kept here so every builder spells it once. */
export declare const ownRefusalHeader: (word: string) => [string, string];
