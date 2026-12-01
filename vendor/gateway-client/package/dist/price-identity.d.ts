/**
 * Bedrock alias folding, with the shared case/whitespace identity policy. One identity for a call's Bedrock id, a LiteLLM Bedrock
 * key and an AWS price list name (fetchAWS folds those to lower case with dashes): the Region group, the provider and the id's own
 * date and version are dropped, then every run of other characters becomes one dash, exactly as fetchAWS folds AWS names. So
 * `moonshotai.kimi-k2.5` and the price list's "Kimi K2.5" are both `kimi-k2-5`. Two names that differ only in punctuation fold to
 * one identity: the price pool then holds the dearer of their rows. Idempotent (validSnapshot requires a stored identity to fold to
 * itself): folding repeats until nothing changes.
 */
export declare function normalizeBedrockModel(model: string): string;
export declare function normalizedModel(provider: string, model: string): string;
export declare const identityKey: (provider: string, model: string) => string;
