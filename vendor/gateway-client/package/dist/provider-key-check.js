/** How long the test may take before it answers unavailable. */
export const KEY_CHECK_TIMEOUT_MS = 10_000;
/** Google's words for an invalid API key (read only to classify, never echoed; learning-route.ts reads the same words). */
export const GOOGLE_KEY_INVALID = /API_KEY_INVALID|API key not valid|API key expired/iu;
const GOOGLE_BODY_BYTES = 4096;
const bearer = (key) => ({ authorization: `Bearer ${key}` });
const byStatus = (ok, refused) => async (status) => ok.includes(status) ? "ok" : refused.includes(status) ? "refused" : "unavailable";
export const KEY_CHECKS = {
    openai: { url: "https://api.openai.com/v1/models", headers: bearer, classify: byStatus([200, 403], [401]) },
    openrouter: { url: "https://openrouter.ai/api/v1/key", headers: bearer, classify: byStatus([200], [401]) },
    anthropic: { url: "https://api.anthropic.com/v1/models", headers: (key) => ({ "x-api-key": key, "anthropic-version": "2023-06-01" }), classify: byStatus([200], [401]) },
    gemini: {
        url: "https://generativelanguage.googleapis.com/v1beta/models", headers: (key) => ({ "x-goog-api-key": key }),
        async classify(status, body) {
            if (status === 200)
                return "ok";
            if (status === 403)
                return "refused";
            return status === 400 && GOOGLE_KEY_INVALID.test(await body()) ? "refused" : "unavailable";
        },
    },
};
/** The providers whose keys this module tests (the store tests nothing else here: Vertex and Bedrock have their own tests, an endpoint is the company's). */
export const KEY_CHECKED_PROVIDERS = Object.keys(KEY_CHECKS);
export const isKeyChecked = (provider) => Object.hasOwn(KEY_CHECKS, provider);
export function providerKeyCheck(options = {}) {
    const send = options.fetch ?? fetch;
    const timeoutMs = options.timeoutMs ?? KEY_CHECK_TIMEOUT_MS;
    return async (provider, key) => {
        const probe = isKeyChecked(provider) ? KEY_CHECKS[provider] : undefined;
        if (probe === undefined)
            return "unavailable";
        try {
            const response = await send(probe.url, { method: "GET", headers: { ...probe.headers(key), accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(timeoutMs) });
            // The body is read only for Google's invalid-key words (a small error answer, read whole under the same deadline and cut to GOOGLE_BODY_BYTES for the match); otherwise it is drained so the connection is released.
            let read = false;
            const body = async () => { read = true; try {
                return (await response.text()).slice(0, GOOGLE_BODY_BYTES);
            }
            catch {
                return "";
            } };
            const result = await probe.classify(response.status, body);
            if (!read)
                await response.body?.cancel().catch(() => undefined);
            return result;
        }
        catch {
            return "unavailable";
        }
    };
}
