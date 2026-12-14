import { z } from "zod";
import type { UpkeepPauseReason } from "./upkeep.js";
/**
 * Batch 16 (rule F): this module loads only zod (the DNS helper's 128 MB entry, worker-dns-helper-footprint.test.ts), so the upkeep pause reasons are listed here
 * and checked at compile time to be exactly upkeep.ts's `UPKEEP_PAUSE_REASONS` (a reason added or removed on either side fails `tsc`).
 */
declare const SETUP_RUN_PAUSE_REASONS: readonly ["no_budget", "monthly_limit", "cost_too_high"];
type SamePauseReasons = [UpkeepPauseReason] extends [(typeof SETUP_RUN_PAUSE_REASONS)[number]] ? ([(typeof SETUP_RUN_PAUSE_REASONS)[number]] extends [UpkeepPauseReason] ? true : false) : false;
type MustBeTrue<T extends true> = T;
/** Type only (nothing runs at load time: contracts-side-effects.test.ts): `false` here fails `tsc`. */
export type SetupRunPauseReasonsMatchUpkeep = MustBeTrue<SamePauseReasons>;
/** The task purpose of a setup run. The read-only draft keeps `setup_draft`; this is the run that has a shell. */
export declare const SETUP_AGENT_PURPOSE: "setup_agent";
/** What a run may use, and the most a project or a company may allow. Money is whole cents so no limit is ever a float. */
export declare const SETUP_AGENT_LIMIT_NAMES: readonly ["commands", "sameStepTries", "wallClockMin", "budgetCents", "hostAsks"];
export type SetupAgentLimitName = (typeof SETUP_AGENT_LIMIT_NAMES)[number];
export declare const SETUP_AGENT_LIMITS_DEFAULT: {
    readonly commands: 40;
    readonly sameStepTries: 3;
    readonly wallClockMin: 45;
    readonly budgetCents: 400;
    readonly hostAsks: 5;
};
export declare const SETUP_AGENT_LIMITS_MAX: {
    readonly commands: 120;
    readonly sameStepTries: 5;
    readonly wallClockMin: 120;
    readonly budgetCents: 2000;
    readonly hostAsks: 10;
};
/** Setup runs at once per project. Not a setting: it is 1. */
export declare const SETUP_AGENT_CONCURRENT_RUNS: 1;
/** How long a run parks in all, waiting for an admin to answer a host ask, before it ends `hosts_waiting` (DEC 254zzz428: 2 hours, was 24). The worker's own timer ends it; the broker's run-gone bound counts the same hours. */
export declare const SETUP_HOST_WAIT_MAX_HOURS: 2;
/** Blocked host names one run remembers (the DNS watch's bound). */
export declare const SETUP_BLOCKED_HOSTS_MAX: 50;
/** Bytes of redacted output a journal entry keeps. */
export declare const SETUP_JOURNAL_TAIL_BYTES: 4096;
/** The most journal entries a run holds: the agent's commands plus a person's, with room over the largest command limit. */
export declare const SETUP_JOURNAL_MAX_ENTRIES: 400;
export declare const SetupAgentLimitsSchema: z.ZodObject<{
    commands: z.ZodNumber;
    sameStepTries: z.ZodNumber;
    wallClockMin: z.ZodNumber;
    budgetCents: z.ZodNumber;
    hostAsks: z.ZodNumber;
}, z.core.$strict>;
export type SetupAgentLimits = z.infer<typeof SetupAgentLimitsSchema>;
/** A project's setting, or a company's lock: any subset of the limits. */
export declare const SetupAgentLimitSettingSchema: z.ZodObject<{
    commands: z.ZodOptional<z.ZodNumber>;
    sameStepTries: z.ZodOptional<z.ZodNumber>;
    wallClockMin: z.ZodOptional<z.ZodNumber>;
    budgetCents: z.ZodOptional<z.ZodNumber>;
    hostAsks: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SetupAgentLimitSetting = z.infer<typeof SetupAgentLimitSettingSchema>;
/**
 * The limits a run uses: for each limit, the project's value (the default when it set none or its value is not valid), cut down to the company lock when there is one, and never above the
 * maximum. A lock only ever lowers: a lock above the project's value changes nothing. A lock that does not read gives the default for the limits it names wrongly, so a damaged lock
 * is stricter than none, never looser. Pure; never throws.
 */
export declare function effectiveSetupAgentLimits(project?: unknown, lock?: unknown): SetupAgentLimits;
/**
 * Why a run stopped because a limit was used up, in fixed words. `attempts_used`: the commands limit, or the tries of one failing step. `time_used`: the wall clock. `budget_used`: the model spend.
 * `hosts_waiting`: the host asks limit, or a host ask that nobody answered in `SETUP_HOST_WAIT_MAX_HOURS` (2 hours) with nothing else left to do.
 */
export declare const SETUP_RUN_LIMIT_STOPS: readonly ["attempts_used", "time_used", "budget_used", "hosts_waiting"];
export type SetupRunLimitStop = (typeof SETUP_RUN_LIMIT_STOPS)[number];
/** How a run ends. The limit words, then: it gave a proposal; a person stopped it; setup needs a change in the code; setup changed tracked files; the run could not go on (a sandbox or model fault). */
export declare const SETUP_RUN_END_WORDS: readonly ["attempts_used", "time_used", "budget_used", "hosts_waiting", "proposed", "stopped_by_person", "needs_code_change", "changed_repository_files", "infrastructure"];
export declare const SetupRunEndWordSchema: z.ZodEnum<{
    infrastructure: "infrastructure";
    proposed: "proposed";
    attempts_used: "attempts_used";
    time_used: "time_used";
    budget_used: "budget_used";
    hosts_waiting: "hosts_waiting";
    stopped_by_person: "stopped_by_person";
    needs_code_change: "needs_code_change";
    changed_repository_files: "changed_repository_files";
}>;
export type SetupRunEndWord = z.infer<typeof SetupRunEndWordSchema>;
/**
 * L4-T5: the fixed sentences a worker refuses a setup run with, before it starts anything, when trying again cannot help. The broker matches the worker's error against them exactly and says what to fix
 * (`SETUP_AGENT_FAILURES`); every other failed start stays "Try again". The image variable's name is written out so this module needs nothing from the worker (a worker test holds the two equal).
 */
export declare const SETUP_RUN_REFUSED_MESSAGES: {
    readonly noModelPrice: "Rovara does not know this model's price, so it did not start the setup run";
    readonly noSandboxImage: "Rovara has no task sandbox image (AGENTX_SANDBOX_IMAGE), so it did not run the setup";
    readonly noModelProxy: "this install has no model proxy, so Rovara did not run the setup (its spending could not be counted)";
    readonly isolationUnavailable: "setup isolation unavailable on this worker, so Rovara did not run the setup (nothing was run); other tasks are not affected";
};
export type SetupRunRefusal = keyof typeof SETUP_RUN_REFUSED_MESSAGES;
/** Why a run that ended `infrastructure` could not go on when trying again cannot help: a company admin turned setup runs off while it ran (`company_off`, from the broker's own poll answer), or the company has no monthly AI limit (`company_limit_not_set`, `rovara_ai_not_confirmed`: the gateway's fixed stops, DEC 254zzz491; this list is plain literals because this module imports only zod, and a test holds them equal to `GATEWAY_STOPS`). Only the worker sets it. */
export declare const SETUP_RUN_CANNOT_REASONS: readonly ["company_off", "company_limit_not_set", "rovara_ai_not_confirmed"];
export declare function isSetupRunLimitStop(word: string): word is SetupRunLimitStop;
export declare const SetupHostSchema: z.ZodString;
export declare const SETUP_COMMAND_SOURCES: readonly ["agent", "person"];
/** One command the run ran. The command is redacted and on one line; the tail is the last bytes of redacted output. Nothing about the command's own words decides anything. */
export declare const SetupJournalEntrySchema: z.ZodObject<{
    n: z.ZodNumber;
    source: z.ZodEnum<{
        agent: "agent";
        person: "person";
    }>;
    command: z.ZodString;
    exitCode: z.ZodNullable<z.ZodNumber>;
    durationMs: z.ZodNumber;
    timedOut: z.ZodBoolean;
    flagged: z.ZodBoolean;
    blockedHosts: z.ZodArray<z.ZodString>;
    afterPersonCommandN: z.ZodOptional<z.ZodNumber>;
    tail: z.ZodString;
    startedAt: z.ZodString;
    repo: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SetupJournalEntry = z.infer<typeof SetupJournalEntrySchema>;
/**
 * The words of the two normal ends that are not a failure and not a dead end. `readyNoTests`: the approved (or waiting) setup has no test command; its chip is Ready. `noCommands`: the run found nothing it could verify;
 * the person can still use the project without setup or tests. The pull-request note is a later lane's (N4), so the body promises tasks only. Pure text, browser-safe.
 */
export declare const SETUP_READY_NO_TESTS_WORDS: {
    readonly headline: "Ready, no automated tests";
    readonly body: (project: string) => string;
    readonly looked: (places: readonly string[]) => string;
};
export declare const SETUP_NO_COMMANDS_WORDS: {
    readonly title: "Rovara found no commands it could verify";
    readonly body: (project: string) => string;
    readonly use: "Use without setup or tests";
};
/** A host the run needs: one card per host per project. `journalN` is the command that led to it, `from` the repository line that named it; both are optional and only point. */
export declare const SetupHostAskSchema: z.ZodObject<{
    host: z.ZodString;
    status: z.ZodEnum<{
        refused: "refused";
        approved: "approved";
        open: "open";
    }>;
    journalN: z.ZodOptional<z.ZodNumber>;
    from: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupHostAsk = z.infer<typeof SetupHostAskSchema>;
/**
 * A detected value the run replaced because running it failed. Shown on the confirm card as "detected X, replaced by Y because X failed (journal #n)". The two commands are the repository's and the
 * run's own text, redacted and on one line, shown as quoted text and never read as instructions. `failedAtN` is the journal position of the failed run of the detected command; `workedAtN`, of the
 * run of the replacement that worked.
 */
export declare const SetupReplacementSchema: z.ZodObject<{
    field: z.ZodString;
    detected: z.ZodString;
    replacedBy: z.ZodString;
    failedAtN: z.ZodNumber;
    workedAtN: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SetupReplacement = z.infer<typeof SetupReplacementSchema>;
/** The card's sentence for a replacement. Fixed words around the two commands. */
export declare function setupReplacementText(replacement: SetupReplacement): string;
export declare const SetupRunSummarySchema: z.ZodObject<{
    stop: z.ZodEnum<{
        infrastructure: "infrastructure";
        proposed: "proposed";
        attempts_used: "attempts_used";
        time_used: "time_used";
        budget_used: "budget_used";
        hosts_waiting: "hosts_waiting";
        stopped_by_person: "stopped_by_person";
        needs_code_change: "needs_code_change";
        changed_repository_files: "changed_repository_files";
    }>;
    commandsRun: z.ZodNumber;
    spendCents: z.ZodNumber;
    elapsedMs: z.ZodNumber;
    hostAsks: z.ZodNumber;
    partial: z.ZodBoolean;
    pause: z.ZodOptional<z.ZodEnum<{
        no_budget: "no_budget";
        monthly_limit: "monthly_limit";
        cost_too_high: "cost_too_high";
    }>>;
    cannot: z.ZodOptional<z.ZodEnum<{
        company_off: "company_off";
        company_limit_not_set: "company_limit_not_set";
        rovara_ai_not_confirmed: "rovara_ai_not_confirmed";
    }>>;
    limit: z.ZodOptional<z.ZodEnum<{
        other: "other";
        member: "member";
        project: "project";
        org: "org";
        upkeep: "upkeep";
        task: "task";
        company_day: "company_day";
        project_task: "project_task";
    }>>;
}, z.core.$strict>;
export type SetupRunSummary = z.infer<typeof SetupRunSummarySchema>;
/** The value worked when the setup run ran it: command number `n` of the run's journal. */
export declare function observedSource(setupRunId: string, n: number): `observed:${string}#${number}`;
/** The value came from a company recipe, at the revision the proposal started from. */
export declare function recipeSource(recipeId: string, revision: number): `recipe:${string}@${number}`;
/** A person typed or chose the value. */
export declare const SETUP_PERSON_SOURCE: "person";
/** The three sources a setup run adds to a proposal's value sources, as strings the proposal's source union also accepts (`TestEnvValueSourceSchema`). */
export declare const SetupValueSourceSchema: z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>;
export type SetupValueSource = z.infer<typeof SetupValueSourceSchema>;
/** A worker that lists this checks a prepare invocation's `pins` against the default-branch head it resolves, and refuses the preparation on any difference (P1). */
export declare const PREPARE_PINS_FEATURE: "prepare.pins.v1";
/**
 * P1: the commit the BROKER read as each repository's default-branch head when it built a setup run's prepare invocation. The worker resolves the head itself and refuses the preparation if it is not exactly
 * this commit (or a repository has no pin), so the preparation the run reads is the one the broker pinned, never one the worker chose.
 */
export declare const PreparePinsSchema: z.ZodArray<z.ZodObject<{
    repository: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>>;
export type PreparePins = z.infer<typeof PreparePinsSchema>;
/**
 * What a pinned preparation says when the commit the broker pinned is no longer a commit of the repository's default branch (the branch was rewritten; a branch that only moved ahead is read AT the pin, so it
 * never gets here). The broker reads the sentence on a failed preparation to end a wiki build in its own words and to pin again on the next start, so both words are fixed here, shared by the worker and the broker.
 * `PREPARE_PIN_MOVED_LEGACY_MARKER` is the older worker's sentence (any difference between the head and the pin), which a worker not yet upgraded still says.
 */
export declare const PREPARE_PIN_MOVED_MARKER: "is no longer on the default branch";
export declare const PREPARE_PIN_MOVED_LEGACY_MARKER: "is not at the commit the control plane pinned";
/** Whether a failed preparation's error says the commit it was pinned to is gone from the default branch. Pure; never throws. */
export declare function isPinMovedError(error: unknown): boolean;
/** A worker that lists this runs a setup run (`workflowMode: "SETUP_AGENT"`); the broker sends one only to such a worker. */
export declare const SETUP_AGENT_FEATURE: "task.setupAgent.v1";
/** A worker that lists this runs the Get ready SESSION (`setupAgent.environmentRun`: per-repository install lines and checks, proved on a clean copy). The broker sends one only to such a worker; any other worker is never sent the step. */
export declare const ENVIRONMENT_RUN_FEATURE: "task.environmentRun.v1";
/**
 * SESSION-2: a worker that lists this also reads the saved lines a run starts from (the `lines` callback), the run's own `note`, and takes a person's message while it runs (held for the next AI prompt when the AI is not working
 * now). The broker sends a Continue, a start from a saved record or draft, or a run with a note only to such a worker; a plain first run keeps `ENVIRONMENT_RUN_FEATURE` alone.
 */
export declare const ENVIRONMENT_RUN_V2_FEATURE: "task.environmentRun.v2";
/**
 * GET READY LOCAL AWS (12-13): a worker that lists this reads `setupAgent.environmentRun.testServices` (per repository, the pinned test services plan: Rovara local AWS for a repository whose own files show AWS services) and runs
 * that repository's test check in a sealed round against them. The broker adds the field only for a worker that lists this; any other worker is sent the run without it and runs every check as it always did. Never required.
 */
export declare const ENVIRONMENT_RUN_TEST_SERVICES_FEATURE: "task.environmentRun.testServices.v1";
/** The most dependencies one repository's plan holds (the plan's own bound, `TASK_DEPENDENCY_PLAN_MAX`). */
export declare const SETUP_TEST_SERVICES_MAX: 16;
/** The features a worker must list to be sent a Get ready run: version 1 always; version 2 too for a Continue, a note, or a repository that starts from a saved record or an earlier draft. A plain first run from the scan keeps v1, so a worker started before the release still runs it. */
export declare const environmentRunFeatures: (run: {
    continueOf?: string | undefined;
    note?: unknown;
    repos: ReadonlyArray<Readonly<Record<string, unknown> & {
        startedFrom: string;
    }>>;
}) => string[];
/**
 * A worker that lists this reads `setupAgent.carryOver` (what the project's last ended run found). The broker drops the field for a worker that does not list it (as for every optional payload field), so an old worker
 * is sent the run as it always was, and a new worker sent no field behaves as it always did.
 */
export declare const SETUP_CARRY_OVER_FEATURE: "task.setupAgent.carryOver.v1";
/** The most bytes the whole carry-over takes on the wire (its JSON). The journal summary is cut first; the proposal after it. */
export declare const SETUP_CARRY_OVER_MAX_BYTES: 16384;
/** The proposal's share of it, leaving the rest to the journal summary. */
export declare const SETUP_CARRY_OVER_PROPOSAL_MAX_BYTES: 10240;
/** Characters of one journal summary line, and hosts named. */
export declare const SETUP_CARRY_OVER_LINE_CHARS: 300;
export declare const SETUP_CARRY_OVER_HOSTS_MAX: 20;
/** The parts of the stored proposal left out, in the order they are left out, when it does not fit its share (`proposalCut` names what was left out). `all`: the whole proposal. */
export declare const SETUP_CARRY_OVER_CUTS: readonly ["devcontainer", "notes", "promptLocations", "browserEvidence", "intake", "sources", "knowledge", "specTarget", "foundNotUsed", "testEnvironment", "extraCitations", "all"];
export type SetupCarryOverCut = (typeof SETUP_CARRY_OVER_CUTS)[number];
/**
 * What the last ended run of THIS project found, for the next run to start from. It is DATA: the proposal and the journal lines hold text that came from the repository and from commands, and the worker shows it to the
 * model in a block that says so. `proposal` is the run's stored partial proposal as JSON text (parts left out are named in `proposalCut`). `journal.lines` is one line per command that worked or failed (newest kept:
 * `journal.total` commands ran, `journal.lines.length` are shown, the oldest left out first). The whole value is at most `SETUP_CARRY_OVER_MAX_BYTES`.
 */
export declare const SetupCarryOverSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    fromRun: z.ZodString;
    endedAs: z.ZodEnum<{
        infrastructure: "infrastructure";
        proposed: "proposed";
        attempts_used: "attempts_used";
        time_used: "time_used";
        budget_used: "budget_used";
        hosts_waiting: "hosts_waiting";
        stopped_by_person: "stopped_by_person";
        needs_code_change: "needs_code_change";
        changed_repository_files: "changed_repository_files";
    }>;
    proposal: z.ZodOptional<z.ZodString>;
    proposalCut: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        sources: "sources";
        devcontainer: "devcontainer";
        all: "all";
        knowledge: "knowledge";
        intake: "intake";
        testEnvironment: "testEnvironment";
        specTarget: "specTarget";
        browserEvidence: "browserEvidence";
        promptLocations: "promptLocations";
        foundNotUsed: "foundNotUsed";
        notes: "notes";
        extraCitations: "extraCitations";
    }>>>;
    journal: z.ZodObject<{
        total: z.ZodNumber;
        lines: z.ZodArray<z.ZodString>;
        hosts: z.ZodArray<z.ZodObject<{
            host: z.ZodString;
            state: z.ZodEnum<{
                refused: "refused";
                approved: "approved";
                open: "open";
                blocked: "blocked";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SetupCarryOver = z.infer<typeof SetupCarryOverSchema>;
/**
 * What the broker tells the worker about a setup run: the limits the run started with (the project's setting cut down to the company's lock, fixed at start). Nothing else: the repositories and the
 * commit each is read at come from the preparation manifest the broker wrote (the default branch's head as the broker resolved it), never from a field of this payload. The payload's `commits` are only a
 * cross-check the worker holds the manifest to (P1): they can never add or change what the run reads.
 */
export declare const SetupAgentWireSchema: z.ZodObject<{
    limits: z.ZodObject<{
        commands: z.ZodNumber;
        sameStepTries: z.ZodNumber;
        wallClockMin: z.ZodNumber;
        budgetCents: z.ZodNumber;
        hostAsks: z.ZodNumber;
    }, z.core.$strict>;
    commits: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repository: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>>;
    carryOver: z.ZodOptional<z.ZodObject<{
        version: z.ZodLiteral<1>;
        fromRun: z.ZodString;
        endedAs: z.ZodEnum<{
            infrastructure: "infrastructure";
            proposed: "proposed";
            attempts_used: "attempts_used";
            time_used: "time_used";
            budget_used: "budget_used";
            hosts_waiting: "hosts_waiting";
            stopped_by_person: "stopped_by_person";
            needs_code_change: "needs_code_change";
            changed_repository_files: "changed_repository_files";
        }>;
        proposal: z.ZodOptional<z.ZodString>;
        proposalCut: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            sources: "sources";
            devcontainer: "devcontainer";
            all: "all";
            knowledge: "knowledge";
            intake: "intake";
            testEnvironment: "testEnvironment";
            specTarget: "specTarget";
            browserEvidence: "browserEvidence";
            promptLocations: "promptLocations";
            foundNotUsed: "foundNotUsed";
            notes: "notes";
            extraCitations: "extraCitations";
        }>>>;
        journal: z.ZodObject<{
            total: z.ZodNumber;
            lines: z.ZodArray<z.ZodString>;
            hosts: z.ZodArray<z.ZodObject<{
                host: z.ZodString;
                state: z.ZodEnum<{
                    refused: "refused";
                    approved: "approved";
                    open: "open";
                    blocked: "blocked";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    environmentRun: z.ZodOptional<z.ZodObject<{
        reason: z.ZodEnum<{
            first: "first";
            again: "again";
        }>;
        ai: z.ZodOptional<z.ZodLiteral<"off">>;
        repos: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            startedFrom: z.ZodEnum<{
                record: "record";
                none: "none";
                draft: "draft";
                scan: "scan";
            }>;
        }, z.core.$strict>>;
        note: z.ZodOptional<z.ZodObject<{
            text: z.ZodString;
            sender: z.ZodString;
        }, z.core.$strict>>;
        testServices: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            dependencies: z.ZodArray<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetupAgentWire = z.infer<typeof SetupAgentWireSchema>;
export {};
