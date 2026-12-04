import { z } from "zod";
/** The audit actions: who, which project, which name and revision; never a value. `used` is one release of the named secrets to one setup run. */
export declare const PROJECT_SECRET_AUDIT: {
    readonly set: "project_secret.set";
    readonly replace: "project_secret.replaced";
    readonly delete: "project_secret.deleted";
    readonly refused: "project_secret.refused";
    readonly restored: "project_secret.restored";
    readonly adopted: "project_secret.adopted";
    readonly used: "project_secret.used";
};
/** A secret's name is an environment variable name in capitals: it is what the line sees. */
export declare const PROJECT_SECRET_NAME_PATTERN: RegExp;
export declare const PROJECT_SECRETS_MAX = 32;
/** A value shorter than this is refused: the redactor (which hides a value wherever it is printed) does not mask a shorter one. */
export declare const PROJECT_SECRET_VALUE_MIN = 8;
export declare const PROJECT_SECRET_VALUE_MAX = 4096;
/**
 * A STAND-IN is a value Rovara itself makes up so a repository can load (a placeholder for a third-party key, a throwaway local database password). It starts with this word and is never a real secret: the secret
 * store refuses to hold one (a stand-in must never be saved as, or mistaken for, a real value), and the reader never hands one out as a secret. Case does not matter.
 */
export declare const PROJECT_SECRET_STAND_IN_PREFIX = "rovara-standin-not-a-secret--";
export declare const isStandInValue: (value: string) => boolean;
/** How many secrets one line may name. */
export declare const PROJECT_SECRETS_PER_LINE_MAX = 8;
/** How long a deleted secret waits before it is gone (the secret store's recovery window, in days). */
export declare const PROJECT_SECRET_RECOVERY_DAYS = 7;
export declare const ProjectSecretNameSchema: z.ZodString;
/** The names a line asks for: distinct, in the order written. */
export declare const ProjectSecretNamesSchema: z.ZodArray<z.ZodString>;
export declare const ProjectSecretPutRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    value: z.ZodString;
}, z.core.$strict>;
export type ProjectSecretPutRequest = z.infer<typeof ProjectSecretPutRequestSchema>;
export declare const ProjectSecretDeleteRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type ProjectSecretDeleteRequest = z.infer<typeof ProjectSecretDeleteRequestSchema>;
/** One secret's status line. Never a value, a length or a hash of one. `setBy` is a person's Rovara id. */
export declare const ProjectSecretStatusSchema: z.ZodObject<{
    name: z.ZodString;
    state: z.ZodCatch<z.ZodEnum<{
        set: "set";
        not_set: "not_set";
        being_removed: "being_removed";
    }>>;
    revision: z.ZodNumber;
    setAt: z.ZodOptional<z.ZodString>;
    setBy: z.ZodOptional<z.ZodString>;
    removedAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type ProjectSecretStatus = z.infer<typeof ProjectSecretStatusSchema>;
export declare const ProjectSecretsViewSchema: z.ZodObject<{
    secrets: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        state: z.ZodCatch<z.ZodEnum<{
            set: "set";
            not_set: "not_set";
            being_removed: "being_removed";
        }>>;
        revision: z.ZodNumber;
        setAt: z.ZodOptional<z.ZodString>;
        setBy: z.ZodOptional<z.ZodString>;
        removedAt: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    canEdit: z.ZodOptional<z.ZodBoolean>;
}, z.core.$loose>;
export type ProjectSecretsView = z.infer<typeof ProjectSecretsViewSchema>;
/** Fixed sentences. None echoes a value, and none names a line's text. */
export declare const PROJECT_SECRET_WORDS: {
    readonly adminOnly: "Only a company owner or admin, or this project's administrator, can change the project's secrets.";
    readonly bodyInvalid: "Send the request id, the revision you saw and, to set one, the value.";
    readonly nameInvalid: "A secret's name is capital letters, digits and underscores, starting with a letter.";
    readonly nameReserved: "That name is one the system uses. Choose another.";
    readonly valueInvalid: "A secret's value is one line of 8 to 4096 characters.";
    readonly standIn: "That is a stand-in value Rovara made up, not a real one. Enter the real value or skip this setting.";
    readonly tooMany: "A project holds at most 32 secrets.";
    readonly stale: "This secret changed since you loaded it. Reload and try again.";
    readonly devcontainer: "Project secrets are not available yet for a project with its own dev container, so nothing ran. Remove the secret from the setup line, or set the project up without a dev container.";
    readonly workerTooOld: "This project's setup uses project secrets, and the machine that would run it is not up to date enough to hand them over. Nothing ran. Try again once the machines are updated.";
    readonly beingRemoved: "This secret is being removed. Save a value for it again to bring it back.";
    readonly notSet: "No secret is set under that name.";
    readonly unavailable: "The project's secrets could not be read or saved just now. Nothing was changed. Try again.";
    readonly auditUnavailable: "That could not be recorded, so nothing was changed. Try again.";
    readonly notOnThisInstall: "Project secrets are not set up on this install.";
    readonly lineNotYours: "A secret can go only to a line you wrote yourself. Edit the line, then name the secret.";
    /** What a setup line says when a secret it names is not set (the line did not run). */
    readonly lineMissing: (names: readonly string[]) => string;
};
export declare const PROJECT_SECRETS_EXAMPLE: ProjectSecretsView;
