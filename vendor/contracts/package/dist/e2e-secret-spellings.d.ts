/**
 * Every spelling of a secret that a prompt, a JSON encoder, a URL builder or an encoded field could carry it in, for the e2e model proxy's credential scan and the executor's own scan
 * (one builder for both, MIDSTEP-2): raw, JSON-escaped, percent-encoded
 * (single, double, and lower-case hex digits), base64 and base64url (padded and not, and the pieces that stay the same wherever the value sits inside longer base64 text), and hex (both cases).
 * The caller has already refused a value too short to scan for safely, so every form here is long enough to be specific.
 */
export interface E2ESecretSpellingsResult {
    forms: string[];
    /** The spellings that could not be built for this value (the percent-encoded ones, for a value with a lone surrogate). The raw, JSON-escaped, base64 and hex forms are always built. */
    skipped: Array<"percent-encoded">;
}
export declare function e2eSecretSpellingsDetailed(value: string): E2ESecretSpellingsResult;
export declare function e2eSecretSpellings(value: string): string[];
