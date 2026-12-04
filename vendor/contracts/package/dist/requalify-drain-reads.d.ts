/**
 * The attributes the renewal's drain reads (AR-3), and nothing more. One list per read; `requalifyDrainStatus` builds each read's
 * ProjectionExpression from its list, and the renewal role's `DrainRead` statement (infra/lib/runtime-requalify.ts) allows exactly the union
 * (`dynamodb:Attributes`) and only reads that name their attributes (`dynamodb:Select`). A test runs the real reads and compares.
 *
 * A read that names attributes outside its list, or none at all, is refused by IAM; the drain then throws and never counts 0.
 */
export declare const REQUALIFY_DRAIN_READS: {
    /** The READY sessions, read through the bySessionState index (it projects ALL attributes, so any of these is available there). `companyId`: the company a core session's rows are keyed under (server-written). */
    readonly sessions: readonly ["workspaceId", "companyId"];
    /** The core engine's in-use marks (`CORE_ENGINE_IN_USE`, written only by the core's start): the companies whose operations may sit under company keys. */
    readonly coreCompanies: readonly ["orgId"];
    /** A workspace's operations: the kind, the mode, the admission's kind, the status and the two times that tell a stale one. */
    readonly operations: readonly ["entityType", "workflowMode", "workflowE2EAdmission", "status", "updatedAt", "createdAt"];
    /** The setup-run markers the drain finds the running setups by. */
    readonly setupMarkers: readonly ["setupExecutionId", "until"];
    /** A setup execution's record: only its state. */
    readonly setupExecution: readonly ["state"];
};
export type RequalifyDrainRead = keyof typeof REQUALIFY_DRAIN_READS;
/** The union of every read's attributes, sorted: what the IAM statement allows. */
export declare const REQUALIFY_DRAIN_READ_ATTRIBUTES: readonly string[];
/**
 * The ProjectionExpression of one drain read. Every attribute is aliased (`#drain0`, ...): `status` and `state` are DynamoDB reserved words, and one rule for all keeps a new
 * attribute from needing a special case.
 */
export declare function requalifyDrainProjection(read: RequalifyDrainRead): {
    ProjectionExpression: string;
    ExpressionAttributeNames: Record<string, string>;
};
/**
 * The key attributes of the State table and of its bySessionState index. DynamoDB requires every primary-key and index-key attribute of the table and the indexes named in the policy to
 * be in `dynamodb:Attributes` whenever that condition is used, or it cannot run the read (the reads use all four: pk and sk in the key conditions and the GetItem's Key, sessionState in the
 * sessions query). The code does not project them. A contract test ties this list to the synthesized table's and index's KeySchema, so a renamed key fails CI.
 */
export declare const REQUALIFY_DRAIN_KEY_ATTRIBUTES: readonly string[];
/** What the DrainRead statement allows in `dynamodb:Attributes`: the projected attributes plus the key attributes, sorted. */
export declare const REQUALIFY_DRAIN_ALLOWED_ATTRIBUTES: readonly string[];
