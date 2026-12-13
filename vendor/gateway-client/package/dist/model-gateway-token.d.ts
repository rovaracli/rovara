export declare const TASK_TOKEN_TYPE = "rovara-task+jwt";
export declare const TASK_TOKEN_AUDIENCE = "rovara-model-gateway";
export declare const TASK_TOKEN_ALGORITHM = "RS256";
export declare const TASK_TOKEN_SECONDS = 900;
/** The lifetime of a reviewer grant (Code's REVIEWER_GRANT_SECONDS): exactly this, never a caller option. */
export declare const REVIEWER_GRANT_SECONDS = 120;
export declare const TASK_KEY_PURPOSE = "task";
export declare const TASK_KEY_PURPOSE_MEMBER = "rovara_purpose";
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
/**
 * SOURCE-PIN: the AI sources a company's "Use AI from" choice allows for the call, signed by Code into the task token (`srcs`) and read by the gateway at admission. The names are the gateway's agent
 * sources (one word each, the same words Code's source rules use). Absent: the company has no saved setup (or chose everything), and the gateway picks as it always did (the legacy behaviour). Present, even
 * empty: the gateway considers only these sources and never falls back to another one (an empty list allows none).
 */
export declare const AGENT_SOURCE_NAMES: readonly ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];
export type AgentSourceName = typeof AGENT_SOURCE_NAMES[number];
export declare const ALLOWED_SOURCES_MAX: 6;
/** A list of distinct known sources, at most one of each; anything else (an unknown word, a repeat, a non-array) is no list. */
export declare function parseAllowedSources(value: unknown): AgentSourceName[] | undefined;
export declare const WORK_ORIGINS: readonly ["app", "cli", "mcp", "slack", "linear", "jira", "github_issue", "tracker", "offer", "test_run", "event", "schedule", "chain", "nightly", "automatic"];
export declare const COMPANY: RegExp;
export declare const PROJECT: RegExp;
export declare const PERSON: RegExp;
export declare const TASK: RegExp;
export type Payer = {
    kind: "member";
    developerId: string;
} | {
    kind: "project";
    project: string;
} | {
    kind: "agent";
    agentId: string;
} | {
    kind: "chain";
    chainId: string;
};
/**
 * DEC 254zzz41: one reviewer model for one task and one review kind. The signed cid/pid/tid/ws/op bind the task; the gateway consumes the jti once.
 * `tier_review`: the code or security review a change that grew above its planned tier must pass; the same per-call ceiling, binding and single use as the others.
 */
export declare const REVIEWER_KINDS: readonly ["second_review", "design_review", "tier_review"];
export type ReviewerKind = typeof REVIEWER_KINDS[number];
export interface ReviewerGrant {
    kind: ReviewerKind;
    slot: string;
    ceilingUsd: number;
}
/**
 * PRICE-BANDS: the model's BASE band, beside the pooled maximum the run price states. A call whose whole input (plain + cache read + cache write) is at most `upToInputTokens` is settled at these rates;
 * a larger one at the long-context band (never above the pooled figures). Optional and signed with the token: a run price without it is the pooled ceiling alone, exactly as before.
 */
export interface RunPriceBaseBand {
    upToInputTokens: number;
    inputUsdPerMillion: number;
    outputUsdPerMillion: number;
    cacheWriteUsdPerMillion: number;
    cacheReadUsdPerMillion: number;
}
export interface RunPrice {
    companyId: string;
    model: string;
    provider: string;
    sourceId: string;
    connectionRevision: string;
    catalogModel: string;
    snapshotHash: string;
    snapshotVersion: number;
    expiresAt: number;
    inputUsdPerMillion: number;
    outputUsdPerMillion: number;
    cacheWriteUsdPerMillion: number;
    cacheReadUsdPerMillion: number;
    baseBand?: RunPriceBaseBand;
}
export declare function parseRunPrice(value: unknown): RunPrice | undefined;
export interface TaskClaims {
    iss: string;
    aud: typeof TASK_TOKEN_AUDIENCE;
    jti: string;
    iat: number;
    nbf: number;
    exp: number;
    cid: string;
    pid: string;
    per?: string;
    pay: Payer;
    tid: string;
    ws: string;
    op: string;
    stp: string;
    src?: typeof WORK_ORIGINS[number];
    mdl: string[];
    reviewer?: ReviewerGrant;
    runPrice?: RunPrice;
    /** The task's own limit in whole micro-dollars; the gateway holds the task row to the lower of this and the company's per-task cap. */
    tlim?: number;
    /** SOURCE-PIN: the sources the company's "Use AI from" choice allows (see `parseAllowedSources`). Absent: no pin. */
    srcs?: AgentSourceName[];
}
export declare const record: (v: unknown) => Record<string, unknown> | undefined;
export declare const whole: (v: unknown) => v is number;
export declare function parseTaskClaims(value: unknown): TaskClaims | undefined;
/** What the gateway itself knows about the call being made, never taken from the grant. */
export interface ReviewerExpectation {
    cid: string;
    pid: string;
    tid: string;
    ws: string;
    op: string;
    kind: ReviewerKind;
    slot: string;
    model: string;
}
/**
 * After signature and issuer verification only (Code's consumeReviewerGrant, packages/contracts model-gateway-token.ts; a contract test holds the two
 * to the same answers). True only when the grant is inside its lifetime, bound to exactly the expected company, project, task, workspace, operation,
 * kind, slot and model, AND `consume` atomically claims its jti for the first time. A throw or a refusal from `consume` is a refusal here.
 */
export declare function consumeReviewerGrant(claims: TaskClaims, expected: ReviewerExpectation, nowSeconds: number, consume: (jti: string, expiresAt: number) => Promise<boolean>): Promise<boolean>;
