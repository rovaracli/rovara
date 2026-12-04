import { z } from "zod";
import { UPKEEP_ORIGIN } from "./upkeep.js";
import type { AutomaticJob } from "./system-owner.js";
export declare const SYSTEM_RUN_KINDS: readonly ["setup_check", "nightly_check", "saved_env_rebuild", "repair_draft", "wiki_refresh"];
export declare const SystemRunKindSchema: z.ZodEnum<{
    setup_check: "setup_check";
    saved_env_rebuild: "saved_env_rebuild";
    nightly_check: "nightly_check";
    repair_draft: "repair_draft";
    wiki_refresh: "wiki_refresh";
}>;
export type SystemRunKind = z.infer<typeof SystemRunKindSchema>;
/** The kinds that spend no AI: no model key, no model token. The only kinds P1 starts. */
export declare const SYSTEM_RUN_FREE_KINDS: readonly ["setup_check", "nightly_check", "saved_env_rebuild"];
export type FreeSystemRunKind = (typeof SYSTEM_RUN_FREE_KINDS)[number];
/** The kinds that spend the customer's AI under the upkeep cap (P2). */
export declare const SYSTEM_RUN_AI_KINDS: readonly ["repair_draft", "wiki_refresh"];
/** Whether a value (anything at all) is one of the five kinds. A string that merely looks like one, or any other type, is not. */
export declare const isSystemRunKind: (value: unknown) => value is SystemRunKind;
/** Whether a value is a kind that spends no AI. */
export declare const isFreeSystemRunKind: (value: unknown) => value is FreeSystemRunKind;
/**
 * The work origin a kind's run carries. Every AI kind carries `nightly` (`UPKEEP_ORIGIN`): it is what makes the gateway hold the call to the project's upkeep cap (Cloud #125 reads the token's `src`). A free kind
 * spends no AI and carries `automatic`, which the gateway does not cap because it never sees a call.
 */
export declare function systemRunOrigin(kind: SystemRunKind): typeof UPKEEP_ORIGIN | "automatic";
/** The automatic job a FREE kind is counted under (the project's monthly count of automatic runs, system-owner.ts). */
export declare const SYSTEM_RUN_JOB: Readonly<Record<FreeSystemRunKind, AutomaticJob>>;
/** The kinds as a person reads them (the run's sentence, the history list, the audit log). */
export declare const SYSTEM_RUN_KIND_WORDS: Readonly<Record<SystemRunKind, string>>;
/** Why Rovara started a run: a fixed code, so a reader never meets free text. */
export declare const SYSTEM_RUN_REASONS: readonly ["task_start", "nightly", "check_failed", "image_out_of_date"];
export declare const SystemRunReasonCodeSchema: z.ZodEnum<{
    nightly: "nightly";
    check_failed: "check_failed";
    task_start: "task_start";
    image_out_of_date: "image_out_of_date";
}>;
export type SystemRunReasonCode = z.infer<typeof SystemRunReasonCodeSchema>;
export declare const SYSTEM_RUN_REASON_WORDS: Readonly<Record<SystemRunReasonCode, string>>;
/** The reason of one start: a fixed code and at most one short fact (a file name or a class of change). Strict, so a field nobody planned for is refused. */
export declare const SystemRunReasonSchema: z.ZodObject<{
    code: z.ZodEnum<{
        nightly: "nightly";
        check_failed: "check_failed";
        task_start: "task_start";
        image_out_of_date: "image_out_of_date";
    }>;
    fact: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SystemRunReason = z.infer<typeof SystemRunReasonSchema>;
/** The audit actions of a system start. The actor is the project's system owner. `requested` is written BEFORE the start; `notStarted` follows it when the start then did not happen (a check already running, a conflict). */
export declare const SYSTEM_RUN_AUDIT: {
    readonly requested: "system_run.requested";
    readonly notStarted: "system_run.not_started";
};
/** Why a start did not happen (fixed words; nothing from a repository or a request is echoed). */
export declare const SYSTEM_RUN_REFUSALS: readonly ["kind_not_allowed", "system_runs_off", "upkeep_off", "project_unavailable", "invalid_request", "audit_unavailable"];
export type SystemRunRefusal = (typeof SYSTEM_RUN_REFUSALS)[number];
/**
 * The per-company flag of system runs: `off` (the default), `on` (every company the core serves) or `on:<company id>[:<company id>]`, the shape the core switch reads. The stack parameter `CoreSystemRuns` sets
 * the variable. It is SEPARATE from the hidden Automation feature (triggers, chains, custom agents), which stays off on hosted: this flag opens only the five fixed kinds.
 */
export declare const SYSTEM_RUNS_VARIABLE = "ROVARA_CORE_SYSTEM_RUNS";
export declare const SYSTEM_RUNS_PARAMETER = "CoreSystemRuns";
export declare const SYSTEM_RUNS_PARAMETER_PATTERN = "^(off|on|on:org_[0-9a-z]{20}(:org_[0-9a-z]{20})?)$";
export declare const SYSTEM_RUNS_DEFAULT = "off";
/** The core job that fires hourly and starts each project that is due (core-host/jobs.ts, CORE_JOB_SCHEDULES). */
export declare const UPKEEP_NIGHT_JOB: "upkeep-night";
/** The night window, UTC (owner DEC 254zzl 6): each project's hour is inside it. */
export declare const UPKEEP_NIGHT_WINDOW: {
    readonly startHourUtc: 7;
    readonly endHourUtc: 11;
};
/** The hour (UTC, inside the window) a project's night starts: a hash of company and project, so it is stable, spread out and needs no stored schedule. */
export declare function upkeepHourOf(orgId: string, project: string): number;
/** Whether a project's night is due at this moment: inside the window, and at or after the project's own hour. (Once per day is the pass's own claim.) */
export declare function upkeepNightDue(orgId: string, project: string, nowMs: number): boolean;
/** One system run's machine time, attributed to the company and project that pay for it. The minutes are measured from the run's own workspace, not stated by the caller. */
export declare const SystemRunUsageSchema: z.ZodObject<{
    orgId: z.ZodString;
    project: z.ZodString;
    kind: z.ZodEnum<{
        setup_check: "setup_check";
        saved_env_rebuild: "saved_env_rebuild";
        nightly_check: "nightly_check";
        repair_draft: "repair_draft";
        wiki_refresh: "wiki_refresh";
    }>;
    workspaceId: z.ZodString;
    requestId: z.ZodString;
    month: z.ZodString;
    startedAt: z.ZodString;
}, z.core.$strict>;
export type SystemRunUsage = z.infer<typeof SystemRunUsageSchema>;
