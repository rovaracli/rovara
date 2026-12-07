import { z } from "zod";
export declare const SAVED_ENV_PANEL_REBUILD_REASONS: readonly ["no_image", "key_changed", "max_age", "stale", "reset"];
export declare const SavedEnvPanelReasonSchema: z.ZodEnum<{
    reset: "reset";
    stale: "stale";
    no_image: "no_image";
    key_changed: "key_changed";
    max_age: "max_age";
}>;
export type SavedEnvPanelReason = z.infer<typeof SavedEnvPanelReasonSchema>;
/** The words a failed build may be shown as. The server maps anything else to "failed", so no text of a builder, a log or a person reaches the page. */
export declare const SAVED_ENV_PANEL_FAILURES: readonly ["not_proved", "not_approved", "not_fresh", "not_default_branch", "secrets_found", "unsafe_tree", "no_push_session", "build_failed", "push_failed", "digest_mismatch", "base_not_pinned", "prove_failed", "fresh_sandbox_failed", "wrong_commits", "wrong_manifest", "wrong_repository", "repository_mismatch", "failed"];
export declare const SavedEnvPanelFailureSchema: z.ZodEnum<{
    not_proved: "not_proved";
    not_approved: "not_approved";
    not_fresh: "not_fresh";
    not_default_branch: "not_default_branch";
    secrets_found: "secrets_found";
    unsafe_tree: "unsafe_tree";
    no_push_session: "no_push_session";
    build_failed: "build_failed";
    push_failed: "push_failed";
    digest_mismatch: "digest_mismatch";
    base_not_pinned: "base_not_pinned";
    prove_failed: "prove_failed";
    fresh_sandbox_failed: "fresh_sandbox_failed";
    failed: "failed";
    wrong_commits: "wrong_commits";
    wrong_manifest: "wrong_manifest";
    wrong_repository: "wrong_repository";
    repository_mismatch: "repository_mismatch";
}>;
export declare const SavedEnvPanelSchema: z.ZodObject<{
    health: z.ZodEnum<{
        healthy: "healthy";
        needs_repair: "needs_repair";
        never_proved: "never_proved";
    }>;
    image: z.ZodOptional<z.ZodObject<{
        builtAt: z.ZodString;
        ageDays: z.ZodNumber;
        status: z.ZodEnum<{
            stale: "stale";
            ready: "ready";
        }>;
    }, z.core.$strict>>;
    rebuild: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            queued: "queued";
            running: "running";
        }>;
        reason: z.ZodEnum<{
            reset: "reset";
            stale: "stale";
            no_image: "no_image";
            key_changed: "key_changed";
            max_age: "max_age";
        }>;
    }, z.core.$strict>>;
    lastRebuildReason: z.ZodOptional<z.ZodEnum<{
        reset: "reset";
        stale: "stale";
        no_image: "no_image";
        key_changed: "key_changed";
        max_age: "max_age";
    }>>;
    lastFailure: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        reason: z.ZodEnum<{
            not_proved: "not_proved";
            not_approved: "not_approved";
            not_fresh: "not_fresh";
            not_default_branch: "not_default_branch";
            secrets_found: "secrets_found";
            unsafe_tree: "unsafe_tree";
            no_push_session: "no_push_session";
            build_failed: "build_failed";
            push_failed: "push_failed";
            digest_mismatch: "digest_mismatch";
            base_not_pinned: "base_not_pinned";
            prove_failed: "prove_failed";
            fresh_sandbox_failed: "fresh_sandbox_failed";
            failed: "failed";
            wrong_commits: "wrong_commits";
            wrong_manifest: "wrong_manifest";
            wrong_repository: "wrong_repository";
            repository_mismatch: "repository_mismatch";
        }>;
    }, z.core.$strict>>;
    canReset: z.ZodBoolean;
    enabled: z.ZodOptional<z.ZodBoolean>;
    canChangeSetting: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type SavedEnvPanel = z.infer<typeof SavedEnvPanelSchema>;
export declare const SavedEnvPanelReaderSchema: z.ZodType<{
    health: "unknown" | "healthy" | "needs_repair" | "never_proved";
    canReset: boolean;
    image?: ({
        builtAt: string;
        ageDays: number;
        status: "unknown" | "stale" | "ready";
    } & {
        [other: string]: unknown;
    }) | undefined;
    rebuild?: ({
        state: "unknown" | "queued" | "running";
        reason: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age";
    } & {
        [other: string]: unknown;
    }) | undefined;
    lastRebuildReason?: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age" | undefined;
    lastFailure?: ({
        at: string;
        reason: "unknown" | "not_proved" | "not_approved" | "not_fresh" | "not_default_branch" | "secrets_found" | "unsafe_tree" | "no_push_session" | "build_failed" | "push_failed" | "digest_mismatch" | "base_not_pinned" | "prove_failed" | "fresh_sandbox_failed" | "failed" | "wrong_commits" | "wrong_manifest" | "wrong_repository" | "repository_mismatch";
    } & {
        [other: string]: unknown;
    }) | undefined;
    enabled?: boolean | undefined;
    canChangeSetting?: boolean | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    health: "unknown" | "healthy" | "needs_repair" | "never_proved";
    canReset: boolean;
    image?: ({
        builtAt: string;
        ageDays: number;
        status: "unknown" | "stale" | "ready";
    } & {
        [other: string]: unknown;
    }) | undefined;
    rebuild?: ({
        state: "unknown" | "queued" | "running";
        reason: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age";
    } & {
        [other: string]: unknown;
    }) | undefined;
    lastRebuildReason?: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age" | undefined;
    lastFailure?: ({
        at: string;
        reason: "unknown" | "not_proved" | "not_approved" | "not_fresh" | "not_default_branch" | "secrets_found" | "unsafe_tree" | "no_push_session" | "build_failed" | "push_failed" | "digest_mismatch" | "base_not_pinned" | "prove_failed" | "fresh_sandbox_failed" | "failed" | "wrong_commits" | "wrong_manifest" | "wrong_repository" | "repository_mismatch";
    } & {
        [other: string]: unknown;
    }) | undefined;
    enabled?: boolean | undefined;
    canChangeSetting?: boolean | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const SavedEnvResetBodySchema: z.ZodObject<{
    action: z.ZodLiteral<"reset">;
    requestId: z.ZodString;
}, z.core.$strict>;
export type SavedEnvResetBody = z.infer<typeof SavedEnvResetBodySchema>;
/**
 * `queued`: a rebuild is now waiting (also the answer to the same press sent again); `in_flight`: one is already waiting or running, so nothing was written; `cooldown`: a Reset was asked less than 15 minutes ago;
 * `nothing_to_do`: no approved environment, no code to build from, or the project is archived or turned off (the panel says which by what it shows).
 */
export declare const SavedEnvResetAnswerSchema: z.ZodObject<{
    status: z.ZodEnum<{
        queued: "queued";
        in_flight: "in_flight";
        cooldown: "cooldown";
        nothing_to_do: "nothing_to_do";
    }>;
    panel: z.ZodObject<{
        health: z.ZodEnum<{
            healthy: "healthy";
            needs_repair: "needs_repair";
            never_proved: "never_proved";
        }>;
        image: z.ZodOptional<z.ZodObject<{
            builtAt: z.ZodString;
            ageDays: z.ZodNumber;
            status: z.ZodEnum<{
                stale: "stale";
                ready: "ready";
            }>;
        }, z.core.$strict>>;
        rebuild: z.ZodOptional<z.ZodObject<{
            state: z.ZodEnum<{
                queued: "queued";
                running: "running";
            }>;
            reason: z.ZodEnum<{
                reset: "reset";
                stale: "stale";
                no_image: "no_image";
                key_changed: "key_changed";
                max_age: "max_age";
            }>;
        }, z.core.$strict>>;
        lastRebuildReason: z.ZodOptional<z.ZodEnum<{
            reset: "reset";
            stale: "stale";
            no_image: "no_image";
            key_changed: "key_changed";
            max_age: "max_age";
        }>>;
        lastFailure: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            reason: z.ZodEnum<{
                not_proved: "not_proved";
                not_approved: "not_approved";
                not_fresh: "not_fresh";
                not_default_branch: "not_default_branch";
                secrets_found: "secrets_found";
                unsafe_tree: "unsafe_tree";
                no_push_session: "no_push_session";
                build_failed: "build_failed";
                push_failed: "push_failed";
                digest_mismatch: "digest_mismatch";
                base_not_pinned: "base_not_pinned";
                prove_failed: "prove_failed";
                fresh_sandbox_failed: "fresh_sandbox_failed";
                failed: "failed";
                wrong_commits: "wrong_commits";
                wrong_manifest: "wrong_manifest";
                wrong_repository: "wrong_repository";
                repository_mismatch: "repository_mismatch";
            }>;
        }, z.core.$strict>>;
        canReset: z.ZodBoolean;
        enabled: z.ZodOptional<z.ZodBoolean>;
        canChangeSetting: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const SavedEnvResetAnswerReaderSchema: z.ZodType<{
    status: "unknown" | "queued" | "in_flight" | "cooldown" | "nothing_to_do";
    panel: {
        health: "unknown" | "healthy" | "needs_repair" | "never_proved";
        canReset: boolean;
        image?: ({
            builtAt: string;
            ageDays: number;
            status: "unknown" | "stale" | "ready";
        } & {
            [other: string]: unknown;
        }) | undefined;
        rebuild?: ({
            state: "unknown" | "queued" | "running";
            reason: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age";
        } & {
            [other: string]: unknown;
        }) | undefined;
        lastRebuildReason?: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age" | undefined;
        lastFailure?: ({
            at: string;
            reason: "unknown" | "not_proved" | "not_approved" | "not_fresh" | "not_default_branch" | "secrets_found" | "unsafe_tree" | "no_push_session" | "build_failed" | "push_failed" | "digest_mismatch" | "base_not_pinned" | "prove_failed" | "fresh_sandbox_failed" | "failed" | "wrong_commits" | "wrong_manifest" | "wrong_repository" | "repository_mismatch";
        } & {
            [other: string]: unknown;
        }) | undefined;
        enabled?: boolean | undefined;
        canChangeSetting?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    status: "unknown" | "queued" | "in_flight" | "cooldown" | "nothing_to_do";
    panel: {
        health: "unknown" | "healthy" | "needs_repair" | "never_proved";
        canReset: boolean;
        image?: ({
            builtAt: string;
            ageDays: number;
            status: "unknown" | "stale" | "ready";
        } & {
            [other: string]: unknown;
        }) | undefined;
        rebuild?: ({
            state: "unknown" | "queued" | "running";
            reason: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age";
        } & {
            [other: string]: unknown;
        }) | undefined;
        lastRebuildReason?: "unknown" | "reset" | "stale" | "no_image" | "key_changed" | "max_age" | undefined;
        lastFailure?: ({
            at: string;
            reason: "unknown" | "not_proved" | "not_approved" | "not_fresh" | "not_default_branch" | "secrets_found" | "unsafe_tree" | "no_push_session" | "build_failed" | "push_failed" | "digest_mismatch" | "base_not_pinned" | "prove_failed" | "fresh_sandbox_failed" | "failed" | "wrong_commits" | "wrong_manifest" | "wrong_repository" | "repository_mismatch";
        } & {
            [other: string]: unknown;
        }) | undefined;
        enabled?: boolean | undefined;
        canChangeSetting?: boolean | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
/** SV-1l: the body of `PUT /v1/app/projects/{name}/environment-image/setting`, and its answer (`changed` is false when the project already had that value; nothing is written then). */
export declare const SavedEnvSettingBodySchema: z.ZodObject<{
    enabled: z.ZodBoolean;
}, z.core.$strict>;
export type SavedEnvSettingBody = z.infer<typeof SavedEnvSettingBodySchema>;
export declare const SavedEnvSettingAnswerSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    changed: z.ZodBoolean;
}, z.core.$strict>;
export declare const SavedEnvSettingAnswerReaderSchema: z.ZodType<{
    enabled: boolean;
    changed: boolean;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    enabled: boolean;
    changed: boolean;
} & {
    [other: string]: unknown;
}, unknown>>;
