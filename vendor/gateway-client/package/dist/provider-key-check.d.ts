export type KeyCheckProvider = "openai" | "openrouter" | "anthropic" | "gemini";
export type KeyCheckResult = "ok" | "refused" | "unavailable";
export type ProviderKeyCheck = (provider: KeyCheckProvider, key: string) => Promise<KeyCheckResult>;
/** How long the test may take before it answers unavailable. */
export declare const KEY_CHECK_TIMEOUT_MS = 10000;
/** Google's words for an invalid API key (read only to classify, never echoed; learning-route.ts reads the same words). */
export declare const GOOGLE_KEY_INVALID: RegExp;
interface Probe {
    url: string;
    headers(key: string): Record<string, string>;
    classify(status: number, body: () => Promise<string>): Promise<KeyCheckResult>;
}
export declare const KEY_CHECKS: Readonly<Record<KeyCheckProvider, Probe>>;
/** The providers whose keys this module tests (the store tests nothing else here: Vertex and Bedrock have their own tests, an endpoint is the company's). */
export declare const KEY_CHECKED_PROVIDERS: readonly KeyCheckProvider[];
export declare const isKeyChecked: (provider: string) => provider is KeyCheckProvider;
export declare function providerKeyCheck(options?: {
    fetch?: typeof fetch;
    timeoutMs?: number;
}): ProviderKeyCheck;
export {};
