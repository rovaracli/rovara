// The two roles a person can be given in a project (owner decision 12-11): Contributor and Maintainer. A company owner or admin has full access without either.
export type GrantableRole = "contributor" | "maintainer";
/** Until Code says otherwise (`grantableRoles`; an older Code sends none), the only role to offer is Contributor. */
export const PROJECT_ROLES_GRANTABLE_BY_DEFAULT: readonly GrantableRole[] = ["contributor"];
export const GRANTABLE_ROLE_LABEL: Readonly<Record<GrantableRole, string>> = { contributor: "Contributor", maintainer: "Maintainer" };
/** What each role may do, in the words of the role box under the table. */
export const ROLE_MEANING: Readonly<Record<GrantableRole, string>> = {
 contributor: "Can give work, see every task here, and approve the plans and merges of tasks they asked for.",
 maintainer: "Everything a contributor can do. Can also approve any plan or merge here, approve lessons, add people and change these settings.",
};
