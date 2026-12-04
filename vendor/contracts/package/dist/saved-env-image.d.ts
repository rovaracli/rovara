import { z } from "zod";
/** The first segment of every saved-environment repository, and the prefix of the repository creation template. */
export declare const SAVED_ENV_REPOSITORY_ROOT = "rovara-env";
/** Where the repositories are inside the image, and where the manifest is. The worker copies `SEED` out and reads `MANIFEST`. */
export declare const SAVED_ENV_IMAGE_SEED_PATH = "/rovara/seed";
export declare const SAVED_ENV_IMAGE_MANIFEST_PATH = "/rovara/manifest.json";
/** Image labels (read without running anything: `docker image inspect`). */
export declare const SAVED_ENV_LABEL_KEY = "io.rovara.saved-env.key";
export declare const SAVED_ENV_LABEL_REVISION = "io.rovara.saved-env.revision";
export declare const SAVED_ENV_LABEL_PROVE = "io.rovara.saved-env.prove";
/**
 * The age ceiling: an image is deleted this long after it was pushed (the 7 day rebuild rule makes an older image stale anyway). ECR's lifecycle cannot express it next to "keep the newest N" (a rule on tagged images
 * with an age never matches once a count rule has them), so it is ENFORCED BY THE BROKER'S MANAGE WALK (SH24), not by the lifecycle policy.
 */
export declare const SAVED_ENV_IMAGE_CEILING_DAYS = 30;
/** Maximum uncompressed seed size admitted into a saved environment image. */
export declare const SAVED_ENV_IMAGE_MAX_BYTES: number;
/** Untagged images (a failed push) are deleted after this long. */
export declare const SAVED_ENV_UNTAGGED_DAYS = 1;
/**
 * How long each session lives. A push of a large seed can take most of an hour (the chained-role maximum is 3,600 seconds); a pull and the broker's own manage and scan calls are short. The worker also refuses a
 * login with under a minute left, so a session near its end is never used to start a push.
 */
export declare const SAVED_ENV_PUSH_SESSION_SECONDS = 3600;
export declare const SAVED_ENV_PULL_SESSION_SECONDS = 1800;
export declare const SAVED_ENV_MANAGE_SESSION_SECONDS = 900;
/** The prefix of every repository of one environment: `rovara-env/<env>`. */
export declare function savedEnvRepositoryPrefix(env: string): string;
/**
 * The repository of one project: the org and the project are each a hash, and the project's hash covers its org, so two orgs that use the same project id still get two repositories. Throws on an
 * environment name or an id that is not text (a name is never built from something unchecked).
 */
export declare function savedEnvRepositoryName(input: {
    env: string;
    orgId: string;
    projectId: string;
}): string;
/** The prefix of every repository of ONE company in one environment: `rovara-env/<env>/o<hash of the org>` (no trailing slash). Throws on an environment name or an id that is not text. */
export declare function savedEnvCompanyRepositoryPrefix(input: {
    env: string;
    orgId: string;
}): string;
/** L4-EVS: whether `name` is the repository of THIS org's THIS project (its last two segments are the hashes `savedEnvRepositoryName` makes for them; the environment prefix is not compared). Never throws. */
export declare function savedEnvRepositoryIsFor(name: string, input: {
    orgId: string;
    projectId: string;
}): boolean;
/** Whether `name` is exactly the shape `savedEnvRepositoryName` makes (no wildcard, no policy variable, no extra segment). */
export declare function isSavedEnvRepositoryName(name: string): boolean;
/** The fixed names of the three roles the broker assumes. Fixed, so the broker builds their ARNs from the environment alone and the deploy role can look them up before they exist. */
/** What the names of the broker-assumed roles start with (the boundary names them with a trailing `*`). */
export declare const savedEnvRolePrefix: (env: string) => string;
export declare const savedEnvPushRoleName: (env: string) => string;
export declare const savedEnvPullRoleName: (env: string) => string;
export declare const savedEnvManageRoleName: (env: string) => string;
/** The role ECR assumes to create a repository from the creation template. Fixed too, so a company install can name it in its own key policy BEFORE the install is deployed (the ARN is `arn:<partition>:iam::<account>:role/agentx/<env>/<this name>`). */
export declare const savedEnvCreateRoleName: (env: string) => string;
export interface SavedEnvAccountScope {
    partition: string;
    region: string;
    account: string;
}
/** The ARN of one repository (or of `rovara-env/<env>/*` when given the prefix and a `*`). Refuses anything but a name this module makes, so a `*`, a `?` or a policy variable cannot get in. */
export declare function savedEnvRepositoryArn(scope: SavedEnvAccountScope, repositoryName: string): string;
/** Every repository of ONE company in the environment: `.../repository/rovara-env/<env>/o<hash>/*` (for the company-wide listing session of company erase; no other session names it). */
export declare function savedEnvCompanyRepositoriesArn(scope: SavedEnvAccountScope, input: {
    env: string;
    orgId: string;
}): string;
/** Every repository of the environment (for the ROLES' own policies; a session narrows it to one). */
export declare function savedEnvRepositoriesArn(scope: SavedEnvAccountScope, env: string): string;
export declare const SAVED_ENV_PUSH_ACTIONS: readonly ["ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart", "ecr:CompleteLayerUpload", "ecr:PutImage", "ecr:BatchGetImage", "ecr:DescribeImages", "ecr:CreateRepository", "ecr:TagResource", "ecr:StartImageScan", "ecr:DescribeImageScanFindings"];
export declare const SAVED_ENV_PULL_ACTIONS: readonly ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer"];
export declare const SAVED_ENV_MANAGE_ACTIONS: readonly ["ecr:DescribeRepositories", "ecr:GetRepositoryPolicy", "ecr:DescribeImages", "ecr:ListImages", "ecr:BatchDeleteImage", "ecr:DeleteRepository"];
export interface SessionPolicyJson {
    Version: "2012-10-17";
    Statement: Array<Record<string, unknown>>;
}
/** What a push session may do: get a registry token, and push to ONE repository. It cannot pull another repository, delete, or change the repository's policy. */
export declare const savedEnvPushSessionPolicy: (scope: SavedEnvAccountScope, repositoryName: string) => SessionPolicyJson;
/** What a pull session may do: get a registry token, and read ONE repository. IAM cannot pin a digest; the worker pulls `repository@digest` and checks it (worker/src/saved-env/use.ts). */
export declare const savedEnvPullSessionPolicy: (scope: SavedEnvAccountScope, repositoryName: string) => SessionPolicyJson;
/** What a scan session may do: start a basic scan of ONE repository's images and read the findings. No token, no push, no pull. */
export declare const savedEnvScanSessionPolicy: (scope: SavedEnvAccountScope, repositoryName: string) => SessionPolicyJson;
/** What a manage session may do: list, describe and delete the images of ONE repository, and delete the repository. No token, no push, no pull. */
export declare const savedEnvManageSessionPolicy: (scope: SavedEnvAccountScope, repositoryName: string) => SessionPolicyJson;
/**
 * What a company LISTING session may do (company erase, owner-approved 2026-11-18, lane L4-SE6b): describe the repositories under ONE company's prefix, to prove none is left. Exactly ONE action
 * (`ecr:DescribeRepositories`, which the manage role already holds on `rovara-env/<env>/*`: this narrows the role, it adds nothing to it) on exactly ONE resource pattern, that company's prefix. No token, no
 * image action, no delete. The role's own policy and this one must both allow a call, so the session reaches only the company's repositories whatever the caller passes.
 */
export declare function savedEnvManageListSessionPolicy(scope: SavedEnvAccountScope, input: {
    env: string;
    orgId: string;
}): SessionPolicyJson;
/**
 * The repository policy every saved-environment repository is created with (from the registry's creation template). It DENIES the data actions to every principal except the push and pull roles, so a
 * broad grant elsewhere in the account (the worker role's `ecr:BatchGetImage`, an administrator's) cannot read an image; the account's administrators keep the control actions (delete, lifecycle, policy).
 * Only the push role may write.
 */
export declare function savedEnvRepositoryPolicy(input: {
    pushRoleArn: string;
    pullRoleArn: string;
    manageRoleArn: string;
}): {
    Version: "2012-10-17";
    Statement: Array<Record<string, unknown>>;
};
/**
 * ECR's own count rule is a backstop, not the rule: the broker's walk decides which images stay (the row names them), and an image pushed but not yet recorded must not push a recorded one out.
 * 13 is the value already deployed (it was the largest company `keep`, 10, plus a margin of 3). `keep` is now the constant `SAVED_ENV_KEEP` (2); the backstop is NOT lowered here because that changes the deployed
 * repository policy (an infra change, a lane of its own).
 */
export declare const SAVED_ENV_LIFECYCLE_BACKSTOP_COUNT = 13;
/**
 * The lifecycle policy: untagged images go after a day, and images beyond the backstop count go (the broker's walk keeps exactly the images its row names and deletes the rest). Immutable tags make a
 * tag unmovable. There is NO age rule here: ECR evaluates rules in priority order and a later rule on tagged images never sees what a count rule keeps. The 30 day ceiling is the broker's manage walk (SH24),
 * `SAVED_ENV_IMAGE_CEILING_DAYS`.
 */
export declare function savedEnvLifecyclePolicy(): {
    rules: Array<Record<string, unknown>>;
};
/** The user name of a registry login: the cloud registry's fixed `AWS`, or the one a local registry container is given. */
export declare const SAVED_ENV_REGISTRY_USERNAMES: readonly ["AWS", "rovara-local"];
/**
 * A registry login for ONE repository, short-lived. The worker uses it for one push or one pull and then forgets it. It is never logged and never in an image.
 * The schema is made by a factory so a hosted install can hold itself to one registry kind: `allowLocal: false` takes only the cloud registry's host and its fixed user name, so a worker of a hosted install is
 * never told to log in to a loopback address. Code's own use (the laptop's local registry) is the default, `SavedEnvRegistryAuthSchema`; a hosted install validates with `HostedSavedEnvRegistryAuthSchema`.
 */
export declare function savedEnvRegistryAuthSchema(options: {
    allowLocal: boolean;
}): z.ZodObject<{
    registry: z.ZodString;
    repository: z.ZodString;
    username: z.ZodEnum<{
        AWS: "AWS";
        "rovara-local": "rovara-local";
    }> | z.ZodLiteral<"AWS">;
    password: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export declare const SavedEnvRegistryAuthSchema: z.ZodObject<{
    registry: z.ZodString;
    repository: z.ZodString;
    username: z.ZodEnum<{
        AWS: "AWS";
        "rovara-local": "rovara-local";
    }> | z.ZodLiteral<"AWS">;
    password: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export declare const HostedSavedEnvRegistryAuthSchema: z.ZodObject<{
    registry: z.ZodString;
    repository: z.ZodString;
    username: z.ZodEnum<{
        AWS: "AWS";
        "rovara-local": "rovara-local";
    }> | z.ZodLiteral<"AWS">;
    password: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type SavedEnvRegistryAuth = z.infer<typeof SavedEnvRegistryAuthSchema>;
/**
 * What the parse sites in the broker's core ask of a registry login's schema: they take it as a setting, defaulting to `SavedEnvRegistryAuthSchema`. A hosted install passes `HostedSavedEnvRegistryAuthSchema`, so
 * a login that names a loopback registry is refused where the core reads it, not only where an adapter makes it.
 */
export interface SavedEnvRegistryAuthParser {
    safeParse(value: unknown): {
        success: true;
        data: SavedEnvRegistryAuth;
    } | {
        success: false;
    };
}
/** The worker feature (listed on /ping) that takes the prepare payload's `savedEnv`. A worker without it is sent no field and sets up fresh. */
export declare const PREPARE_SAVED_ENV_FEATURE: "prepare.savedEnv.v1";
/**
 * The prepare invocation's `savedEnv`: WHICH image to pull and the revision this task is pinned to (the worker refuses an image of another revision). It carries NO credential: an invocation is stored (outbox, stream,
 * queue, dead-letter queue), and a pull login must not be. The worker asks the broker for the login at pull time (`SAVED_ENV_LOGIN_PATH`), with the preparation's own grant, and never writes it down.
 */
export declare const PrepareSavedEnvSchema: z.ZodObject<{
    repository: z.ZodString;
    digest: z.ZodString;
    testEnvRevision: z.ZodNumber;
    environmentKey: z.ZodString;
    taskTestEnvRevision: z.ZodNumber;
}, z.core.$strict>;
export type PrepareSavedEnv = z.infer<typeof PrepareSavedEnvSchema>;
/** The path (under a workspace's operation) the worker POSTs to for the pull login, right before the pull. */
export declare const SAVED_ENV_LOGIN_PATH: "saved-env-login";
/** What a use works from: the invocation's reference and a login the worker just obtained. Never stored. */
export declare const SavedEnvUseSchema: z.ZodObject<{
    repository: z.ZodString;
    digest: z.ZodString;
    testEnvRevision: z.ZodNumber;
    environmentKey: z.ZodString;
    auth: z.ZodObject<{
        registry: z.ZodString;
        repository: z.ZodString;
        username: z.ZodEnum<{
            AWS: "AWS";
            "rovara-local": "rovara-local";
        }> | z.ZodLiteral<"AWS">;
        password: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SavedEnvUse = z.infer<typeof SavedEnvUseSchema>;
/** The steps a use can fail at; the evidence says "fresh setup (saved environment failed at <step>)". */
export declare const SAVED_ENV_USE_STEPS: readonly ["input", "login", "expired", "revision", "pull", "inspect", "extract", "layout", "manifest", "links", "git", "copy", "fetch", "checkout", "setup"];
export type SavedEnvUseStep = (typeof SAVED_ENV_USE_STEPS)[number];
/** Whether a fallback at this step says something about the IMAGE. Not getting a login, or getting one that is already out of date, says nothing: the image is not marked stale for it. */
export declare const savedEnvStepMarksStale: (step: SavedEnvUseStep) => boolean;
/** What is written into the image as `/rovara/manifest.json`: the manifest without the digest (an image cannot hold its own digest). The broker keeps the full manifest. */
export declare const SavedEnvImageManifestSchema: z.ZodObject<{
    testEnvRevision: z.ZodNumber;
    environmentKey: z.ZodString;
    proveReportDigest: z.ZodString;
    schemaVersion: z.ZodLiteral<1>;
    commits: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        sha: z.ZodString;
    }, z.core.$strict>>;
    builtAt: z.ZodString;
    workspaceRoot: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SavedEnvImageManifest = z.infer<typeof SavedEnvImageManifestSchema>;
export declare const SAVED_ENV_BUILD_FAILURES: readonly ["too_large", "not_proved", "not_approved", "not_fresh", "not_default_branch", "secrets_found", "unsafe_tree", "no_push_session", "build_failed", "push_failed", "digest_mismatch", "base_not_pinned", "prove_failed", "fresh_sandbox_failed"];
export type SavedEnvBuildFailure = (typeof SAVED_ENV_BUILD_FAILURES)[number];
export declare const SavedEnvBuildResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    ok: z.ZodLiteral<true>;
    repository: z.ZodString;
    tag: z.ZodString;
    imageDigest: z.ZodString;
    manifest: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        environmentKey: z.ZodString;
        testEnvRevision: z.ZodNumber;
        commits: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            sha: z.ZodString;
        }, z.core.$strict>>;
        proveReportDigest: z.ZodString;
        imageDigest: z.ZodString;
        builtAt: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    ok: z.ZodLiteral<false>;
    reason: z.ZodEnum<{
        too_large: "too_large";
        not_proved: "not_proved";
        not_approved: "not_approved";
        not_fresh: "not_fresh";
        not_default_branch: "not_default_branch";
        secrets_found: "secrets_found";
        unsafe_tree: "unsafe_tree";
        no_push_session: "no_push_session";
        build_failed: "build_failed";
        push_failed: "push_failed";
        digest_mismatch: "digest_mismatch";
        base_not_pinned: "base_not_pinned";
        prove_failed: "prove_failed";
        fresh_sandbox_failed: "fresh_sandbox_failed";
    }>;
    step: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "ok">;
export type SavedEnvBuildResult = z.infer<typeof SavedEnvBuildResultSchema>;
