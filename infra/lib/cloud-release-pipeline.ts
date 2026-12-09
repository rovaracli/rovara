import {
  CfnParameter,
  Duration,
  RemovalPolicy,
  Stack,
  type StackProps,
  aws_codebuild as codebuild,
  aws_codepipeline as codepipeline,
  aws_codepipeline_actions as actions,
  aws_iam as iam,
  aws_logs as logs,
  aws_s3 as s3,
} from "aws-cdk-lib";
import type { Construct } from "constructs";
import { CDK_BOOTSTRAP_ASSUMED_ROLES, CLOUD_RELEASE_PROJECT_NAMES, RELEASE_PIPELINE_PART, applyCloudBoundary, cloudReleaseRecordsPrefix, keepRoleAtRoot } from "./cloud-boundary.js";

export const CLOUD_PIPELINE_REPOSITORY_OWNER = "PrepLabsAI";
export const CLOUD_PIPELINE_REPOSITORY_NAME = "Rovara-cloud";
/** The branch the source action names. A tag on any commit triggers it; the stage CLI releases only tags whose commit is on cloud/next. */
export const CLOUD_PIPELINE_BRANCH = "cloud/next";
/** The CDK build needs more than Node's default 2 GB heap; the LARGE build machine has 16 GB. */
export const CLOUD_PIPELINE_NODE_OPTIONS = "--max-old-space-size=8192";
/** The CDK bootstrap qualifier the accounts were bootstrapped with (the default). */
export const CLOUD_PIPELINE_BOOTSTRAP_QUALIFIER = "hnb659fds";
/** The cdk context naming the account the Cloud stacks deploy into (app.ts; the stage CLI passes it for beta). */
export const DEPLOY_ACCOUNT_CONTEXT_KEY = "agentxAccount";

const INSTALL_NODE = [
  // The pinned Node, under /opt so the checkout stays untouched.
  'node_version="$(cat .node-version)"',
  'node_archive="node-v${node_version}-linux-arm64.tar.xz"',
  'curl -fsSL -o "/tmp/${node_archive}" "https://nodejs.org/dist/v${node_version}/${node_archive}"',
  'curl -fsSL "https://nodejs.org/dist/v${node_version}/SHASUMS256.txt" | grep " ${node_archive}$" | (cd /tmp && sha256sum -c -)',
  'mkdir -p /opt/node && tar -xJf "/tmp/${node_archive}" -C /opt/node --strip-components=1',
  'export PATH="/opt/node/bin:$PATH"',
  "node --version && npm --version",
];

/** `-c rovaraCloudRelease=on` makes it (app.ts). One stack, in the production account. */
export const CLOUD_RELEASE_CONTEXT_KEY = "rovaraCloudRelease";
/** The pipeline (ops/pipeline/lib/rollbackplan.ts repeats both names for the rollback command it prints; a contract test holds them equal). */
export const CLOUD_RELEASE_PIPELINE_NAME = "rovara-cloud-release";
export const CLOUD_RELEASE_SOURCE_ACTION = "GitHub";
/** The environments it deploys, in order: beta first, production only after beta's proof in the same execution. */
export const CLOUD_RELEASE_ENVIRONMENTS = ["beta", "production"] as const;
export type CloudReleaseEnvironment = (typeof CLOUD_RELEASE_ENVIRONMENTS)[number];
/** The stage CLI's steps each environment runs (ops/pipeline/stage.ts), in order; production's approval (beta has none) sits between preflight and web-app. */
export const CLOUD_RELEASE_STEPS = ["preflight", "web-app", "proof"] as const;
/** The pipeline variable a hand-started run sets: release (the default), adopt (check-only: every change set must be empty) or rollback (an older tag, declared). */
export const CLOUD_RELEASE_MODE_VARIABLE = "PIPELINE_MODE";
/** What each preflight exports (ops/pipeline/lib/summary.ts renderExports, and PIPELINE_SHA from the build commands); production's approval names SUMMARY_LINE. */
export const CLOUD_RELEASE_EXPORTED_VARIABLES = ["CLOUD_TAG", "CLOUD_SHA", "CLOUD_MODE", "SUMMARY_LINE", "PIPELINE_SHA"] as const;
/**
 * The pipeline tree: the stage CLI, its gates and its rules (rollback floors, protected list, gate policy) always run from the trunk, never from the tag being released (the
 * candidate, which the stage CLI builds in a worktree of its own). An older tag, a rollback target above all, would otherwise bring its own older, weaker rules, and a tag cut
 * before the stage CLI existed could not run at all. Beta's preflight pins the trunk commit it ran from (PIPELINE_SHA, exported in its namespace); every later action of the
 * execution, production's included, checks out that same commit, so one execution runs one set of rules.
 */
export const CLOUD_RELEASE_PIPELINE_TREE_BRANCH = CLOUD_PIPELINE_BRANCH;
export const CLOUD_RELEASE_PIPELINE_SHA_VARIABLE = "PIPELINE_SHA";
/**
 * The state each action hands the next (the stage CLI's out/ directory, manifest.json in it). Short names: an artifact's S3 prefix is its first 10 characters.
 * Production's preflight takes beta's proof state, so it can only join an execution whose beta proof passed.
 */
export const CLOUD_RELEASE_STATE_ARTIFACTS: Readonly<Record<CloudReleaseEnvironment, Readonly<Record<(typeof CLOUD_RELEASE_STEPS)[number], string>>>> = Object.freeze({
  beta: Object.freeze({ preflight: "BetaPre", "web-app": "BetaDep", proof: "BetaPrf" }),
  production: Object.freeze({ preflight: "ProdPre", "web-app": "ProdDep", proof: "ProdPrf" }),
});

/** Pinned tools, installed with a checksum: the AWS CLI the stage CLI calls, and gitleaks for its secret scan (the same versions as Code's release pipeline). */
export const CLOUD_RELEASE_TOOL_VARIABLES = {
  AWS_CLI_VERSION: "2.36.47",
  // sha256 of the exact awscli-exe-linux-aarch64-2.36.47.zip
  AWS_CLI_SHA256: "118ef53b6f5c652471fd299af01c058901c1a53db69c6b71a7bf3ebd93590969",
  GITLEAKS_VERSION: "8.30.1",
  GITLEAKS_SHA256: "e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080",
} as const;

export const CLOUD_RELEASE_INSTALL_COMMANDS: readonly string[] = [
  ...INSTALL_NODE.filter((command) => !command.startsWith("export PATH") && !command.startsWith("node --version")),
  'curl -fsSL -o /tmp/awscliv2.zip "https://awscli.amazonaws.com/awscli-exe-linux-aarch64-${AWS_CLI_VERSION}.zip"',
  'echo "${AWS_CLI_SHA256}  /tmp/awscliv2.zip" | sha256sum -c -',
  "unzip -q /tmp/awscliv2.zip -d /tmp && /tmp/aws/install --install-dir /opt/aws-cli --bin-dir /opt/aws-cli/bin",
  'curl -fsSL -o /tmp/gitleaks.tar.gz "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_arm64.tar.gz"',
  'echo "${GITLEAKS_SHA256}  /tmp/gitleaks.tar.gz" | sha256sum -c -',
  "mkdir -p /opt/gitleaks && tar -xzf /tmp/gitleaks.tar.gz -C /opt/gitleaks gitleaks",
  'export PATH="/opt/node/bin:/opt/aws-cli/bin:/opt/gitleaks:$PATH"',
  "node --version && npm --version && aws --version && gitleaks version",
];

/**
 * The build commands: no release logic here, the stage CLI does it all. Around it: the step is one of the three; the previous action's state is found by its artifact NAME
 * (CodeBuild puts a secondary input at $CODEBUILD_SRC_DIR_<name>); the preflight must leave its exports file (production's approval names its summary line).
 */
export function cloudReleaseBuildCommands(environment: CloudReleaseEnvironment): string[] {
  return [
    ': "${STAGE_STEP:?STAGE_STEP is not set: the action says which step to run}"',
    `case "$STAGE_STEP" in ${CLOUD_RELEASE_STEPS.join("|")}) ;; *) echo "unknown STAGE_STEP '$STAGE_STEP'" >&2; exit 1;; esac`,
    'if [ -n "${PIPELINE_STATE_ARTIFACT:-}" ]; then case "$PIPELINE_STATE_ARTIFACT" in *[!A-Za-z0-9_]*) echo "PIPELINE_STATE_ARTIFACT is not an artifact name" >&2; exit 1;; esac; state_ref="CODEBUILD_SRC_DIR_${PIPELINE_STATE_ARTIFACT}"; state_dir="${!state_ref:-}"; if [ ! -f "$state_dir/manifest.json" ]; then echo "no manifest.json in the previous action output $PIPELINE_STATE_ARTIFACT" >&2; exit 1; fi; export PIPELINE_MANIFEST="$state_dir/manifest.json"; fi',
    ...CLOUD_RELEASE_EXPORTED_VARIABLES.filter((name) => name !== CLOUD_RELEASE_PIPELINE_SHA_VARIABLE).map((name) => `export ${name}=""`),
    // The pipeline tree (CLOUD_RELEASE_PIPELINE_SHA_VARIABLE above): beta's preflight takes the trunk's tip and pins it; every other action is handed that pin and must have it.
    `git fetch --quiet origin "+refs/heads/${CLOUD_RELEASE_PIPELINE_TREE_BRANCH}:refs/remotes/origin/${CLOUD_RELEASE_PIPELINE_TREE_BRANCH}"`,
    `if [ -z "\${PIPELINE_SHA:-}" ]; then ${environment === "beta" ? `[ "$STAGE_STEP" = preflight ] || { echo "PIPELINE_SHA is not set: only the beta preflight picks the pipeline tree" >&2; exit 1; }; PIPELINE_SHA="$(git rev-parse "refs/remotes/origin/${CLOUD_RELEASE_PIPELINE_TREE_BRANCH}")"` : 'echo "PIPELINE_SHA is not set: only the beta preflight picks the pipeline tree" >&2; exit 1'}; fi`,
    'case "$PIPELINE_SHA" in *[!0-9a-f]*) echo "PIPELINE_SHA is not a commit" >&2; exit 1;; esac; [ "${#PIPELINE_SHA}" -eq 40 ] || { echo "PIPELINE_SHA is not a full commit" >&2; exit 1; }',
    `git merge-base --is-ancestor "$PIPELINE_SHA" "refs/remotes/origin/${CLOUD_RELEASE_PIPELINE_TREE_BRANCH}" || { echo "the pipeline tree $PIPELINE_SHA is not on ${CLOUD_RELEASE_PIPELINE_TREE_BRANCH}" >&2; exit 1; }`,
    'git checkout --quiet --detach "$PIPELINE_SHA" && export PIPELINE_SHA && echo "pipeline tree: $PIPELINE_SHA; release candidate: ${CLOUD_SOURCE_COMMIT:-?}"',
    `node ops/pipeline/stage.ts ${environment} "$STAGE_STEP"`,
    'if [ "$STAGE_STEP" = preflight ] && [ ! -f out/exports.env ]; then echo "the preflight wrote no out/exports.env" >&2; exit 1; fi',
    'if [ -f out/exports.env ]; then . out/exports.env; fi',
  ];
}

export function cloudReleaseBuildSpec(environment: CloudReleaseEnvironment): codebuild.BuildSpec {
  return codebuild.BuildSpec.fromObject({
    version: "0.2",
    env: { shell: "bash", "git-credential-helper": "yes", variables: { ...CLOUD_RELEASE_TOOL_VARIABLES }, "exported-variables": [...CLOUD_RELEASE_EXPORTED_VARIABLES] },
    phases: { install: { commands: [...CLOUD_RELEASE_INSTALL_COMMANDS] }, build: { commands: cloudReleaseBuildCommands(environment) } },
    artifacts: { files: ["**/*"], "base-directory": "out" },
  });
}

/**
 * Cloud's own release pipeline (#381): a vX.Y.Z tag on cloud/next releases Cloud's web and app stacks to beta, then to production; production waits for a person's approval, beta does not.
 * Nothing in it reads, pins, waits on or deploys Rovara Code, and nothing deploys the model gateway (Code's release deploys it):
 *
 *   Source (the pushed tag, PrepLabsAI/Rovara-cloud only)
 *   -> Beta:       Preflight (read-only: tag on the trunk, gitleaks, own-key backfill, contract drift on the pinned snapshot, rollback floor; change sets previewed and checked)
 *                  -> Deploy (the previewed change sets, with the release check) -> Proof (web-live; then last-good)
 *   -> Production: the same, with an Approve (a person) between Preflight and Deploy, joining only beta's proof of the same execution.
 *
 * The pipeline is SUPERSEDED: executions only move forward and a newer one replaces an older one waiting between stages (one run waits in front of a locked stage). A run inside a
 * stage is never replaced, so the run waiting at Production's Approve action keeps Production locked until it is approved, rejected or times out; a newer release waits in front of Production.
 *
 * Every step is the stage CLI (`node ops/pipeline/stage.ts <env> <step>`), run from the trunk (the pipeline tree, pinned by beta's preflight), never from the tag it
 * releases, which it builds as the candidate. A hand-started run with PIPELINE_MODE=adopt is the check-only run (every change
 * set must be empty; it records the live release as last good); with PIPELINE_MODE=rollback and an older tag as its source revision it is a rollback, judged against the floors.
 * Each project's role may assume only its environment's CDK bootstrap roles (beta: in the beta account, whose bootstrap trusts this one) and read and write its own records under
 * /rovara-cloud/<env>/cloud-release/ here. The pipeline never deploys itself: the stage CLI names Cloud's web and app stacks only. No account id is committed: beta's is a parameter.
 */
export class CloudReleaseStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps = {}) {
    super(scope, id, props);
    const connectionArn = new CfnParameter(this, "GitHubConnectionArn", {
      type: "String",
      allowedPattern: "^arn:aws(-[a-z]+)?:(codeconnections|codestar-connections):[a-z0-9-]+:[0-9]{12}:connection/[0-9a-f-]{36}$",
      description: `Authorized CodeConnections GitHub connection that can read ${CLOUD_PIPELINE_REPOSITORY_OWNER}/${CLOUD_PIPELINE_REPOSITORY_NAME}`,
    });
    const betaAccount = new CfnParameter(this, "BetaAccountId", {
      type: "String",
      allowedPattern: "^[0-9]{12}$",
      description: "The AWS account of the beta environment: its CDK bootstrap roles must trust this account (cdk bootstrap --trust <this account> --trust-for-lookup <this account>)",
    });
    const deployAccount: Record<CloudReleaseEnvironment, string> = { beta: betaAccount.valueAsString, production: this.account };

    const useConnection = new iam.PolicyStatement({
      actions: ["codeconnections:UseConnection", "codestar-connections:UseConnection", "codeconnections:GetConnectionToken", "codestar-connections:GetConnectionToken"],
      resources: [connectionArn.valueAsString],
    });
    const artifactBucket = new s3.Bucket(this, "Art", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      lifecycleRules: [{ expiration: Duration.days(30) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });
    const logGroup = new logs.LogGroup(this, "BuildLogs", { retention: logs.RetentionDays.THREE_MONTHS, removalPolicy: RemovalPolicy.RETAIN });

    const projects = Object.fromEntries(CLOUD_RELEASE_ENVIRONMENTS.map((environment) => {
      const target = deployAccount[environment];
      const project = new codebuild.PipelineProject(this, environment === "beta" ? "BetaProject" : "ProductionProject", {
        projectName: CLOUD_RELEASE_PROJECT_NAMES[environment],
        description: `Runs Rovara Cloud's ${environment} release steps (the stage CLI, one step per action) and nothing else`,
        // cdk builds the Cloud assets (linux/arm64) with Docker, and npm ci, tsc and the web build need the memory.
        environment: {
          buildImage: codebuild.LinuxArmBuildImage.AMAZON_LINUX_2023_STANDARD_3_0, computeType: codebuild.ComputeType.LARGE, privileged: true,
          environmentVariables: {
            NODE_OPTIONS: { value: CLOUD_PIPELINE_NODE_OPTIONS },
            // The account this environment deploys into, from outside git: the stage CLI assumes that account's deploy role and refuses unless STS says that account.
            ROVARA_EXPECTED_DEPLOY_ACCOUNT: { value: target },
          },
        },
        // The stage CLI changes stacks: never two steps of one environment at once.
        concurrentBuildLimit: 1,
        timeout: Duration.minutes(90),
        logging: { cloudWatch: { logGroup, prefix: environment } },
        buildSpec: cloudReleaseBuildSpec(environment),
      });
      project.addToRolePolicy(useConnection);
      // The account's CDK bootstrap roles (deploy, publishing, lookup) and nothing else: never the CloudFormation execution role (the boundary denies that one too).
      project.addToRolePolicy(new iam.PolicyStatement({
        sid: "AssumeBootstrapRoles",
        actions: ["sts:AssumeRole"],
        resources: CDK_BOOTSTRAP_ASSUMED_ROLES.map((role) => `arn:${this.partition}:iam::${target}:role/cdk-${CLOUD_PIPELINE_BOOTSTRAP_QUALIFIER}-${role}-${target}-${this.region}`),
      }));
      // Its own environment's records (last-good), in this account: plain String parameters.
      project.addToRolePolicy(new iam.PolicyStatement({
        sid: "ReleaseRecords",
        actions: ["ssm:GetParameter", "ssm:PutParameter"],
        resources: [`arn:${this.partition}:ssm:${this.region}:${this.account}:parameter${cloudReleaseRecordsPrefix(environment)}*`],
      }));
      project.addToRolePolicy(new iam.PolicyStatement({ sid: "DenyOrganizationAdminRole", effect: iam.Effect.DENY, actions: ["sts:AssumeRole"], resources: ["arn:aws:iam::*:role/OrganizationAccountAccessRole"] }));
      // CDK names a CodeBuild project's service role by name, which CodeBuild reads as a role at "/": it stays there (cloud-boundary.ts keepRoleAtRoot).
      keepRoleAtRoot(project.role!);
      return [environment, project];
    })) as Record<CloudReleaseEnvironment, codebuild.PipelineProject>;

    const sourceRole = new iam.Role(this, "SourceActionRole", {
      assumedBy: new iam.AccountRootPrincipal(),
      description: `Reads ${CLOUD_PIPELINE_REPOSITORY_OWNER}/${CLOUD_PIPELINE_REPOSITORY_NAME} through the GitHub connection`,
    });
    sourceRole.addToPolicy(useConnection);
    const sourceOutput = new codepipeline.Artifact("Source");
    const source = new actions.CodeStarConnectionsSourceAction({
      actionName: CLOUD_RELEASE_SOURCE_ACTION,
      connectionArn: connectionArn.valueAsString,
      owner: CLOUD_PIPELINE_REPOSITORY_OWNER,
      repo: CLOUD_PIPELINE_REPOSITORY_NAME,
      branch: CLOUD_PIPELINE_BRANCH,
      // A full clone: the stage CLI reads the tags and the trunk with git.
      codeBuildCloneOutput: true,
      triggerOnPush: false,
      output: sourceOutput,
      role: sourceRole,
      variablesNamespace: "SourceVariables",
    });

    const stage = (environment: CloudReleaseEnvironment): codepipeline.StageProps => {
      const names = CLOUD_RELEASE_STATE_ARTIFACTS[environment];
      const state = Object.fromEntries(CLOUD_RELEASE_STEPS.map((step) => [step, new codepipeline.Artifact(names[step])])) as Record<(typeof CLOUD_RELEASE_STEPS)[number], codepipeline.Artifact>;
      const title = environment === "beta" ? "Beta" : "Production";
      // Production's preflight joins beta's proof of this execution, and nothing else.
      const before: Record<(typeof CLOUD_RELEASE_STEPS)[number], codepipeline.Artifact | null> = {
        preflight: environment === "beta" ? null : new codepipeline.Artifact(CLOUD_RELEASE_STATE_ARTIFACTS.beta.proof),
        "web-app": state.preflight,
        proof: state["web-app"],
      };
      const run = (step: (typeof CLOUD_RELEASE_STEPS)[number], actionName: string, runOrder: number): actions.CodeBuildAction => {
        const previous = before[step];
        return new actions.CodeBuildAction({
          actionName, runOrder, project: projects[environment], input: sourceOutput, ...(previous === null ? {} : { extraInputs: [previous] }), outputs: [state[step]],
          ...(step === "preflight" ? { variablesNamespace: `${title}Preflight` } : {}),
          environmentVariables: {
            STAGE_STEP: { value: step },
            EXEC_ID: { value: "#{codepipeline.PipelineExecutionId}" },
            // The release is the tag on the commit the run was started from: the trigger's, or the commit a hand-started run names as its source revision (COMMIT_ID).
            CLOUD_SOURCE_COMMIT: { value: "#{SourceVariables.CommitId}" },
            PIPELINE_MODE: { value: `#{variables.${CLOUD_RELEASE_MODE_VARIABLE}}` },
            // Every action but beta's preflight runs the pipeline tree beta's preflight pinned.
            ...(environment === "beta" && step === "preflight" ? {} : { [CLOUD_RELEASE_PIPELINE_SHA_VARIABLE]: { value: `#{BetaPreflight.${CLOUD_RELEASE_PIPELINE_SHA_VARIABLE}}` } }),
            ...(previous === null ? {} : { PIPELINE_STATE_ARTIFACT: { value: previous.artifactName! } }),
          },
        });
      };
      // Only production waits for a person (owner decision 2026-11-29): beta's preflight is read-only, so beta goes straight on to its deploy and proof.
      const approve = environment === "production";
      return {
        stageName: title,
        actions: [
          run("preflight", "Preflight", 1),
          ...(approve ? [new actions.ManualApprovalAction({
            actionName: "Approve", runOrder: 2,
            additionalInformation: `Deploy #{${title}Preflight.SUMMARY_LINE} to Rovara Cloud ${environment}. The preflight's promotion summary, gates and change sets are in its build log.`,
          })] : []),
          run("web-app", "Deploy", approve ? 3 : 2),
          run("proof", "Proof", approve ? 4 : 3),
        ],
      };
    };

    new codepipeline.Pipeline(this, "Pipeline", {
      pipelineName: CLOUD_RELEASE_PIPELINE_NAME,
      pipelineType: codepipeline.PipelineType.V2,
      // A newer release replaces an older one that is waiting in front of a locked stage (Code's AgentXProductionRelease does the same). Replacement happens only between stages: a
      // run inside a stage, including the one waiting at Production's Approve action, is never replaced, and it keeps Production locked until it is approved, rejected or times out.
      executionMode: codepipeline.ExecutionMode.SUPERSEDED,
      artifactBucket: artifactBucket as s3.IBucket,
      crossAccountKeys: false,
      restartExecutionOnUpdate: false,
      variables: [new codepipeline.Variable({ variableName: CLOUD_RELEASE_MODE_VARIABLE, defaultValue: "release", description: "release (default), adopt (check-only: changes nothing, records the live release as last good) or rollback (an older tag, started by hand)" })],
      stages: [{ stageName: "Source", actions: [source] }, stage("beta"), stage("production")],
      triggers: [{
        providerType: codepipeline.ProviderType.CODE_STAR_SOURCE_CONNECTION,
        gitConfiguration: { sourceAction: source, pushFilter: [{ tagsIncludes: ["v*.*.*"], tagsExcludes: ["v*-*"] }] },
      }],
    });
    // Last, so the template keeps its section order; bounded as production, the environment this account runs, deploying beta through the beta account's bootstrap roles.
    applyCloudBoundary(this, "production", RELEASE_PIPELINE_PART, undefined, betaAccount.valueAsString);
  }
}
