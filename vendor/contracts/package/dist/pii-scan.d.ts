export declare const PII_KINDS: readonly ["email", "phone", "card_number", "national_id", "bank_account", "ip_address", "aws_account", "person_name", "secret"];
export type PiiKind = (typeof PII_KINDS)[number];
/** A span a scanner takes for personal data: the offsets are UTF-16 offsets into the scanned text. The matched text itself is never part of a finding. */
export interface PiiFinding {
    kind: PiiKind;
    start: number;
    end: number;
}
/** A scanner. `id` is a fixed word that names it in a report (`builtin-1`, `presidio`). */
export interface PiiScanner {
    readonly id: string;
    scan(text: string): PiiFinding[] | Promise<PiiFinding[]>;
}
/** The most text one scan reads; a longer text is refused (it throws) rather than half read. */
export declare const PII_SCAN_MAX_CHARS: number;
export declare class PiiScanInputTooLarge extends RangeError {
    constructor();
}
/** The fixed words a finding is reported and redacted with. */
export declare const PII_KIND_WORDS: Record<PiiKind, string>;
/** What replaces a redacted span. No quote, backslash or control character, so it is safe inside a JSON string. */
export declare const piiPlaceholder: (kind: PiiKind) => string;
/** The Luhn check over a digit string of 13 to 19 digits. */
export declare function luhnValid(digits: string): boolean;
/** The ISO 7064 mod-97 check of an IBAN (spaces allowed). */
export declare function ibanValid(iban: string): boolean;
/** The built-in scanner (see the top of this file for what it covers and what it does not). */
export declare const builtinPiiScanner: PiiScanner;
/** Findings in order, overlapping or touching spans joined into one (the kind of the one that starts first; a secret wins a tie). Pure. */
export declare function mergeFindings(findings: readonly PiiFinding[]): PiiFinding[];
/** Several scanners as one: each runs on the text and the spans are joined. A scanner that throws makes the whole scan throw (a scan that could not finish is never a clean one). */
export declare function combinePiiScanners(scanners: readonly PiiScanner[]): PiiScanner;
/** The text with each finding's span replaced by its kind's placeholder. Findings are merged first, so spans never overlap. */
export declare function redactPii(text: string, findings: readonly PiiFinding[]): string;
/** The distinct kinds of a list of findings, in the order of `PII_KINDS`. */
export declare const piiKindsOf: (findings: readonly PiiFinding[]) => PiiKind[];
/** The text as a reader sees it: compatibility forms folded (full-width digits become digits) and invisible characters removed. Offsets in it do not match the original, so what only it finds cannot be redacted by span. */
export declare const normaliseForScan: (text: string) => string;
export interface DeepScan {
    /** Every kind found in the text as written, in the text as a reader sees it, and (for JSON) in each decoded string, the decoded document and all its strings together. */
    kinds: PiiKind[];
    /**
     * The text with what could be found replaced by placeholders, or undefined when nothing can be redacted. Spans are applied where they can be mapped: in the text itself, or, for JSON, in each decoded string (so an
     * escaped `\u0040` is redacted as the `@` it is). A finding that cannot be mapped (one only the normalised text shows, one across two values) stays: scan the result again, and refuse when a kind is still there.
     */
    redacted(): string;
}
/**
 * Scans a text the way a person reading it would: as written; as a reader sees it (NFKC, no invisible characters); and, when it is JSON, decoded: every string value, the keys, the document written without escapes (where a
 * `customer_name` key sits beside its value), and all the strings together (an email split across two values). A text that cannot be read as JSON or is too deep or too large is scanned as written and as seen only.
 * Never returns the text found.
 */
export declare function deepScan(scanner: PiiScanner, text: string): Promise<DeepScan>;
