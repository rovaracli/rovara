import { z } from "zod";
/**
 * AUTOREQUALIFY (AR-1): the product renews its own browser and API test machine. These are the fixed names the renewal, its audit record and
 * its IAM scope share; nothing here is free text from a runner.
 */
/** The only runtime profile the renewal may qualify. */
export declare const REQUALIFY_PROFILE_ID: "linux-x64-web-api-v1";
/** The service identity that stands in for the administrator sign-in on this one registration. It is never produced by the JWT authenticator and has no HTTP route. */
export declare const REQUALIFIER_ISSUER: "rovara:internal";
export declare const requalifierSubject: (environment: string) => string;
export declare const REQUALIFY_ENVIRONMENT_PATTERN: RegExp;
/** The tags every renewal-managed runner and volume carries. IAM allows terminating or deleting only resources that carry all three tags and the environment. */
export declare const REQUALIFY_TAGS: {
    readonly deploymentModeKey: "DeploymentMode";
    readonly deploymentModeValue: "e2e-qualification";
    readonly environmentKey: "Environment";
    readonly managedKey: "agentx:requalify-managed";
    readonly managedValue: "true";
    readonly runKey: "agentx:qualification-run";
};
/**
 * The CDK context `agentx:autoRequalifyPin` (infra/lib/control-plane.ts) and its one value. `machine-image`: the renewal never writes the worker AMI pin (the machine image step is the only writer,
 * docs/architecture/machine-image-pin.md) and launches its runner from the AMI the pin holds when that is a machine image. Absent: the renewal pins the AMI it qualified on, as before.
 */
export declare const REQUALIFY_PIN_MACHINE_IMAGE = "machine-image";
/** The renewal Lambda's fixed name in an install (the release role may invoke exactly this function, so the name cannot be left to CloudFormation). */
export declare const requalifyStepsFunctionName: (resourcePrefix: string) => string;
/** Why a renewal step refused or gave up. The alert and the run record carry only these codes. */
export declare const REQUALIFY_REASON_CODES: readonly ["launch-failed", "not-ready", "qualification-failed", "drain-timeout", "retire-failed", "cost-guard", "wrong-profile", "binding-mismatch", "endpoint-not-managed-instance", "generation-not-next", "challenge-not-requalifier", "lock-not-held", "runner-pointer-invalid", "runner-changed", "invalid-input", "legacy-run-state", "drain-read-failed"];
export type RequalifyReasonCode = (typeof REQUALIFY_REASON_CODES)[number];
export declare const RequalifyReasonCodeSchema: z.ZodEnum<{
    "launch-failed": "launch-failed";
    "not-ready": "not-ready";
    "qualification-failed": "qualification-failed";
    "drain-timeout": "drain-timeout";
    "retire-failed": "retire-failed";
    "cost-guard": "cost-guard";
    "wrong-profile": "wrong-profile";
    "binding-mismatch": "binding-mismatch";
    "endpoint-not-managed-instance": "endpoint-not-managed-instance";
    "generation-not-next": "generation-not-next";
    "challenge-not-requalifier": "challenge-not-requalifier";
    "lock-not-held": "lock-not-held";
    "runner-pointer-invalid": "runner-pointer-invalid";
    "runner-changed": "runner-changed";
    "invalid-input": "invalid-input";
    "legacy-run-state": "legacy-run-state";
    "drain-read-failed": "drain-read-failed";
}>;
/** The message prefix of a refusal: `requalify-refused:<code>`. */
export declare const REQUALIFY_REFUSAL_PREFIX = "requalify-refused:";
declare const RunnerIdentitySchema: z.ZodObject<{
    instanceId: z.ZodString;
    roleId: z.ZodString;
    transportCorrelationId: z.ZodString;
}, z.core.$strict>;
export type RequalifyRunnerIdentity = z.infer<typeof RunnerIdentitySchema>;
/** Where a renewal run and its single-flight lock live. The lock is held by one run at a time; the switch refuses unless it is still held by the switching run. */
export declare const requalifyRunKey: (runId: string) => {
    pk: string;
    sk: string;
};
export declare const requalifyLockKey: (profileId: string) => {
    pk: string;
    sk: string;
};
export declare const RequalifyLockSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_LOCK">;
    runId: z.ZodString;
    acquiredAt: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
/** The audit record of one committed switch: written in the same transaction that moves the rows, so it exists exactly when the switch happened. */
export declare const RequalifyRunRecordSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_RUN">;
    runId: z.ZodString;
    environment: z.ZodString;
    profileId: z.ZodLiteral<"linux-x64-web-api-v1">;
    requestedBySubject: z.ZodString;
    switchedAt: z.ZodString;
    generation: z.ZodNumber;
    featureRevisions: z.ZodObject<{
        web: z.ZodNumber;
        api: z.ZodNumber;
    }, z.core.$strict>;
    proposalSha256: z.ZodString;
    challengeId: z.ZodString;
    newRunner: z.ZodObject<{
        instanceId: z.ZodString;
        roleId: z.ZodString;
        transportCorrelationId: z.ZodString;
    }, z.core.$strict>;
    previousRunner: z.ZodNullable<z.ZodObject<{
        instanceId: z.ZodString;
        roleId: z.ZodString;
        transportCorrelationId: z.ZodString;
    }, z.core.$strict>>;
    amiId: z.ZodNullable<z.ZodString>;
    images: z.ZodObject<{
        worker: z.ZodNullable<z.ZodString>;
        executor: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type RequalifyRunRecord = z.infer<typeof RequalifyRunRecordSchema>;
export {};
