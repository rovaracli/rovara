// IF2, decision 160: a company account may issue short-lived credentials for ONE named purpose.
import { z } from "zod";
import { SecretValue } from "./model-keys.js";
export const CLOUD_ACCOUNT_PURPOSES = ["invoke_only_endpoint", "device_farm_project", "recording_bucket", "test_account_confirm"];
export const CloudAccountPurposeSchema = z.enum(CLOUD_ACCOUNT_PURPOSES);
export const CLOUD_ACCOUNT_MAX_LIFETIME_SECONDS = 3600;
const CLOCK_SKEW_MARGIN_SECONDS = 60;
/** The same fixed refusal for missing accounts, wrong companies/purposes, invalid credentials and provider failures. No input, cause or provider error. */
export class CloudAccountRefusedError extends Error {
    constructor() {
        super("cloud account unavailable");
        this.name = "CloudAccountRefusedError";
    }
}
const CredentialsSchema = z.object({
    provider: z.literal("aws"),
    accessKeyId: z.instanceof(SecretValue),
    secretAccessKey: z.instanceof(SecretValue),
    sessionToken: z.instanceof(SecretValue),
    expiresAt: z.number().int().nonnegative(),
}).strict();
/** Check immediately before returning provider material (after awaiting I/O), and again before using a held credential. Clock units are seconds. */
export function assertCloudAccountCredentials(value, nowSeconds) {
    const parsed = CredentialsSchema.safeParse(value);
    if (!parsed.success || !Number.isSafeInteger(nowSeconds) || nowSeconds < 0)
        throw new CloudAccountRefusedError();
    const lifetime = parsed.data.expiresAt - nowSeconds;
    if (lifetime <= 0 || lifetime > CLOUD_ACCOUNT_MAX_LIFETIME_SECONDS + CLOCK_SKEW_MARGIN_SECONDS)
        throw new CloudAccountRefusedError();
}
