// Cloud's own release pipeline (#381, infra/lib/cloud-release-pipeline.ts CloudReleaseStack): a vX.Y.Z tag on cloud/next releases Cloud's web and app stacks to beta, then
// production (which waits for a person's approval; beta does not), through the stage CLI. Nothing in it reads, pins, waits on or deploys Rovara Code or the model gateway.
import { App, Aspects } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildAgentXApp } from "../../infra/lib/app.js";
import { CLOUD_RELEASE_PROJECT_NAMES, CLOUD_RELEASE_STACK_NAME, RequireCloudBoundary, cloudBoundaryStatements, cloudPartRolePath } from "../../infra/lib/cloud-boundary.js";
import { boundaryViolations, resolvedBoundaries, roleCases, type CfnTemplate } from "../../infra/lib/cloud-boundary-check.js";
import {
  CLOUD_RELEASE_CONTEXT_KEY, CLOUD_RELEASE_EXPORTED_VARIABLES, CLOUD_RELEASE_PIPELINE_NAME, CLOUD_RELEASE_SOURCE_ACTION, CLOUD_RELEASE_STEPS, CloudReleaseStack, cloudReleaseBuildCommands,
} from "../../infra/lib/cloud-release-pipeline.js";
import * as stageCli from "../../ops/pipeline/lib/rollbackplan.ts";
import { loadConfig } from "../../ops/pipeline/config.ts";
import { USAGE } from "../../ops/pipeline/stage.ts";

const REGION = "us-east-1";
const ACCOUNT = "123456789012";
const BETA = "210987654321";
const scope = { env: "production", partition: "aws", region: REGION, account: ACCOUNT };
type Resource = { Type: string; Properties: Record<string, unknown> };

const built = (() => {
  const app = new App();
  Aspects.of(app).add(new RequireCloudBoundary());
  const stack = new CloudReleaseStack(app, "RovaraCloudRelease", { stackName: CLOUD_RELEASE_STACK_NAME, env: { region: REGION } });
  const template = Template.fromStack(stack);
  return { template, json: template.toJSON() as CfnTemplate };
})();
const resources = () => built.json.Resources as Record<string, Resource>;
const byType = (type: string) => Object.entries(resources()).filter(([, r]) => r.Type === type);
const pipeline = () => byType("AWS::CodePipeline::Pipeline")[0]![1].Properties as {
  Name: string; PipelineType: string; ExecutionMode: string; Triggers: unknown; Variables: unknown;
  Stages: Array<{ Name: string; Actions: Array<{ Name: string; RunOrder: number; ActionTypeId: { Provider: string }; Configuration: Record<string, unknown>; InputArtifacts?: Array<{ Name: string }>; OutputArtifacts?: Array<{ Name: string }>; Namespace?: string }> }>;
};
const project = (env: "beta" | "production") => byType("AWS::CodeBuild::Project").find(([, r]) => r.Properties.Name === CLOUD_RELEASE_PROJECT_NAMES[env])![1].Properties as {
  ServiceRole: { "Fn::GetAtt": [string, string] }; Environment: { EnvironmentVariables: Array<{ Name: string; Value: unknown }>; PrivilegedMode: boolean }; Source: { BuildSpec: string };
};
const roleOf = (env: "beta" | "production") => project(env).ServiceRole["Fn::GetAtt"][0];
const casesOf = (env: "beta" | "production") => roleCases([{ stackName: CLOUD_RELEASE_STACK_NAME, template: built.json }], scope).filter((c) => c.role === roleOf(env));

describe("Cloud's own release pipeline: shape", () => {
  it("is one V2 pipeline, superseded, triggered only by vX.Y.Z tags of PrepLabsAI/Rovara-cloud", () => {
    const p = pipeline();
    expect(p).toMatchObject({ Name: CLOUD_RELEASE_PIPELINE_NAME, PipelineType: "V2", ExecutionMode: "SUPERSEDED" });
    expect(p.Triggers).toEqual([{ ProviderType: "CodeStarSourceConnection", GitConfiguration: { SourceActionName: CLOUD_RELEASE_SOURCE_ACTION, Push: [{ Tags: { Includes: ["v*.*.*"], Excludes: ["v*-*"] } }] } }]);
    const source = p.Stages[0]!.Actions[0]!;
    expect(source.Configuration).toMatchObject({ FullRepositoryId: "PrepLabsAI/Rovara-cloud", BranchName: "cloud/next", DetectChanges: false, OutputArtifactFormat: "CODEBUILD_CLONE_REF" });
    // Only one source: Cloud's. No Code clone is ever an input.
    expect(p.Stages.flatMap((s) => s.Actions).filter((a) => a.ActionTypeId.Provider === "CodeStarSourceConnection")).toHaveLength(1);
    expect(p.Variables).toEqual([{ Name: "PIPELINE_MODE", DefaultValue: "release", Description: expect.stringMatching(/adopt .*check-only.*rollback/u) as unknown }]);
  });

  it("runs beta (no approval), then production (a person's approval): preflight, the deploy, the proof", () => {
    const stages = pipeline().Stages;
    expect(stages.map((s) => `${s.Name}: ${s.Actions.map((a) => `${a.RunOrder}.${a.Name}(${a.ActionTypeId.Provider})`).join(" ")}`)).toEqual([
      "Source: 1.GitHub(CodeStarSourceConnection)",
      "Beta: 1.Preflight(CodeBuild) 2.Deploy(CodeBuild) 3.Proof(CodeBuild)",
      "Production: 1.Preflight(CodeBuild) 2.Approve(Manual) 3.Deploy(CodeBuild) 4.Proof(CodeBuild)",
    ]);
    const io = (stage: number) => stages[stage]!.Actions.filter((a) => a.ActionTypeId.Provider === "CodeBuild").map((a) => `${(a.InputArtifacts ?? []).map((i) => i.Name).join("+")}>${(a.OutputArtifacts ?? []).map((o) => o.Name).join("+")}`);
    expect(io(1)).toEqual(["Source>BetaPre", "Source+BetaPre>BetaDep", "Source+BetaDep>BetaPrf"]);
    // Production joins beta's PROOF of the same execution, and nothing earlier.
    expect(io(2)).toEqual(["Source+BetaPrf>ProdPre", "Source+ProdPre>ProdDep", "Source+ProdDep>ProdPrf"]);
    // Beta waits for no one; production waits for a person, and its message names production's own preflight.
    expect(stages[1]!.Actions.filter((a) => a.ActionTypeId.Provider === "Manual")).toEqual([]);
    expect(stages[2]!.Actions.filter((a) => a.ActionTypeId.Provider === "Manual").map((a) => a.Name)).toEqual(["Approve"]);
    expect(stages[2]!.Actions[1]!.Configuration.CustomData).toMatch(/^Deploy #\{ProductionPreflight.SUMMARY_LINE\} to Rovara Cloud production\./u);
  });

  it("is SUPERSEDED, and the wait for a person stays an Approve action inside the Production stage, with no disabled transition", () => {
    const props = byType("AWS::CodePipeline::Pipeline")[0]![1].Properties as { ExecutionMode: string; DisableInboundStageTransitions?: unknown };
    // A newer release replaces an older one waiting between stages; a run inside a stage (waiting at Approve) is never replaced.
    expect(props.ExecutionMode).toBe("SUPERSEDED");
    expect(props.DisableInboundStageTransitions).toBeUndefined();
    const production = pipeline().Stages.find((s) => s.Name === "Production")!;
    expect(production.Actions.map((a) => `${a.RunOrder}.${a.Name}`)).toEqual(["1.Preflight", "2.Approve", "3.Deploy", "4.Proof"]);
  });

  it("hands each step the run's facts: the step, the execution, the source commit, the mode and the previous state", () => {
    const actions = pipeline().Stages.slice(1).flatMap((s) => s.Actions).filter((a) => a.ActionTypeId.Provider === "CodeBuild");
    for (const action of actions) {
      const vars = JSON.parse(action.Configuration.EnvironmentVariables as string) as Array<{ name: string; value: string }>;
      const named = Object.fromEntries(vars.map((v) => [v.name, v.value]));
      expect(named, action.Name).toMatchObject({ EXEC_ID: "#{codepipeline.PipelineExecutionId}", CLOUD_SOURCE_COMMIT: "#{SourceVariables.CommitId}", PIPELINE_MODE: "#{variables.PIPELINE_MODE}" });
      expect(CLOUD_RELEASE_STEPS).toContain(named.STAGE_STEP);
      // Nothing of Code's, and no ref but the run's own tag.
      expect(Object.keys(named).filter((name) => /^CODE_|CLOUD_REF|CLOUD_PROD|GATEWAY|ROVARA_CODE_REPO/u.test(name)), action.Name).toEqual([]);
      if (named.STAGE_STEP !== "preflight" || action.InputArtifacts!.length > 1) expect(named.PIPELINE_STATE_ARTIFACT).toBe(action.InputArtifacts![1]!.Name);
      // Only beta's preflight picks the pipeline tree; every other action runs the commit it pinned.
      const first = action.Namespace === "BetaPreflight";
      expect(named.PIPELINE_SHA, action.Name).toBe(first ? undefined : "#{BetaPreflight.PIPELINE_SHA}");
    }
  });

  it("asks only for the GitHub connection and the beta account (no account id in git, no Code address)", () => {
    const parameters = built.json.Parameters as Record<string, { AllowedPattern?: string }>;
    expect(Object.keys(parameters).filter((name) => !name.startsWith("BootstrapVersion")).sort()).toEqual(["BetaAccountId", "GitHubConnectionArn"]);
    expect(new RegExp(parameters.BetaAccountId!.AllowedPattern!).test(BETA)).toBe(true);
    expect(JSON.stringify(built.json)).not.toMatch(/[^0-9][0-9]{12}[^0-9]/u);
  });

  it("names nothing of Code's or the gateway's anywhere in the template", () => {
    expect(JSON.stringify(built.json)).not.toMatch(/AgentX|Rovara-code|rovara-code|CODE_CTX|CODE_RELEASE|ROVARA_CODE_REPO|gateway|ecr:|ecs:|crane|release-cloud-/iu);
  });
});

describe("Cloud's own release pipeline: the build projects", () => {
  it.each(["beta", "production"] as const)("%s: runs the stage CLI's Cloud steps for its own environment only, told its deploy account from outside git", (env) => {
    const p = project(env);
    const vars = Object.fromEntries(p.Environment.EnvironmentVariables.map((v) => [v.Name, v.Value]));
    expect(vars).toEqual({ NODE_OPTIONS: "--max-old-space-size=8192", ROVARA_EXPECTED_DEPLOY_ACCOUNT: env === "beta" ? { Ref: "BetaAccountId" } : { Ref: "AWS::AccountId" } });
    const spec = JSON.parse(p.Source.BuildSpec) as { env: { "exported-variables": string[] }; phases: Record<string, { commands: string[] }>; artifacts: unknown };
    expect(spec.phases.build!.commands).toEqual(cloudReleaseBuildCommands(env));
    expect(spec.phases.build!.commands).toContain(`node ops/pipeline/stage.ts ${env} "$STAGE_STEP"`);
    expect(spec.env["exported-variables"]).toEqual([...CLOUD_RELEASE_EXPORTED_VARIABLES]);
    expect(spec.artifacts).toEqual({ files: ["**/*"], "base-directory": "out" });
    // Pinned tools, each checked against its sha256.
    const install = spec.phases.install!.commands.join("\n");
    expect(install).toContain('echo "${AWS_CLI_SHA256}  /tmp/awscliv2.zip" | sha256sum -c -');
    expect(install).toContain('echo "${GITLEAKS_SHA256}  /tmp/gitleaks.tar.gz" | sha256sum -c -');
    expect(install).toContain('grep " ${node_archive}$" | (cd /tmp && sha256sum -c -)');
    expect(install.match(/sha256sum -c -/gu)).toHaveLength(3);
  });

  it.each(["beta", "production"] as const)("%s: may assume only its own account's CDK bootstrap roles, write only its own records, and nothing else", (env) => {
    const account = env === "beta" ? BETA : ACCOUNT;
    const own = casesOf(env).filter((c) => !c.action.startsWith("logs:") && !c.action.startsWith("s3:") && !c.action.startsWith("codebuild:"));
    const summary = [...new Set(own.map((c) => `${c.action} ${c.resource}`))].sort();
    expect(summary).toEqual([
      "codeconnections:GetConnectionToken arn:aws:codeconnections:us-east-1:123456789012:connection/33333333-3333-4333-8333-333333333333",
      "codeconnections:UseConnection arn:aws:codeconnections:us-east-1:123456789012:connection/33333333-3333-4333-8333-333333333333",
      "codestar-connections:GetConnectionToken arn:aws:codeconnections:us-east-1:123456789012:connection/33333333-3333-4333-8333-333333333333",
      "codestar-connections:UseConnection arn:aws:codeconnections:us-east-1:123456789012:connection/33333333-3333-4333-8333-333333333333",
      `ssm:GetParameter arn:aws:ssm:us-east-1:${ACCOUNT}:parameter/rovara-cloud/${env}/cloud-release/*`,
      `ssm:PutParameter arn:aws:ssm:us-east-1:${ACCOUNT}:parameter/rovara-cloud/${env}/cloud-release/*`,
      ...["deploy-role", "file-publishing-role", "image-publishing-role", "lookup-role"].map((role) => `sts:AssumeRole arn:aws:iam::${account}:role/cdk-hnb659fds-${role}-${account}-us-east-1`),
    ].sort());
  });

  it("gives no role administrator access, and every role stays inside the stack's boundary", () => {
    expect(JSON.stringify(byType("AWS::IAM::Role"))).not.toContain("AdministratorAccess");
    expect(boundaryViolations([{ stackName: CLOUD_RELEASE_STACK_NAME, template: built.json }], scope).map((v) => `${v.role} ${v.action} ${v.resource} ${v.reason}`)).toEqual([]);
    for (const [id, role] of byType("AWS::IAM::Role")) expect(role.Properties.PermissionsBoundary, id).toEqual({ Ref: "RoleBoundary" });
    // Roles under the part's path, except the two CodeBuild service roles CodeBuild must read at "/".
    const roles = byType("AWS::IAM::Role");
    expect(roles.filter(([, r]) => r.Properties.Path === cloudPartRolePath("production", "release-pipeline"))).toHaveLength(roles.length - 2);
  });

  it("bounds every role: the bootstrap roles of the two accounts it deploys, its own records, and the denies of the release actions", () => {
    const boundary = resolvedBoundaries([{ stackName: CLOUD_RELEASE_STACK_NAME, template: built.json }], scope)[CLOUD_RELEASE_STACK_NAME]!;
    const sids = boundary.Statement.map((s) => (s as { Sid: string }).Sid);
    expect(sids).toEqual(expect.arrayContaining(["Logs", "OwnBuckets", "PipelineBuilds", "PipelineSource", "AssumeDeployRoles", "ReleaseRecords", "DenyIamChanges", "DenyAdminRoles", "DenyOrganizationAdminRole", "DenySecretValues", "DenyKeyUseOutsideS3"]));
    const assume = boundary.Statement.find((s) => (s as { Sid: string }).Sid === "AssumeDeployRoles") as { Resource: string[] };
    expect(assume.Resource).toEqual([
      "arn:aws:iam::123456789012:role/rovara-cloud/production/release-pipeline/*",
      ...[ACCOUNT, BETA].flatMap((a) => ["deploy-role", "file-publishing-role", "image-publishing-role", "lookup-role"].map((role) => `arn:aws:iam::${a}:role/cdk-hnb659fds-${role}-${a}-us-east-1`)),
    ]);
    const records = boundary.Statement.find((s) => (s as { Sid: string }).Sid === "ReleaseRecords") as { Resource: string[] };
    expect(records.Resource).toEqual(["arn:aws:ssm:us-east-1:123456789012:parameter/rovara-cloud/beta/cloud-release/*", "arn:aws:ssm:us-east-1:123456789012:parameter/rovara-cloud/production/cloud-release/*"]);
  });
});

describe("Cloud's own release pipeline: the boundary's limits", () => {
  it("fits in a managed policy (6,144 characters without whitespace), with room, for the longest Region and partition", () => {
    for (const longest of [{ ...scope, region: "ap-southeast-3", deployAccount: BETA }, { env: "production", partition: "aws-us-gov", region: "us-gov-west-1", account: ACCOUNT, deployAccount: BETA }]) {
      expect(JSON.stringify({ Version: "2012-10-17", Statement: cloudBoundaryStatements(longest, "release-pipeline") }).length).toBeLessThan(6144 - 1000);
    }
  });

  it("bounds its roles by their path, never by a stack-name prefix (CloudFormation shortens the long generated names of the action roles)", () => {
    const t = structuredClone(built.json) as CfnTemplate & { Resources: Record<string, Resource> };
    for (const r of Object.values(t.Resources)) if (r.Type === "AWS::IAM::Role") delete r.Properties.Path;
    const boundary = t.Resources.RoleBoundary!.Properties.PolicyDocument as { Statement: Array<Record<string, unknown>> };
    boundary.Statement.unshift({ Sid: "ByPrefix", Effect: "Allow", Action: ["sts:AssumeRole"], Resource: [`arn:aws:iam::${ACCOUNT}:role/${CLOUD_RELEASE_STACK_NAME}-*`] });
    expect(boundaryViolations([{ stackName: CLOUD_RELEASE_STACK_NAME, template: t }], scope).filter((v) => v.action === "sts:AssumeRole").length).toBeGreaterThan(0);
  });
});

describe("Cloud's own release pipeline: held equal to the stage CLI", () => {
  it("names what the stage CLI names: the pipeline, its source action, its steps and its records' prefix", () => {
    expect(stageCli.CLOUD_RELEASE_PIPELINE_NAME).toBe(CLOUD_RELEASE_PIPELINE_NAME);
    expect(stageCli.CLOUD_RELEASE_SOURCE_ACTION).toBe(CLOUD_RELEASE_SOURCE_ACTION);
    expect(USAGE).toContain(`<${CLOUD_RELEASE_STEPS.join("|")}|`);
    expect(loadConfig().ssmPrefix).toBe("/rovara-cloud/{env}/cloud-release");
  });

  it("is made by -c rovaraCloudRelease=on, as rovara-cloud-release-pipeline, and by nothing else", () => {
    const app = buildAgentXApp({ [CLOUD_RELEASE_CONTEXT_KEY]: "on" });
    expect(app.node.children.map((c) => c.node.id)).toEqual(["RovaraCloudRelease"]);
    expect((app.node.findChild("RovaraCloudRelease") as CloudReleaseStack).stackName).toBe("rovara-cloud-release-pipeline");
    expect(() => buildAgentXApp({ [CLOUD_RELEASE_CONTEXT_KEY]: "production" })).toThrow(/must be "on"/u);
  });
});

describe("Cloud's own release pipeline: the build commands, run in bash (a real git origin with a cloud/next trunk)", () => {
  const root = mkdtempSync(join(tmpdir(), "cloud-release-build-"));
  mkdirSync(join(root, "bin"));
  // A stand-in for node: records its arguments and PIPELINE_MANIFEST, and writes the preflight's exports as the stage CLI does.
  writeFileSync(join(root, "bin", "node"), `#!/bin/bash\necho "$* manifest=\${PIPELINE_MANIFEST:-none}" >> "${root}/node.log"\nmkdir -p out\nif [ "\${NO_EXPORTS:-}" != 1 ]; then echo "export SUMMARY_LINE='v1.2.3 abc mode=release'" > out/exports.env; fi\n`);
  chmodSync(join(root, "bin", "node"), 0o755);
  // Git with no user or system config (no signing), so the origin is the same on every machine.
  const gitEnv = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.test", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.test", HOME: root };
  const git = (cwd: string, ...args: string[]): string => execFileSync("git", args, { cwd, env: { ...process.env, ...gitEnv }, encoding: "utf8" }).trim();
  const origin = join(root, "origin.git");
  const seed = join(root, "seed");
  git(root, "init", "-q", "--bare", "--initial-branch=cloud/next", origin);
  git(root, "clone", "-q", origin, seed);
  const commit = (message: string): string => { writeFileSync(join(seed, `${message}.txt`), message); git(seed, "add", "."); git(seed, "commit", "-q", "-m", message); return git(seed, "rev-parse", "HEAD"); };
  git(seed, "checkout", "-q", "-b", "cloud/next");
  const tagged = commit("tagged");
  const tip = commit("tip");
  git(seed, "push", "-q", "origin", "cloud/next");
  git(seed, "checkout", "-q", "-b", "side", tagged);
  const offTrunk = commit("side");
  git(seed, "push", "-q", "origin", "side");

  /** One action: a fresh clone at the released commit (as CodeBuild's clone is), the build commands, then what the pipeline tree and the exports are. */
  const runIn = (env: "beta" | "production", vars: Record<string, string>): { code: number; log: string; out: string } => {
    const dir = mkdtempSync(join(root, "run-"));
    git(root, "clone", "-q", origin, dir);
    git(dir, "checkout", "-q", "--detach", tagged);
    const script = `${cloudReleaseBuildCommands(env).join("\n")}\necho "SUMMARY=$SUMMARY_LINE PIN=$PIPELINE_SHA HEAD=$(git rev-parse HEAD)"`;
    try {
      const out = execFileSync("bash", ["-e", "-c", script], { cwd: dir, env: { PATH: `${join(root, "bin")}:/usr/bin:/bin`, ...gitEnv, CLOUD_SOURCE_COMMIT: tagged, ...vars }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
      return { code: 0, log: readFileSync(join(root, "node.log"), "utf8"), out: out.trim() };
    } catch (error) { return { code: (error as { status: number }).status, log: "", out: String((error as { stderr: string }).stderr) }; }
  };

  it("beta's preflight runs the stage CLI from the trunk's tip, not from the released tag, and exports that pin", () => {
    const result = runIn("beta", { STAGE_STEP: "preflight" });
    expect(result.code).toBe(0);
    expect(result.out).toContain(`pipeline tree: ${tip}; release candidate: ${tagged}`);
    expect(result.out.split("\n").pop()).toBe(`SUMMARY=v1.2.3 abc mode=release PIN=${tip} HEAD=${tip}`);
  });

  it("every later action runs the pinned tree with the previous action's manifest, and exports the summary line", () => {
    const state = join(root, "state");
    mkdirSync(state);
    writeFileSync(join(state, "manifest.json"), "{}");
    const result = runIn("production", { STAGE_STEP: "web-app", PIPELINE_STATE_ARTIFACT: "ProdPre", CODEBUILD_SRC_DIR_ProdPre: state, PIPELINE_SHA: tagged });
    expect(result.code).toBe(0);
    expect(result.log.trim().split("\n").pop()).toBe(`ops/pipeline/stage.ts production web-app manifest=${state}/manifest.json`);
    expect(result.out.split("\n").pop()).toBe(`SUMMARY=v1.2.3 abc mode=release PIN=${tagged} HEAD=${tagged}`);
  });

  it("refuses a missing pin anywhere but beta's preflight, a pin off the trunk, and a pin that is not a full commit", () => {
    expect(runIn("production", { STAGE_STEP: "preflight" })).toMatchObject({ code: 1, out: expect.stringMatching(/PIPELINE_SHA is not set/u) as unknown });
    expect(runIn("beta", { STAGE_STEP: "proof" })).toMatchObject({ code: 1, out: expect.stringMatching(/PIPELINE_SHA is not set/u) as unknown });
    expect(runIn("beta", { STAGE_STEP: "preflight", PIPELINE_SHA: offTrunk })).toMatchObject({ code: 1, out: expect.stringMatching(/is not on cloud\/next/u) as unknown });
    expect(runIn("production", { STAGE_STEP: "preflight", PIPELINE_SHA: tip.slice(0, 12) })).toMatchObject({ code: 1, out: expect.stringMatching(/not a full commit/u) as unknown });
    expect(runIn("production", { STAGE_STEP: "preflight", PIPELINE_SHA: "$(touch /tmp/x)" })).toMatchObject({ code: 1, out: expect.stringMatching(/not a commit/u) as unknown });
  });

  it("refuses an unknown step, a malformed artifact name, a missing manifest, and a preflight that wrote no exports", () => {
    expect(runIn("beta", { STAGE_STEP: "gateway" })).toMatchObject({ code: 1, out: expect.stringMatching(/unknown STAGE_STEP/u) as unknown });
    expect(runIn("beta", { STAGE_STEP: "web-app", PIPELINE_STATE_ARTIFACT: "x;y" })).toMatchObject({ code: 1, out: expect.stringMatching(/not an artifact name/u) as unknown });
    expect(runIn("beta", { STAGE_STEP: "web-app", PIPELINE_STATE_ARTIFACT: "BetaPre" })).toMatchObject({ code: 1, out: expect.stringMatching(/no manifest.json/u) as unknown });
    expect(runIn("beta", { STAGE_STEP: "preflight", NO_EXPORTS: "1" })).toMatchObject({ code: 1, out: expect.stringMatching(/wrote no out\/exports.env/u) as unknown });
  });
});
