export declare const SERVED_MODEL_FAMILIES: readonly ["openai_compatible", "anthropic_messages", "gemini", "vertex", "cohere"];
export type ServedModelFamily = (typeof SERVED_MODEL_FAMILIES)[number];
export declare function isServedModelFamily(value: unknown): value is ServedModelFamily;
/** The operations a reply may name for a family. Gemini and Vertex also serve the OpenAI-compatible forms of their own endpoints. */
export declare const OPERATIONS_BY_FAMILY: Readonly<Record<ServedModelFamily, readonly string[]>>;
/** Every operation name any family has (a reply's `match.operation` is one of these, and also one of its own family's). */
export declare const ALL_REPLY_OPERATIONS: readonly string[];
/** The sentence a Bedrock request gets: its scripted replies are the local AWS front's. */
export declare const BEDROCK_NOT_RUN_SENTENCE = "not run: Bedrock scripted replies are served by the local AWS front";
/** The sentence an unmatched call gets: the helper never invents a reply. */
export declare const UNMATCHED_SENTENCE = "not run: no scripted reply for this request";
