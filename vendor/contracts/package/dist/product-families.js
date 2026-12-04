export const PRODUCT_ROWS = ["gemini", "vertex", "bedrock", "openai", "openrouter", "anthropic", "endpoint"];
/** The rows whose project key is a plain token the gateway holds (OpenAI, OpenRouter, Anthropic, and AI-STORES V3-4 the project's own OpenAI-compatible address): no scope header, one call at a time, the model named in the body. */
export const PRODUCT_PLAIN_ROWS = ["openai", "openrouter", "anthropic", "endpoint"];
const OPENAI_WIRE = { sandbox: { baseUrl: "OPENAI_BASE_URL", basePath: "/v1", keys: ["OPENAI_API_KEY"] } };
export const PRODUCT_FAMILIES = Object.freeze({
    gemini: {
        row: "gemini", label: "Google Gemini", wire: "gemini", judgeFamily: "google", segment: "gemini",
        boxVariables: ["GEMINI_API_KEY", "GOOGLE_API_KEY", "GOOGLE_GEMINI_BASE_URL"], helper: { family: "gemini" },
    },
    vertex: {
        row: "vertex", label: "Vertex AI", wire: "vertex", judgeFamily: "google", segment: "vertex",
        boxVariables: ["GOOGLE_VERTEX_BASE_URL", "GOOGLE_CLOUD_PROJECT", "GOOGLE_CLOUD_LOCATION", "GCE_METADATA_HOST", "GCE_METADATA_IP"], helper: { family: "vertex" },
    },
    bedrock: {
        row: "bedrock", label: "Amazon Bedrock", wire: "bedrock", judgeFamily: "bedrock", segment: "bedrock",
        boxVariables: ["AWS_ENDPOINT_URL_BEDROCK_RUNTIME", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_REGION", "AWS_DEFAULT_REGION", "AWS_EC2_METADATA_DISABLED"],
        helper: { family: "bedrock", routesTo: "local_aws_front" },
    },
    openai: {
        row: "openai", label: "OpenAI", wire: "openai_compatible", judgeFamily: "openai", segment: "openai",
        boxVariables: ["OPENAI_BASE_URL", "OPENAI_API_KEY"], helper: { family: "openai_compatible", pathPrefix: "/v1" },
        plain: { gatewayPathPrefix: "", paths: ["/v1/chat/completions", "/v1/responses"], queries: [""], ...OPENAI_WIRE },
    },
    openrouter: {
        // OpenRouter speaks the OpenAI wire: an app points the OpenAI SDK's base URL at it. The gateway's path for it is under `/api`.
        row: "openrouter", label: "OpenRouter", wire: "openai_compatible", judgeFamily: "openrouter", segment: "openrouter",
        boxVariables: ["OPENAI_BASE_URL", "OPENAI_API_KEY"], helper: { family: "openai_compatible", pathPrefix: "/v1" },
        plain: { gatewayPathPrefix: "/api", paths: ["/v1/chat/completions"], queries: [""], ...OPENAI_WIRE },
    },
    anthropic: {
        // The Anthropic SDK's beta client adds `?beta=true` (as on the agent route): that one query and none other.
        row: "anthropic", label: "Anthropic", wire: "anthropic_messages", judgeFamily: "anthropic", segment: "anthropic",
        boxVariables: ["ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY"], helper: { family: "anthropic_messages", pathPrefix: "/v1" },
        plain: { gatewayPathPrefix: "", paths: ["/v1/messages"], queries: ["", "beta=true"], sandbox: { baseUrl: "ANTHROPIC_BASE_URL", basePath: "", keys: ["ANTHROPIC_API_KEY"] } },
    },
    endpoint: {
        // AI-STORES V3-4: the project's own OpenAI-compatible address (LiteLLM and any gateway with the same Chat Completions pattern). The sandbox speaks the OpenAI wire to the helper; the gateway holds the address and key (sealed together, never the worker's or
        // the sandbox's) and answers only Chat Completions here: no Responses, embeddings or model list. The admin names the models, so a model judge may be any plain model name.
        row: "endpoint", label: "OpenAI-compatible address", wire: "openai_compatible", judgeFamily: "endpoint", segment: "endpoint",
        boxVariables: ["OPENAI_BASE_URL", "OPENAI_API_KEY"], helper: { family: "openai_compatible", pathPrefix: "/v1" },
        plain: { gatewayPathPrefix: "", paths: ["/v1/chat/completions"], queries: [""], ...OPENAI_WIRE },
        costWords: "Calls through the OpenAI-compatible address are billed by that gateway to this project's own key, priced by the catalog model or the price the admin typed, and counted by the app-test AI limit.",
    },
});
/** The table's entry for a row id, or undefined (never reads a prototype name). */
export function productFamilyOf(row) {
    return typeof row === "string" && Object.hasOwn(PRODUCT_FAMILIES, row) ? PRODUCT_FAMILIES[row] : undefined;
}
/** The plain-token entry for a row id, or undefined (Gemini, Vertex, Bedrock and any other id). */
export function productPlainOf(row) {
    const spec = productFamilyOf(row);
    return spec?.plain === undefined ? undefined : spec;
}
/**
 * The gateway path (under `/v1/product/<segment>`) and query a plain-token call may take, or undefined: the path must be exactly one of the row's and the query exactly one of its queries.
 * Pure string match: no decoding, so an encoded or dotted path is simply not on the list.
 */
export function productPlainTarget(row, path, query) {
    const spec = productPlainOf(row);
    if (spec === undefined || typeof path !== "string" || typeof query !== "string")
        return undefined;
    if (!spec.plain.paths.includes(path) || !spec.plain.queries.includes(query))
        return undefined;
    return { path: `${spec.plain.gatewayPathPrefix}${path}`, query };
}
/** Every variable the fresh eval sandbox sets for some row: the dry run never reports one of these as missing. */
export const PRODUCT_BOX_VARIABLES = Object.freeze([...new Set(PRODUCT_ROWS.flatMap((row) => PRODUCT_FAMILIES[row].boxVariables))]);
