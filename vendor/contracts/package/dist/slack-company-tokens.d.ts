import { type PolicyStatementJson } from "./access-policies.js";
/** Short on purpose: the boundary and the deploy role's lookup statement both spell it out (a boundary has a hard size limit; the statement below also carries NO Sid for the same reason, IAM does not require one). */
export declare function slackTokenReaderRoleName(env: string): string;
export interface SlackTokenReaderScope {
    env: string;
    partition: string;
    account: string;
    /** A named environment's roles sit under `/agentx/<env>/` (EnvironmentRolePath); the legacy deployment (production) has no role path. */
    named: boolean;
}
/** The role's real ARN: under the environment's path for a named environment, at the root for the legacy deployment. */
export declare function slackTokenReaderRoleArn(scope: SlackTokenReaderScope): string;
/** The variable that gives the Slack container the role's ARN (empty or absent: the service reads through its own role, as before). */
export declare const SLACK_COMPANY_TOKEN_ROLE_VARIABLE = "SLACK_COMPANY_TOKEN_ROLE_ARN";
/**
 * Release 1 only: `shared` lets the service fall back to its own role's family-wide read when the scoped session cannot be made or read (a boundary or trust not deployed yet).
 * Release 2 removes the variable (and the orchestrator's family-wide read), after which a failed scoped read refuses.
 */
export declare const SLACK_COMPANY_TOKEN_FALLBACK_VARIABLE = "SLACK_COMPANY_TOKEN_FALLBACK";
/**
 * The one statement the RUNTIME permissions boundary carries (access-policies.ts, as `SlackTokenReader`, next to `AssumeSessionRoles`) so the orchestrator's role may assume the reader role. The role's own
 * trust names the orchestrator and the one session tag, so the boundary needs no principal or tag condition (the ceiling only says what a bounded role may do; the trust says who). It has no Sid here only
 * to keep the helper's text small; the boundary adds its own.
 */
export declare function slackTokenReaderBoundaryStatement(scope: SlackTokenReaderScope): Omit<PolicyStatementJson, "Sid">;
/** The path-less ARN `IamFixedNameRolesNotYetCreated` lists beside the three image roles (access-policies.ts: the deploy role's and the deploy boundary's lookup of a fixed-name role before it exists). */
export declare function slackTokenReaderLookupResource(scope: Omit<SlackTokenReaderScope, "named">): string;
