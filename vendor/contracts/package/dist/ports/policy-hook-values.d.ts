import type { PolicyScope as PolicySourceScope, PolicySource } from "./policy-source.js";
/** Asks the company rules service for one company's (and project's) locks. Undefined: no answer. `expiresAt` is the answer's own expiry (ms). */
export type PolicyHookValuesAsker = (companyId: string, projectName: string | undefined) => Promise<{
    locks: Readonly<Record<string, unknown>>;
    expiresAt: number;
} | undefined>;
export interface PolicyHookValuesOptions {
    /** The company and project a scope stands for, as the adapter that issued the scope knows it. Undefined: refuse. */
    scopeOf: (scope: PolicySourceScope) => {
        companyId: string;
        projectName?: string;
    } | undefined;
    now?: () => number;
    graceMs?: number;
    /** At most this many companies and projects are remembered. */
    maxEntries?: number;
}
export declare function withPolicyHookValues(base: PolicySource, ask: PolicyHookValuesAsker, options: PolicyHookValuesOptions): PolicySource;
