import { z } from "zod";
export declare const WorkingBranchNameSchema: z.ZodString;
export declare const WorkingBranchCursorSchema: z.ZodString;
export declare const ProjectWorkingBranchPageBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    repository: z.ZodString;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const WorkingBranchPageFactsSchema: z.ZodObject<{
    branches: z.ZodArray<z.ZodString>;
    page: z.ZodNumber;
    mayHaveMore: z.ZodBoolean;
    omittedUnsupported: z.ZodBoolean;
}, z.core.$strict>;
export declare const ProjectWorkingBranchPageSchema: z.ZodObject<{
    limitReached: z.ZodBoolean;
    nextCursor: z.ZodOptional<z.ZodString>;
    branches: z.ZodArray<z.ZodString>;
    page: z.ZodNumber;
    mayHaveMore: z.ZodBoolean;
    omittedUnsupported: z.ZodBoolean;
    orgId: z.ZodString;
    project: z.ZodString;
    repository: z.ZodString;
    repositoryFullName: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
}, z.core.$strict>;
export type ProjectWorkingBranchPage = z.infer<typeof ProjectWorkingBranchPageSchema>;
export type ProjectWorkingBranchPageBody = z.infer<typeof ProjectWorkingBranchPageBodySchema>;
export declare const ProjectWorkingBranchPageReaderSchema: z.ZodObject<{
    limitReached: z.ZodBoolean;
    nextCursor: z.ZodOptional<z.ZodString>;
    branches: z.ZodArray<z.ZodString>;
    page: z.ZodNumber;
    mayHaveMore: z.ZodBoolean;
    omittedUnsupported: z.ZodBoolean;
    orgId: z.ZodString;
    project: z.ZodString;
    repository: z.ZodString;
    repositoryFullName: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
}, z.core.$strip>;
export declare const ProjectWorkingBranchPreviewBodySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    repository: z.ZodString;
    branch: z.ZodString;
}, z.core.$strict>;
export declare const ProjectWorkingBranchPreviewSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    repository: z.ZodString;
    repositoryFullName: z.ZodString;
    branch: z.ZodString;
    commit: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
}, z.core.$strict>;
export declare const ProjectWorkingBranchPreviewReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    repository: z.ZodString;
    repositoryFullName: z.ZodString;
    branch: z.ZodString;
    commit: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
}, z.core.$strip>;
export type ProjectWorkingBranchPreview = z.infer<typeof ProjectWorkingBranchPreviewSchema>;
export type ProjectWorkingBranchPreviewBody = z.infer<typeof ProjectWorkingBranchPreviewBodySchema>;
export declare const ProjectWorkingBranchContextQuerySchema: z.ZodObject<{
    expectedOrgId: z.ZodString;
}, z.core.$strict>;
export declare const ProjectWorkingBranchContextSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    status: z.ZodLiteral<"active">;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        fullName: z.ZodString;
    }, z.core.$strict>>;
    omittedUnsupported: z.ZodBoolean;
}, z.core.$strict>;
export declare const ProjectWorkingBranchContextReaderSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    status: z.ZodLiteral<"active">;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    checkedAt: z.ZodString;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        fullName: z.ZodString;
    }, z.core.$strict>>;
    omittedUnsupported: z.ZodBoolean;
}, z.core.$strip>;
export type ProjectWorkingBranchContext = z.infer<typeof ProjectWorkingBranchContextSchema>;
export declare const ProjectWorkingBranchSaveBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedOrgId: z.ZodString;
    expectedRevision: z.ZodNumber;
    expectedProjectRevision: z.ZodNumber;
    repository: z.ZodString;
    branch: z.ZodString;
    expectedCommit: z.ZodString;
}, z.core.$strict>;
export declare const ProjectWorkingBranchReceiptSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    repository: z.ZodString;
    branch: z.ZodString;
    commit: z.ZodString;
    fromProjectRevision: z.ZodNumber;
    projectRevision: z.ZodNumber;
    lifecycleRevision: z.ZodNumber;
    savedAt: z.ZodString;
}, z.core.$strict>;
export declare const ProjectWorkingBranchSaveResultSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        orgId: z.ZodString;
        project: z.ZodString;
        repository: z.ZodString;
        branch: z.ZodString;
        commit: z.ZodString;
        fromProjectRevision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        lifecycleRevision: z.ZodNumber;
        savedAt: z.ZodString;
    }, z.core.$strict>;
    replayed: z.ZodBoolean;
}, z.core.$strict>;
export declare const ProjectWorkingBranchSaveResultReaderSchema: z.ZodObject<{
    receipt: z.ZodObject<{
        orgId: z.ZodString;
        project: z.ZodString;
        repository: z.ZodString;
        branch: z.ZodString;
        commit: z.ZodString;
        fromProjectRevision: z.ZodNumber;
        projectRevision: z.ZodNumber;
        lifecycleRevision: z.ZodNumber;
        savedAt: z.ZodString;
    }, z.core.$strict>;
    replayed: z.ZodBoolean;
}, z.core.$strip>;
export type ProjectWorkingBranchSaveBody = z.infer<typeof ProjectWorkingBranchSaveBodySchema>;
