export declare const GITHUB_PERMISSION_LEVELS: readonly ["read", "write", "admin"];
export type GithubPermissionLevel = (typeof GITHUB_PERMISSION_LEVELS)[number];
/** What the App needs, by GitHub's permission name. A higher granted level (write for read, admin for write) satisfies a lower one. */
export declare const GITHUB_APP_PERMISSIONS: {
    readonly contents: "write";
    readonly pull_requests: "write";
    readonly issues: "write";
    readonly metadata: "read";
    readonly checks: "write";
};
export type GithubAppPermissionName = keyof typeof GITHUB_APP_PERMISSIONS;
/**
 * An installation's granted permissions as GitHub reports them (permission name to level). Undefined whenever the answer cannot be trusted to be complete: nothing readable (every
 * installation holds at least `metadata`, so an empty answer is one that did not read, never "no permissions"), more entries than GitHub has permissions, or an entry for one of the
 * App's own permissions that is not one of the three levels (a permission that is merely unread must never be taken as missing). Other entries that are not one of the three levels are dropped.
 */
export declare function githubGrantedPermissions(raw: unknown): Record<string, GithubPermissionLevel> | undefined;
export interface GithubPermissionGaps {
    /** Each missing permission as GitHub's approval page words it ("Pull requests: Read and write"), in the App's own order. */
    missing: string[];
    /** What Rovara could not do without them, one phrase each. */
    purposes: string[];
}
/** The App's permissions an installation lacks. Undefined when its granted permissions were never recorded (nothing is guessed); an empty `missing` when it has them all. */
export declare function githubPermissionGaps(granted: Readonly<Record<string, string>> | undefined): GithubPermissionGaps | undefined;
/** The one plain sentence for an installation with missing permissions. Fixed words: nothing in it comes from GitHub or a person. */
export declare function githubReapproveNotice(gaps: GithubPermissionGaps, accountType: "User" | "Organization" | undefined): string;
/** GitHub's settings page for one installation, where its owner approves new permissions: an organization's page, or the person's own. */
export declare function githubInstallationSettingsUrl(installationId: number, accountLogin: string, accountType: "User" | "Organization" | undefined): string;
