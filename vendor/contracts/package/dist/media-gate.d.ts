import { type TestEnvAccount } from "./test-environment.js";
import type { EVIDENCE_WITHHELD_REASONS } from "./evidence.js";
export type MediaKind = "video" | "trace";
export type MediaWithheldReason = Extract<(typeof EVIDENCE_WITHHELD_REASONS)[number], "account_not_run_scoped" | "tier_not_allowed" | "data_not_synthetic" | "company_setting_off" | "revocation_not_confirmed">;
export interface MediaGateInput {
    /** What the approved environment asks to capture. */
    capture: {
        video: boolean;
        traces: boolean;
    };
    tier: "sandbox" | "preview" | "shared";
    /** The approved environment's accounts, by provisioner. */
    accounts: ReadonlyArray<Pick<TestEnvAccount, "provisioner" | "profileId">>;
    /** The run's data, as the data guard reports it. Anything but "synthetic" refuses. */
    data: "synthetic" | "unknown" | "real";
    /** The company's less-safe settings (a second person, a fresh sign-in), per kind. */
    companyAllows: {
        video: boolean;
        trace: boolean;
    };
    /** Only at publication: the broker's own proof that the accounts were revoked, their sessions ended and replayed credentials refused. Absent at admission (not known yet); `evaluatePublicationGate` requires `true`. */
    revocationConfirmed?: boolean | undefined;
}
export interface MediaGateResult {
    /** Per kind: may it be captured (admission) or kept (publication). */
    allowed: Record<MediaKind, boolean>;
    /** The reason a kind that was asked for is refused: the first failing condition. */
    reasons: Partial<Record<MediaKind, MediaWithheldReason>>;
    /** The tier rule on its own. */
    tierAllowed: boolean;
}
/**
 * Tier rule (Opus review I1). Video and traces are kept ONLY where the app and its data are the round's own and die with it: tier 1 (sandbox) and tier 2 (a per-task preview environment). A shared
 * pre-prod environment (tier 3) is refused whatever its accounts: a trace keeps every response body and the on-screen text, which there include other users' records, admin pages, third-party keys in
 * bundles and internal hostnames, none of which revocation neutralises, and until the data guard (E10) MEASURES synthetic data the "synthetic" input is only the environment's own declaration.
 * OWNER-VISIBLE DEFAULT: media is off in tier 3 for now. Turning it on needs E10's measured data check plus a per-environment secret list registered with the redactor, and a decision recorded in DECISIONS.md.
 */
export declare function mediaTierAllowed(tier: MediaGateInput["tier"]): boolean;
export declare function evaluateMediaGate(input: MediaGateInput): MediaGateResult;
/**
 * The gate at PUBLICATION (Opus review I2): the same conditions as admission, re-applied in full (accounts, tier, the data check, the company setting), and the revocation proof must be exactly `true`.
 * Anything else, an `undefined` from a caller that forgot it included, is "revocation_not_confirmed". Admission may leave the proof open because it is not known yet; publication may not.
 */
export declare function evaluatePublicationGate(input: Omit<MediaGateInput, "revocationConfirmed"> & {
    revocationConfirmed: boolean | undefined;
}): MediaGateResult;
