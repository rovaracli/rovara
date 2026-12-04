import { z } from "zod";
import { PolicyResolveRequestSchema, PolicyRowsSchema, policyDataObject, resolvePolicy } from "../policy.js";
const scopeSchema = z.unknown().refine(policyDataObject).pipe(z.object({ key: z.string().min(1).max(256).regex(/^[a-zA-Z0-9_:/.-]+$/u) }).strict());
const readSchema = z.unknown().refine(policyDataObject).pipe(z.object({ scope: scopeSchema, rows: PolicyRowsSchema }).strict());
/** Operator options come from installation configuration, never the row reader or resolve request. */
export function createRowsPolicySource(read, operator = {}) {
    return {
        async resolve(scope, request) {
            try {
                const checkedScope = scopeSchema.parse(scope);
                const checkedRequest = PolicyResolveRequestSchema.parse(request);
                // A retained copy prevents even a reader mutating its argument from changing the expected scope.
                const key = checkedScope.key;
                const found = readSchema.parse(await read(Object.freeze({ key })));
                if (found.scope.key !== key)
                    throw new Error("policy_unavailable");
                const result = resolvePolicy({ ...found.rows, ...checkedRequest }, operator);
                if (result.status === "refused")
                    throw new Error("policy_unavailable");
                return result;
            }
            catch {
                // Identical fixed refusal for absent, foreign, unreadable and malformed rows. Never echo reader errors.
                throw new Error("policy_unavailable");
            }
        },
    };
}
/** Code laptop compatibility: no stored rows, no preset implicitly selected. */
export function createDefaultPolicySource(operator = {}) {
    return createRowsPolicySource(async (scope) => ({ scope, rows: {} }), operator);
}
