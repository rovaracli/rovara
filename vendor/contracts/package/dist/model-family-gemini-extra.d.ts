export declare const GEMINI_EMBEDDING_DEFAULT_DIMENSIONS = 768;
type JsonObject = Record<string, unknown>;
/** `embedContent`: `{"embedding": {"values": [...]}}`. */
export declare function buildGeminiEmbedContent(options: {
    seed: string;
    dimensions: number | undefined;
}): JsonObject;
/** `batchEmbedContents`: `{"embeddings": [{"values": [...]}, ...]}`, one per request in the batch. */
export declare function buildGeminiBatchEmbedContents(options: {
    seed: string;
    count: number;
    dimensions: number | undefined;
}): JsonObject;
/** One `Model` resource of the models list and get. */
export declare function buildGeminiModel(name: string): JsonObject;
/** `GET /v1beta/models`: `{"models": [...]}`. At most 128 names. */
export declare function buildGeminiModelsList(names: readonly string[]): JsonObject;
/** Vertex `:predict` on a text-embedding model: `{"predictions": [{"embeddings": {"values": [...], "statistics": {"truncated": false, "token_count": n}}}], "metadata": {...}}`. */
export declare function buildVertexPredictEmbeddings(options: {
    seed: string;
    count: number;
    dimensions: number | undefined;
    tokenCount: number;
}): JsonObject;
export {};
