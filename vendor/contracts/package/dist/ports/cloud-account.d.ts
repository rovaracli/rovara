import { z } from "zod";
import type { OrgId } from "../browser-ids.js";
import { SecretValue } from "./model-keys.js";
import type { ExternalAccountRef } from "./policy.js";
export declare const CLOUD_ACCOUNT_PURPOSES: readonly ["invoke_only_endpoint", "device_farm_project", "recording_bucket", "test_account_confirm"];
export declare const CloudAccountPurposeSchema: z.ZodEnum<{
    invoke_only_endpoint: "invoke_only_endpoint";
    device_farm_project: "device_farm_project";
    recording_bucket: "recording_bucket";
    test_account_confirm: "test_account_confirm";
}>;
export type CloudAccountPurpose = z.infer<typeof CloudAccountPurposeSchema>;
export declare const CLOUD_ACCOUNT_MAX_LIFETIME_SECONDS = 3600;
/** Provider-discriminated credentials; AWS is the only approved member today. Never persist or log revealed material. */
export type CloudAccountCredentials = {
    readonly provider: "aws";
    readonly accessKeyId: SecretValue;
    readonly secretAccessKey: SecretValue;
    readonly sessionToken: SecretValue;
    /** Unix seconds. Expired at now is refused; the 3600-second maximum allows 60 seconds of clock skew, never shortened. */
    readonly expiresAt: number;
};
/** The same fixed refusal for missing accounts, wrong companies/purposes, invalid credentials and provider failures. No input, cause or provider error. */
export declare class CloudAccountRefusedError extends Error {
    constructor();
}
/** Check immediately before returning provider material (after awaiting I/O), and again before using a held credential. Clock units are seconds. */
export declare function assertCloudAccountCredentials(value: unknown, nowSeconds: number): asserts value is CloudAccountCredentials;
/** Every method must validate companyId with OrgIdSchema and refuse an invalid id before accessing provider state. */
export interface CloudAccount {
    /**
     * Resolve the full reference inside companyId on every call. No fallback to another company or purpose.
     * The adapter must restrict the provider credentials to exactly this purpose's configured resource/permissions;
     * this enum alone does not impose a provider policy. Refuse if that restriction cannot be guaranteed.
     * Validate with assertCloudAccountCredentials immediately before returning; the provider must match accountRef.provider. All secret fields stay SecretValue.
     * No credential persistence. Failures throw CloudAccountRefusedError, never an upstream error or free text.
     */
    credentialsFor(companyId: OrgId, accountRef: ExternalAccountRef, purpose: CloudAccountPurpose): Promise<CloudAccountCredentials>;
    /** Resolve and check this company's connection without returning/issuing credentials. Success is void; every failure is CloudAccountRefusedError. */
    testConnection(companyId: OrgId, accountRef: ExternalAccountRef): Promise<void>;
    /** Stable for this company across its accounts; never reuse another company's external id. Unavailable/invalid scope throws CloudAccountRefusedError. */
    externalIdFor(companyId: OrgId): Promise<string>;
}
