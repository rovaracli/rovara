import { z } from "zod";
import { CLIENT_SCOPES } from "./code-api/index.js";
/** A sign-in client's ID: lower-case, and never the Rovara CLI's own. */
export declare const SignInClientIdSchema: z.ZodString;
/** The audience its tokens carry: its own, never Rovara's. */
export declare const SignInClientAudienceSchema: z.ZodString;
/** An exact HTTPS redirect URL on a public host, with no query or fragment. */
export declare const SignInRedirectUriSchema: z.ZodString;
/**
 * Spec 065: what a sign-in client may do on Rovara as the signed-in person, beyond the access check. An administrator
 * names them when registering the client; the client asks for them at sign-in and its tokens carry the allowed ones.
 * Plan v3.2 lane ID: each /v1/dev/* route needs one of them (the broker's route table, dev-route-scopes.ts), or full
 * access. A scope only narrows what the person may do; it never adds a right.
 */
export { CLIENT_SCOPES };
export declare const ClientScopeSchema: z.ZodEnum<{
    "projects:members": "projects:members";
    "projects:create": "projects:create";
    "profile:name": "profile:name";
    "tasks:read": "tasks:read";
    "tasks:start": "tasks:start";
    "tasks:act": "tasks:act";
    "tasks:share": "tasks:share";
    "decisions:decide": "decisions:decide";
}>;
export type ClientScope = z.infer<typeof ClientScopeSchema>;
/** The scopes a token's space-separated `scope` claim names, keeping only known ones. */
export declare function scopesOf(claim: unknown): ClientScope[];
/** What an administrator registers. `secretHash` (SHA-256, hex) makes it confidential; the secret itself is never sent. */
export declare const SignInClientRegistrationSchema: z.ZodObject<{
    name: z.ZodString;
    audience: z.ZodString;
    redirectUris: z.ZodArray<z.ZodString>;
    loopback: z.ZodBoolean;
    secretHash: z.ZodOptional<z.ZodString>;
    scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        "projects:members": "projects:members";
        "projects:create": "projects:create";
        "profile:name": "profile:name";
        "tasks:read": "tasks:read";
        "tasks:start": "tasks:start";
        "tasks:act": "tasks:act";
        "tasks:share": "tasks:share";
        "decisions:decide": "decisions:decide";
    }>>>;
    keepSecret: z.ZodOptional<z.ZodLiteral<true>>;
    fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type SignInClientRegistration = z.infer<typeof SignInClientRegistrationSchema>;
export declare const SignInClientRecordSchema: z.ZodObject<{
    companyId: z.ZodOptional<z.ZodString>;
    installLevel: z.ZodOptional<z.ZodLiteral<true>>;
    clientId: z.ZodString;
    name: z.ZodString;
    audience: z.ZodString;
    redirectUris: z.ZodArray<z.ZodString>;
    loopback: z.ZodBoolean;
    secretHash: z.ZodOptional<z.ZodString>;
    scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        "projects:members": "projects:members";
        "projects:create": "projects:create";
        "profile:name": "profile:name";
        "tasks:read": "tasks:read";
        "tasks:start": "tasks:start";
        "tasks:act": "tasks:act";
        "tasks:share": "tasks:share";
        "decisions:decide": "decisions:decide";
    }>>>;
    fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
    webApp: z.ZodOptional<z.ZodLiteral<true>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    updatedBy: z.ZodString;
}, z.core.$strict>;
export type SignInClientRecord = z.infer<typeof SignInClientRecordSchema>;
/** A client as anyone but the sign-in server sees it: never its secret's hash. */
export declare const SignInClientViewSchema: z.ZodObject<{
    name: z.ZodString;
    companyId: z.ZodOptional<z.ZodString>;
    scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        "projects:members": "projects:members";
        "projects:create": "projects:create";
        "profile:name": "profile:name";
        "tasks:read": "tasks:read";
        "tasks:start": "tasks:start";
        "tasks:act": "tasks:act";
        "tasks:share": "tasks:share";
        "decisions:decide": "decisions:decide";
    }>>>;
    createdAt: z.ZodString;
    audience: z.ZodString;
    updatedAt: z.ZodString;
    clientId: z.ZodString;
    updatedBy: z.ZodString;
    redirectUris: z.ZodArray<z.ZodString>;
    loopback: z.ZodBoolean;
    fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
    installLevel: z.ZodOptional<z.ZodLiteral<true>>;
    webApp: z.ZodOptional<z.ZodLiteral<true>>;
    confidential: z.ZodBoolean;
}, z.core.$strict>;
export type SignInClientView = z.infer<typeof SignInClientViewSchema>;
export declare function signInClientView(record: SignInClientRecord): SignInClientView;
/** Where the sign-in table keeps the registry: one partition, one row per client. */
export declare const SIGN_IN_CLIENTS_PK = "SIGNIN_CLIENTS";
export declare const signInClientKey: (clientId: string) => {
    pk: string;
    sk: string;
};
/** With a confidential client's secret (HTTP Basic), the developer to ask about; with a person's token, nothing. */
export declare const AccessCheckRequestSchema: z.ZodObject<{
    developerId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AccessCheckRequest = z.infer<typeof AccessCheckRequestSchema>;
/** Who the person is and what they can use now. `notices` names a check that could not run (`slack_unavailable`). */
export declare const AccessCheckResponseSchema: z.ZodObject<{
    developerId: z.ZodString;
    displayName: z.ZodString;
    nameChosen: z.ZodBoolean;
    administrator: z.ZodBoolean;
    projects: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        access: z.ZodEnum<{
            channel: "channel";
            administrator: "administrator";
            granted: "granted";
        }>;
    }, z.core.$strict>>;
    notices: z.ZodArray<z.ZodString>;
    companyId: z.ZodOptional<z.ZodString>;
    companyRole: z.ZodOptional<z.ZodEnum<{
        member: "member";
        owner: "owner";
        admin: "admin";
    }>>;
    companyName: z.ZodOptional<z.ZodString>;
    joinedByInvite: z.ZodOptional<z.ZodBoolean>;
    slackTeamId: z.ZodOptional<z.ZodString>;
    signInMethod: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        github: "github";
        oidc: "oidc";
    }>>;
    signInEmail: z.ZodOptional<z.ZodString>;
    slackTeamName: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AccessCheckResponse = z.infer<typeof AccessCheckResponseSchema>;
/** `keepSecret`: carry the stored client's secret hash over, which only the sign-in server holds. */
export declare const PutSignInClientRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"put-sign-in-client">;
    companyId: z.ZodOptional<z.ZodString>;
    client: z.ZodObject<{
        companyId: z.ZodOptional<z.ZodString>;
        installLevel: z.ZodOptional<z.ZodLiteral<true>>;
        clientId: z.ZodString;
        name: z.ZodString;
        audience: z.ZodString;
        redirectUris: z.ZodArray<z.ZodString>;
        loopback: z.ZodBoolean;
        secretHash: z.ZodOptional<z.ZodString>;
        scopes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            "projects:members": "projects:members";
            "projects:create": "projects:create";
            "profile:name": "profile:name";
            "tasks:read": "tasks:read";
            "tasks:start": "tasks:start";
            "tasks:act": "tasks:act";
            "tasks:share": "tasks:share";
            "decisions:decide": "decisions:decide";
        }>>>;
        fullAccess: z.ZodOptional<z.ZodLiteral<true>>;
        webApp: z.ZodOptional<z.ZodLiteral<true>>;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
        updatedBy: z.ZodString;
    }, z.core.$strict>;
    keepSecret: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type PutSignInClientRequest = z.infer<typeof PutSignInClientRequestSchema>;
export declare const RemoveSignInClientRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"remove-sign-in-client">;
    companyId: z.ZodOptional<z.ZodString>;
    clientId: z.ZodString;
}, z.core.$strict>;
export type RemoveSignInClientRequest = z.infer<typeof RemoveSignInClientRequestSchema>;
export declare const ListSignInClientsRequestSchema: z.ZodObject<{
    kind: z.ZodLiteral<"list-sign-in-clients">;
    companyId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ListSignInClientsRequest = z.infer<typeof ListSignInClientsRequestSchema>;
export type SignInClientsResponse = {
    ok: true;
    clients?: SignInClientView[];
    removed?: boolean;
} | {
    ok: false;
    error: "invalid_request" | "unavailable";
};
/**
 * Spec 065b: `GET /v1/dev/client/repositories` (projects:create): the accounts the deployment's GitHub App is installed
 * on, and the repositories each lets it reach (the first 100 of each), to choose one for a new project.
 */
export interface ClientRepositoriesResponse {
    installations: Array<{
        installationId: number;
        accountLogin: string;
        accountType: "User" | "Organization";
        repositorySelection: "all" | "selected";
        status: "active" | "suspended";
        repositories: Array<{
            fullName: string;
            githubRepositoryId: number;
            private: boolean;
            defaultBranch: string;
        }>;
    }>;
}
/**
 * Spec 065b: `POST /v1/dev/client/projects` (projects:create): a project from one GitHub repository the deployment's
 * GitHub App can reach. Rovara builds the rest (the App's credential, the repository's default branch, the worker
 * settings); the commands run in the repository, one argument list each.
 */
export declare const CreateClientProjectRequestSchema: z.ZodObject<{
    repository: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    setupCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    wikiAuto: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type CreateClientProjectRequest = z.infer<typeof CreateClientProjectRequestSchema>;
/**
 * Guided onboarding PR 6: the most repositories one create names (a project holds at most 32, `project-node.ts`), and the most a bulk create names.
 * A body over the cap is refused whole.
 */
export declare const CLIENT_PROJECT_REPOSITORIES_MAX = 32;
/**
 * Guided onboarding PR 6: `POST /v1/dev/client/projects` with `repositories` (instead of `repository`): ONE project holding every named repository
 * (1 to 32, each `owner/name` as the single form checks, no repeats ignoring case). Every repository must be on a GitHub App installation bound to the
 * caller's company; one that is not refuses the whole create, and nothing is written. The commands run in the first repository.
 */
export declare const CreateClientProjectsRequestSchema: z.ZodObject<{
    repositories: z.ZodArray<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    setupCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    wikiAuto: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type CreateClientProjectsRequest = z.infer<typeof CreateClientProjectsRequestSchema>;
/** Guided onboarding PR 6: `POST /v1/dev/client/projects/bulk` (projects:create): one project per repository, each named after its repository. */
export declare const BulkCreateClientProjectsRequestSchema: z.ZodObject<{
    repositories: z.ZodArray<z.ZodString>;
    wikiAuto: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type BulkCreateClientProjectsRequest = z.infer<typeof BulkCreateClientProjectsRequestSchema>;
/**
 * Why one repository of a bulk create made no project, in fixed words:
 * - `not_available`: not on a GitHub installation connected to the caller's company (another company's, an unconnected or suspended installation,
 *   or no such repository: the same answer for each);
 * - `name_taken`: a project with the repository's name exists; create it on its own with another name;
 * - `unavailable`: GitHub or Rovara could not be reached for it; send it again;
 * - `not_started`: the call ran out of time before this one; send it again.
 */
export declare const BULK_PROJECT_REFUSALS: readonly ["not_available", "name_taken", "unavailable", "not_started"];
export type BulkProjectRefusal = typeof BULK_PROJECT_REFUSALS[number];
export interface BulkCreateClientProjectsResponse {
    /** One row per requested repository, in the order asked. */
    results: Array<{
        repository: string;
        outcome: "created";
        project: string;
    } | {
        repository: string;
        outcome: "refused";
        reason: BulkProjectRefusal;
    }>;
}
/** Guided onboarding PR 6: the most repositories one page of `GET /v1/dev/client/repositories/available` shows, and its default. */
export declare const REPOSITORY_CHOICES_PAGE_MAX = 100;
export declare const REPOSITORY_CHOICES_PAGE_DEFAULT = 50;
/**
 * Guided onboarding PR 6: `GET /v1/dev/client/repositories/available?q=&limit=&after=` (projects:create): the repositories the caller's company's
 * connected (bound, not suspended) GitHub installations reach, sorted by `fullName`, each with the caller's company's projects that already hold it
 * (another company's projects are never named). `q` filters by a case-insensitive part of `fullName`; `after` is the previous page's `next`.
 * `incomplete` is true when an installation reaches more repositories than GitHub listed (the first 100 of each are read).
 */
export interface ClientRepositoryChoicesResponse {
    repositories: Array<{
        installationId: number;
        accountLogin: string;
        fullName: string;
        githubRepositoryId: number;
        private: boolean;
        defaultBranch: string;
        projects: string[];
    }>;
    next?: string;
    incomplete: boolean;
}
export declare const RepositoryChoicesQuerySchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    limit: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    after: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** `GET /v1/dev/client/projects/{project}`: a project the signed-in person may use; needs no scope. */
export interface ClientProjectResponse {
    name: string;
    latestRevision: number;
    access: AccessCheckResponse["projects"][number]["access"];
    /** `fullName` is `owner/name` for a GitHub repository. */
    repositories: Array<{
        name: string;
        url: string;
        defaultBranch: string;
        fullName?: string;
    }>;
}
/**
 * The words a project role is shown by (owner 2026-12-11): the stored grant role `administrator` is a Maintainer and `developer` a Contributor. One mapping, no new role store: a Maintainer is exactly the project administrator grant, so
 * what a Maintainer may do is what the capability table already says of `project_admin` (add and remove people, change the project's settings, decide a task's plan). A company owner or admin can do everything a Maintainer can.
 */
export type ProjectMemberRole = "maintainer" | "contributor";
export declare const PROJECT_MEMBER_ROLE_WORDS: Readonly<Record<ProjectMemberRole, {
    label: string;
    help: string;
}>>;
export declare const projectMemberRoleOf: (grant: "administrator" | "developer") => ProjectMemberRole;
/**
 * `GET /v1/dev/client/projects/{project}/members` (projects:members). `projectRole` is the grant in the words people read (`projectMemberRoleOf`); `role` is the stored grant, unchanged; `grantedAt` is when the grant was made (null for a grant that kept no time).
 * Only a project maintainer, a company owner or admin reads this, so the three members below are for exactly the people who may change members: `grantableRoles` are the roles this reader may give (a maintainer and a company admin may give both), `canAdd` says
 * this reader may add people, and `candidates` are the company's plain members (an owner or admin already has full access) who are not on the project yet, by name; `candidatesComplete` is false when that list was cut. All four are optional: an older Code sends none.
 */
export interface ClientProjectMembersResponse {
    project: string;
    members: Array<{
        developerId: string;
        name: string;
        role: "administrator" | "developer";
        projectRole?: ProjectMemberRole;
        grantedAt: string | null;
    }>;
    grantableRoles?: ProjectMemberRole[];
    canAdd?: boolean;
    candidates?: Array<{
        developerId: string;
        name: string;
    }>;
    candidatesComplete?: boolean;
}
/**
 * `PUT` or `DELETE /v1/dev/client/projects/{project}/members/{developer}` (projects:members). A PUT with no body adds the person as a contributor, as before. A PUT with `{ role: "contributor" | "maintainer" }` sets the person's role (a maintainer is the project
 * administrator grant). Only a project maintainer or a company owner or admin may; a project always keeps one maintainer; every role change is audited (`project.member_role_changed`).
 */
export interface ClientProjectMemberChangeResponse {
    project: string;
    developerId: string;
    /** PUT: granted (a new grant), promoted or demoted (a role change), or already_member (already that role); DELETE: revoked, or was not a member. */
    outcome: "granted" | "already_member" | "revoked" | "not_member" | "promoted" | "demoted";
    /** PUT: the person's role now. */
    projectRole?: ProjectMemberRole;
}
