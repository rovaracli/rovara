import { PUBLIC_SUFFIX_LIST_COMMIT, getPublicSuffixRules } from "./public-suffix-rules.js";
export { PUBLIC_SUFFIX_LIST_COMMIT, getPublicSuffixRules };
export interface PublicSuffixMatcher {
    /** True when the name is itself a public suffix (`com`, `co.uk`, `github.io`). A name with an empty label or a character no name has is not one. */
    isPublicSuffix: (domain: string) => boolean;
    /** The public suffix plus one label (`acme.co.uk` for `www.acme.co.uk`); undefined for a public suffix and for an invalid name. */
    registrableDomain: (domain: string) => string | undefined;
}
/**
 * The list's algorithm over a set of rules (`a.b`, `*.a.b` and `!a.b`): an exception rule that matches wins, and its suffix is the rule
 * without its leftmost label; otherwise the rule matching the most labels wins, and a name no rule matches falls to the default rule `*`,
 * which makes its last label the suffix.
 */
export declare function createPublicSuffixMatcher(rules: ReadonlySet<string>): PublicSuffixMatcher;
export declare function isPublicSuffix(domain: string): boolean;
export declare function registrableDomain(domain: string): string | undefined;
