import { Aspects, CfnResource, Stack, type IAspect } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import type { IConstruct } from "constructs";
import { RESOURCE_PREFIX, environmentSettingsPrefix } from "@agentx/contracts";

/**
 * Rovara Cloud's permissions boundary (owner decision 2026-11-17, matching Rovara Code's agentx-<env>-boundary): the most any role a
 * Cloud stack makes can ever do, whatever its own policy says. Every AWS::IAM::Role in a Cloud stack (the server and redirect
 * functions, the release pipeline's roles, and the roles CDK makes for its own custom resources such as BucketDeployment) carries it,
 * set by an aspect, so a role added later carries it too. The model gateway's stacks are Rovara Code's, bounded by Code (#385).
 *
 * Each stack holds its own boundary, a customer-managed policy under /rovara-cloud/<env>/ (CloudFormation names it), so a stack never
 * waits on another stack or app for its boundary (the controller deploys each stack on its own, by change set). The statements depend
 * only on the environment and the stack's part (web, app, release pipeline), never on which switches a stack was synthesized with, and
 * each part gets only what its roles use: only the release pipeline may assume the CDK bootstrap roles.
 *
 * Resources are named where Cloud names them (secrets, settings, CodeBuild projects, the bootstrap roles), by the stack-name prefix
 * where CloudFormation generates a long-enough name (`<stack name>-<logical id>-<random>`: tables, log groups, buckets), and by the
 * part's role path for the release pipeline's roles (CloudFormation shortens a generated role name past 64 characters, stack name
 * included, so a role's name is never relied on). KMS keys have generated ids: those are held to this account and region; each key's
 * policy names the roles that may use it.
 */

/** The IAM path of the boundary policies: `/rovara-cloud/<env>/`. */
export function cloudRolePath(env: string): string {
  // environmentSettingsPrefix validates the name and gives `/rovara-cloud/<env>/`.
  return environmentSettingsPrefix(env);
}

/**
 * The IAM path of a part's roles (the parts in ROLE_PATH_PARTS): `/rovara-cloud/<env>/<part>/`, one per part, so a part's PassRole and
 * AssumeRole never reach another part's roles.
 */
export function cloudPartRolePath(env: string, part: CloudStackPart): string {
  return `${cloudRolePath(env)}${part}/`;
}

/**
 * What a Cloud stack is: the suffix of its stack name, rovara-cloud-<env>-<part>. The one exception is "release-pipeline", which is not per environment (below).
 */
export type CloudStackPart = "web" | "app" | "release-pipeline";
/** The parts of a per-environment stack (stack name rovara-cloud-<env>-<part>); "release-pipeline" is left out on purpose, it has no environment in its name. */
export const CLOUD_STACK_PARTS: readonly CloudStackPart[] = ["web", "app"];
/**
 * Cloud's release pipeline (#381; cloud-release-pipeline.ts CloudReleaseStack, stack rovara-cloud-release-pipeline): not per environment. It lives in the production
 * account, deploys beta (in the beta account) and production, and is bounded as production, the environment that account runs. Its names are fixed here.
 */
export const RELEASE_PIPELINE_PART: CloudStackPart = "release-pipeline";
export const CLOUD_RELEASE_STACK_NAME = `${RESOURCE_PREFIX}-release-pipeline`;
/** Its CodeBuild projects, one per environment it deploys (each runs only its own environment's steps). */
export const CLOUD_RELEASE_PROJECT_NAMES: Readonly<Record<"beta" | "production", string>> = Object.freeze({ beta: `${CLOUD_RELEASE_STACK_NAME}-beta`, production: `${CLOUD_RELEASE_STACK_NAME}-production` });
/** Where its records live (ops/pipeline/config.json ssmPrefix), in its own account, for each environment it deploys: `/rovara-cloud/<env>/cloud-release/`. */
export const cloudReleaseRecordsPrefix = (env: string): string => `${environmentSettingsPrefix(env)}cloud-release/`;

/**
 * The parts whose roles live under cloudRolePath. A role's path can't change in place (CloudFormation replaces the role), so the stacks
 * already deployed with roles at "/" (web, app) keep "/". Kept at "/" wherever they are: a role with a fixed name, and a role marked with
 * keepRoleAtRoot (the CodeBuild projects' service roles: the template passes their ARN, but cfn-lint E3050 warns that CodeBuild may read a
 * service role with a path wrongly, and nothing assumes or passes them, so "/" costs nothing).
 */
export const ROLE_PATH_PARTS: ReadonlySet<CloudStackPart> = new Set(["release-pipeline"]);

const atRoot = new WeakSet<IConstruct>();
/** Keeps a role at "/" in a part whose roles are otherwise under the part's path (a service that may not take a role with a path). */
export function keepRoleAtRoot(role: iam.IRole): void {
  atRoot.add(role.node.defaultChild ?? role);
}

export interface BoundaryScope {
  readonly env: string;
  readonly partition: string;
  readonly region: string;
  readonly account: string;
  /** The release pipeline only: the beta account, which it deploys into through that account's CDK bootstrap roles. Absent: its own only. */
  readonly deployAccount?: string;
}

export interface BoundaryStatement {
  readonly Sid: string;
  readonly Effect: "Allow" | "Deny";
  readonly Action: string[];
  readonly Resource: string[];
  readonly Condition?: Record<string, Record<string, string | string[]>>;
}

/** The CDK bootstrap roles `cdk deploy` assumes from the release pipeline's deploy job: never the CloudFormation execution role. */
export const CDK_BOOTSTRAP_ASSUMED_ROLES = ["deploy-role", "file-publishing-role", "image-publishing-role", "lookup-role"] as const;
export const CDK_BOOTSTRAP_QUALIFIER = "hnb659fds";

/** The boundary of one part of one environment. Pure: tests and the controller's simulation call it with plain strings. */
export function cloudBoundaryStatements(scope: BoundaryScope, part: CloudStackPart): BoundaryStatement[] {
  const { env, partition: p, region: r, account: a } = scope;
  // The account the pipeline deploys into: its own, or (beta) another account whose bootstrap roles trust this one.
  const d = scope.deployAccount ?? a;
  const path = cloudRolePath(env);
  const rolesOf = (which: CloudStackPart) => `arn:${p}:iam::${a}:role${cloudPartRolePath(env, which)}*`;
  // Generated names start with the stack name; never `rovara-cloud-<env>-*` (that would match an environment named <env>-eu too).
  const stack = (which: string) => `${RESOURCE_PREFIX}-${env}-${which}`;
  const logs = (groups: string[]): BoundaryStatement => ({
    Sid: "Logs", Effect: "Allow", Action: ["logs:CreateLogGroup", "logs:CreateLogStream", "logs:PutLogEvents"],
    Resource: groups.map((group) => `arn:${p}:logs:${r}:${a}:log-group:${group}`),
  });
  const tables = (stacks: string[]): BoundaryStatement => ({
    // Item reads and writes only: no Scan, no batch actions, no table changes, no streams.
    Sid: "TableItems", Effect: "Allow",
    Action: ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem", "dynamodb:ConditionCheckItem", "dynamodb:Query"],
    Resource: stacks.map((s) => `arn:${p}:dynamodb:${r}:${a}:table/${stack(s)}-*`),
  });
  const secrets: BoundaryStatement = { Sid: "OwnSecrets", Effect: "Allow", Action: ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"], Resource: [`arn:${p}:secretsmanager:${r}:${a}:secret:${path.slice(1)}*`] };
  const keys = (actions: string[]): BoundaryStatement => ({ Sid: "KeyUse", Effect: "Allow", Action: actions, Resource: [`arn:${p}:kms:${r}:${a}:key/*`] });
  const objects = ["s3:GetObject*", "s3:GetBucket*", "s3:List*", "s3:DeleteObject*", "s3:PutObject*", "s3:Abort*"];
  const allows: Record<CloudStackPart, BoundaryStatement[]> = {
    web: [
      // The server logs to its own group; CDK's BucketDeployment function too (cloud-web.ts gives it one).
      logs([`${stack("web")}-*`]),
      // Its State and Companies tables, and (product AI) the product key table in the gateway's stack (rovara-cloud-<env>-gateway, which Code deploys).
      tables(["web", "gateway"]),
      secrets,
      { Sid: "OwnSettings", Effect: "Allow", Action: ["ssm:GetParameter"], Resource: [`arn:${p}:ssm:${r}:${a}:parameter${path}*`] },
      keys(["kms:Decrypt", "kms:GenerateDataKey", "kms:GenerateMac"]),
      // The web app's files: written to its own bucket, read from the CDK asset bucket (never written: other stacks deploy from it).
      { Sid: "OwnBuckets", Effect: "Allow", Action: objects, Resource: [`arn:${p}:s3:::${stack("web")}-*`] },
      { Sid: "ReadDeployAssets", Effect: "Allow", Action: ["s3:GetObject*", "s3:GetBucket*", "s3:List*"], Resource: [`arn:${p}:s3:::cdk-${CDK_BOOTSTRAP_QUALIFIER}-assets-${a}-${r}`, `arn:${p}:s3:::cdk-${CDK_BOOTSTRAP_QUALIFIER}-assets-${a}-${r}/*`] },
    ],
    app: [logs([`${stack("app")}-*`])],
    // Cloud's release pipeline (#381): its two CodeBuild projects run the stage CLI. Each reaches the account it deploys into ONLY through that
    // account's CDK bootstrap roles (this account's for production, the beta account's for beta: `d`), and keeps its records under /rovara-cloud/<env>/cloud-release/ here.
    "release-pipeline": [
      logs([`${CLOUD_RELEASE_STACK_NAME}-*`, ...Object.values(CLOUD_RELEASE_PROJECT_NAMES).map((name) => `/aws/codebuild/${name}*`)]),
      { Sid: "OwnBuckets", Effect: "Allow", Action: objects, Resource: [`arn:${p}:s3:::${CLOUD_RELEASE_STACK_NAME}-*`] },
      {
        Sid: "PipelineBuilds", Effect: "Allow",
        Action: ["codebuild:BatchGetBuilds", "codebuild:StartBuild", "codebuild:StopBuild", "codebuild:CreateReport*", "codebuild:UpdateReport", "codebuild:BatchPut*"],
        Resource: [...Object.values(CLOUD_RELEASE_PROJECT_NAMES).map((name) => `arn:${p}:codebuild:${r}:${a}:project/${name}`), ...Object.values(CLOUD_RELEASE_PROJECT_NAMES).map((name) => `arn:${p}:codebuild:${r}:${a}:report-group/${name}-*`)],
      },
      {
        Sid: "PipelineSource", Effect: "Allow",
        Action: ["codeconnections:UseConnection", "codeconnections:GetConnectionToken", "codestar-connections:UseConnection", "codestar-connections:GetConnectionToken"],
        Resource: [`arn:${p}:codeconnections:*:${a}:connection/*`, `arn:${p}:codestar-connections:*:${a}:connection/*`],
      },
      {
        Sid: "AssumeDeployRoles", Effect: "Allow", Action: ["sts:AssumeRole"],
        Resource: [rolesOf("release-pipeline"), ...[...new Set([a, d])].flatMap((account) => CDK_BOOTSTRAP_ASSUMED_ROLES.map((role) => `arn:${p}:iam::${account}:role/cdk-${CDK_BOOTSTRAP_QUALIFIER}-${role}-${account}-${r}`))],
      },
      {
        Sid: "ReleaseRecords", Effect: "Allow", Action: ["ssm:GetParameter", "ssm:PutParameter"],
        Resource: (["beta", "production"] as const).map((each) => `arn:${p}:ssm:${r}:${a}:parameter${cloudReleaseRecordsPrefix(each)}*`),
      },
    ],
  };
  return [
    ...allows[part],
    // The Deny statements hold even if a later change widens an Allow above.
    {
      Sid: "DenyIamChanges", Effect: "Deny",
      Action: ["iam:Create*", "iam:Delete*", "iam:Put*", "iam:Attach*", "iam:Detach*", "iam:Update*", "iam:Add*", "iam:Remove*", "iam:Set*", "iam:Tag*", "iam:Untag*", "iam:Upload*", "iam:Change*", "iam:Reset*", "iam:Enable*", "iam:Deactivate*"],
      Resource: ["*"],
    },
    { Sid: "DenyAccountChanges", Effect: "Deny", Action: ["organizations:*", "account:*"], Resource: ["*"] },
    { Sid: "DenyKeyManagement", Effect: "Deny", Action: ["kms:PutKeyPolicy", "kms:CreateGrant", "kms:ScheduleKeyDeletion", "kms:DisableKey", "kms:Delete*"], Resource: ["*"] },
    // The bootstrap's CloudFormation execution role is the account's administrator: no Cloud role may reach it.
    { Sid: "DenyAdminRoles", Effect: "Deny", Action: ["sts:AssumeRole", "iam:PassRole"], Resource: [`arn:${p}:iam::${a}:role/cdk-${CDK_BOOTSTRAP_QUALIFIER}-cfn-exec-role-*`] },
    ...(part === "release-pipeline" ? releasePipelineDenies() : []),
  ];
}

/**
 * The release pipeline's extra Deny statements, which hold even if a later change widens an Allow: no role may assume the organization's management-account Administrator
 * path (any account), read a secret's value, or use a key other than through S3 (its records are plain String parameters; the artifact objects use the aws/s3 key).
 */
export function releasePipelineDenies(): BoundaryStatement[] {
  return [
    { Sid: "DenyOrganizationAdminRole", Effect: "Deny", Action: ["sts:AssumeRole"], Resource: ["arn:aws:iam::*:role/OrganizationAccountAccessRole"] },
    { Sid: "DenySecretValues", Effect: "Deny", Action: ["secretsmanager:GetSecretValue", "secretsmanager:BatchGetSecretValue"], Resource: ["*"] },
    // Key use is denied everywhere except through S3: the pipeline's artifacts (read and written by CodePipeline and by the projects' own output) are encrypted with the
    // AWS-managed aws/s3 key, and S3 calls KMS as the requesting role. A direct Decrypt of any key stays denied.
    { Sid: "DenyKeyUseOutsideS3", Effect: "Deny", Action: ["kms:Decrypt", "kms:GenerateDataKey*"], Resource: ["*"], Condition: { StringNotLike: { "kms:ViaService": "s3.*.amazonaws.com" } } },
  ];
}

/** True for any construct whose CloudFormation resource is AWS::IAM::Role: an iam.CfnRole, or a plain CfnResource (custom-resource providers). */
export function isIamRole(node: IConstruct): node is CfnResource {
  return CfnResource.isCfnResource(node) && node.cfnResourceType === "AWS::IAM::Role";
}

/** Reads a plain CfnResource's raw (PascalCase) properties: an aws-cdk-lib internal field, guarded by a test. */
function rawProperties(node: CfnResource): Record<string, unknown> | undefined {
  return (node as unknown as { _cfnProperties?: Record<string, unknown> })._cfnProperties;
}

class CloudBoundaryAspect implements IAspect {
  constructor(private readonly boundaryArn: string, private readonly path: string | undefined, private readonly stack: Stack) {}

  visit(node: IConstruct): void {
    if (!isIamRole(node) || Stack.of(node) !== this.stack) return;
    const path = atRoot.has(node) ? undefined : this.path;
    if (node instanceof iam.CfnRole) {
      if (node.permissionsBoundary !== undefined) throw new Error(`${node.node.path} already has a permissions boundary`);
      node.permissionsBoundary = this.boundaryArn;
      // L2 roles pass a lazy physical name that resolves to nothing when CloudFormation names the role.
      if (path !== undefined && this.stack.resolve(node.roleName) === undefined) {
        if (node.path !== undefined && node.path !== path) throw new Error(`${node.node.path} already has the path ${node.path}`);
        node.path = path;
      }
      return;
    }
    const properties = rawProperties(node);
    if (properties?.PermissionsBoundary !== undefined) throw new Error(`${node.node.path} already has a permissions boundary`);
    node.addPropertyOverride("PermissionsBoundary", this.boundaryArn);
    if (path !== undefined && properties?.RoleName === undefined) {
      if (properties?.Path !== undefined && properties.Path !== path) throw new Error(`${node.node.path} already has the path ${JSON.stringify(properties.Path)}`);
      node.addPropertyOverride("Path", path);
    }
  }
}

/** The boundary policy's logical id in every Cloud stack (the checker and the controller's simulation find it by this id). */
export const BOUNDARY_LOGICAL_ID = "RoleBoundary";
const bounded = new WeakMap<Stack, iam.CfnManagedPolicy>();

/**
 * Makes the stack's boundary and the aspect that puts it on every role the stack makes (and the environment's role path on the parts
 * in ROLE_PATH_PARTS). The web stack also supplies its meter table ARN for the narrowly conditioned batch reads (the other table
 * actions above already fit). Called once, last, by each Cloud stack's constructor; a second call throws.
 */
export function applyCloudBoundary(stack: Stack, env: string, part: CloudStackPart, gatewayMeterTableArn?: string, deployAccount?: string, gatewayProductMeterTableArn?: string): iam.CfnManagedPolicy {
  if (deployAccount !== undefined && part !== "release-pipeline") throw new Error("only the release pipeline deploys into another account");
  if (bounded.has(stack)) throw new Error(`${stack.node.path} already has its boundary`);
  // Only the web stack's approved meter reads extend the boundary, on the same exact ARN and company keys as its identity policy.
  const meterReads = part === "web" && gatewayMeterTableArn !== undefined ? [new iam.PolicyStatement({
    sid: "GatewayMeterCompanyReads", actions: ["dynamodb:GetItem", "dynamodb:BatchGetItem"], resources: [gatewayMeterTableArn],
    conditions: { "ForAllValues:StringLike": { "dynamodb:LeadingKeys": ["CO#*"] }, Null: { "dynamodb:LeadingKeys": "false" } },
  }).toStatementJson() as Record<string, unknown>] : [];
  // AI-STORES V3-5: the one extra read the web stack has, of the gateway's ProductMeter table: a GetItem of a company row (the company's app-AI month, to say a ceiling is reached). Nothing else on it.
  const productMeterReads = part === "web" && gatewayProductMeterTableArn !== undefined ? [new iam.PolicyStatement({
    sid: "GatewayProductMeterCompanyReads", actions: ["dynamodb:GetItem"], resources: [gatewayProductMeterTableArn],
    conditions: { "ForAllValues:StringLike": { "dynamodb:LeadingKeys": ["CO#*"] }, Null: { "dynamodb:LeadingKeys": "false" } },
  }).toStatementJson() as Record<string, unknown>] : [];
  const policy = new iam.CfnManagedPolicy(stack, BOUNDARY_LOGICAL_ID, {
    path: cloudRolePath(env),
    description: `Rovara Cloud ${env} (${part}): the permissions boundary of every role this stack makes`,
    policyDocument: { Version: "2012-10-17", Statement: [...cloudBoundaryStatements({ env, partition: stack.partition, region: stack.region, account: stack.account, ...(deployAccount === undefined ? {} : { deployAccount }) }, part), ...meterReads, ...productMeterReads] },
  });
  bounded.set(stack, policy);
  Aspects.of(stack).add(new CloudBoundaryAspect(policy.ref, ROLE_PATH_PARTS.has(part) ? cloudPartRolePath(env, part) : undefined, stack));
  return policy;
}

/** The app-wide guard: a role in a stack that never called applyCloudBoundary fails the synth (a new stack class can't forget it). */
export class RequireCloudBoundary implements IAspect {
  visit(node: IConstruct): void {
    if (isIamRole(node) && !bounded.has(Stack.of(node))) throw new Error(`${node.node.path} is a role in a stack with no Rovara Cloud boundary (call applyCloudBoundary)`);
  }
}
