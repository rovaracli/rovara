import { z } from "zod";
import { type E2EModelRouteBudgets } from "./e2e-model-channel.js";
/** The invocation feature a worker lists only when its model channel calls the model through a proxy key. The worker's list and the protocol's list gain it together, when the worker uses a grant. */
export declare const E2E_PROXY_KEY_FEATURE: "task.workflowE2EProxyKey.v1";
export declare const E2E_PROXY_GRANT_SCHEMA_VERSION: 1;
/** A grant is for one operation and one round; this is the most it can live. */
export declare const E2E_PROXY_GRANT_MAX_TTL_SECONDS: number;
/**
 * What the CHECKS payload carries to a worker for a round's AI-navigation calls: the proxy to call and the capped key to call it with. The key is a SECRET: it is held in the worker's memory and the executor's
 * model channel only, never written to a log, a report, a file in the workspace or the evidence, and it expires on its own. `capUsd` is what the broker reserved; the proxy refuses calls beyond it.
 */
export declare const E2eProxyGrantSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    proxyBaseUrl: z.ZodString;
    key: z.ZodString;
    keyId: z.ZodString;
    operationId: z.ZodString;
    routeAlias: z.ZodString;
    capUsd: z.ZodNumber;
    expiresAt: z.ZodNumber;
}, z.core.$strict>;
export type E2eProxyGrant = z.infer<typeof E2eProxyGrantSchema>;
/** A model's price per million tokens, in US dollars, as the route's model has it. */
export declare const E2eModelPriceSchema: z.ZodObject<{
    inputUsdPerMTok: z.ZodNumber;
    outputUsdPerMTok: z.ZodNumber;
}, z.core.$strict>;
export type E2eModelPrice = z.infer<typeof E2eModelPriceSchema>;
/**
 * The most a round of `groups` groups can spend: per group, the model calls the route allows, each at most the route's input and output tokens, with the group's total input tokens held to its own cap. Rounded UP
 * to a tenth of a cent, so the figure the broker reserves is never below what the proxy could be asked to charge. A price or budget that is not a number is a bug: it throws rather than reserve nothing.
 */
export declare function e2eRoundWorstCaseUsd(input: {
    groups: number;
    budgets?: Pick<E2EModelRouteBudgets, "maxModelCallsPerGroup" | "maxInputTokens" | "maxOutputTokens" | "maxInputTokensPerGroup">;
    price: E2eModelPrice;
}): number;
export type E2eProxyGateRefusal = "worker_lacks_feature" | "no_proxy_route" | "no_price";
export type E2eProxyGate = {
    lift: true;
} | {
    lift: false;
    refusal: E2eProxyGateRefusal;
};
/**
 * Whether a Cloud round with AI-navigation steps may start: the install must have the proxy route for the e2e model AND a price for it (so the round can be reserved), and the worker that will run it must list
 * the proxy-key feature. Anything else keeps today's refusal, with today's message. Fail closed: unknown is a refusal.
 */
export declare function e2eProxyGate(input: {
    installHasProxyRoute: boolean;
    routePrice: E2eModelPrice | undefined;
    workerFeatures: readonly string[] | undefined;
}): E2eProxyGate;
