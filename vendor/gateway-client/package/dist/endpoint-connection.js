// A company's own OpenAI-compatible endpoint as its agents' AI (`custom_endpoint`, DEC 254t (a), row A3): the sealed connection's exact
// shape, as the key store writes and reads it. The company admin registers an https base URL, a key and up to ENDPOINT_MODELS_MAX
// models (the name the endpoint serves, and the catalog model it stands for, used for prices and limits). All of it is sealed together
// as ONE company account in the write-only learning document (provider "endpoint", product-keys.ts), so the address and the key never sit
// in a record, an answer or a log. The transport (DNS, the pinned connection, the translation) stays in the gateway's endpoint-source.ts.
import { endpointTarget } from "./endpoint-guard.js";
import { record } from "./model-gateway-token.js";
import { validRate } from "./price-limits.js";
/** The model names an endpoint (or an OpenAI-compatible source) may serve (OpenAI ids; OpenRouter `vendor/model[:variant]`). */
export const OPENAI_AGENT_MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u;
/** The contracts' MAX_MODELS_PER_SOURCE (this package imports no contracts). */
export const ENDPOINT_MODELS_MAX = 20;
export const ENDPOINT_KEY = /^[\x21-\x7e]{8,1024}$/u;
const CATALOG_PROVIDER = /^[a-z][a-z0-9-]{0,31}$/u;
const CATALOG_MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,127}$/u;
export const ENDPOINT_CONNECTION_MAX_BYTES = 16 * 1024;
const typedPriceOf = (value) => {
    const p = record(value);
    if (p === undefined || Object.keys(p).length !== 2 || !validRate(p.inputMicrosPerMTok) || !validRate(p.outputMicrosPerMTok))
        return undefined;
    return { inputMicrosPerMTok: p.inputMicrosPerMTok, outputMicrosPerMTok: p.outputMicrosPerMTok };
};
/** Catalog providers whose receipts, meter slot and overrun stop belong to the project's own Bedrock or OpenRouter source (source-stop.ts receiptCustomerSource). */
const CUSTOMER_SOURCE_CATALOGS = new Set(["bedrock", "openrouter"]);
/** One registered model: its name and exactly one of a catalog model or (project only) a typed price. A project's catalog model is never Bedrock's or OpenRouter's. */
function modelOf(each, project) {
    const m = record(each);
    if (m === undefined || Object.keys(m).length !== 2 || typeof m.name !== "string" || !OPENAI_AGENT_MODEL.test(m.name))
        return undefined;
    if (m.price !== undefined) {
        const price = project ? typedPriceOf(m.price) : undefined;
        return price === undefined || m.catalog !== undefined ? undefined : { name: m.name, price };
    }
    const catalog = record(m.catalog);
    if (catalog === undefined || Object.keys(catalog).length !== 2)
        return undefined;
    if (typeof catalog.provider !== "string" || !CATALOG_PROVIDER.test(catalog.provider) || typeof catalog.modelId !== "string" || !CATALOG_MODEL.test(catalog.modelId))
        return undefined;
    // A catalog provider that names a customer source (Bedrock, OpenRouter) would put the call on that source's receipts, in-flight slot and stop: a project types a price instead.
    if (project && CUSTOMER_SOURCE_CATALOGS.has(catalog.provider))
        return undefined;
    return { name: m.name, catalog: { provider: catalog.provider, modelId: catalog.modelId } };
}
export function parseEndpointConnect(text, options = { project: true }) {
    if (typeof text !== "string" || Buffer.byteLength(text, "utf8") > ENDPOINT_CONNECTION_MAX_BYTES)
        return undefined;
    let value;
    try {
        value = JSON.parse(text);
    }
    catch {
        return undefined;
    }
    const c = record(value);
    if (c === undefined || Object.keys(c).length !== 4 || c.scheme !== "openai_compatible" || typeof c.key !== "string" || !ENDPOINT_KEY.test(c.key))
        return undefined;
    if (endpointTarget(c.baseUrl) === undefined || !Array.isArray(c.models) || c.models.length < 1 || c.models.length > ENDPOINT_MODELS_MAX)
        return undefined;
    const models = [];
    const names = new Set();
    for (const each of c.models) {
        const model = modelOf(each, options.project !== false);
        if (model === undefined || names.has(model.name))
            return undefined;
        names.add(model.name);
        models.push(model);
    }
    return { scheme: "openai_compatible", baseUrl: c.baseUrl, key: c.key, models };
}
export function serializeEndpointConnection(c) {
    return JSON.stringify({ scheme: c.scheme, baseUrl: c.baseUrl, key: c.key, models: c.models.map((m) => m.price === undefined ? { name: m.name, catalog: { provider: m.catalog.provider, modelId: m.catalog.modelId } } : { name: m.name, price: { inputMicrosPerMTok: m.price.inputMicrosPerMTok, outputMicrosPerMTok: m.price.outputMicrosPerMTok } }) });
}
