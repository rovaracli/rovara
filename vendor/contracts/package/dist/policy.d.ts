import { z } from "zod";
export type PolicyValue = string | number | boolean | null;
export interface PolicyField {
    readonly id: string;
    readonly kind: "ordered_enum" | "number" | "boolean";
    readonly order?: readonly string[];
    readonly companyBound: "minimum" | "limit";
    readonly stricter: "higher" | "lower";
    readonly raisable: boolean;
    readonly measured: boolean;
    readonly lockable: boolean;
    readonly ceilinged: boolean;
    readonly today: PolicyValue;
    readonly compatibility?: boolean;
}
/** Stable display order. Company minima raise carefulness; limits cap spending and repair attempts. */
export declare const POLICY_FIELDS: readonly PolicyField[];
/**
 * M4a slice 2 (DEC 236j and the page-only rule): who may CHANGE each setting. A field that changes cost (model or machine spend, test or review work) or an approval (what
 * Rovara may push or run on its own) is changed only from the Rovara website's own client (owner DEC 254zzz91; DEC 254zzz73 removed the step-up that came with it): the CLI's token or an AI tool's cannot.
 * `api_ok` is for a field that only decides what Rovara reports or offers a person to press. Every field in POLICY_FIELDS must be listed (a contract test pins that), and a field
 * nobody listed is page-only, so a new field is safe before anyone classifies it.
 */
export declare const POLICY_FIELD_SURFACES: Readonly<Record<string, "page_only" | "api_ok">>;
/** True unless the field is listed as `api_ok` (unknown, inherited and pollution names are page-only). */
export declare function policyFieldPageOnly(fieldId: string): boolean;
/** default is Q1's explicit compatibility origin; company_ceiling/install_off are §3.2 steps 7/8 additions. */
export declare const POLICY_ORIGINS: readonly ["rovara_default", "default", "preset", "measured", "changed_here", "changed_for_branch", "branch_rule", "path_rule", "task_raise", "company_lock", "company_ceiling", "company_minimum", "company_limit", "install_off"];
export type PolicyOrigin = typeof POLICY_ORIGINS[number];
export type PolicyValues = Readonly<Record<string, PolicyValue>>;
export interface ResolvedPolicyValue {
    value: PolicyValue;
    origin: PolicyOrigin;
    branch?: string;
    rule?: string;
    clampedBy?: "company_lock" | "company_ceiling" | "company_minimum" | "company_limit";
    companyBound?: {
        kind: "minimum" | "limit";
        value: PolicyValue;
    };
    reason?: "raised to the company limit";
}
export type PolicyIssue = "invalid_input" | "invalid_pattern" | "not_measured" | "not_ceilinged" | "not_raisable" | "not_upward" | "no_ceiling" | "conflicting_bounds" | "work_limit";
/** Refused results have no values; disabled results have only nulls. Check status before acting. */
export interface ResolvedPolicy {
    status: "resolved" | "disabled" | "refused";
    values: Record<string, ResolvedPolicyValue>;
    issues: PolicyIssue[];
}
/** Reject accessors, inherited data and symbol keys before zod reads a value. Strict schemas reject all unknown keys, including pollution keys. */
export declare function policyDataObject(value: unknown): value is Record<string, unknown>;
export declare const PolicyRowsSchema: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
    preset: z.ZodOptional<z.ZodEnum<{
        lightweight: "lightweight";
        balanced: "balanced";
        careful: "careful";
    }>>;
    measured: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    project: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    branchOverrides: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        branch: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    branchRules: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        pattern: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    pathRules: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        pattern: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    companyLocks: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    companyCeilings: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
}, z.core.$strict>>;
export declare const PolicyResolveRequestSchema: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
    branch: z.ZodOptional<z.ZodString>;
    changedPaths: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodString>>>;
    taskRaises: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
}, z.core.$strict>>;
declare const inputSchema: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
    branch: z.ZodOptional<z.ZodString>;
    changedPaths: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodString>>>;
    taskRaises: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    preset: z.ZodOptional<z.ZodEnum<{
        lightweight: "lightweight";
        balanced: "balanced";
        careful: "careful";
    }>>;
    measured: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    project: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    branchOverrides: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        branch: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    branchRules: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        pattern: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    pathRules: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        pattern: z.ZodString;
        values: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
            [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>>>;
    companyLocks: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
    companyCeilings: z.ZodOptional<z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
        [x: string]: z.ZodOptional<z.ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>;
    }, z.core.$strict>>>;
}, z.core.$strict>>;
declare const operatorSchema: z.ZodPipe<z.ZodUnknown & z.ZodType<Record<string, unknown>, unknown, z.core.$ZodTypeInternals<Record<string, unknown>, unknown>>, z.ZodObject<{
    installOff: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>>;
/** Trusted installation configuration, supplied separately from customer rows and task requests. */
export type PolicyOperatorOptions = z.infer<typeof operatorSchema>;
export type PolicyRows = z.infer<typeof PolicyRowsSchema>;
export type PolicyResolveRequest = z.infer<typeof PolicyResolveRequestSchema>;
export type PolicyResolveInput = z.infer<typeof inputSchema>;
/** Whether `candidate` is stricter than `current` for this field, by the field's own direction (null is "no rule", never stricter). False for an unknown field. */
export declare function stricterPolicyValue(fieldId: string, candidate: PolicyValue, current: PolicyValue): boolean;
/** Total over untrusted data, pure and deterministic. No storage, clocks, environment, repo files or network. */
export declare function resolvePolicy(input: unknown, operator?: unknown): ResolvedPolicy;
/** The one company-bound clamp. Pure, validated and shared by row resolution and hook resolution.
 * Existing bounds travel with the values, so a later hook can tighten but cannot undo them.
 * `retryRaises` is for budget raises a base PolicySource refused only because it had no ceiling.
 */
export declare function applyCompanyBounds(resolved: ResolvedPolicy, companyLocks?: PolicyValues, companyCeilings?: PolicyValues, taskRaises?: PolicyValues, retryRaises?: boolean): ResolvedPolicy;
export {};
