import { MODEL_REQUEST_BODY_MAX_BYTES } from "./model-family-common.js";
import { buildGeminiGenerateContent, buildGeminiStreamChunks, geminiJsonArrayBody, geminiSseBody, routeGeminiRequest } from "./model-family-gemini.js";
import { buildChatCompletion, buildChatCompletionStream, echoableModelName, routeOpenAiCompatibleRequest } from "./model-family-openai.js";
export const SERVE_ERROR_WORDS = {
    unknown_row: "no model row for this address",
    bad_request: "this request is not one the model helper serves",
    body_too_large: "the request body is too large",
    no_script: "no scripted reply was set for this call",
    family_not_built: "this API shape is not served by the model helper yet",
    operation_not_built: "this operation is not served by the model helper yet",
    routes_to_local_aws_front: "this row is served by the local AWS front, not by the model helper",
    route_not_for_row: "this path does not belong to this row",
    internal_error: "the model helper could not build this answer",
};
const JSON_TYPE = "application/json";
const failure = (status, code, served = undefined) => ({
    status,
    headers: { "content-type": JSON_TYPE },
    body: JSON.stringify({ error: { code, message: SERVE_ERROR_WORDS[code] } }),
    served,
});
const ok = (body, contentType, served) => ({ status: 200, headers: { "content-type": contentType }, body, served });
const ROW_PATH = /^\/p\/([a-z][a-z0-9-]{0,39})(\/.*)?$/u;
const bodyText = (body) => (body === undefined ? "" : typeof body === "string" ? body : new TextDecoder().decode(body));
const bodyBytes = (body) => (body === undefined ? 0 : typeof body === "string" ? new TextEncoder().encode(body.length > MODEL_REQUEST_BODY_MAX_BYTES + 4 ? body.slice(0, MODEL_REQUEST_BODY_MAX_BYTES + 4) : body).length : body.byteLength);
function requestedModel(text) {
    try {
        const parsed = JSON.parse(text);
        if (typeof parsed !== "object" || parsed === null)
            return { model: "unknown-model", stream: false };
        const own = (key) => (Object.hasOwn(parsed, key) ? parsed[key] : undefined);
        return { model: echoableModelName(own("model")), stream: own("stream") === true };
    }
    catch {
        return { model: "unknown-model", stream: false };
    }
}
/** The Gemini modes each Gemini-family row serves. */
const MODES_OF_FAMILY = { gemini: ["ai_studio", "openai_compatible"], vertex: ["vertex_express", "vertex_project", "openai_compatible"] };
/**
 * One request, one answer. Finds the row by the `/p/<rowId>` prefix, then routes by the row's family: Gemini and Vertex by `routeGeminiRequest`, the OpenAI-compatible family by `routeOpenAiCompatibleRequest`;
 * Anthropic and Cohere are TE-F2's, Bedrock is the local AWS front's. The body is checked for size first (1 MiB). Never throws: a fixed error answer (404, 405, 413, 421, 501, or 500 `internal_error`) comes back instead.
 */
export function serveModelRequest(rows, request, options) {
    try {
        return serveUnchecked(rows, request, options);
    }
    catch {
        // A scripted reply out of bounds (a RangeError), a BigInt or a cycle in a tool call (a TypeError), a hostile request object: one fixed answer, never a throw and never the error's text.
        return failure(500, "internal_error");
    }
}
function serveUnchecked(rows, request, options) {
    if (bodyBytes(request.body) > MODEL_REQUEST_BODY_MAX_BYTES)
        return failure(413, "body_too_large");
    const matched = typeof request.path === "string" && request.path.length <= 600 ? ROW_PATH.exec(request.path) : null;
    const row = matched === null ? undefined : rows.find((candidate) => candidate.id === matched[1]);
    if (matched === null || row === undefined)
        return failure(404, "unknown_row");
    if (row.routesTo === "local_aws_front" || row.family === "bedrock")
        return failure(421, "routes_to_local_aws_front");
    const rest = matched[2] ?? "/";
    const lineEnding = options.lineEnding ?? "lf";
    const created = options.created ?? 1_700_000_000;
    if (row.family === "gemini" || row.family === "vertex") {
        const route = routeGeminiRequest({ method: request.method, path: rest, query: request.query, headers: request.headers });
        if (!route.ok)
            return failure(route.reason === "method_not_allowed" ? 405 : 404, "bad_request");
        if (!(MODES_OF_FAMILY[row.family] ?? []).includes(route.mode))
            return failure(404, "route_not_for_row");
        const served = { rowId: row.id, family: row.family, operation: route.operation, mode: route.mode, credential: route.credential };
        if (options.reply === undefined)
            return failure(501, "no_script", served);
        if (route.mode === "openai_compatible")
            return serveOpenAi(route.operation, request, options, served, created, lineEnding);
        const model = route.model ?? "unknown-model";
        const build = { model, seed: options.seed, enumEncoding: route.enumEncoding };
        switch (route.operation) {
            case "generateContent":
                return ok(JSON.stringify(buildGeminiGenerateContent(options.reply, build)), JSON_TYPE, served);
            case "streamGenerateContent": {
                const chunks = buildGeminiStreamChunks(options.reply, build);
                return route.stream === "sse" ? ok(geminiSseBody(chunks, lineEnding), "text/event-stream", served) : ok(geminiJsonArrayBody(chunks), JSON_TYPE, served);
            }
            case "countTokens":
                return ok(JSON.stringify({ totalTokens: Math.ceil(bodyBytes(request.body) / 4) }), JSON_TYPE, served);
            default:
                return failure(501, "operation_not_built", served);
        }
    }
    if (row.family === "openai_compatible") {
        const route = routeOpenAiCompatibleRequest({ method: request.method, path: rest, pathPrefix: row.pathPrefix });
        if (!route.ok)
            return failure(route.reason === "method_not_allowed" ? 405 : 404, "bad_request");
        const served = { rowId: row.id, family: row.family, operation: route.operation, mode: "openai_compatible", credential: credentialKind(request.headers) };
        if (options.reply === undefined)
            return failure(501, "no_script", served);
        return serveOpenAi(route.operation, request, options, served, created, lineEnding);
    }
    return failure(501, "family_not_built");
}
function credentialKind(headers) {
    const names = new Set(Object.keys(headers).map((name) => name.toLowerCase()));
    return names.has("x-goog-api-key") ? "x-goog-api-key" : names.has("authorization") ? "authorization" : "none";
}
function serveOpenAi(operation, request, options, served, created, lineEnding) {
    if (operation !== "chat_completions" || options.reply === undefined)
        return failure(501, "operation_not_built", served);
    const { model, stream } = requestedModel(bodyText(request.body));
    const build = { model, seed: options.seed, created };
    return stream ? ok(buildChatCompletionStream(options.reply, build, lineEnding), "text/event-stream", served) : ok(JSON.stringify(buildChatCompletion(options.reply, build)), JSON_TYPE, served);
}
