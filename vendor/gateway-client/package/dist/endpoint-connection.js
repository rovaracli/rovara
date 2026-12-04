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
const WHO = /^[\x21-\x7e]{1,128}$/u;
const confirmationOf = (value) => {
    const c = record(value);
    if (c === undefined || Object.keys(c).length !== 2 || typeof c.by !== "string" || !WHO.test(c.by) || typeof c.at !== "number" || !Number.isSafeInteger(c.at) || c.at < 1)
        return undefined;
    return { by: c.by, at: c.at };
};
/** A model's `confirm`: only `free` and/or `discount`, each exactly {by, at}. false: not that shape. */
function confirmOf(value) {
    if (value === undefined)
        return undefined;
    const c = record(value);
    if (c === undefined || Object.keys(c).length < 1 || Object.keys(c).some((k) => k !== "free" && k !== "discount"))
        return false;
    const free = c.free === undefined ? undefined : confirmationOf(c.free);
    const discount = c.discount === undefined ? undefined : confirmationOf(c.discount);
    if ((c.free !== undefined && free === undefined) || (c.discount !== undefined && discount === undefined))
        return false;
    return { ...(free === undefined ? {} : { free }), ...(discount === undefined ? {} : { discount }) };
}
const KEPT_MODEL_KEYS = new Set(["name", "catalog", "price", "confirm"]);
/** The catalog pointer of a model: exactly {provider, modelId}, each in its shape. */
function catalogOf(value) {
    const catalog = record(value);
    if (catalog === undefined || Object.keys(catalog).length !== 2)
        return undefined;
    if (typeof catalog.provider !== "string" || !CATALOG_PROVIDER.test(catalog.provider) || typeof catalog.modelId !== "string" || !CATALOG_MODEL.test(catalog.modelId))
        return undefined;
    return { provider: catalog.provider, modelId: catalog.modelId };
}
/** The shape a model must have before its price source is read: a known name, only known keys, and the Coding AI endpoint's exactly {name, catalog}. */
function modelShapeOk(m, project) {
    if (typeof m.name !== "string" || !OPENAI_AGENT_MODEL.test(m.name) || Object.keys(m).some((k) => !KEPT_MODEL_KEYS.has(k)) || (m.catalog !== undefined && m.price !== undefined))
        return false;
    return project || (m.catalog !== undefined && Object.keys(m).length === 2);
}
/**
 * One registered model: its name and at most one of a catalog model or (project only) a typed price; a project model may also have neither, and (project only) a `confirm`.
 * The Coding AI endpoint (project false) keeps exactly {name, catalog}.
 */
function modelOf(each, project) {
    const m = record(each);
    if (m === undefined || !modelShapeOk(m, project))
        return undefined;
    const confirm = confirmOf(m.confirm);
    if (confirm === false)
        return undefined;
    const extra = confirm === undefined ? {} : { confirm };
    if (m.price !== undefined) {
        const price = typedPriceOf(m.price);
        return price === undefined ? undefined : { name: m.name, price, ...extra };
    }
    if (m.catalog === undefined)
        return { name: m.name, ...extra };
    const catalog = catalogOf(m.catalog);
    return catalog === undefined ? undefined : { name: m.name, catalog, ...extra };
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
    const confirmText = (m) => m.confirm === undefined ? {} : { confirm: { ...(m.confirm.free === undefined ? {} : { free: { by: m.confirm.free.by, at: m.confirm.free.at } }), ...(m.confirm.discount === undefined ? {} : { discount: { by: m.confirm.discount.by, at: m.confirm.discount.at } }) } };
    const modelText = (m) => m.price !== undefined ? { name: m.name, price: { inputMicrosPerMTok: m.price.inputMicrosPerMTok, outputMicrosPerMTok: m.price.outputMicrosPerMTok } } : m.catalog !== undefined ? { name: m.name, catalog: { provider: m.catalog.provider, modelId: m.catalog.modelId } } : { name: m.name };
    return JSON.stringify({ scheme: c.scheme, baseUrl: c.baseUrl, key: c.key, models: c.models.map((m) => ({ ...modelText(m), ...confirmText(m) })) });
}
