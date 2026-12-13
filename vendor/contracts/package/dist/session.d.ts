import { z } from "zod";
/** A project's trusted EC2 launch template, subnet and volume settings. */
export declare const Ec2RuntimeBindingSchema: z.ZodObject<{
    deploymentMode: z.ZodLiteral<"ec2-ebs">;
    launchTemplateId: z.ZodString;
    subnets: z.ZodArray<z.ZodObject<{
        availabilityZone: z.ZodString;
        subnetId: z.ZodString;
    }, z.core.$strict>>;
    volumeSizeGiB: z.ZodNumber;
    volumeType: z.ZodEnum<{
        gp3: "gp3";
    }>;
}, z.core.$strict>;
export declare const WorkspaceSessionStateSchema: z.ZodEnum<{
    FAILED: "FAILED";
    DELETED: "DELETED";
    READY: "READY";
    STOPPED: "STOPPED";
    NONE: "NONE";
    PROVISIONING: "PROVISIONING";
    STOPPING: "STOPPING";
    DELETING: "DELETING";
}>;
/** The most features, and the longest name, a session records for its worker (a worker lists a few dozen; the bounds only keep a damaged answer out of the table). */
export declare const WORKER_FEATURES_MAX = 300;
export declare const WORKER_FEATURE_MAX_CHARS = 100;
/** An EC2 instance type name (`m7g.large`). */
export declare const InstanceTypeSchema: z.ZodString;
/**
 * DEC 254zb: why a generation runs on the default size instead of its project's chosen one. `size-unavailable`: the provisioner could not launch the size here
 * (capacity, not offered in the zone, quota). A row that still holds the retired `x86-unavailable` reads as none.
 */
export declare const MachineFallbackSchema: z.ZodLiteral<"size-unavailable">;
export type MachineFallback = z.infer<typeof MachineFallbackSchema>;
/**
 * The compute state of one ec2-ebs workspace, stored at `workspaceSessionKey(workspaceId)` in the
 * same partition as the workspace's OPERATION# items. `generation` counts provisioning attempts and
 * fences every write that belongs to one of them.
 */
export declare const WorkspaceSessionSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    state: z.ZodEnum<{
        FAILED: "FAILED";
        DELETED: "DELETED";
        READY: "READY";
        STOPPED: "STOPPED";
        NONE: "NONE";
        PROVISIONING: "PROVISIONING";
        STOPPING: "STOPPING";
        DELETING: "DELETING";
    }>;
    generation: z.ZodNumber;
    volumeId: z.ZodOptional<z.ZodString>;
    availabilityZone: z.ZodOptional<z.ZodString>;
    subnetId: z.ZodOptional<z.ZodString>;
    instanceId: z.ZodOptional<z.ZodString>;
    instanceType: z.ZodOptional<z.ZodString>;
    failureKind: z.ZodOptional<z.ZodEnum<{
        quota: "quota";
        capacity: "capacity";
    }>>;
    failedAt: z.ZodOptional<z.ZodString>;
    machineFallback: z.ZodCatch<z.ZodOptional<z.ZodLiteral<"size-unavailable">>>;
    privateIp: z.ZodOptional<z.ZodIPv4>;
    launchedAt: z.ZodOptional<z.ZodString>;
    readyAt: z.ZodOptional<z.ZodString>;
    firstReadyAt: z.ZodOptional<z.ZodString>;
    lastActivityAt: z.ZodOptional<z.ZodString>;
    executionArn: z.ZodOptional<z.ZodString>;
    waitingOutboxIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    workerFeatures: z.ZodOptional<z.ZodArray<z.ZodString>>;
    pingFailures: z.ZodOptional<z.ZodNumber>;
    resumable: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
/** Project setup worker transport state is isolated from WORKSPACE# session and operation records. */
export declare const ProjectSetupSessionSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    setupExecutionId: z.ZodString;
    subjectId: z.ZodString;
    transportCorrelationId: z.ZodString;
    approvalRevision: z.ZodNumber;
    bindingDigest: z.ZodString;
    state: z.ZodEnum<{
        FAILED: "FAILED";
        READY: "READY";
        STOPPED: "STOPPED";
        PROVISIONING: "PROVISIONING";
    }>;
    generation: z.ZodNumber;
    privateIp: z.ZodOptional<z.ZodIPv4>;
    instanceId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ProjectSetupSession = z.infer<typeof ProjectSetupSessionSchema>;
/** Independently configured identity of the trusted E2E CLI supervisor, not candidate-container output. */
export declare const ProjectSetupRunnerEnvironmentSchema: z.ZodObject<{
    ci: z.ZodLiteral<true>;
    trustNoticeShown: z.ZodLiteral<false>;
    os: z.ZodString;
    arch: z.ZodString;
    runtime: z.ZodString;
}, z.core.$strict>;
export type ProjectSetupRunnerEnvironment = z.infer<typeof ProjectSetupRunnerEnvironmentSchema>;
/**
 * The ONE Node 22 patch release the Rovara worker, verifier and images are pinned to (a security pin: the supervisor refuses any other process.version).
 * Everything in code reads this; the places that cannot (Dockerfile tags and digests, .node-version, ci-images.json, release.yml, JSON fixtures) are kept equal to it by
 * tests/contract/node-pin.test.ts. To move the pin: change these two lines, then run that test and follow its messages.
 */
export declare const PINNED_NODE_SEMVER: "22.24.0";
export declare const PINNED_NODE_VERSION: "v22.24.0";
/** Exact supervisor Node executable and host identity selected by the ready-only verifier registry. */
export declare const ProjectSetupRunnerToolchainSchema: z.ZodObject<{
    execPath: z.ZodString;
    version: z.ZodLiteral<"v22.24.0">;
    platform: z.ZodString;
    arch: z.ZodString;
}, z.core.$strict>;
export type ProjectSetupRunnerToolchain = z.infer<typeof ProjectSetupRunnerToolchainSchema>;
/** Durable source-only setup execution metadata; its source bundle is an immutable content-addressed object. */
export declare const ProjectSetupExecutionSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    setupExecutionId: z.ZodString;
    subjectId: z.ZodString;
    transportCorrelationId: z.ZodString;
    projectName: z.ZodString;
    projectRevision: z.ZodNumber;
    ownerKey: z.ZodString;
    approvalRevision: z.ZodNumber;
    proposalRef: z.ZodString;
    proposalSha256: z.ZodString;
    candidateDigest: z.ZodString;
    policyDigest: z.ZodString;
    bindingDigest: z.ZodString;
    runtimeGeneration: z.ZodNumber;
    executionRef: z.ZodObject<{
        key: z.ZodString;
        sha256: z.ZodString;
        byteLength: z.ZodNumber;
    }, z.core.$strict>;
    runtimeCatalogId: z.ZodString;
    runtimeCatalogRevision: z.ZodNumber;
    state: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        ACCEPTED: "ACCEPTED";
        DISPATCHING: "DISPATCHING";
        PARKED: "PARKED";
    }>;
    operationId: z.ZodString;
    outboxId: z.ZodString;
    fence: z.ZodNumber;
    deadlineAt: z.ZodString;
    retryOfExecutionId: z.ZodOptional<z.ZodString>;
    retryActorKey: z.ZodOptional<z.ZodString>;
    evidenceByteLimit: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodOptional<z.ZodString>;
    completedAt: z.ZodOptional<z.ZodString>;
    result: z.ZodOptional<z.ZodUnknown>;
    error: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ProjectSetupExecution = z.infer<typeof ProjectSetupExecutionSchema>;
export declare const ProjectSetupOperationSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    setupExecutionId: z.ZodString;
    operationId: z.ZodString;
    transportCorrelationId: z.ZodString;
    fence: z.ZodNumber;
    status: z.ZodEnum<{
        SUCCEEDED: "SUCCEEDED";
        FAILED: "FAILED";
        ACCEPTED: "ACCEPTED";
        DISPATCHING: "DISPATCHING";
        PARKED: "PARKED";
        DELIVERED: "DELIVERED";
    }>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    result: z.ZodOptional<z.ZodUnknown>;
    error: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ProjectSetupOperation = z.infer<typeof ProjectSetupOperationSchema>;
export declare function projectSetupExecutionKey(setupExecutionId: string): {
    pk: string;
    sk: "EXECUTION";
};
export declare function projectSetupSessionKey(setupExecutionId: string): {
    pk: string;
    sk: "SESSION";
};
export declare function projectSetupOperationKey(setupExecutionId: string, operationId: string): {
    pk: string;
    sk: string;
};
/**
 * The state table's sparse index of SESSION items by state, for the idle reaper and reconciler.
 * A SESSION item carries `sessionState` (a copy of `state`) only so that it appears here; no other
 * item has that attribute. `state` itself cannot be the key: pull request records also have one.
 */
export declare const WORKSPACE_SESSION_STATE_INDEX: {
    readonly name: "bySessionState";
    readonly partitionKey: "sessionState";
    readonly sortKey: "workspaceId";
};
/** The longest an instance runs before the idle reaper replaces it (14 days); also the most a running instance is ever counted for. */
export declare const SESSION_MAX_LIFETIME_MS: number;
export declare function workspaceSessionKey(workspaceId: string): {
    pk: string;
    sk: "SESSION";
};
/**
 * The provisioner execution for one generation. Starting an execution again under the same name and
 * input returns the running one, so a retried start never launches a second instance. Also the
 * ClientToken of that generation's CreateVolume and RunInstances calls.
 */
export declare function sessionProvisioningName(workspaceId: string, generation: number): string;
/**
 * SSM parameters under the environment's settings prefix (`/agentx/<env>/`) that each release sets
 * in the runtime stack, and the session provisioner reads to boot an EC2 worker.
 */
export declare const WORKER_SETTING_PARAMETERS: {
    readonly workerImage: "worker-image";
    /** The browser executor image workers pull at boot; "none" or absent until a release carries one. */
    readonly executorImage: "worker-executor-image";
    readonly modelProvider: "worker-model-provider";
    readonly modelId: "worker-model-id";
    readonly promptCacheRetention: "worker-prompt-cache-retention";
    readonly openRouterSecretArn: "worker-openrouter-secret-arn";
    readonly openRouterProviders: "worker-openrouter-providers";
    readonly anthropicSecretArn: "worker-anthropic-secret-arn";
    readonly openaiSecretArn: "worker-openai-secret-arn";
    /**
     * The AI navigation model the installation chose (Task 4.10): `default` (Rovara's recommendation) or an eligible model id. Read by the broker and the deploy check, never put in the
     * worker's boot environment: the worker searches the eligible models for the revision an admission names.
     */
    readonly e2eAgentModel: "worker-e2e-agent-model";
    /**
     * The model the coding roles run on when their provider's key secret is missing (Task 4.10D, MODEL3): `none` or a Bedrock model id. It is a boot variable (`AGENTX_MODEL_FALLBACK`),
     * because the worker's own runtime needs it before any broker call. It is the eleventh name, so the readers of every worker setting read them in chunks (`chunkParameterNames`).
     */
    readonly modelFallback: "worker-model-fallback";
};
/** Splits parameter names into calls of at most SSM_GET_PARAMETERS_MAX_NAMES, in order. */
export declare function chunkParameterNames(names: readonly string[], size?: number): string[][];
/**
 * The setting, under the same SSM prefix, where a named environment publishes its model proxy's URL (Task 10). A
 * worker in such an environment calls models through the proxy and holds no provider secret reference or Bedrock access.
 */
export declare const MODEL_PROXY_URL_PARAMETER = "model-proxy-url";
/**
 * The setting, under the same SSM prefix, where a named environment publishes the SHA-256 of `packages/worker/ec2/boot-stage2.sh` in the release
 * source its worker image was built from (Task 10). Stage 2 of the boot ships in that image, so this is the hash that checks it: the runtime stack
 * writes it with `worker-image` in one deploy, and the Steps function reads the two together. "none" or absent means a release before the split.
 */
export declare const BOOT_STAGE2_SHA256_PARAMETER = "worker-boot-stage2-sha256";
/** The variable boot.sh reads that hash from (`bootStage2Sha256` of the boot configuration). */
export declare const AGENTX_BOOT_STAGE2_SHA256 = "AGENTX_BOOT_STAGE2_SHA256";
/** What a SHA-256 setting looks like: 64 lower-case hex digits. */
export declare const BOOT_STAGE2_SHA256_PATTERN: RegExp;
/**
 * Foundation outputs the control plane takes as stack parameters of the same name, for the EC2
 * session lifecycle. Parameters rather than cross-stack exports, so the manually deployed foundation
 * never has to change for them. The release and `agentx deploy` both pass them.
 */
export declare const CONTROL_PLANE_FOUNDATION_PARAMETERS: readonly ["PrivateSubnetIds", "SessionManagerSecurityGroupId", "DispatcherSecurityGroupId", "WorkspaceKmsKeyArn", "Ec2WorkerInstanceRoleArn", "Ec2WorkerLaunchTemplateId", "Ec2WorkerSubnets"];
/**
 * More foundation outputs a named environment's control plane takes, for the model proxy: the VPC it
 * runs in and the worker security group it admits. The legacy control plane has no proxy and takes
 * neither, so these are kept apart from CONTROL_PLANE_FOUNDATION_PARAMETERS, which the release passes to it.
 */
export declare const MODEL_PROXY_FOUNDATION_PARAMETERS: readonly ["VpcId", "Ec2WorkerSecurityGroupId"];
/**
 * One more foundation output a named environment's control plane takes: the EC2 worker subnets (availabilityZone=subnetId pairs),
 * which the broker binds a cloud org's new project to (ruling R55). Kept apart for the same reason as the model proxy's.
 */
export declare const CLOUD_PROJECT_FOUNDATION_PARAMETERS: readonly ["Ec2WorkerSubnets"];
/** The deleter execution for a workspace; a workspace is deleted once. */
export declare function sessionDeletionName(workspaceId: string): string;
/**
 * Claims of the token the dispatcher signs with the KMS key for each POST to a worker. The worker
 * accepts it only for its own workspace and generation, before `expiresAt` (epoch seconds).
 */
export declare const WorkerInvokeTokenClaimsSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    generation: z.ZodNumber;
    operationId: z.ZodString;
    fence: z.ZodNumber;
    expiresAt: z.ZodNumber;
    purpose: z.ZodDefault<z.ZodEnum<{
        WORKSPACE: "WORKSPACE";
        PROJECT_SETUP: "PROJECT_SETUP";
    }>>;
    setupExecutionId: z.ZodOptional<z.ZodString>;
    setupSubjectId: z.ZodOptional<z.ZodString>;
    setupApprovalRevision: z.ZodOptional<z.ZodNumber>;
    publicationMode: z.ZodOptional<z.ZodEnum<{
        COMMITTED_HEAD: "COMMITTED_HEAD";
        CHECKED_TREE: "CHECKED_TREE";
    }>>;
    publicationContextDigest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The HTTP authorization scheme of a worker invocation: `Authorization: AgentX-Invoke <token>`. */
export declare const WORKER_INVOKE_AUTHORIZATION_SCHEME = "AgentX-Invoke";
/**
 * The first part of an invoke token, and the exact bytes the KMS key signs (ECDSA_SHA_256 on an
 * ECC_NIST_P256 key): the base64url of the claims' JSON. Signing the encoded form means the worker
 * verifies what it received, with no JSON canonicalization.
 */
export declare function workerInvokeTokenPayload(claims: WorkerInvokeTokenClaims): string;
/** `<payload>.<signature>`, the signature being the DER-encoded ECDSA signature KMS Sign returns. */
export declare function workerInvokeToken(payload: string, signature: Uint8Array): string;
/** The one profile the worker's opt-in boot qualification runs: the web/API runtime. */
export declare const E2E_QUALIFICATION_PROFILE_ID = "linux-x64-web-api-v1";
/** The unique ID of the worker instance role (`iam:GetRole` RoleId), the first half of that role's `${aws:userid}` on an instance. */
export declare const E2E_QUALIFICATION_ROLE_ID_PATTERN: RegExp;
export declare const E2E_QUALIFICATION_INSTANCE_ID_PATTERN: RegExp;
/**
 * The S3 key prefix of one TEST qualification run under the control artifacts bucket: `e2e-runtime/<role unique ID>:<instance ID>/`,
 * which is `e2e-runtime/${aws:userid}/` for that instance's role session, the only prefix the standing grant allows it.
 */
export declare function e2eQualificationPrefix(roleId: string, instanceId: string): string;
/**
 * What an EC2 worker boots with. The provisioner renders it into user data with `ec2WorkerUserData`
 * (uncompressed, `ec2WorkerBootScript`); `packages/worker/ec2/boot.sh` reads each field from the
 * variable named here.
 */
export declare const Ec2WorkerBootConfigSchema: z.ZodObject<{
    workspaceId: z.ZodString;
    generation: z.ZodNumber;
    volumeId: z.ZodString;
    expectNewVolume: z.ZodBoolean;
    workerImage: z.ZodString;
    savedEnvBuilderImage: z.ZodDefault<z.ZodUnion<readonly [z.ZodLiteral<"moby/buildkit:v0.34.2-rootless@sha256:c8252268760e1baba80780d63d738ef9f260fb7c7c0973c78494cb9ddd99eda1">, z.ZodString]>>;
    executorImage: z.ZodOptional<z.ZodString>;
    e2eQualification: z.ZodOptional<z.ZodObject<{
        bucket: z.ZodString;
        roleId: z.ZodString;
        profile: z.ZodLiteral<"linux-x64-web-api-v1">;
    }, z.core.$strict>>;
    invokePublicKey: z.ZodString;
    controlPlaneUrl: z.ZodString;
    modelProvider: z.ZodString;
    modelId: z.ZodString;
    openRouterSecretArn: z.ZodOptional<z.ZodString>;
    openRouterProviders: z.ZodOptional<z.ZodString>;
    anthropicSecretArn: z.ZodOptional<z.ZodString>;
    openaiSecretArn: z.ZodOptional<z.ZodString>;
    modelProxyUrl: z.ZodOptional<z.ZodString>;
    environmentKind: z.ZodOptional<z.ZodLiteral<"named">>;
    testServices: z.ZodOptional<z.ZodLiteral<true>>;
    sandboxEgress: z.ZodOptional<z.ZodLiteral<"gateway">>;
    bootStage2Sha256: z.ZodOptional<z.ZodString>;
    promptCacheRetention: z.ZodEnum<{
        short: "short";
        long: "long";
    }>;
    modelFallback: z.ZodOptional<z.ZodString>;
    logGroupName: z.ZodString;
}, z.core.$strict>;
/**
 * The script cloud-init runs on a worker: a validated configuration block, then the boot script.
 * `ec2WorkerUserData` sends it compressed; the boot-script harness runs it as is.
 */
export declare function ec2WorkerBootScript(config: Ec2WorkerBootConfig, bootScript: string): string;
/**
 * The worker's RunInstances UserData: the boot script gzip-compressed, then base64 encoded once,
 * as RunInstances takes it. cloud-init recognizes gzip user data and decompresses it before
 * running the script (#229). Pass the result to EC2 as is; encoding it again breaks the boot.
 */
export declare function ec2WorkerUserData(config: Ec2WorkerBootConfig, bootScript: string): string;
/** EC2's limit on user data before base64 encoding. */
export declare const EC2_USER_DATA_MAX_BYTES = 16384;
export type Ec2WorkerBootConfig = z.input<typeof Ec2WorkerBootConfigSchema>;
export type Ec2RuntimeBinding = z.infer<typeof Ec2RuntimeBindingSchema>;
export type WorkspaceSessionState = z.infer<typeof WorkspaceSessionStateSchema>;
export type WorkspaceSession = z.infer<typeof WorkspaceSessionSchema>;
export type WorkerInvokeTokenClaims = z.infer<typeof WorkerInvokeTokenClaimsSchema>;
