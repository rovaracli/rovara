import { z } from "zod";
/** What a system owner's id starts with. A developer's id never does (it is 64 hex characters). */
export declare const SYSTEM_OWNER_ID_PREFIX: "sysowner_";
export declare const SystemOwnerIdSchema: z.ZodString;
/** The system owner of one project in one company: derived, so there is nothing to create, store or look up, and two projects never share one. */
export declare function systemOwnerIdOf(orgId: string, project: string): string;
/** Whether an id is a system owner's. Anything that is not a string is not. */
export declare const isSystemOwnerId: (id: unknown) => id is `${typeof SYSTEM_OWNER_ID_PREFIX}${string}`;
/** How the system owner is named wherever a name is shown. */
export declare const systemOwnerName: (project: string) => string;
/** The sign-in method a system owner's task record carries: no person signs in this way, and no sign-in record can have it (`DeveloperSignInMethodSchema` does not list it). */
export declare const SYSTEM_OWNER_PROVIDER: "system";
/** The session id of a system owner's start: no browser or token session ever has it. */
export declare const SYSTEM_OWNER_SESSION_ID: "system-owner";
/** The jobs that run as a system owner. Each is an automatic job nobody started at a keyboard. */
export declare const AUTOMATIC_JOBS: readonly ["nightly", "image_rebuild", "scheduled_check"];
export declare const AutomaticJobSchema: z.ZodEnum<{
    nightly: "nightly";
    image_rebuild: "image_rebuild";
    scheduled_check: "scheduled_check";
}>;
export type AutomaticJob = z.infer<typeof AutomaticJobSchema>;
/** The job as a person reads it, in "Started by Rovara (nightly)". */
export declare const AUTOMATIC_JOB_WORDS: Readonly<Record<AutomaticJob, string>>;
export declare const startedByAutomaticWords: (job: AutomaticJob) => string;
/** The audit actor text of an automatic job: "automatic: nightly". */
export declare const automaticAuditActor: (job: AutomaticJob) => string;
/**
 * What an automatic run is FOR. Every system start declares one, and it is a model-free purpose: an automatic run is given no model key, so a start that could become a model-using workflow is refused.
 * `nightly_run`: the nightly test run (a verification-mode operation with its own payload; needs `nightlyRun`). `saved_env_rebuild`: a saved image's rebuild, which prepares the workspace and queues no model prompt (the
 * saved-environments lane adds what runs after the preparation, on its own operation).
 */
export declare const AUTOMATIC_RUN_PURPOSES: readonly ["nightly_run", "saved_env_rebuild"];
export declare const AutomaticRunPurposeSchema: z.ZodEnum<{
    nightly_run: "nightly_run";
    saved_env_rebuild: "saved_env_rebuild";
}>;
export type AutomaticRunPurpose = z.infer<typeof AutomaticRunPurposeSchema>;
/** What a system-owned task keeps of why it exists: the job, its model-free purpose, and the person who approved the setup it runs (a setup approval is a person's; the run is not). */
export declare const AutomaticRunMarkSchema: z.ZodObject<{
    job: z.ZodEnum<{
        nightly: "nightly";
        image_rebuild: "image_rebuild";
        scheduled_check: "scheduled_check";
    }>;
    purpose: z.ZodEnum<{
        nightly_run: "nightly_run";
        saved_env_rebuild: "saved_env_rebuild";
    }>;
    approvedBy: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AutomaticRunMark = z.infer<typeof AutomaticRunMarkSchema>;
/** How many automatic runs of one project may hold a workspace at once (the project's own limit; no personal slot is used). */
export declare const AUTOMATIC_RUNS_AT_ONCE = 1;
/** The default monthly cap on automatic runs of a project: a night a day, each with its one same-day retry, and room for image rebuilds and checks. A maintainer can change it. */
export declare const DEFAULT_AUTOMATIC_RUNS_PER_MONTH = 100;
export declare const MAX_AUTOMATIC_RUNS_PER_MONTH = 2000;
/** How long an automatic run may hold the project's one automatic slot: past it, the session sweep ends the run, gives the slot back and audits it (the nightly's own limit is 90 minutes, with room). */
export declare const AUTOMATIC_RUN_MAX_MS: number;
/** Why Rovara ended an automatic run itself: its project or company stopped standing, or it ran past `AUTOMATIC_RUN_MAX_MS`. */
export declare const AUTOMATIC_RUN_END_REASONS: readonly ["project_stopped", "too_old"];
export type AutomaticRunEndReason = (typeof AUTOMATIC_RUN_END_REASONS)[number];
