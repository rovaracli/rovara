import type { TestEnvironmentBody } from "./test-environment.js";
export interface TestEnvProdDeny {
    accountIds: readonly string[];
    hosts: readonly string[];
    arnPrefixes: readonly string[];
}
/** What a deny-list check found: a fixed code and the field it was found in (a path into the environment), never the value. */
export type TestEnvProdDenyViolation = {
    kind: "prod_host" | "prod_arn" | "prod_account" | "prod_deny_missing";
    field: string;
};
export declare function prodDenyIsEmpty(deny: TestEnvProdDeny): boolean;
/** A host as it is compared: lower case, no trailing dots. Undefined when it is not plain host characters. */
export declare function normalizeDenyHost(host: string): string | undefined;
/** The host part of a URL (userinfo, port, path and trailing dot dropped), or undefined when the text is not a URL with a host. */
export declare function hostOfUrl(url: string): string | undefined;
/** Whether a host is on the list. An empty or malformed host counts as a match. */
export declare function prodDenyMatchesHost(deny: TestEnvProdDeny, host: string): boolean;
export declare function prodDenyMatchesAccount(deny: TestEnvProdDeny, accountId: string): boolean;
/** The account field of an ARN (`arn:aws:iam::123456789012:role/x`), or undefined when the text is not an ARN with one. */
export declare function arnAccountId(arn: string): string | undefined;
export declare function prodDenyMatchesArn(deny: TestEnvProdDeny, arn: string): "prod_arn" | "prod_account" | undefined;
/**
 * A Cognito user pool carries no account in its id, so it is checked as the ARN it would have under each account the deny list knows (the listed accounts, and the account of each ARN entry) and under none: the
 * region-wide and account-wide entries (`arn:aws:cognito-idp:us-east-1:111122223333:`, `arn:aws:cognito-idp:*:*:userpool/`) all apply.
 */
export declare function prodDenyMatchesPool(deny: TestEnvProdDeny, region: string, poolId: string): boolean;
/**
 * Everything in the environment that names production, or `prod_deny_missing` when the environment reaches a remote and the company has not listed production at all. An environment that touches
 * no remote (the sandbox with mocks only) needs no list. Empty array: the environment may be approved as far as this check goes.
 */
export declare function testEnvProdDenyViolations(env: TestEnvironmentBody, alsoDeny?: TestEnvProdDeny): TestEnvProdDenyViolation[];
