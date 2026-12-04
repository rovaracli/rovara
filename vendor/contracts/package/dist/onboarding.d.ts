import { z } from "zod";
export declare const RenameOrganizationBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    name: z.ZodPipe<z.ZodString, z.ZodTransform<string | undefined, string>> & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
}, z.core.$strict>;
export declare const RenameOrganizationResponseSchema: z.ZodObject<{
    org: z.ZodObject<{
        orgId: z.ZodString;
        name: z.ZodString;
        plan: z.ZodString;
    }, z.core.$strip>;
    role: z.ZodLiteral<"owner">;
}, z.core.$strip>;
export declare const CreateProjectBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    repository: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    setupCommand: z.ZodOptional<z.ZodString>;
    testCommand: z.ZodOptional<z.ZodString>;
    setupCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
    testCommands: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const CreateProjectsBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    repositories: z.ZodArray<z.ZodString>;
    separate: z.ZodOptional<z.ZodBoolean>;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const CreateOrganizationInviteBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    role: z.ZodEnum<{
        member: "member";
        admin: "admin";
    }>;
    email: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const OrganizationInviteResponseSchema: z.ZodObject<{
    inviteUrl: z.ZodString;
}, z.core.$strip>;
export declare const GithubConnectResponseSchema: z.ZodObject<{
    installUrl: z.ZodString;
    expiresAt: z.ZodString;
    orgName: z.ZodOptional<z.ZodString>;
    ownerName: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const GithubInstallationsResponseSchema: z.ZodObject<{
    installations: z.ZodArray<z.ZodObject<{
        installationId: z.ZodNumber;
        accountLogin: z.ZodString;
        accountType: z.ZodEnum<{
            User: "User";
            Organization: "Organization";
        }>;
        repositorySelection: z.ZodEnum<{
            all: "all";
            selected: "selected";
        }>;
        status: z.ZodEnum<{
            active: "active";
            removed: "removed";
            suspended: "suspended";
        }>;
        connectedBy: z.ZodOptional<z.ZodString>;
        connectedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const GithubRepositoriesResponseSchema: z.ZodObject<{
    repositories: z.ZodArray<z.ZodObject<{
        fullName: z.ZodString;
        githubRepositoryId: z.ZodNumber;
        private: z.ZodBoolean;
        defaultBranch: z.ZodString;
        project: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const CloudProjectCreatedResponseSchema: z.ZodObject<{
    duplicate: z.ZodBoolean;
    project: z.ZodObject<{
        definition: z.ZodObject<{
            name: z.ZodString;
        }, z.core.$strip>;
        registeredAt: z.ZodString;
    }, z.core.$strip>;
    warnings: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export declare const ProjectRosterAddedResponseSchema: z.ZodObject<{
    agent: z.ZodObject<{
        agentId: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
}, z.core.$strip>;
export declare const GithubConnectResponseReaderSchema: z.ZodType<{
    installUrl: string;
    expiresAt: string;
    orgName?: string | undefined;
    ownerName?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    installUrl: string;
    expiresAt: string;
    orgName?: string | undefined;
    ownerName?: string | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const GithubInstallationsResponseReaderSchema: z.ZodType<{
    installations: ({
        installationId: number;
        accountLogin: string;
        accountType: "unknown" | "User" | "Organization";
        repositorySelection: "unknown" | "all" | "selected";
        status: "unknown" | "active" | "removed" | "suspended";
        connectedBy?: string | undefined;
        connectedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    installations: ({
        installationId: number;
        accountLogin: string;
        accountType: "unknown" | "User" | "Organization";
        repositorySelection: "unknown" | "all" | "selected";
        status: "unknown" | "active" | "removed" | "suspended";
        connectedBy?: string | undefined;
        connectedAt?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const GithubRepositoriesResponseReaderSchema: z.ZodType<{
    repositories: ({
        fullName: string;
        githubRepositoryId: number;
        private: boolean;
        defaultBranch: string;
        project?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    repositories: ({
        fullName: string;
        githubRepositoryId: number;
        private: boolean;
        defaultBranch: string;
        project?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const CloudProjectCreatedResponseReaderSchema: z.ZodType<{
    duplicate: boolean;
    project: {
        definition: {
            name: string;
        } & {
            [other: string]: unknown;
        };
        registeredAt: string;
    } & {
        [other: string]: unknown;
    };
    warnings?: string[] | undefined;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    duplicate: boolean;
    project: {
        definition: {
            name: string;
        } & {
            [other: string]: unknown;
        };
        registeredAt: string;
    } & {
        [other: string]: unknown;
    };
    warnings?: string[] | undefined;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const RevokeOrganizationInviteBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export declare const RevokeOrganizationInviteResponseSchema: z.ZodObject<{
    inviteId: z.ZodString;
    revokedAt: z.ZodString;
    revision: z.ZodNumber;
}, z.core.$strict>;
