// A company's own OpenAI-compatible endpoint as its agents' AI (`custom_endpoint`, DEC 254t (a), row A3): the sealed connection's exact
// shape, as the key store writes and reads it. Taken from the gateway's endpoint-source.ts without its transport (the gateway makes the calls).
import { endpointTarget } from "./endpoint-guard.js";
import { record } from "./model-gateway-token.js";

/** The model names an endpoint may serve (the gateway's agent-openai.ts OPENAI_AGENT_MODEL). */
export const OPENAI_AGENT_MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u;

/** The contracts' MAX_MODELS_PER_SOURCE (this package imports no contracts). */
export const ENDPOINT_MODELS_MAX = 20;
export const ENDPOINT_KEY = /^[\x21-\x7e]{8,1024}$/u;
const CATALOG_PROVIDER = /^[a-z][a-z0-9-]{0,31}$/u;
const CATALOG_MODEL = /^[A-Za-z0-9][A-Za-z0-9._:/@-]{0,127}$/u;
export const ENDPOINT_CONNECTION_MAX_BYTES = 16 * 1024;

export interface EndpointModel { name: string; catalog: { provider: string; modelId: string } }
export interface EndpointConnection { scheme: "openai_compatible"; baseUrl: string; key: string; models: EndpointModel[] }

/** The sealed text of a connection, or undefined when it is not exactly that shape (the store refuses it as invalid). */
export function parseEndpointConnect(text: unknown): EndpointConnection | undefined {
  if (typeof text !== "string" || Buffer.byteLength(text, "utf8") > ENDPOINT_CONNECTION_MAX_BYTES) return undefined;
  let value: unknown;
  try { value = JSON.parse(text) as unknown; } catch { return undefined; }
  const c = record(value);
  if (c === undefined || Object.keys(c).length !== 4 || c.scheme !== "openai_compatible" || typeof c.key !== "string" || !ENDPOINT_KEY.test(c.key)) return undefined;
  if (endpointTarget(c.baseUrl) === undefined || !Array.isArray(c.models) || c.models.length < 1 || c.models.length > ENDPOINT_MODELS_MAX) return undefined;
  const models: EndpointModel[] = [];
  const names = new Set<string>();
  for (const each of c.models) {
    const m = record(each); const catalog = record(m?.catalog);
    if (m === undefined || catalog === undefined || Object.keys(m).length !== 2 || Object.keys(catalog).length !== 2) return undefined;
    if (typeof m.name !== "string" || !OPENAI_AGENT_MODEL.test(m.name) || names.has(m.name)) return undefined;
    if (typeof catalog.provider !== "string" || !CATALOG_PROVIDER.test(catalog.provider) || typeof catalog.modelId !== "string" || !CATALOG_MODEL.test(catalog.modelId)) return undefined;
    names.add(m.name);
    models.push({ name: m.name, catalog: { provider: catalog.provider, modelId: catalog.modelId } });
  }
  return { scheme: "openai_compatible", baseUrl: c.baseUrl as string, key: c.key, models };
}

export function serializeEndpointConnection(c: EndpointConnection): string {
  return JSON.stringify({ scheme: c.scheme, baseUrl: c.baseUrl, key: c.key, models: c.models.map((m) => ({ name: m.name, catalog: { provider: m.catalog.provider, modelId: m.catalog.modelId } })) });
}
