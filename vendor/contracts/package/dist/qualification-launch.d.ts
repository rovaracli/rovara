import { z } from "zod";
import { type E2E_QUALIFICATION_PROFILE_ID, type Ec2RuntimeBinding } from "./session.js";
/**
 * How a qualification runner is launched, shared by the operator's script (`scripts/test-qualify-runtime.ts`) and the automatic renewal
 * (AR-2). Moved out of the script so both render the same boot, the same launch request and the same tags: a runner of either kind is one the
 * next renewal may retire.
 */
/** The runner's instance type: the launch template must be this shape or the launch is refused. */
export declare const QUALIFICATION_INSTANCE_TYPE = "m6i.large";
export declare const QUALIFICATION_VOLUME_DEVICE = "/dev/sdf";
/** The worker uploads ready.json once it answers /ping: boot, volume attach and image pulls take a few minutes. */
export declare const QUALIFICATION_READY_TIMEOUT_MS: number;
/** The web/API challenge lives 60 minutes: registration is refused after that. */
export declare const QUALIFICATION_POLL_TIMEOUT_MS: number;
/** The SSM setting (under the environment's worker settings prefix) that names the AMI the last renewal qualified. AR-4 reads it when it launches task workers. */
export declare const QUALIFIED_AMI_SETTING_NAME = "worker-qualified-ami-x86";
/** Extra reason codes of the renewal's step machine, beside REQUALIFY_REASON_CODES. */
export declare const REQUALIFY_STEP_REASON_CODES: readonly ["settings-changed", "unexpected-error"];
/** Where a renewal's drain request lives. While it exists, the dispatchers of application checks and project setup defer (AR-3 reads it). */
export declare const requalifyHoldKey: (profileId: string) => {
    pk: string;
    sk: string;
};
export declare const RequalifyHoldSchema: z.ZodObject<{
    entityType: z.ZodLiteral<"RUNTIME_REQUALIFY_HOLD">;
    runId: z.ZodString;
    acquiredAt: z.ZodString;
    until: z.ZodString;
}, z.core.$strict>;
export interface QualificationSettings {
    workerImage: string;
    /** Required to qualify, though optional in the worker settings: the web/API runtime needs it. */
    executorImage?: string | undefined;
    modelProvider: string;
    modelId: string;
    promptCacheRetention: "short" | "long";
    openRouterSecretArn?: string | undefined;
    openRouterProviders?: string | undefined;
    anthropicSecretArn?: string | undefined;
    openaiSecretArn?: string | undefined;
}
/** What is read from the live stack: nothing about the TEST installation is written into code. */
export interface QualificationFacts {
    region: string;
    artifactBucket: string;
    controlPlaneUrl: string;
    invokePublicKey: string;
    logGroupName: string;
    launchTemplateId: string;
    /** The unique ID (AROA...) of the worker instance role: the first half of the instance's `${aws:userid}`, which scopes its grant. */
    workerRoleId: string;
    /** The binding `agentx project add` registers for this foundation: every worker subnet. The challenge, and so the registered rows, carry it. */
    binding: Ec2RuntimeBinding;
    /** The one subnet of the binding the worker is launched into. */
    subnet: {
        availabilityZone: string;
        subnetId: string;
    };
    volumeSizeGiB: number;
    settings: QualificationSettings;
}
/** The worker's boot configuration for the qualification instance, rendered by the product's own user data helper. */
export declare function renderQualificationUserData(facts: QualificationFacts, run: {
    workspaceId: string;
    volumeId: string;
    generation: number;
    qualification: {
        profile: typeof E2E_QUALIFICATION_PROFILE_ID;
    };
}, bootScript: string): string;
export interface QualificationRunInstancesInput {
    ClientToken: string;
    MinCount: 1;
    MaxCount: 1;
    /** Set by the renewal to the AMI it pinned; the script leaves it to the launch template. */
    ImageId?: string;
    LaunchTemplate: {
        LaunchTemplateId: string;
        Version: string;
    };
    SubnetId: string;
    UserData: string;
    TagSpecifications: Array<{
        ResourceType: "instance";
        Tags: Array<{
            Key: string;
            Value: string;
        }>;
    }>;
}
/** The tags a renewal-managed volume carries: the three that IAM requires to attach, terminate or delete it, and the run. */
export declare function qualificationVolumeTags(run: {
    env: string;
    runId: string;
}): Record<string, string>;
/** One instance from the environment's own launch template: its instance type, profile and security group stay the template's. */
export declare function buildRunInstancesInput(facts: QualificationFacts, run: {
    env: string;
    runId: string;
    revision: string;
    userData: string;
    imageId?: string | undefined;
}): QualificationRunInstancesInput;
/** The launch template must be the reviewed shape: refuse anything else instead of overriding it. Returns a fixed message, or undefined when it is right. */
export declare function launchTemplateShapeProblem(template: {
    InstanceType?: string | undefined;
    MetadataOptions?: {
        HttpTokens?: string | undefined;
        HttpPutResponseHopLimit?: number | undefined;
    } | undefined;
    UserData?: string | undefined;
    IamInstanceProfile?: unknown;
} | undefined): string | undefined;
