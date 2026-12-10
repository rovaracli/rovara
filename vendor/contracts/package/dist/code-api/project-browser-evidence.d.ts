import { z } from "zod";
/** A recipe as a client builds it. The listed members are the ones Code reads today; Code's own schema decides what is valid (strict), so a member this list lacks is refused there, not here. */
export declare const ProjectBrowserEvidenceRecipeSchema: z.ZodObject<{
    startCommand: z.ZodString;
    port: z.ZodNumber;
    readyPath: z.ZodOptional<z.ZodString>;
    framework: z.ZodOptional<z.ZodEnum<{
        nextjs: "nextjs";
    }>>;
    repository: z.ZodOptional<z.ZodString>;
    routes: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        files: z.ZodArray<z.ZodString>;
    }, z.core.$loose>>;
    mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
    signIn: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
    video: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
}, z.core.$loose>;
export type ProjectBrowserEvidenceRecipe = z.infer<typeof ProjectBrowserEvidenceRecipeSchema>;
/** `GET`, an applied `PUT` and an applied `DELETE`. `version` 0: nothing is saved (and then there is no recipe). */
export declare const ProjectBrowserEvidenceViewSchema: z.ZodObject<{
    version: z.ZodNumber;
    recipe: z.ZodOptional<z.ZodObject<{
        startCommand: z.ZodString;
        port: z.ZodNumber;
        readyPath: z.ZodOptional<z.ZodString>;
        framework: z.ZodOptional<z.ZodEnum<{
            nextjs: "nextjs";
        }>>;
        repository: z.ZodOptional<z.ZodString>;
        routes: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            files: z.ZodArray<z.ZodString>;
        }, z.core.$loose>>;
        mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
        signIn: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
        video: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
    }, z.core.$loose>>;
    updatedAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type ProjectBrowserEvidenceView = z.infer<typeof ProjectBrowserEvidenceViewSchema>;
export declare const ProjectBrowserEvidenceSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
    recipe: z.ZodObject<{
        startCommand: z.ZodString;
        port: z.ZodNumber;
        readyPath: z.ZodOptional<z.ZodString>;
        framework: z.ZodOptional<z.ZodEnum<{
            nextjs: "nextjs";
        }>>;
        repository: z.ZodOptional<z.ZodString>;
        routes: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            files: z.ZodArray<z.ZodString>;
        }, z.core.$loose>>;
        mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
        signIn: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
        video: z.ZodOptional<z.ZodObject<{}, z.core.$loose>>;
    }, z.core.$loose>;
}, z.core.$strict>;
export type ProjectBrowserEvidenceSaveRequest = z.infer<typeof ProjectBrowserEvidenceSaveRequestSchema>;
export declare const ProjectBrowserEvidenceDeleteRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedVersion: z.ZodNumber;
}, z.core.$strict>;
export type ProjectBrowserEvidenceDeleteRequest = z.infer<typeof ProjectBrowserEvidenceDeleteRequestSchema>;
/** The largest request body the route reads (a recipe is small: 50 pages of 20 globs is well under it). */
export declare const PROJECT_BROWSER_EVIDENCE_BODY_MAX = 65536;
export declare const PROJECT_BROWSER_EVIDENCE_WORDS: {
    readonly notFound: "Project not found.";
    readonly notAllowed: "Only a company owner or admin can read or change a project's browser evidence recipe.";
    readonly bodyInvalid: "That request is not valid.";
    readonly tooLarge: "That request is too large.";
    readonly repositoryRequired: "This project has more than one repository: say which one the app lives in.";
    readonly unknownRepository: "The repository is not one of this project's repositories.";
    readonly stale: "The recipe changed while you were looking. Read it again, then save.";
    readonly unavailable: "The project's browser evidence recipe could not be reached just now; nothing was changed. Try again in a moment.";
};
export declare const PROJECT_BROWSER_EVIDENCE_EXAMPLE: ProjectBrowserEvidenceView;
