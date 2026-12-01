import type { ProductKeyFingerprinter, ProductKeySealer } from "./product-seal.js";
import { type VertexCredential, type VertexSummary } from "./product-vertex-credential.js";
import { type BedrockConnection, type BedrockModelCheck, type BedrockSummary } from "./bedrock-byo.js";
import { type ProviderKeyCheck } from "./provider-key-check.js";
export declare const PRODUCT_COMPANY_OWNER = "_company";
/**
 * The company's own learning accounts (DEC 226, learning-keys.ts; PRODUCT-LEARNING-CONNECT-ROUTE): their own document, apart from
 * the company's product sources, so a learning key is never offered to a project, never linked and never resolved for a product
 * call. Company admins only; one source per provider.
 */
export declare const LEARNING_OWNER = "_learning";
/**
 * AI-STORES V3-3 (owner 2026-11-30): ONE provider list for both AI stores. Coding AI (the `_learning` document plus the `_company` Bedrock
 * document, shown as one list) and Project AI (the project document) accept the same seven: Bedrock, Anthropic, OpenAI, OpenRouter, Gemini
 * (AI Studio), Vertex, and an OpenAI-compatible address ("endpoint": LiteLLM and others). Which DOCUMENT holds which is the lists below.
 * "openrouter" and "endpoint" (DEC 254t) are used by the agent route (`openrouter_key`, `custom_endpoint`); the learning route has no path for
 * them. Gemini and Vertex serve lessons and a project's app calls; the agent route has no wire for them yet (V3-6).
 */
export declare const AI_PROVIDERS: readonly ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"];
export type ProductProvider = typeof AI_PROVIDERS[number];
/** Every provider a stored document may name (the reader accepts all of them); which owner may WRITE which is the lists below. */
export declare const PRODUCT_PROVIDERS: readonly ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"];
/** The learning document (Coding AI): everything but Bedrock, which lives in the `_company` document (one Bedrock role claim per owner). */
export declare const LEARNING_KEY_PROVIDERS: readonly ["anthropic", "openai", "gemini", "vertex", "openrouter", "endpoint"];
export type LearningKeyProvider = typeof LEARNING_KEY_PROVIDERS[number];
/** A PROJECT document (Project AI): the same list. An `endpoint` is connected by a company admin only (`#check`, `rotate`). */
export declare const PROJECT_PROVIDERS: readonly ["gemini", "vertex", "bedrock", "anthropic", "openai", "openrouter", "endpoint"];
/** The company's one Bedrock connection's source id (the settings service's route uses it). */
export declare const BEDROCK_SOURCE_ID = "src_bedrock";
/**
 * How long a recorded eval approval counts at the stage hold (PRODUCT-EVAL-APPROVER-REREAD): 15 minutes from the role check
 * the settings service made with Code. Older, it is stale and must be approved again.
 */
export declare const EVAL_APPROVAL_FRESH_MS: number;
/** People with withdrawn approvals kept by name; past this, every approval made up to now is withdrawn at once (fail closed). */
export declare const APPROVAL_WITHDRAWALS_MAX = 200;
export declare const PRODUCT_MAX_SOURCES = 20;
export declare const PRODUCT_RECOVERY_DAYS = 7;
export declare const PRODUCT_RECEIPT_SECONDS = 86400;
/**
 * DEC 157: Rovara suggests $2 per task at connect time. AI-STORES V3-2 (owner 2026-11-30): the $50 month is each PROJECT's own default (a project's own
 * caps, set by an admin, replace it); app AI has no company-wide default. Only a company ceiling an admin typed in (`ProductCeiling`) caps the company, and it caps every project too.
 */
export declare const PRODUCT_DEFAULT_CAPS: Readonly<ProductCaps>;
/** DEC 203: about 400 calls and $4 per eval stage run (product-eval.ts EVAL_DEFAULT_BUDGET repeats it). */
export declare const PRODUCT_DEFAULT_EVAL_BUDGET: Readonly<EvalBudget>;
export declare const PRODUCT_SOURCE_ID: RegExp;
export declare const CURRENT_STAGE = "AWSCURRENT";
export interface ProductCaps {
    taskMicros: number;
    projectMonthMicros: number;
}
export interface ProductCeiling {
    taskMicros?: number;
    projectMonthMicros?: number;
    companyMonthMicros?: number;
}
export type ProductRole = "company_admin" | "project_maintainer";
/** The caller (the settings service's route) has checked the person's role with Code; the store re-checks what the role may change. */
export interface ProductActor {
    id: string;
    role: ProductRole;
}
export type ProductKeyErrorCode = "invalid" | "stale" | "not_found" | "in_recovery" | "forbidden" | "unavailable" | "too_open" | "refused" | "aws_too_open" | "aws_refused" | "role_in_use";
/** Fixed words per code. Never echoes input, a key or a cause. */
export declare class ProductKeyError extends Error {
    readonly code: ProductKeyErrorCode;
    constructor(code: ProductKeyErrorCode);
}
export interface StoredRow {
    version: number;
    item: Readonly<Record<string, unknown>>;
}
export type TableCondition = {
    absent: true;
} | {
    version: number;
} | {
    exists: true;
};
/** `check` writes nothing (DynamoDB ConditionCheck): it fences the transaction on another row's version. */
export type TableWrite = {
    key: string;
    put: Record<string, unknown>;
    condition: TableCondition;
} | {
    key: string;
    merge: Record<string, unknown>;
    condition: {
        exists: true;
    };
} | {
    key: string;
    check: {
        version: number;
    };
};
/**
 * One table, all-or-nothing transactions (DynamoDB TransactWriteItems deployed; the adapter is a later lane). Every key starts
 * with `CO#` + JSON [iss, cid], matching the gateway tables' leading-key rule. A sealed-key row is read only with
 * `{ stage: "AWSCURRENT" }` and answers only a row at that stage; a read of a key row without it is DENIED (F1-d L3).
 */
export interface ProductKeyTable {
    get(key: string, read?: {
        stage: typeof CURRENT_STAGE;
    }): Promise<StoredRow | undefined>;
    /** False when any condition fails; nothing is written then. */
    transact(writes: readonly TableWrite[]): Promise<boolean>;
}
export declare const isKeyRow: (key: string) => boolean;
export declare class InMemoryProductKeyTable implements ProductKeyTable {
    private readonly beforeCommit;
    readonly rows: Map<string, StoredRow>;
    readonly reads: Array<{
        key: string;
        stage?: string;
    }>;
    /** Fault hook: runs before a transaction commits; throw or return false to fail it. */
    constructor(beforeCommit?: (writes: readonly TableWrite[]) => boolean | void);
    get(key: string, read?: {
        stage: typeof CURRENT_STAGE;
    }): Promise<StoredRow | undefined>;
    transact(writes: readonly TableWrite[]): Promise<boolean>;
}
/**
 * A project's approved eval spend (Code's EVAL_SPEND_APPROVAL, product-eval.ts EvalApproval), as the settings route records it after
 * checking the approver's role with Code. `role` is that role at approval time; `approvedAt` (when that check began) bounds how
 * long the record counts (EVAL_APPROVAL_FRESH_MS), and a withdrawal of the approver after it ends it (withdrawApprovals).
 */
export interface StoredEvalApproval {
    selection: string;
    inputsDigest: string;
    maxCalls: number;
    maxCostMicros: number;
    model?: string;
    approver: {
        personId: string;
        provider: string;
    };
    role: "owner" | "admin" | "maintainer";
    approvedAt: number;
}
/** A project's approved eval budget per stage run (DEC 203; default 400 calls and $4). */
export interface EvalBudget {
    calls: number;
    costMicros: number;
}
export interface ProductSourceView {
    sourceId: string;
    provider: ProductProvider;
    hasKey: boolean;
    available: boolean;
    connectedBy: string;
    connectedAt: number;
    updatedAt: number;
    warning?: {
        status: 401 | 403;
        at: number;
    };
    vertex?: VertexSummary;
    bedrock?: BedrockSummary;
}
export interface ProductKeysView {
    revision: number;
    owner: string;
    sources: ProductSourceView[];
    removed: Array<{
        sourceId: string;
        provider: ProductProvider;
        recoverUntil: number;
    }>;
    caps?: ProductCaps;
    ceiling?: ProductCeiling;
    evalBudget?: EvalBudget;
    evalApproval?: StoredEvalApproval;
    /** With evalApproval: whether the stage hold would take it now ("current"), or it must be approved again. */
    evalApprovalState?: EvalApprovalState;
    /** There is never pending work (one transaction per change); the last applied request id is shown for support. */
    pending: false;
    lastRequestId?: string;
}
export type EvalApprovalState = "current" | "stale" | "withdrawn";
/** What the product route needs: the effective caps and which row to unseal. Never the key. */
export interface ProductSourceResolution {
    sourceId: string;
    owner: string;
    provider: ProductProvider;
    caps: ProductCaps;
    companyMonthMicros?: number;
    versionId: string;
}
/**
 * DEC 238 Q5: which company holds an AWS role (bedrock-byo.ts bedrockRoleClaim), across every company of the install. Under the
 * install's own `CO#` prefix (the table's leading-key rule), apart from every company's rows: `_bedrock_roles` is not a company id.
 */
export declare const BEDROCK_ROLE_CLAIMS = "_bedrock_roles";
/** Fresh: made within EVAL_APPROVAL_FRESH_MS before `now`, and not in the future. */
export declare const freshApproval: (approval: Pick<StoredEvalApproval, "approvedAt">, now: number) => boolean;
export declare function validEvalBudget(v: unknown): v is EvalBudget;
export declare function validStoredEvalApproval(v: unknown): v is StoredEvalApproval;
/** Clamp project caps by the company ceiling (DEC 157). */
export declare function clampProductCaps(caps: ProductCaps, ceiling?: ProductCeiling): ProductCaps;
/** Gemini (AI Studio), Anthropic, OpenAI and OpenRouter keys are each one printable token. Vertex credentials are JSON (product-vertex-credential.ts). */
export declare const validTokenKey: (key: unknown) => key is string;
/**
 * The Vertex connection test (VertexTokens.probe, bound to the deployment), run for the change's company before a Vertex
 * credential is sealed: "ok" saves; "too_open" (the pool would trust another Rovara company), "refused" or "unavailable" saves
 * nothing. Without it, Vertex can't be connected (fail closed).
 */
export type VertexCheck = (cid: string, credential: VertexCredential) => Promise<"ok" | "too_open" | "refused" | "unavailable">;
/**
 * The Bedrock connection test (bedrock-byo-sessions.ts BedrockSessions.probe, run by the gateway: service-call.ts), for the
 * change's company before a connection is sealed. "ok" saves, with each model's state; "too_open" (the role would trust another
 * Rovara company), "refused" or "unavailable" saves nothing. Without it, Bedrock can't be connected (fail closed).
 */
export type BedrockCheck = (cid: string, connection: BedrockConnection) => Promise<{
    result: "ok" | "too_open" | "refused" | "unavailable";
    models?: Record<string, BedrockModelCheck>;
}>;
/**
 * The provider key test (provider-key-check.ts, widened by PRODUCT-AI S1), run before an OpenAI, OpenRouter, Anthropic
 * or Gemini key is sealed on connect and on rotate, for every owner (a company's coding keys and a project's product keys). "ok" saves;
 * "refused" or "unavailable" saves nothing. Absent: a key is saved untested, as before.
 */
export interface ProductKeyStoreOptions {
    table: ProductKeyTable;
    sealer: ProductKeySealer;
    fingerprint: ProductKeyFingerprinter;
    now?: () => number;
    providers?: readonly ProductProvider[];
    vertexCheck?: VertexCheck;
    bedrockCheck?: BedrockCheck;
    keyCheck?: ProviderKeyCheck;
}
interface Change {
    iss: string;
    cid: string;
    owner: string;
    requestId: string;
    expectedRevision: number;
    actor: ProductActor;
}
export declare class ProductKeyStore {
    #private;
    private readonly options;
    constructor(options: ProductKeyStoreOptions);
    view(iss: string, cid: string, owner: string): Promise<ProductKeysView>;
    /** The project's product caps (its own or the defaults, clamped by the company ceiling), whether or not a source is connected. */
    capsFor(iss: string, cid: string, project: string): Promise<{
        caps: ProductCaps;
        companyMonthMicros?: number;
    }>;
    /** The project's OWN source for a provider (never a company source: PRODUCT-AI S4), with clamped caps. The company document is read only for the ceiling. */
    resolve(iss: string, cid: string, project: string, provider: ProductProvider): Promise<ProductSourceResolution | undefined>;
    /**
     * A project's eval budget (its own or the default) and its current approval record with its state now, for the eval hold
     * (eval-approvals.ts). Never a key. A withdrawal row that can't be read or parsed fails the read (unavailable): never a guess.
     */
    evalFor(iss: string, cid: string, project: string): Promise<{
        budget?: EvalBudget;
        approval?: StoredEvalApproval;
        approvalState?: EvalApprovalState;
    }>;
    /** The company's learning account for a provider (LEARNING_OWNER), or undefined. Never the key. */
    learningSource(iss: string, cid: string, provider: LearningKeyProvider): Promise<ProductSourceResolution | undefined>;
    /**
     * DEC 238: the company's own Bedrock connection (its one company-level `bedrock` source), or undefined. Never the connection
     * itself: the agent route opens it with useKey after it is admitted.
     */
    companyBedrock(iss: string, cid: string): Promise<ProductSourceResolution | undefined>;
    /**
     * PRODUCT-EVAL-APPROVER-REREAD: the settings service learned that this person's membership or role changed, so every eval approval they made up
     * to now stops counting at once, in every project of the company (the stage hold reads this row with the approval). One
     * conditional write on the company's withdrawal row; entries older than twice the approval's freshness are dropped (their
     * approvals are stale anyway), and past APPROVAL_WITHDRAWALS_MAX people every approval made up to now is withdrawn. Throws
     * (unavailable) when it could not be saved: the caller must not report the change as done.
     */
    withdrawApprovals(iss: string, cid: string, personId: string): Promise<void>;
    /** The ONLY way out for a key: the gateway's product route, after the hold. Undefined when the row is gone or not current. */
    useKey(iss: string, cid: string, resolution: ProductSourceResolution): Promise<string | undefined>;
    connect(change: Change & {
        sourceId: string;
        provider: ProductProvider;
        key: string;
    }): Promise<ProductKeysView>;
    rotate(change: Change & {
        sourceId: string;
        key: string;
    }): Promise<ProductKeysView>;
    /**
     * Runs the Bedrock connection test again for the SAVED connection of this source and records each model's new state and the time.
     * The connection and its key are not touched (no new version, no new role claim); the document's revision moves, so a stale caller is refused.
     * A role found too open or refused changes nothing: the error says so and the last saved result stays.
     */
    recheckBedrock(change: Change & {
        sourceId: string;
    }): Promise<ProductKeysView>;
    /** Removal schedules the key's deletion with a 7-day recovery window. */
    remove(change: Change & {
        sourceId: string;
    }): Promise<ProductKeysView>;
    /** Restores a removed source inside its window, with the same key. After the window: not found. */
    recover(change: Change & {
        sourceId: string;
    }): Promise<ProductKeysView>;
    setCaps(change: Change & {
        caps: ProductCaps;
    }): Promise<ProductKeysView>;
    setCeiling(change: Change & {
        ceiling: ProductCeiling;
    }): Promise<ProductKeysView>;
    /** The project's eval budget per stage run (DEC 203). Same roles as the project's caps. */
    setEvalBudget(change: Change & {
        budget: EvalBudget;
    }): Promise<ProductKeysView>;
    /**
     * Records (or with null, withdraws) the project's approved eval spend. The approver is the actor: the settings route checked
     * that person's role with Code just before. A company admin approves as "admin", a project maintainer as "maintainer".
     * `roleCheckedAt`: when that role check began. The approval counts from then, not from the save, so a withdrawal made while
     * the check was in flight (withdrawApprovals) still catches it, and its freshness runs from what Code said.
     */
    setEvalApproval(change: Change & {
        approval: Omit<StoredEvalApproval, "approver" | "role" | "approvedAt"> | null;
        provider: string;
        roleCheckedAt?: number;
    }): Promise<ProductKeysView>;
    /** After a provider 401/403 on a product call, for the settings page. Never throws; a lost race is dropped. */
    recordWarning(iss: string, cid: string, resolution: ProductSourceResolution, status: 401 | 403): Promise<void>;
}
export {};
