import { z } from "zod";
import { ProjectCommandSchema } from "./project.js";
import { type TestEnvironmentBody } from "./test-environment.js";
export declare const RUNNER_CONTRACT_VERSION = 1;
/** The only kinds of job a runner is given. Anything else (an agent step, a publish, a model call) is refused. */
export declare const RUNNER_JOB_KINDS: readonly ["setup_command", "run_checks", "prove", "nightly"];
export declare const RunnerJobKindSchema: z.ZodEnum<{
    nightly: "nightly";
    setup_command: "setup_command";
    run_checks: "run_checks";
    prove: "prove";
}>;
export type RunnerJobKind = z.infer<typeof RunnerJobKindSchema>;
/** The id of a runner, as `runner:<id>` and `/v1/runners/{id}/lease` name it. */
export declare const RunnerIdSchema: z.ZodString;
export declare const RUNNER_MAX_COMMANDS = 64;
export declare const RUNNER_MAX_REPOSITORIES = 16;
/** The most all of a job's command timeouts may add up to (6 hours). */
export declare const RUNNER_JOB_MAX_TOTAL_SECONDS = 21600;
/** The longest a lease may live from issue to its hard deadline (8 hours). */
export declare const RUNNER_LEASE_MAX_SECONDS = 28800;
export declare const RUNNER_HEARTBEAT_MIN_SECONDS = 5;
export declare const RUNNER_HEARTBEAT_MAX_SECONDS = 60;
export declare const RUNNER_MISSED_HEARTBEATS_MAX = 5;
/** A candidate patch is carried as a digest and a size; the bytes travel on the signed channel and are checked against both. */
export declare const RUNNER_PATCH_MAX_BYTES = 1048576;
/** The most one command's output the control plane reads: 4 KiB measured AS WRITTEN IN JSON (a newline counts two), so a result can never outgrow the bound below. */
export declare const RUNNER_OUTPUT_TAIL_BYTES = 4096;
/** The most a whole grant or a whole result may be, as JSON in UTF-8. */
export declare const RUNNER_GRANT_MAX_BYTES = 262144;
export declare const RUNNER_RESULT_MAX_BYTES = 327680;
export declare const RUNNER_MESSAGE_MAX_BYTES = 65536;
/**
 * The most object keys a message of the largest shape can hold: every command's own fields and its environment names, plus a margin for the envelope. Derived from the bounds above, so raising a
 * bound raises the cap with it. Only keys are counted: array items are bounded by the message's byte limit, which is checked first.
 */
export declare const RUNNER_SCAN_MAX_KEYS: number;
/** 256 bits as base64url. The SHAPE of a single-use result token; the contract never holds a real one. */
export declare const RunnerLeaseTokenSchema: z.ZodString;
/** The SHAPE of the lease-bound capability a heartbeat presents instead of the result token. */
export declare const RunnerHeartbeatCapabilitySchema: z.ZodString;
/** Whether a command may not set this environment variable. This is the DEFENCE; the rule is the allow-list of the approved environment's own names (`checkRunnerJobEnvironment`). */
export declare function forbiddenRunnerEnvName(name: string): boolean;
export type RunnerScanFinding = {
    path: string;
    reason: "forbidden" | "too_many_fields" | "too_deep";
};
/**
 * The first problem in `value` that a runner message may not have, or undefined: a field a job may not carry (names are checked everywhere except directly under an `env` object, whose names are checked as
 * environment names), more object keys than the largest valid message holds, or nesting that is too deep. `allowed` lists the dot-joined paths of the fields allowed to look like credentials: the tokens.
 */
export declare function findRunnerForbiddenField(value: unknown, allowed?: readonly string[]): RunnerScanFinding | undefined;
/**
 * Reads a message body as it arrived (text): refused by its length BEFORE it is parsed when it cannot fit (a body's length in characters is at most its size in bytes), then parsed. The caller then hands the value to
 * the schema of its message. `limit` is the message's own byte bound: a grant `RUNNER_GRANT_MAX_BYTES`, a result `RUNNER_RESULT_MAX_BYTES`, a lease or heartbeat `RUNNER_MESSAGE_MAX_BYTES`.
 */
export declare function readRunnerBody(body: string, limit: number): {
    ok: true;
    value: unknown;
} | {
    ok: false;
    reason: "too_large" | "not_json";
};
/** A command as a runner is given it: the project's command, with no credential-shaped environment name or value, no credential-shaped argument and no hidden characters. */
export declare const RunnerCommandSchema: z.ZodObject<{
    cwd: z.ZodString;
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    timeoutSeconds: z.ZodNumber;
    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type RunnerCommand = z.infer<typeof RunnerCommandSchema>;
/** The digest a person's approval of one command is bound to: sha256 of the command's canonical JSON (executable, arguments, directory, timeout and environment). */
export declare function runnerCommandDigest(command: z.input<typeof ProjectCommandSchema>): string;
export declare const RunnerWorkspacePinSchema: z.ZodObject<{
    repositories: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    envRevision: z.ZodNumber;
    environmentKey: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type RunnerWorkspacePin = z.infer<typeof RunnerWorkspacePinSchema>;
declare const JobObjectSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"setup_command">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    personApprovalId: z.ZodString;
    approvedBy: z.ZodString;
    approvedCommandSha256: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"run_checks">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"prove">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"nightly">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
/** One job, strict by kind. A kind that is not one of the four is refused. */
export declare const RunnerJobSchema: z.ZodPipe<z.ZodUnknown, z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"setup_command">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    personApprovalId: z.ZodString;
    approvedBy: z.ZodString;
    approvedCommandSha256: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"run_checks">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"prove">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"nightly">;
    commands: z.ZodArray<z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    environmentDigest: z.ZodString;
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    candidatePatch: z.ZodOptional<z.ZodObject<{
        repositoryId: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">>;
export type RunnerJob = z.infer<typeof JobObjectSchema>;
/** The digest a result echoes to say which job it ran: sha256 of the job's canonical JSON. */
export declare function runnerJobDigest(job: RunnerJob): string;
/**
 * Whether a non-setup job is made only of an approved environment's commands, given the approved environment (its revision and body; the control plane reads it by `job.environmentDigest`). Pure. In order:
 *   - the body's digest is the job's, and the revision is the one the workspace pin names;
 *   - the pin names exactly the environment's repositories;
 *   - every environment variable name is one the environment itself names (the allow-list; the name checks above are only the defence);
 *   - every command is exactly one of the commands its KIND may carry (canonical JSON, so the arguments, directory, timeout and environment all match): `run_checks` carries check commands only, never a
 *     setup command; `prove` and `nightly` carry setup and check commands;
 *   - no command is listed twice.
 * A `setup_command` job is checked by its approval digest instead.
 */
export declare function checkRunnerJobEnvironment(job: RunnerJob, approved: {
    revision: number;
    environment: TestEnvironmentBody;
}): {
    ok: true;
} | {
    ok: false;
    reason: RunnerEnvironmentRefusal;
};
export type RunnerEnvironmentRefusal = "not_an_environment_job" | "wrong_environment" | "wrong_revision" | "wrong_repositories" | "env_name_not_in_environment" | "command_not_in_environment" | "command_not_allowed_for_kind" | "duplicate_command";
declare const LeaseObjectSchema: z.ZodObject<{
    leaseId: z.ZodString;
    jobId: z.ZodString;
    runnerId: z.ZodString;
    operationId: z.ZodString;
    fence: z.ZodNumber;
    issuedAt: z.ZodString;
    expiresAt: z.ZodString;
    hardDeadlineAt: z.ZodString;
    heartbeat: z.ZodObject<{
        intervalSeconds: z.ZodNumber;
        missedAllowed: z.ZodNumber;
    }, z.core.$strict>;
    singleUse: z.ZodLiteral<true>;
    leaseToken: z.ZodString;
    heartbeatCapability: z.ZodString;
}, z.core.$strict>;
export type RunnerLease = z.infer<typeof LeaseObjectSchema>;
export declare const RunnerLeaseSchema: z.ZodPipe<z.ZodUnknown, z.ZodObject<{
    leaseId: z.ZodString;
    jobId: z.ZodString;
    runnerId: z.ZodString;
    operationId: z.ZodString;
    fence: z.ZodNumber;
    issuedAt: z.ZodString;
    expiresAt: z.ZodString;
    hardDeadlineAt: z.ZodString;
    heartbeat: z.ZodObject<{
        intervalSeconds: z.ZodNumber;
        missedAllowed: z.ZodNumber;
    }, z.core.$strict>;
    singleUse: z.ZodLiteral<true>;
    leaseToken: z.ZodString;
    heartbeatCapability: z.ZodString;
}, z.core.$strict>>;
/** The signature on a grant: PLACEHOLDER. The required signer is the control plane's KMS signing key; no signer or verifier exists yet. */
export declare const RUNNER_GRANT_SIGNER = "rovara-control-plane-kms";
export declare const RunnerGrantSignatureSchema: z.ZodObject<{
    signer: z.ZodLiteral<"rovara-control-plane-kms">;
    algorithm: z.ZodLiteral<"ECDSA_SHA_256">;
    keyId: z.ZodString;
    value: z.ZodString;
}, z.core.$strict>;
/** What the long-poll hands a runner: the lease and the job it is for, signed. */
export declare const RunnerGrantSchema: z.ZodPipe<z.ZodUnknown, z.ZodObject<{
    version: z.ZodLiteral<1>;
    lease: z.ZodObject<{
        leaseId: z.ZodString;
        jobId: z.ZodString;
        runnerId: z.ZodString;
        operationId: z.ZodString;
        fence: z.ZodNumber;
        issuedAt: z.ZodString;
        expiresAt: z.ZodString;
        hardDeadlineAt: z.ZodString;
        heartbeat: z.ZodObject<{
            intervalSeconds: z.ZodNumber;
            missedAllowed: z.ZodNumber;
        }, z.core.$strict>;
        singleUse: z.ZodLiteral<true>;
        leaseToken: z.ZodString;
        heartbeatCapability: z.ZodString;
    }, z.core.$strict>;
    job: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"setup_command">;
        commands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        personApprovalId: z.ZodString;
        approvedBy: z.ZodString;
        approvedCommandSha256: z.ZodString;
        version: z.ZodLiteral<1>;
        jobId: z.ZodString;
        workspace: z.ZodObject<{
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>;
            envRevision: z.ZodNumber;
            environmentKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        candidatePatch: z.ZodOptional<z.ZodObject<{
            repositoryId: z.ZodString;
            sha256: z.ZodString;
            sizeBytes: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"run_checks">;
        commands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        environmentDigest: z.ZodString;
        version: z.ZodLiteral<1>;
        jobId: z.ZodString;
        workspace: z.ZodObject<{
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>;
            envRevision: z.ZodNumber;
            environmentKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        candidatePatch: z.ZodOptional<z.ZodObject<{
            repositoryId: z.ZodString;
            sha256: z.ZodString;
            sizeBytes: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"prove">;
        commands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        environmentDigest: z.ZodString;
        version: z.ZodLiteral<1>;
        jobId: z.ZodString;
        workspace: z.ZodObject<{
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>;
            envRevision: z.ZodNumber;
            environmentKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        candidatePatch: z.ZodOptional<z.ZodObject<{
            repositoryId: z.ZodString;
            sha256: z.ZodString;
            sizeBytes: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"nightly">;
        commands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        environmentDigest: z.ZodString;
        version: z.ZodLiteral<1>;
        jobId: z.ZodString;
        workspace: z.ZodObject<{
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>>;
            envRevision: z.ZodNumber;
            environmentKey: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        candidatePatch: z.ZodOptional<z.ZodObject<{
            repositoryId: z.ZodString;
            sha256: z.ZodString;
            sizeBytes: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">;
    signature: z.ZodObject<{
        signer: z.ZodLiteral<"rovara-control-plane-kms">;
        algorithm: z.ZodLiteral<"ECDSA_SHA_256">;
        keyId: z.ZodString;
        value: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>>;
export type RunnerGrant = z.infer<typeof RunnerGrantSchema>;
/** The exact text the grant's signature covers: the version, the lease and the job, in canonical JSON, without the signature. */
export declare function runnerGrantSigningInput(grant: Pick<RunnerGrant, "version" | "lease" | "job">): string;
/** What the control plane STORES of an issued grant: everything but the two secrets, whose SHA-256 it keeps instead. */
export type RunnerLeaseRecord = {
    lease: Omit<RunnerLease, "leaseToken" | "heartbeatCapability">;
    job: RunnerJob;
    leaseTokenSha256: string;
    heartbeatCapabilitySha256: string;
};
export declare function runnerLeaseRecord(grant: Pick<RunnerGrant, "lease" | "job">): RunnerLeaseRecord;
export declare const RunnerHeartbeatSchema: z.ZodPipe<z.ZodUnknown, z.ZodObject<{
    version: z.ZodLiteral<1>;
    leaseId: z.ZodString;
    jobId: z.ZodString;
    fence: z.ZodNumber;
    heartbeatCapability: z.ZodString;
    seq: z.ZodNumber;
    sentAt: z.ZodString;
    commandIndex: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>>;
export type RunnerHeartbeat = z.infer<typeof RunnerHeartbeatSchema>;
/** The control plane's answer: keep going, or stop. `continue` carries the new expiry. */
export declare const RunnerHeartbeatAckSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"continue">;
    expiresAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    action: z.ZodEnum<{
        expired: "expired";
        cancel: "cancel";
        revoked: "revoked";
    }>;
}, z.core.$strict>], "action">;
export type RunnerHeartbeatAck = z.infer<typeof RunnerHeartbeatAckSchema>;
/** What the control plane knows when a message arrives: the clock and the current fence for the operation. The lease's redeemed flag is the caller's, kept centrally. */
export interface RunnerCheckState {
    redeemed: boolean;
    now: number;
    currentFence: number;
}
export type RunnerHeartbeatRefusal = "bad_clock" | "bad_command_index" | "stale_fence" | "not_yet_valid" | "expired" | "wrong_job" | "wrong_lease" | "wrong_capability" | "already_redeemed";
/** Whether a heartbeat belongs to the lease a record describes, is within its life and carries its capability. Does not touch the result token. */
export declare function checkRunnerHeartbeat(record: RunnerLeaseRecord, beat: RunnerHeartbeat, state: RunnerCheckState): {
    ok: true;
} | {
    ok: false;
    reason: RunnerHeartbeatRefusal;
};
export declare const RunnerCommandResultSchema: z.ZodObject<{
    index: z.ZodNumber;
    exitCode: z.ZodNullable<z.ZodNumber>;
    timedOut: z.ZodBoolean;
    durationMs: z.ZodNumber;
    outputTail: z.ZodString;
    outputCut: z.ZodBoolean;
}, z.core.$strict>;
declare const ResultObjectSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    leaseId: z.ZodString;
    runnerId: z.ZodString;
    fence: z.ZodNumber;
    kind: z.ZodEnum<{
        nightly: "nightly";
        setup_command: "setup_command";
        run_checks: "run_checks";
        prove: "prove";
    }>;
    jobDigest: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    outcome: z.ZodEnum<{
        infrastructure: "infrastructure";
        stopped: "stopped";
        finished: "finished";
    }>;
    commands: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        exitCode: z.ZodNullable<z.ZodNumber>;
        timedOut: z.ZodBoolean;
        durationMs: z.ZodNumber;
        outputTail: z.ZodString;
        outputCut: z.ZodBoolean;
    }, z.core.$strict>>;
    finishedAt: z.ZodString;
    leaseToken: z.ZodString;
}, z.core.$strict>;
export type RunnerResult = z.infer<typeof ResultObjectSchema>;
export declare const RunnerResultSchema: z.ZodPipe<z.ZodUnknown, z.ZodObject<{
    version: z.ZodLiteral<1>;
    jobId: z.ZodString;
    leaseId: z.ZodString;
    runnerId: z.ZodString;
    fence: z.ZodNumber;
    kind: z.ZodEnum<{
        nightly: "nightly";
        setup_command: "setup_command";
        run_checks: "run_checks";
        prove: "prove";
    }>;
    jobDigest: z.ZodString;
    workspace: z.ZodObject<{
        repositories: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        envRevision: z.ZodNumber;
        environmentKey: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    outcome: z.ZodEnum<{
        infrastructure: "infrastructure";
        stopped: "stopped";
        finished: "finished";
    }>;
    commands: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        exitCode: z.ZodNullable<z.ZodNumber>;
        timedOut: z.ZodBoolean;
        durationMs: z.ZodNumber;
        outputTail: z.ZodString;
        outputCut: z.ZodBoolean;
    }, z.core.$strict>>;
    finishedAt: z.ZodString;
    leaseToken: z.ZodString;
}, z.core.$strict>>;
export type RunnerResultRefusal = "bad_clock" | "already_redeemed" | "stale_fence" | "not_yet_valid" | "expired" | "finished_outside_lease" | "wrong_job" | "wrong_lease" | "wrong_runner" | "wrong_job_digest" | "wrong_token" | "wrong_workspace" | "too_many_commands" | "incomplete";
/**
 * Whether a parsed result answers a lease the control plane issued (its stored record), now: not already redeemed, the fence still current, within the lease's life (issued, and not past the hard deadline),
 * same job, lease, runner, kind, job digest, token and pin, no result for a command the job does not have, and a `finished` result holds every command. The token is compared as sha256(token) against the
 * stored hash, without stopping at the first difference. Returns fixed words, never the runner's. This is the check that keeps a result evidence: it binds the claim to the lease. It does not make any claim true.
 */
export declare function checkRunnerResult(record: RunnerLeaseRecord, result: RunnerResult, state: RunnerCheckState): {
    ok: true;
} | {
    ok: false;
    reason: RunnerResultRefusal;
};
export {};
