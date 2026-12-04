import { z } from "zod";
/**
 * When a qualified browser and API runtime registration stops being good, and what an operator does about it (evaluation fix RUN-3).
 *
 * A registration lives at most seven days (`min(challenge + 30 d, qualifiedAt + 7 d)`) and is not good any more once the executor or worker image changes. It used to be renewed only
 * when an operator ran the qualification script, so every project's browser and API checks stopped at once when nobody did. `agentx doctor` and the TEST deploy check say so ahead of
 * time, in these words, naming the expiry time and the exact command.
 *
 * AUTOREQUALIFY (AR-5): an installation with the automatic renewal (CDK context `agentx:autoRequalify`, deployed by the `requalify-infra` unit) renews the registration itself, starting
 * 72 hours before it ends and checking daily, so a notice from an installation that has it means the renewal did not succeed. The script stays as the by-hand path.
 */
/** A registration that expires within this long is warned about (a warning never fails a check). */
export declare const E2E_RUNTIME_EXPIRY_WARNING_MS: number;
/** Within this long the TEST deploy check fails (it always did): a round that long from now would be refused. */
export declare const E2E_RUNTIME_EXPIRY_ERROR_MS: number;
/** The command that qualifies the runtime again and registers it (run from a Rovara checkout, with the operator's AWS profile). */
export declare function e2eRuntimeRenewCommand(input: {
    env: string;
    profile: string;
}): string;
/** The owner's command that starts one automatic renewal now (TEST deploy tooling, `requalify-now` unit; the automatic renewal must be installed). */
export declare function e2eRuntimeRequalifyNowCommand(input: {
    env: string;
    profile: string;
}): string;
/** Added to the full message by a caller that knows the automatic renewal is installed (the TEST deploy check); nobody else names its alarms. */
export declare const E2E_RUNTIME_AUTO_RENEWAL_NOTE = "The automatic renewal is installed here and starts 72 hours before expiry, so this notice means it did not succeed: check the RuntimeRequalify alarms and the last renewal in this check.";
/** The same command with the two values this caller cannot know left for the reader to fill in. */
export declare const E2E_RUNTIME_GENERIC_RENEW_COMMAND: string;
/** `message` is `problem` and the renew command in one line; a caller with a separate place for the fix uses the two parts. */
export type E2ERuntimeExpiryNotice = {
    severity: "error" | "warning";
    problem: string;
    renewCommand: string;
    message: string;
};
/**
 * What to say about a registration that expires at `expiresAt`, or undefined when it is good for 48 hours or more. `subject` opens the sentence (for example the catalog row or
 * `the web runtime`). Already expired and under 24 hours are `error` (the TEST deploy check fails on them; `agentx doctor` shows every notice as a warning); under 48 hours is `warning`.
 * An expiry that cannot be read is an error, never silence.
 */
export declare function e2eRuntimeExpiryNotice(input: {
    subject: string;
    expiresAt: string;
    now: number;
    renewCommand?: string | undefined;
    note?: string | undefined;
}): E2ERuntimeExpiryNotice | undefined;
/**
 * What the control plane answers an administrator who asks about the runtime registrations (`GET /v1/admin/runtime-installation/status`): for each of the web and API kinds of the
 * qualified profile that has a row, its state and when it was qualified and expires. Nothing else of the row (endpoints, digests, evidence) is in it.
 */
export declare const E2ERuntimeStatusSchema: z.ZodObject<{
    rows: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            api: "api";
            web: "web";
        }>;
        profileId: z.ZodString;
        state: z.ZodString;
        qualifiedAt: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$loose>;
export type E2ERuntimeStatus = z.infer<typeof E2ERuntimeStatusSchema>;
