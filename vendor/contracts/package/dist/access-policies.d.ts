export interface PolicyScope {
    env: string;
    partition: string;
    region: string;
    account: string;
    artifactBucketArn: string;
    pullThroughPrefix: string;
    cloudFormationRoleName: string;
    permissionsBoundaryArn?: string;
}
export interface PolicyStatementJson {
    Sid: string;
    Effect: "Allow" | "Deny";
    Action: string[];
    Resource?: string | string[];
    NotResource?: string[];
    Condition?: Record<string, Record<string, string | string[]>>;
}
/** Services the service role may use with any resource; IAM is handled separately and name-scoped. */
export declare const SERVICE_ROLE_SERVICES: readonly string[];
/**
 * Services the default permission boundary allows by wildcard: the service role's own, plus what
 * the environment's roles call (ACM for the self-hosted gateway's auto-generated internal TLS cert,
 * Bedrock models, X-Ray, CodeBuild and API Gateway invoke). STS and
 * Service Quotas are not here: sts:* would let a bounded role assume any same-account role that
 * trusts the account, escaping the boundary, and servicequotas:* would let it read every quota in
 * the account instead of only the two EC2 quotas prerequisites checks; the boundary names
 * sts:GetCallerIdentity and servicequotas:GetServiceQuota alone (see defaultBoundaryStatements).
 * Budgets is a wildcard here only as a ceiling (phase 15d2, FR-047). AWS's service reference for
 * Budgets confirms that ModifyBudget, ViewBudget, TagResource, UntagResource and
 * ListTagsForResource take the budget/${BudgetName} resource, so the service and operator roles'
 * own statements name the one monthly budget; the boundary only bounds them and grants nothing by
 * itself. The generated test in access-stack.test.ts keeps this list complete and free of unused
 * services.
 */
export declare const BOUNDARY_SERVICES: readonly string[];
/** The IAM path every role of an environment's stacks lives under, except the access stack's two roles. */
export declare function environmentRolePath(env: string): string;
/** The name of the default permission boundary the access stack creates when the company gives none. */
export declare function defaultBoundaryName(env: string): string;
/**
 * The default boundary's ARN. Deterministic (fixed name and path), so every other environment stack
 * can name it without a cross-stack import.
 */
export declare function defaultBoundaryArn(scope: Pick<PolicyScope, "env" | "partition" | "account">): string;
/**
 * TWO-BOUNDARIES (owner's choice A): the environment has two default boundaries. The RUNTIME boundary (`defaultBoundaryName`, unchanged name and ARN) caps every role a merged template
 * creates under /agentx/<env>/ and holds only what such roles use (a census of every role policy of every stack: `iam:PassRole`, `ses:SendEmail` and the services, plus the
 * trust-granted sts:AssumeRole of the broker and of the Slack service). The DEPLOY boundary caps ONLY the CloudFormation service role and the operator role (the access stack's
 * two roles) and holds what only they need (IAM role and instance-profile management, service-linked roles, DNS firewall, quotas, the fixed-name lookups) with the rules that stop those
 * roles escalating: new roles must carry the RUNTIME boundary, CloudFormation writes only through the environment's CloudFormation role and only on the environment's stacks, no
 * boundary removal and no edit of either boundary.
 */
export declare function deployBoundaryName(env: string): string;
/** The deploy boundary's ARN, deterministic like the runtime one. */
export declare function deployBoundaryArn(scope: Pick<PolicyScope, "env" | "partition" | "account">): string;
/** One IAM name pattern for the saved environment image push and pull roles (`agentx-<env>-img-push`, `agentx-<env>-img-pull`): `?` is exactly one character. */
export declare function savedEnvPushPullLookupPattern(env: string): string;
/** The broker's fixed role name in a named environment (infra control-plane.ts sets it): `agentx-<env>-broker-role`. */
export declare function namedBrokerRoleName(env: string): string;
/** The broker's role, as the three session roles' trust and the boundary's condition name it: `agentx-<env>-broker-role` under the environment's path. */
export declare function brokerRoleArn(scope: Pick<PolicyScope, "env" | "partition" | "account">): string;
/** The three roles the broker assumes for a saved environment image (push, pull, manage), by their exact ARNs under the environment's path. */
export declare function savedEnvSessionRoleArns(scope: Pick<PolicyScope, "env" | "partition" | "account">): string[];
/** Every role the broker may assume under the boundary with no session tags: today the three saved environment image roles only. */
export declare function brokerAssumableRoleArns(scope: Pick<PolicyScope, "env" | "partition" | "account">): string[];
/**
 * The role the broker assumes, tagged with ONE company (`rovara:org`), to read and write that company's secrets (lane T6, infra/lib/company-secrets.ts). A fixed name, like the saved environment image roles,
 * so the boundary and the deploy role can name it exactly (PRIVATE-PACKAGES P1b: nothing assumed it before; the company's package token is the first user).
 */
export declare const companySecretsRoleName: (env: string) => string;
export declare function companySecretsRoleArn(scope: Pick<PolicyScope, "env" | "partition" | "account">): string;
/**
 * The inline policy of the role CloudFormation assumes to deploy this environment's stacks. The
 * boundary Deny statements name `permissionsBoundaryArn` when given, else the default boundary.
 */
export declare function serviceRoleStatements(scope: PolicyScope): PolicyStatementJson[];
/**
 * The operator-role principal the access stack accepts (`OperatorPrincipalArn`): empty (this account's own principals) or ONE IAM role or user. A whole
 * account (`...:root`) is not accepted, whichever account it is: it would trust every principal of that account. The pattern is a source string because
 * CloudFormation takes it as the parameter's AllowedPattern; OPERATOR_PRINCIPAL_PATTERN is the same pattern without the empty case.
 */
export declare const OPERATOR_PRINCIPAL_PATTERN_SOURCE = "^$|^arn:aws[a-z-]*:iam::[0-9]{12}:(role|user)/.+$";
export declare const OPERATOR_PRINCIPAL_PATTERN: RegExp;
/** STS's external id alphabet and length (2 to 1,224 of [\w+=,.@:/-]); empty means none. */
export declare const OPERATOR_EXTERNAL_ID_PATTERN_SOURCE = "^$|^[\\w+=,.@:/-]{2,1224}$";
export declare const OPERATOR_EXTERNAL_ID_PATTERN: RegExp;
/**
 * The refusal, in words, for an operator principal / external id pair that must not reach the access stack, or undefined when it is fine. `account` is the
 * account the access stack is deployed to. A principal of another account is allowed only with an external id (the trust policy then lets it in only when it
 * presents that id: access.ts); a whole-account principal is never allowed; an id with no principal is a mistake. The same rules the template's parameter
 * patterns and Rule enforce, so a person hears it before a deploy instead of from CloudFormation.
 */
export declare function operatorTrustProblem(input: {
    principal?: string | undefined;
    externalId?: string | undefined;
    account: string;
}): string | undefined;
type BoundaryScope = Pick<PolicyScope, "env" | "partition" | "region" | "account" | "cloudFormationRoleName">;
/**
 * The RUNTIME permission boundary (`defaultBoundaryName`): the most any role a merged template creates under /agentx/<env>/ can ever do, whatever its own policy says. It allows the
 * services AgentX uses, `iam:PassRole` on the environment's roles (the sessions provisioner passes the worker role to EC2), a read-only `iam:GetRole` on them (the auto-requalify preflight), the read-only quota List (the model-discovery check), the one email send, the broker's assume of the saved
 * environment image roles and of the company-secrets role, and the Slack service's assume of its token reader role. It has NO role management, no instance profiles and no service-linked roles: no runtime role uses
 * any (census, tests/contract/two-boundaries.test.ts), so a runtime role can never be given them by editing its own policy. The Deny statements hold even if a later change widens an Allow.
 */
export declare function defaultBoundaryStatements(scope: BoundaryScope): PolicyStatementJson[];
/**
 * The DEPLOY permission boundary (`deployBoundaryName`): caps ONLY the CloudFormation service role and the operator role. It is the previous single boundary less what only runtime roles
 * use (the email send, the broker's and the Slack service's assumes), so what CloudFormation and the operator can do is unchanged. What stops them escalating: role management is on this
 * environment's roles only; the actions that set or change what a role may do (create, set a boundary, attach, detach, put or delete an inline policy) are allowed only for a role that carries the
 * RUNTIME boundary (a role carrying the deploy boundary, or none, can never be made or changed through it, and an administrator policy attached to a runtime role is capped by the runtime
 * boundary); iam:DeleteRolePermissionsBoundary is allowed nowhere and denied; and the Deny statements both boundaries share.
 */
export declare function deployBoundaryStatements(scope: BoundaryScope): PolicyStatementJson[];
/**
 * CloudFormation runs a stack's operation as the stack's STORED role when the caller passes none, and a caller needs no iam:PassRole for it. Stacks outside the environment's own (the
 * access stack, the Cloud stacks, CDKToolkit) may store the admin CDK bootstrap role, so a bounded role with cloudformation:* could update one and run as admin. Two Deny statements:
 *   - CreateStack, UpdateStack and CreateChangeSet are refused unless the call passes THIS environment's CloudFormation role (cloudformation:RoleArn). With no role passed the key is
 *     absent and StringNotEquals is true, so a call without a role is refused too (it would run as the caller or the stored role).
 *   - The writes that run a stack's template, and the delete, are refused on every stack outside `agentx-<env>-*` (the pipeline's stack, the Cloud stacks, CDKToolkit, a new stack with
 *     any other name). The access stack is `agentx-<env>-access`, so release-pipeline-names.ts denies the same writes there (an administrator deploys it with the caller's own
 *     credentials, never a stored role, never the environment's CloudFormation role).
 */
export declare function stackEscapeDenyStatements(scope: Pick<PolicyScope, "env" | "partition" | "account" | "cloudFormationRoleName">): PolicyStatementJson[];
/** The inline policy of the role an operator assumes to run `agentx` against this environment. */
export declare function operatorRoleStatements(scope: PolicyScope): PolicyStatementJson[];
export {};
