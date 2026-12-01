/**
 * DEC 243: Rovara's AI offers every Claude model Bedrock has in the account, each engine model name (Code's model catalog) on its
 * `us.` system inference profile (US cross-Region routing; data stays in the US). Deployed with `-c rovaraModelGatewayRovaraAi=on`.
 * Every one is priced by the AWS price list's Bedrock rows (normalised to the same name) and limited by its Anthropic row.
 * Haiku 4.5 and Haiku 5.5 work at once; Sonnet 5.5, Opus 5.5 and Fable 5.2 need the account's one-time Marketplace enable first
 * (until then a call is refused, free, as ROVARA_AI_MODEL_NOT_ENABLED).
 */
export declare const ROVARA_AI_US_MODELS: string;
