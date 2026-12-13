/**
 * DEC 243: Rovara's AI offers the Claude models Bedrock has in the account, each engine model name (Code's model catalog) on its `us.` system inference profile (US cross-Region routing; data stays in the US):
 * `<name>=<profile id>` pairs in policy order. Deployed with `-c rovaraModelGatewayRovaraAi=catalog`; the live catalog adds what Bedrock lists and holds back what the policy holds.
 */
export declare const ROVARA_AI_US_MODELS: string;
/** DEC 243c: the other Bedrock coding models Rovara's AI offers, through Converse, each named exactly by the id called, in policy order. */
export declare const ROVARA_AI_US_CONVERSE_MODELS: string;
/** The models priced at one rate across the whole context window. */
export declare const POLICY_FLAT_PRICED_MODELS: readonly string[];
/** The models the policy holds back (not offered), in policy order. */
export declare const POLICY_HELD_MODELS: readonly string[];
/** The models the policy names as a default for a step (one name each, in step order): the catalog never hides one because a list came back short. */
export declare const POLICY_DEFAULT_MODELS: readonly string[];
/** The day the stop-gap ratings were written. */
export declare const POLICY_RATINGS_AS_OF = "2026-12-06";
export interface PolicyRatingRow {
    readonly order: number;
    readonly jobs: Readonly<Partial<Record<"plan_check" | "code_review" | "security_review" | "build" | "quick", "full" | "light" | "none">>>;
}
/** The stop-gap ratings by canonical model name. */
export declare const POLICY_RATINGS: Readonly<Record<string, PolicyRatingRow>>;
