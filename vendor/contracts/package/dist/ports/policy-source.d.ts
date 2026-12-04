import { type PolicyOperatorOptions, type PolicyResolveRequest, type ResolvedPolicy } from "../policy.js";
/** An opaque, adapter-issued scope. Only the adapter maps it to a company/project/branch.
 * It is not an authorization credential: authenticate the caller before issuing this key.
 */
export interface PolicyScope {
    readonly key: string;
}
export interface PolicySource {
    resolve(scope: PolicyScope, request: PolicyResolveRequest): Promise<ResolvedPolicy>;
}
export type { PolicyResolveRequest, ResolvedPolicy } from "../policy.js";
export interface PolicyRowsRead {
    readonly scope: PolicyScope;
    readonly rows: unknown;
}
/** Return { scope, rows: {} } for an authorized scope without rows; undefined for missing/foreign scopes.
 * Never query another company's rows while serving this scope. No default-company fallback or cache.
 */
export type PolicyRowsReader = (scope: PolicyScope) => Promise<PolicyRowsRead | undefined>;
/** Operator options come from installation configuration, never the row reader or resolve request. */
export declare function createRowsPolicySource(read: PolicyRowsReader, operator?: PolicyOperatorOptions): PolicySource;
/** Code laptop compatibility: no stored rows, no preset implicitly selected. */
export declare function createDefaultPolicySource(operator?: PolicyOperatorOptions): PolicySource;
