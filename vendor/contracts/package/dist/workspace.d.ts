import { z } from "zod";
export declare const WorkspaceStatusSchema: z.ZodEnum<{
    CLOSED: "CLOSED";
    READY: "READY";
    PREPARING: "PREPARING";
    PREPARATION_FAILED: "PREPARATION_FAILED";
    BUSY: "BUSY";
    UNHEALTHY: "UNHEALTHY";
    STOPPED: "STOPPED";
    RESUMING: "RESUMING";
    CLOSING: "CLOSING";
    UNPREPARED: "UNPREPARED";
}>;
export declare const WorkspaceDeploymentModeSchema: z.ZodEnum<{
    "ec2-ebs": "ec2-ebs";
}>;
/** Read compatibility for persisted workspace and project history only. */
export declare const StoredDeploymentModeSchema: z.ZodEnum<{
    "ec2-ebs": "ec2-ebs";
    "instances-ebs": "instances-ebs";
    "demo-microvm": "demo-microvm";
}>;
/**
 * Spec 041: the state table's sparse index of workspace META items by project, so a developer's
 * workspaces can be listed for the projects they may use. Only a `WORKSPACE#<id>`/`META` item
 * carries `workspaceProject`, so nothing else appears here; `workspaceCreatedAt` sorts a project's
 * workspaces oldest first, and the route reverses that to show the newest work first.
 *
 * `workspaceProject` holds the project name prefixed with its org (`workspaceProjectIndexAttributes`), so two orgs'
 * same-named projects list apart.
 *
 * Workspace records written before this index existed carry neither attribute and so are absent
 * from it: a listing shows the workspaces created since the release that added it.
 */
export declare const WORKSPACE_PROJECT_INDEX: {
    readonly name: "byWorkspaceProject";
    readonly partitionKey: "workspaceProject";
    readonly sortKey: "workspaceCreatedAt";
};
/** A stored workspace item without its storage keys, ready for `WorkspaceInstanceSchema`. */
export declare function workspaceRecordFields(item: Record<string, unknown>): Record<string, unknown>;
declare const WorkspaceRecordSchema: z.ZodObject<{
    id: z.ZodString;
    ownerKey: z.ZodString;
    orgId: z.ZodOptional<z.ZodString>;
    projectName: z.ZodString;
    projectRevision: z.ZodNumber;
    runtimeArn: z.ZodOptional<z.ZodString>;
    endpointQualifier: z.ZodOptional<z.ZodString>;
    runtimeSessionId: z.ZodOptional<z.ZodString>;
    deploymentMode: z.ZodEnum<{
        "ec2-ebs": "ec2-ebs";
        "instances-ebs": "instances-ebs";
        "demo-microvm": "demo-microvm";
    }>;
    capacityProviderArn: z.ZodOptional<z.ZodString>;
    rootPath: z.ZodLiteral<"/mnt/workspace">;
    status: z.ZodEnum<{
        CLOSED: "CLOSED";
        READY: "READY";
        PREPARING: "PREPARING";
        PREPARATION_FAILED: "PREPARATION_FAILED";
        BUSY: "BUSY";
        UNHEALTHY: "UNHEALTHY";
        STOPPED: "STOPPED";
        RESUMING: "RESUMING";
        CLOSING: "CLOSING";
        UNPREPARED: "UNPREPARED";
    }>;
    preparationManifest: z.ZodOptional<z.ZodString>;
    closeOperationId: z.ZodOptional<z.ZodString>;
    closedAt: z.ZodOptional<z.ZodString>;
    closedFrom: z.ZodOptional<z.ZodEnum<{
        READY: "READY";
        PREPARING: "PREPARING";
        PREPARATION_FAILED: "PREPARATION_FAILED";
        BUSY: "BUSY";
        UNHEALTHY: "UNHEALTHY";
        STOPPED: "STOPPED";
        RESUMING: "RESUMING";
        CLOSING: "CLOSING";
        UNPREPARED: "UNPREPARED";
    }>>;
    closedBy: z.ZodOptional<z.ZodObject<{
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>>;
    closeError: z.ZodOptional<z.ZodString>;
    activeOperationId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    fence: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export declare const WorkspaceInstanceSchema: z.ZodPreprocess<z.ZodPipe<z.ZodObject<{
    id: z.ZodString;
    ownerKey: z.ZodString;
    orgId: z.ZodOptional<z.ZodString>;
    projectName: z.ZodString;
    projectRevision: z.ZodNumber;
    runtimeArn: z.ZodOptional<z.ZodString>;
    endpointQualifier: z.ZodOptional<z.ZodString>;
    runtimeSessionId: z.ZodOptional<z.ZodString>;
    deploymentMode: z.ZodEnum<{
        "ec2-ebs": "ec2-ebs";
        "instances-ebs": "instances-ebs";
        "demo-microvm": "demo-microvm";
    }>;
    capacityProviderArn: z.ZodOptional<z.ZodString>;
    rootPath: z.ZodLiteral<"/mnt/workspace">;
    status: z.ZodEnum<{
        CLOSED: "CLOSED";
        READY: "READY";
        PREPARING: "PREPARING";
        PREPARATION_FAILED: "PREPARATION_FAILED";
        BUSY: "BUSY";
        UNHEALTHY: "UNHEALTHY";
        STOPPED: "STOPPED";
        RESUMING: "RESUMING";
        CLOSING: "CLOSING";
        UNPREPARED: "UNPREPARED";
    }>;
    preparationManifest: z.ZodOptional<z.ZodString>;
    closeOperationId: z.ZodOptional<z.ZodString>;
    closedAt: z.ZodOptional<z.ZodString>;
    closedFrom: z.ZodOptional<z.ZodEnum<{
        READY: "READY";
        PREPARING: "PREPARING";
        PREPARATION_FAILED: "PREPARATION_FAILED";
        BUSY: "BUSY";
        UNHEALTHY: "UNHEALTHY";
        STOPPED: "STOPPED";
        RESUMING: "RESUMING";
        CLOSING: "CLOSING";
        UNPREPARED: "UNPREPARED";
    }>>;
    closedBy: z.ZodOptional<z.ZodObject<{
        teamId: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>>;
    closeError: z.ZodOptional<z.ZodString>;
    activeOperationId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    fence: z.ZodNumber;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>, z.ZodTransform<LegacyWorkspaceInstance | Ec2WorkspaceInstance, {
    id: string;
    ownerKey: string;
    projectName: string;
    projectRevision: number;
    deploymentMode: "ec2-ebs" | "instances-ebs" | "demo-microvm";
    rootPath: "/mnt/workspace";
    status: "CLOSED" | "READY" | "PREPARING" | "PREPARATION_FAILED" | "BUSY" | "UNHEALTHY" | "STOPPED" | "RESUMING" | "CLOSING" | "UNPREPARED";
    activeOperationId: string | null;
    fence: number;
    createdAt: string;
    updatedAt: string;
    orgId?: string | undefined;
    runtimeArn?: string | undefined;
    endpointQualifier?: string | undefined;
    runtimeSessionId?: string | undefined;
    capacityProviderArn?: string | undefined;
    preparationManifest?: string | undefined;
    closeOperationId?: string | undefined;
    closedAt?: string | undefined;
    closedFrom?: "READY" | "PREPARING" | "PREPARATION_FAILED" | "BUSY" | "UNHEALTHY" | "STOPPED" | "RESUMING" | "CLOSING" | "UNPREPARED" | undefined;
    closedBy?: {
        teamId: string;
        userId: string;
    } | undefined;
    closeError?: string | undefined;
}>>, unknown>;
export declare const WorkspaceCloseReasonSchema: z.ZodEnum<{
    worktree_changes: "worktree_changes";
    untracked_files: "untracked_files";
    unpushed_head: "unpushed_head";
    unpushed_branch: "unpushed_branch";
}>;
export declare const WorkspaceClosePreflightResultSchema: z.ZodObject<{
    contentDigest: z.ZodOptional<z.ZodString>;
    safeToClose: z.ZodBoolean;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        reasons: z.ZodArray<z.ZodEnum<{
            worktree_changes: "worktree_changes";
            untracked_files: "untracked_files";
            unpushed_head: "unpushed_head";
            unpushed_branch: "unpushed_branch";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WorkspaceStatus = z.infer<typeof WorkspaceStatusSchema>;
export type WorkspaceDeploymentMode = z.infer<typeof WorkspaceDeploymentModeSchema>;
export type StoredDeploymentMode = z.infer<typeof StoredDeploymentModeSchema>;
export type LegacyDeploymentMode = Exclude<z.infer<typeof StoredDeploymentModeSchema>, "ec2-ebs">;
type WorkspaceInstanceBase = Omit<z.output<typeof WorkspaceRecordSchema>, "deploymentMode" | "runtimeArn" | "endpointQualifier" | "runtimeSessionId" | "capacityProviderArn">;
export interface LegacyWorkspaceInstance extends WorkspaceInstanceBase {
    deploymentMode: LegacyDeploymentMode;
    runtimeArn: string;
    endpointQualifier: string;
    runtimeSessionId: string;
    capacityProviderArn?: string | undefined;
}
/** Compute state for an ec2-ebs workspace lives in its SESSION record, not here. */
export interface Ec2WorkspaceInstance extends WorkspaceInstanceBase {
    deploymentMode: "ec2-ebs";
}
export type WorkspaceInstance = LegacyWorkspaceInstance | Ec2WorkspaceInstance;
export type WorkspaceCloseReason = z.infer<typeof WorkspaceCloseReasonSchema>;
export type WorkspaceClosePreflightResult = z.infer<typeof WorkspaceClosePreflightResultSchema>;
/**
 * The default branch of a switch over deployment modes, so adding a mode fails to compile there.
 * Takes the mode, or the record the switch narrowed.
 */
export declare function unhandledDeploymentMode(value: never): never;
/**
 * Public's own, company-less index attributes of a workspace META item (what the install wrote before the company scope). Cloud's `workspaceProjectIndexAttributes`
 * (org-scoped-keys.ts) prefixes the project with its company; Code keeps both so the AWS install reads and writes the rows it already has, until the broker moves to
 * the scoped form in lane L6 (decision 45.6).
 */
export declare function legacyWorkspaceProjectIndexAttributes(workspace: {
    projectName: string;
    createdAt: string;
}): {
    workspaceProject: string;
    workspaceCreatedAt: string;
};
export {};
