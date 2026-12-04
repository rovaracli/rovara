import { z } from "zod";
export declare const ACTING_IDENTITY_MODES: readonly ["service", "on-behalf-of"];
export declare const ActingIdentityModeSchema: z.ZodEnum<{
    service: "service";
    "on-behalf-of": "on-behalf-of";
}>;
export type ActingIdentityMode = z.infer<typeof ActingIdentityModeSchema>;
export declare const DEFAULT_ACTING_IDENTITY_MODE: ActingIdentityMode;
/** What a plug-in says about acting identity. */
export declare const ActingIdentityCapabilitiesSchema: z.ZodObject<{
    service: z.ZodBoolean;
    delegation: z.ZodBoolean;
}, z.core.$strict>;
export type ActingIdentityCapabilities = z.infer<typeof ActingIdentityCapabilitiesSchema>;
/** One plug-in's setting, chosen by a company admin. */
export declare const ActingIdentityPolicySchema: z.ZodObject<{
    plugin: z.ZodString;
    mode: z.ZodEnum<{
        service: "service";
        "on-behalf-of": "on-behalf-of";
    }>;
}, z.core.$strict>;
export type ActingIdentityPolicy = z.infer<typeof ActingIdentityPolicySchema>;
/** The words every write by the service identity carries, so a reader of the host sees who asked and who approved. Names are for people; ids are Rovara's. */
export declare const AttributionSchema: z.ZodObject<{
    requestedBy: z.ZodObject<{
        name: z.ZodString;
        personId: z.ZodString;
    }, z.core.$strict>;
    approvedBy: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        personId: z.ZodString;
    }, z.core.$strict>>;
    taskId: z.ZodString;
}, z.core.$strict>;
export type Attribution = z.infer<typeof AttributionSchema>;
export type ActingIdentityRefusal = "mode_not_offered" | "plugin_cannot_act_as_service" | "plugin_has_no_delegation";
/**
 * Whether a plug-in may be set to a mode. `service` needs the plug-in to act as a service; `on-behalf-of` needs the host to offer delegation. A refusal
 * says why, from a fixed list. The answer never depends on the person asking.
 */
export declare function actingIdentityModeAllowed(capabilities: ActingIdentityCapabilities, mode: string): {
    ok: true;
    mode: ActingIdentityMode;
} | {
    ok: false;
    reason: ActingIdentityRefusal;
};
/** What a delegated credential may be used for. Only one task's writes: never an approval, a merge, or anything else. */
export declare const DELEGATED_PURPOSES: readonly ["task-write"];
export declare const DelegatedPurposeSchema: z.ZodEnum<{
    "task-write": "task-write";
}>;
export type DelegatedPurpose = z.infer<typeof DelegatedPurposeSchema>;
/** A delegated grant lives at most this long, however long the host would honour it. */
export declare const DELEGATED_GRANT_MAX_LIFETIME_MS: number;
/**
 * What a delegated credential was granted for: one task's writes at one plug-in, by one person, from `issuedAt` until `expiresAt` (epoch milliseconds). The
 * lifetime is capped, and a grant that outlives the host's own credential (`hostExpiresAt`) does not parse.
 */
export declare const DelegatedGrantSchema: z.ZodObject<{
    plugin: z.ZodString;
    taskId: z.ZodString;
    grantedBy: z.ZodString;
    purpose: z.ZodEnum<{
        "task-write": "task-write";
    }>;
    issuedAt: z.ZodNumber;
    expiresAt: z.ZodNumber;
    hostExpiresAt: z.ZodNumber;
}, z.core.$strict>;
export type DelegatedGrant = z.infer<typeof DelegatedGrantSchema>;
export type DelegatedRefusal = "expired" | "other_task" | "other_plugin" | "not_a_task_write" | "not_granted_by_a_task_person";
/**
 * Whether a delegated credential may be used for this call. It serves only the writes of the task it was granted for, at the plug-in it was granted for, before it
 * expires, and only when the person who granted it is the one who started the task or the one who approved its plan: so it never serves a task the person did
 * not start or approve, whoever minted the grant. An approval, a merge or any other purpose is refused.
 */
export declare function delegatedUseAllowed(grant: DelegatedGrant, use: {
    plugin: string;
    taskId: string;
    purpose: string;
    now: number;
    requestedBy: string;
    approvedBy?: string;
}): {
    ok: true;
} | {
    ok: false;
    reason: DelegatedRefusal;
};
