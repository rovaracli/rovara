// Lane H (plan v3.2 section 7.5): "what are the company's values?" over a `PolicySource`. The answer's locks can only make a resolved value stricter (each field by its own direction).
// Read with a short cache: an answer is used until its own expiry; when a refresh gets no answer, the last good answer is used for a few more minutes (five by
// default), and after that the strictest default applies, which is the source's fixed refusal (`policy_unavailable`): nothing runs on unknown company values.
import { applyCompanyBounds, PolicyRowsSchema } from "../policy.js";
import { POLICY_HOOK_VALUES_GRACE_SECONDS } from "../policy-hook.js";
const unavailable = () => new Error("policy_unavailable");
export function withPolicyHookValues(base, ask, options) {
    const now = options.now ?? Date.now;
    const graceMs = options.graceMs ?? POLICY_HOOK_VALUES_GRACE_SECONDS * 1000;
    const maxEntries = options.maxEntries ?? 1000;
    const cache = new Map();
    const pending = new Map();
    async function fetchLocks(companyId, projectName) {
        try {
            const answer = await ask(companyId, projectName);
            // Invalid or expired answers are never interpreted as an empty set of bounds.
            if (answer === undefined || !Number.isFinite(answer.expiresAt) || answer.expiresAt <= now() || !PolicyRowsSchema.safeParse({ companyLocks: answer.locks }).success)
                return undefined;
            return { locks: Object.freeze({ ...answer.locks }), expiresAt: answer.expiresAt };
        }
        catch {
            return undefined;
        }
    }
    async function locksFor(companyId, projectName) {
        const key = `${companyId}\u0000${projectName ?? ""}`;
        const cached = cache.get(key);
        if (cached !== undefined && now() < cached.expiresAt)
            return cached.locks;
        let inflight = pending.get(key);
        if (inflight === undefined) {
            inflight = fetchLocks(companyId, projectName).finally(() => pending.delete(key));
            pending.set(key, inflight);
        }
        const fresh = await inflight;
        if (fresh !== undefined) {
            cache.delete(key);
            cache.set(key, fresh);
            while (cache.size > maxEntries)
                cache.delete(cache.keys().next().value);
            return fresh.locks;
        }
        if (cached !== undefined && now() < cached.expiresAt + graceMs)
            return cached.locks;
        return undefined;
    }
    return {
        async resolve(scope, request) {
            const resolved = await base.resolve(scope, request);
            // Refused and switched-off results stand as they are: there is nothing looser to tighten.
            if (resolved.status !== "resolved")
                return resolved;
            const target = options.scopeOf(scope);
            if (target === undefined)
                throw unavailable();
            const locks = await locksFor(target.companyId, target.projectName);
            if (locks === undefined)
                throw unavailable();
            const bounded = applyCompanyBounds(resolved, locks, {}, request.taskRaises, true);
            if (bounded.status === "refused")
                throw unavailable();
            return bounded;
        },
    };
}
