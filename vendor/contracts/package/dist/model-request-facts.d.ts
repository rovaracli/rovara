export declare const PROMPT_TEXT_MAX_CHARS: number;
export interface ModelRequestFacts {
    /** The `model` field of the body as a name safe to echo, or undefined when the body has none. */
    readonly model: string | undefined;
    readonly stream: boolean;
    /** OpenAI chat `stream_options.include_usage` is the literal `true` (anything else is false): only then does a real stream end with a usage-only chunk. */
    readonly includeUsage: boolean;
    /** The first declared tool's name, when the body declares one. */
    readonly toolName: string | undefined;
    /** The prompt text defined above; undefined when the body is not a JSON object. */
    readonly promptText: string | undefined;
    /** How many inputs an embedding call has (OpenAI `input`, Cohere `texts`); 1 when there is one string or none could be counted. */
    readonly inputCount: number;
    /** OpenAI `dimensions` or Cohere `output_dimension`, a positive integer, else undefined. */
    readonly dimensions: number | undefined;
    readonly base64: boolean;
    readonly embeddingTypes: readonly string[];
    readonly documentCount: number;
    readonly topN: number | undefined;
}
/** The facts of a request body (text). A body that is not a JSON object gives the empty facts. Never throws. */
export declare function readModelRequestFacts(bodyText: string): ModelRequestFacts;
