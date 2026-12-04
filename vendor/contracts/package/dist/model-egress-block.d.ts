import { type CompanyGatewayRow, type ModelCatalogRow } from "./model-catalog.js";
/** Evidence sentences, fixed in code. */
export declare const MODEL_HOSTS_NOT_BLOCKED_SENTENCE = "model hosts not blocked on this machine";
/**
 * FIX-0518: a laptop's sandbox network denies the model hosts unless the owner set `projectSettings.<project>.sandboxModelHosts: "allow"` in the Rovara config. When that setting is used, the evidence says this (fixed words, no host list).
 */
export declare const MODEL_HOSTS_ALLOWED_BY_SETTING_SENTENCE = "model hosts allowed in the test sandbox by project setting";
/** The id of the pack's "not tested" item that carries the sentence above. A verdict does not read it as "details unreadable". */
export declare const SANDBOX_MODEL_HOSTS_ITEM_ID = "sandbox_model_hosts";
export declare const NOT_SEALED_SENTENCE = "not sealed";
export declare const NOT_SEALED_BLOCKED_BY_NAME_SENTENCE = "not sealed; model hosts blocked by name only; a Google service that runs an AI model inside it (for example BigQuery AI functions) is not blocked";
export declare const redirectEscapeSentence: (host: string) => string;
/**
 * Every host a customer's code must not reach directly: each catalog row's model hosts (never authHosts, which serve other APIs too), and each company gateway's host. Sorted, no duplicates, no wildcard. The F1 contract test builds the
 * `--add-host` list and the sealed DNS table from this, so a row cannot exist without a block entry.
 */
export declare function modelHostBlockList(rows: readonly Pick<ModelCatalogRow, "hosts" | "authHosts">[], gatewayRows: readonly Pick<CompanyGatewayRow, "host">[]): string[];
/** The suffixes whose every subdomain is a model host (Azure OpenAI's `openai.azure.com`): a hosts file cannot hold them, so the DNS-level block and `findRedirectEscapes` take them from here. Sorted, no duplicates. */
export declare function modelHostSuffixBlockList(rows: readonly Pick<ModelCatalogRow, "hostSuffixes">[]): string[];
export type RedirectEscapeKind = "ignored_redirect" | "unlisted_model_host";
export interface RedirectEscape {
    /** A host that passed the strict host checker and is on the block list, matches a listed suffix, or is a Google AI host name; never free text. */
    readonly host: string;
    readonly kind: RedirectEscapeKind;
    readonly sentence: string;
}
export declare const unlistedModelHostSentence: (host: string) => string;
/**
 * The hosts a client called although they are blocked: every observed host that is on the block list or under a listed suffix is an "ignored redirect"; a Google AI host name (`*-aiplatform.googleapis.com`,
 * generativelanguage-like) that no row lists is an "unlisted model host". Once each, sorted, with fixed sentences. A host in a finding has passed the strict host checker, so an observed name that customer code controls
 * (a Host header, a TLS hello) is never repeated unless it is a plain DNS name of one of those shapes; anything else is not a finding here.
 * `countWork` is an optional test counter called for each normalization attempt, including rejected observations.
 */
export declare function findRedirectEscapes(blockList: readonly string[], observedHosts: readonly unknown[], options?: {
    readonly hostSuffixes?: readonly string[];
}, countWork?: () => void): RedirectEscape[];
