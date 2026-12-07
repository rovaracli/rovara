import { z } from "zod";
/** The longest display name carried anywhere. */
export declare const MODEL_DISPLAY_NAME_MAX = 100;
export declare const ModelDisplayNameSchema: z.ZodString;
/** Ids the prettifier cannot read well, by the id with its routing prefix and version suffix removed (see `normalized`). Keep it small. */
export declare const MODEL_DISPLAY_NAME_OVERRIDES: Readonly<Record<string, string>>;
/**
 * The display name of a model id (any source: a Bedrock model or `us.` profile id, a Claude engine name, an OpenAI name, an OpenRouter `vendor/model`). Never empty and never longer than
 * MODEL_DISPLAY_NAME_MAX; an id that reads to nothing is returned as it is.
 */
export declare function prettyModelName(id: string): string;
/** The provider's own name when it is a usable one (one line, 1 to 100 characters), else the prettified id. */
export declare function modelDisplayName(id: string, providerName?: string): string;
