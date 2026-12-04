/**
 * The text that is SENT: NFKC with the Cf characters removed. Visible characters are kept (a Cyrillic
 * letter stays Cyrillic), so an approval and the vendor call carry exactly what was checked. NFKC maps
 * full-width forms, circled and mathematical letters, ligatures and special spaces to their plain form.
 */
export declare function cleanText(text: string): string;
/**
 * Look-alike characters folded to the ASCII they imitate, applied AFTER NFKC/NFKD (so full-width,
 * mathematical, circled and ligature forms are already plain, and accents are already gone). The target
 * is lowercase for letters. Coverage, by design explicit rather than the full Unicode confusables file:
 *  - Cyrillic and Greek letters that look like Latin ones (capitals and small letters), including the
 *    ones that look like a letter only in italic or small-capital form (к м н т в г);
 *  - Latin small capitals and IPA letters (ᴀ ʙ ᴄ ... ɑ ɡ ı ȷ) and a few barred or stroked letters (ø đ ł ħ ŧ);
 *  - a few Armenian and Cyrillic extension letters (ո օ ս ү ѵ ѡ);
 *  - Cherokee, Lisu and Coptic letters that imitate a Latin letter (the sets above, by code point);
 *  - decimal digits of the Arabic-Indic, Devanagari, Thai and other scripts, to 0-9;
 *  - the slash look-alikes ∕ ⁄ ⧸ ╱ ⟋ ᜵ Ⳇ and the at-sign look-alikes ＠ ﹫ (NFKC already maps both).
 * Not covered: letters that look like digits (O, l), and the open-ended tail of Unicode confusables. Those
 * would need a bot to read them as a command, which no bot does; see the plan's accepted residual risks.
 */
export declare const CONFUSABLE_FOLD: Readonly<Record<string, string>>;
/**
 * The copy that patterns run on: cleaned, then stripped of the other invisible characters and of
 * combining marks (NFKD), folded through CONFUSABLE_FOLD, with every kind of space as a plain space.
 * Line separators are kept (see commentLines). Letter case is kept for ASCII; matchers are case-insensitive.
 * Never send this copy anywhere; send cleanText.
 */
export declare function normalizeForMatching(text: string): string;
/** The lines of a text, on LF, CR, U+2028, U+2029 and U+0085, normalized for matching. */
export declare function commentLines(text: string): string[];
/** Tags whose closing form `</tag>` is markup, not a command. Only these; `</deploy>` and `</merge>` are commands. */
export declare const HTML_TAG_NAMES: readonly string[];
/** Bot and app accounts an @-mention of which is always consequential. */
export declare const KNOWN_BOT_ACCOUNTS: readonly string[];
/**
 * Bots that act on a comment's text. Maintained: new bots are added in releases. Each pattern runs
 * case-insensitively on the normalized copy of ONE line, anywhere in the line, unanchored.
 */
export declare const COMMAND_COMMENT_PATTERNS: ReadonlyArray<{
    name: string;
    pattern: RegExp;
}>;
/** A label whose addition starts a merge, deploy or release in many repositories. Matched against a whole label, case-insensitively. */
export declare const TRIGGER_LABEL_PATTERNS: ReadonlyArray<{
    name: string;
    pattern: RegExp;
}>;
export interface CommentSignalOptions {
    /** The recipe setting: when true, mentions are kept (and every one is consequential). */
    allowMentions: boolean;
    /** Item-path syntax paths whose values are label names (a string, or an array or object of them). */
    labelPaths: readonly string[];
    /** Item-reference and enum-valued arguments named in the tool's schema, which are not text. Their whole subtree is skipped. */
    skipPaths?: readonly string[] | undefined;
    /** Words an org's own automations act on (guardrail, at most 50). Any occurrence anywhere, with or without a slash, makes the write consequential. */
    extraCommandWords?: readonly string[] | undefined;
    /** Org-added trigger label patterns (guardrail `extraTriggerLabels`); `*` matches any run of characters. */
    extraTriggerLabels?: readonly string[] | undefined;
}
export interface CommentSignal {
    consequential: boolean;
    reasons: string[];
}
/**
 * Whether a text or label write is consequential, and why. It is when any string of the arguments, at
 * any depth: holds a slash command; matches a COMMAND_COMMENT_PATTERNS entry on some line; @-mentions a
 * bot or app account (always) or anyone (when allowMentions keeps mentions); holds an extra command word;
 * or, under a label path, matches a trigger label. Arguments nested beyond the walk limit are consequential.
 */
export declare function commentSignal(args: unknown, options: CommentSignalOptions): CommentSignal;
export interface StripMentionsOptions {
    /** Item-reference and enum-valued arguments, left exactly as given. */
    skipPaths?: readonly string[] | undefined;
}
/**
 * The arguments with every @name and @org/team turned into plain text (the `@` removed), by default for
 * every agent write; the recipe setting `allowMentions` keeps them. Every string it returns is the
 * cleaned (NFKC, Cf-removed) text, so what is approved and sent is what was checked. `stripped` lists
 * the mentions removed. The input is not changed. Arguments nested beyond the walk limit are refused.
 */
export declare function stripMentions(args: unknown, options?: StripMentionsOptions): {
    args: unknown;
    stripped: string[];
};
