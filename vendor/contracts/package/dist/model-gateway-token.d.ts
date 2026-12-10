import { z } from "zod";
export declare const TASK_KEY_PURPOSE = "task";
export declare const TASK_KEY_PURPOSE_MEMBER = "rovara_purpose";
export declare const TASK_TOKEN_AUDIENCE = "rovara-model-gateway";
export declare const TASK_TOKEN_TYP = "rovara-task+jwt";
export declare const TASK_TOKEN_ALGORITHM = "RS256";
export declare const TASK_TOKEN_SECONDS = 900;
export declare const REVIEWER_GRANT_SECONDS = 120;
export declare const TASK_TOKEN_SKEW_SECONDS = 30;
export declare const TASK_TOKEN_SIGNING_INPUT_MAX_BYTES = 3500;
export declare const TASK_TOKEN_CLAIMS: readonly [{
    readonly name: "iss";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "aud";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "jti";
    readonly type: "UUID";
    readonly required: true;
}, {
    readonly name: "iat";
    readonly type: "integer";
    readonly required: true;
}, {
    readonly name: "nbf";
    readonly type: "integer";
    readonly required: true;
}, {
    readonly name: "exp";
    readonly type: "integer";
    readonly required: true;
}, {
    readonly name: "cid";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "pid";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "per";
    readonly type: "string";
    readonly required: false;
}, {
    readonly name: "pay";
    readonly type: "Payer";
    readonly required: true;
}, {
    readonly name: "tid";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "ws";
    readonly type: "UUID";
    readonly required: true;
}, {
    readonly name: "op";
    readonly type: "UUID";
    readonly required: true;
}, {
    readonly name: "stp";
    readonly type: "string";
    readonly required: true;
}, {
    readonly name: "src";
    readonly type: "WorkOrigin";
    readonly required: false;
}, {
    readonly name: "mdl";
    readonly type: "string[]";
    readonly required: true;
}, {
    readonly name: "runPrice";
    readonly type: "RunPrice";
    readonly required: false;
}, {
    readonly name: "tlim";
    readonly type: "integer";
    readonly required: false;
}, {
    readonly name: "reviewer";
    readonly type: "ReviewerGrant";
    readonly required: false;
}, {
    readonly name: "srcs";
    readonly type: "string[]";
    readonly required: false;
}];
/** SOURCE-PIN: the gateway's agent sources, the words a company's "Use AI from" choice names (the gateway client's AGENT_SOURCE_NAMES; a contract test holds the copies equal). */
export declare const GATEWAY_AGENT_SOURCES: readonly ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];
export declare const TaskTokenClaimsSchema: z.ZodObject<{
    iss: z.ZodString;
    aud: z.ZodLiteral<"rovara-model-gateway">;
    jti: z.ZodUUID;
    iat: z.ZodNumber;
    nbf: z.ZodNumber;
    exp: z.ZodNumber;
    cid: z.ZodString;
    pid: z.ZodString;
    per: z.ZodOptional<z.ZodString>;
    pay: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project">;
        project: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"chain">;
        chainId: z.ZodString;
    }, z.core.$strict>], "kind">;
    tid: z.ZodString;
    ws: z.ZodUUID;
    op: z.ZodUUID;
    stp: z.ZodString;
    src: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        event: "event";
        schedule: "schedule";
        chain: "chain";
        cli: "cli";
        github_issue: "github_issue";
        tracker: "tracker";
        offer: "offer";
        app: "app";
        nightly: "nightly";
        test_run: "test_run";
        automatic: "automatic";
    }>>;
    mdl: z.ZodArray<z.ZodString>;
    runPrice: z.ZodOptional<z.ZodObject<{
        companyId: z.ZodString;
        model: z.ZodString;
        provider: z.ZodString;
        sourceId: z.ZodString;
        connectionRevision: z.ZodString;
        catalogModel: z.ZodString;
        snapshotHash: z.ZodString;
        snapshotVersion: z.ZodNumber;
        expiresAt: z.ZodNumber;
        inputUsdPerMillion: z.ZodNumber;
        outputUsdPerMillion: z.ZodNumber;
        cacheWriteUsdPerMillion: z.ZodNumber;
        cacheReadUsdPerMillion: z.ZodNumber;
        baseBand: z.ZodOptional<z.ZodObject<{
            upToInputTokens: z.ZodNumber;
            inputUsdPerMillion: z.ZodNumber;
            outputUsdPerMillion: z.ZodNumber;
            cacheWriteUsdPerMillion: z.ZodNumber;
            cacheReadUsdPerMillion: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    tlim: z.ZodOptional<z.ZodNumber>;
    reviewer: z.ZodOptional<z.ZodObject<{
        kind: z.ZodEnum<{
            design_review: "design_review";
            second_review: "second_review";
            tier_review: "tier_review";
        }>;
        slot: z.ZodString;
        ceilingUsd: z.ZodNumber;
    }, z.core.$strict>>;
    srcs: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        rovara: "rovara";
        anthropic_key: "anthropic_key";
        bedrock_byo: "bedrock_byo";
        openai_key: "openai_key";
        openrouter_key: "openrouter_key";
        custom_endpoint: "custom_endpoint";
    }>>>;
}, z.core.$strict>;
export type TaskTokenClaims = z.infer<typeof TaskTokenClaimsSchema>;
/** Malformed claims have no partial interpretation and carry no diagnostic text. */
export declare function parseTaskTokenClaims(value: unknown): TaskTokenClaims | undefined;
/** The issuer supplies integer seconds; lifetime and skew are never caller options. */
export declare function taskTokenClaimsFor(input: Omit<TaskTokenClaims, "aud" | "nbf" | "exp">): TaskTokenClaims | undefined;
/** After signature/issuer verification only. The gateway's callback MUST atomically open or debit the SAME bound jti session (including concurrent requests), preserve its original ceiling, and refuse closed/exhausted sessions or any use beyond 600 s from first use. Token renewal never opens another session. */
export declare function consumeReviewerGrant(claims: TaskTokenClaims, expected: Pick<TaskTokenClaims, "cid" | "pid" | "tid" | "ws" | "op"> & {
    kind: "second_review" | "design_review" | "tier_review";
    slot: string;
    model: string;
}, nowSeconds: number, consume: (jti: string, expiresAt: number) => Promise<boolean>): Promise<boolean>;
