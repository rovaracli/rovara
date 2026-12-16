// ENV-UI PR1: the Environment of a repository, as Rovara Code's API 1.7 serves it (`environment.read`: GET /v1/dev/projects/{project}/environment, `environment.save`: PUT .../environment/{repo}).
// A HAND COPY of Code's `packages/code-api/src/environment.ts` (readers and the save request only), kept here because `@preplabsai/rovara-code` is not installable by Cloud yet (PUBLISH Part B, the exact pin, is
// not built). When it is, delete this file and import the same names from the package: the names below are Code's. Readers are tolerant (unknown members pass through, an unknown state or source reads as
// unknown, no cap on read); the save request is strict, as Code's is.
import { z } from "zod";

/** The most lines and checks one repository holds, and the longest line (a save above them is refused by Code; a stored record is read whatever its size). */
export const ENVIRONMENT_LIMITS = { install: 64, checks: 32, lineChars: 1024, labelChars: 80 } as const;
/** Where the Get ready session may say it looked for tests (Code's fixed words). */
export const ENVIRONMENT_TEST_PLACES = ["pytest_config", "tests_folder", "test_py_files", "conftest", "package_scripts", "js_test_files", "go_test_files", "java_src_test", "makefile", "ci_workflows", "readme"] as const;
export const ENVIRONMENT_CHECK_KINDS = ["test", "lint", "typecheck", "security", "migration", "build", "smoke", "other"] as const;
/** The states Code names for a repository. A word this list does not hold reads `unknown` (never a failed read, never `unreadable`). */
export const ENVIRONMENT_STATES = ["set_up", "not_set_up", "unreadable", "address_changed", "too_large"] as const;
export type EnvironmentState = (typeof ENVIRONMENT_STATES)[number] | "unknown";

const Source = z.object({ kind: z.string() }).passthrough().catch({ kind: "unknown" });
export const EnvironmentLineReaderSchema = z.object({ text: z.string(), source: Source.optional() }).passthrough();
export const EnvironmentCheckReaderSchema = z.object({
  id: z.string(), label: z.string(), text: z.string(),
  kind: z.enum(ENVIRONMENT_CHECK_KINDS).optional().catch(undefined),
  reportPath: z.string().optional().catch(undefined), coveragePath: z.string().optional().catch(undefined), sarifPath: z.string().optional().catch(undefined),
  selectArgs: z.array(z.string()).optional().catch(undefined),
  source: Source.optional(),
}).passthrough();
export const EnvironmentRevisionReaderSchema = z.object({
  repo: z.string(), revision: z.number().int().min(1), digest: z.string(),
  install: z.array(EnvironmentLineReaderSchema), checks: z.array(EnvironmentCheckReaderSchema),
  noAutomatedTests: z.object({ looked: z.array(z.string()) }).passthrough().optional().catch(undefined),
  savedAt: z.string().optional().catch(undefined), via: z.string().optional().catch(undefined),
}).passthrough();
/** What a repository waits for (Code API 1.14 (package-key-wiring) `pending`): a package token the company has not stored, with the person's saved skip. `words` are Code's ("Pending: package token (GitHub Packages)"). Absent on an older Code. */
export const PendingReaderSchema = z.object({
  kind: z.string().catch("package_token"), host: z.string().optional().catch(undefined), scopes: z.array(z.string()).catch([]),
  detail: z.enum(["missing", "refused", "unused"]).optional().catch(undefined), skipped: z.boolean().catch(false), words: z.string().catch(""),
}).passthrough();
export type PendingView = z.infer<typeof PendingReaderSchema>;
export const EnvironmentRepoReaderSchema = z.object({
  repo: z.string(),
  state: z.string().transform((word): EnvironmentState => (ENVIRONMENT_STATES as readonly string[]).includes(word) ? word as EnvironmentState : "unknown").catch("unknown"),
  words: z.string().optional().catch(undefined),
  current: EnvironmentRevisionReaderSchema.optional().catch(undefined),
  pending: z.array(PendingReaderSchema).optional().catch(undefined),
}).passthrough();
export const EnvironmentViewReaderSchema = z.object({ repos: z.array(EnvironmentRepoReaderSchema) }).passthrough();
export type EnvironmentView = z.infer<typeof EnvironmentViewReaderSchema>;
export type EnvironmentRepoView = EnvironmentView["repos"][number];
export type EnvironmentRevisionView = z.infer<typeof EnvironmentRevisionReaderSchema>;

export const EnvironmentSavedReaderSchema = z.object({ repo: z.string(), revision: z.number().int().min(1), digest: z.string() }).passthrough();
export type EnvironmentSaved = z.infer<typeof EnvironmentSavedReaderSchema>;

/** What the free scan of one repository says (Code API 1.7 `environment.scan`: GET /v1/dev/projects/{project}/environment/scan?repo=<name>, SCAN lane): the install lines and checks the repository's own files and CI support, each with where it came from.
 * `install` and `checks` read exactly as a saved revision's do. An unknown state reads `unavailable`. */
export const ScanSourceReaderSchema = z.object({ kind: z.string(), file: z.string().optional().catch(undefined), quote: z.string().optional().catch(undefined) }).passthrough().catch({ kind: "unknown" });
export const ScanRepoReaderSchema = z.object({
  repo: z.string(),
  state: z.enum(["read", "partial", "unavailable"]).catch("unavailable"),
  words: z.string().optional().catch(undefined),
  install: z.array(z.object({ text: z.string(), source: ScanSourceReaderSchema.optional() }).passthrough()).catch([]),
  checks: z.array(EnvironmentCheckReaderSchema.extend({ source: ScanSourceReaderSchema.optional() })).catch([]),
  notes: z.array(z.string()).catch([]),
}).passthrough();
export type ScanRepoView = z.infer<typeof ScanRepoReaderSchema>;

const NoHidden = /^[^\p{Cc}\p{Cf}]*$/u;
const OneLine = (max: number) => z.string().min(1).max(max).regex(NoHidden, "one plain line");
const RelativePath = z.string().min(1).max(256).regex(/^[A-Za-z0-9_@%+=:,./-]+$/u).refine((path) => !path.startsWith("/") && !path.split("/").includes(".."), "a relative path");
const SaveCheck = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_-]{0,63}$/u), label: OneLine(ENVIRONMENT_LIMITS.labelChars), text: OneLine(ENVIRONMENT_LIMITS.lineChars),
  kind: z.enum(ENVIRONMENT_CHECK_KINDS).optional(), reportPath: RelativePath.optional(), coveragePath: RelativePath.optional(), sarifPath: RelativePath.optional(),
  selectArgs: z.array(z.string().min(1).max(256)).max(8).optional(),
});
/** What a person saves for one repository. `expectedRevision` is the revision they opened (0 when none is saved yet); Code refuses a save over a different current revision. */
export const EnvironmentSaveRequestSchema = z.object({
  expectedRevision: z.number().int().min(0),
  install: z.array(z.object({ text: OneLine(ENVIRONMENT_LIMITS.lineChars) })).max(ENVIRONMENT_LIMITS.install),
  checks: z.array(SaveCheck).max(ENVIRONMENT_LIMITS.checks),
  noAutomatedTests: z.object({ looked: z.array(z.enum(ENVIRONMENT_TEST_PLACES)).max(ENVIRONMENT_TEST_PLACES.length) }).optional(),
}).strict();
export type EnvironmentSaveRequest = z.infer<typeof EnvironmentSaveRequestSchema>;

/** The save request that re-sends a saved revision with its install lines replaced: checks and the "looked" places are carried unchanged (Code's save has no "keep" form yet; a place a copy does not know is left out).
 * For a repository with no saved setup, `current` is the checks to save with it (`revision` absent: the save is made over revision 0). */
export function environmentSaveFrom(current: Pick<EnvironmentRevisionView, "checks"> & { revision?: number; noAutomatedTests?: EnvironmentRevisionView["noAutomatedTests"] } | undefined, install: readonly string[]): z.infer<typeof EnvironmentSaveRequestSchema> {
  const looked = (current?.noAutomatedTests?.looked ?? []).filter((place): place is (typeof ENVIRONMENT_TEST_PLACES)[number] => (ENVIRONMENT_TEST_PLACES as readonly string[]).includes(place));
  return {
    expectedRevision: current?.revision ?? 0,
    install: install.map((text) => ({ text })),
    checks: (current?.checks ?? []).map((check) => ({
      id: check.id, label: check.label, text: check.text,
      ...(check.kind === undefined ? {} : { kind: check.kind }), ...(check.reportPath === undefined ? {} : { reportPath: check.reportPath }), ...(check.coveragePath === undefined ? {} : { coveragePath: check.coveragePath }),
      ...(check.sarifPath === undefined ? {} : { sarifPath: check.sarifPath }), ...(check.selectArgs === undefined ? {} : { selectArgs: check.selectArgs }),
    })),
    ...(current?.noAutomatedTests === undefined ? {} : { noAutomatedTests: { looked } }),
  };
}

// ---- The Get ready run (ENV-UI PR2): Code API 1.10 `environment.session` rows, a HAND COPY of Code's `packages/code-api/src/environment-session.ts` readers (SESSION-1). Tolerant: unknown members pass through,
// an unknown enum word reads as a safe default. The run's drafts are proposals: nothing is saved until the person saves each with `PUT .../environment/{repo}`.
// PR2b (SESSION-2, Code API 1.11 as numbered today; the batch may renumber it): `summary`, `report`, `continue`, per-row `baseRevision` / `change` / `carriedFrom`, `cost.earlierAiCents`, and the start's `continueOf` / `note`.
// The page never tests a version number: it asks `serves2(view)`, which is true when Code's read carries the `continue` member (an older Code has none, so every new control stays hidden).
export const RUN_STATUSES = ["none", "running", "done", "stopped", "failed"] as const;
export const RUN_READINESS_KEYS = ["ready", "works_with_limits", "needs_you", "failed", "getting_ready", "not_started"] as const;
export type RunReadinessKey = (typeof RUN_READINESS_KEYS)[number];
/** The most the AI may spend in a run (one press of Get ready or Continue) and on each repository: Code's fixed numbers (`SESSION_BUDGET_CENTS`, not a setting), copied so the cost can be said before the press (a hand copy until Code's package is installable). */
export const RUN_BUDGET_CENTS = { run: 300, repo: 100 } as const;
export const RUN_CHANGES = ["new", "same_as_saved", "differs_from_saved"] as const;
/** What a person does next about a repository, as Code names it (the words are Code's; these are only the kinds). */
export const RUN_FIX_KINDS = ["ask", "update", "save", "code_change", "continue"] as const;
export const RUN_ASK_KINDS = ["token", "secret", "address", "version", "choice"] as const;
const RunSource = z.object({ kind: z.string(), file: z.string().optional().catch(undefined), quote: z.string().optional().catch(undefined) }).passthrough().catch({ kind: "unknown" });
const RunLine = z.object({ text: z.string().min(1), source: RunSource.optional() }).passthrough();
const RunCheck = EnvironmentCheckReaderSchema.extend({
  source: RunSource.optional(),
  result: z.object({ status: z.string(), seconds: z.number().optional().catch(undefined) }).passthrough().optional().catch(undefined),
});
export const RunRepoReaderSchema = z.object({
  repo: z.string(),
  startedFrom: z.string().optional().catch(undefined),
  readiness: z.object({ key: z.enum(RUN_READINESS_KEYS).catch("not_started"), words: z.string().catch(""), detail: z.string().catch("") }).passthrough(),
  outcome: z.string().optional().catch(undefined),
  reason: z.string().optional().catch(undefined),
  // A draft is read member by member: one malformed line or check is dropped and the draft is marked `damaged`, never emptied whole (a save would then wipe a saved list). A damaged draft is reviewed, not saved in one press.
  draft: z.object({
    install: z.array(z.unknown()),
    checks: z.array(z.unknown()),
    noAutomatedTests: z.object({ looked: z.array(z.string()) }).passthrough().optional().catch(undefined),
  }).passthrough().transform(draft => {
    const install = draft.install.flatMap(one => { const line = RunLine.safeParse(one); return line.success ? [line.data] : []; });
    const checks = draft.checks.flatMap(one => { const check = RunCheck.safeParse(one); return check.success ? [check.data] : []; });
    return { ...draft, install, checks, damaged: install.length !== draft.install.length || checks.length !== draft.checks.length };
  }).optional().catch(undefined),
  verified: z.boolean().optional().catch(undefined),
  /** The saved revision this row was made against (absent when nothing was saved: 0). A Save of the row is over this revision, never the one on screen. */
  baseRevision: z.number().int().min(0).optional().catch(undefined),
  /** How the row's lines compare with what is saved. Words read `undefined` when Code sent a new one. */
  change: z.enum(RUN_CHANGES).optional().catch(undefined),
  /** The earlier run this row was kept from (Continue): the repository was not run again. */
  carriedFrom: z.string().optional().catch(undefined),
  asks: z.array(z.object({ kind: z.enum(RUN_ASK_KINDS).catch("choice"), name: z.string().optional().catch(undefined), host: z.string().optional().catch(undefined), why: z.string().optional().catch(undefined), /** A package-token ask (PACKAGE-KEY-WIRING): the registry's scopes, and whether the token is missing or the registry refused it. Absent on any other ask or on an older Code. */ scopes: z.array(z.string()).optional().catch(undefined), detail: z.enum(["missing", "refused", "unused"]).optional().catch(undefined) }).passthrough()).catch([]),
  /** What the repository waits for, with the person's saved skip (Code API 1.14 (package-key-wiring)). Absent on an older Code. */
  pending: z.array(PendingReaderSchema).catch([]),
  notes: z.array(z.string()).catch([]),
  aiCents: z.number().catch(0),
}).passthrough();
export type RunRepoView = z.infer<typeof RunRepoReaderSchema>;
const RunSummary = z.object({
  ready: z.number().catch(0), worksWithLimits: z.number().catch(0), needsYou: z.number().catch(0), failed: z.number().catch(0), notStarted: z.number().catch(0), gettingReady: z.number().catch(0), total: z.number().catch(0), headline: z.string().catch(""),
}).passthrough();
/** The end of a run in Code's fixed words: the headline, what each repository proved, and what a person does next. Cloud draws it and words none of it. */
export const RunReportReaderSchema = z.object({
  headline: z.string().catch(""),
  validation: z.array(z.object({
    repo: z.string(),
    install: z.enum(["passed", "failed", "not_checked", "not_run"]).catch("not_run"),
    checks: z.object({ passed: z.number().catch(0), failed: z.number().catch(0), slow: z.number().catch(0), notRun: z.number().catch(0), total: z.number().catch(0) }).passthrough().catch({ passed: 0, failed: 0, slow: 0, notRun: 0, total: 0 }),
    cleanCopy: z.enum(["checked", "not_checked"]).catch("not_checked"),
    sources: z.string().catch(""),
  }).passthrough()).catch([]),
  actionRequired: z.array(z.object({ repo: z.string(), fix: z.enum(RUN_FIX_KINDS).catch("continue"), words: z.string().catch("") }).passthrough()).catch([]),
}).passthrough();
export type RunReport = z.infer<typeof RunReportReaderSchema>;
/**
 * L3 (Code #2233, Code API 1.49, owner decision 8): a Get ready run that waits in the person's line for an open-workspace place, as a queued task does. The run reads `running` with this set; the page then shows Code's `words`
 * ("Queued (1st in line). ...") in place of its progress and to-dos, and may list the tasks that hold the person's places. Read tolerantly: a member that does not read is absent (the run then shows as running).
 */
export const RunQueuedReaderSchema = z.object({
  position: z.number().int().min(1), words: z.string().min(1).max(600), reason: z.string().max(40).optional().catch(undefined),
  holders: z.array(z.object({ taskId: z.string().min(1).max(100), sessionId: z.string().max(100).optional().catch(undefined), title: z.string().max(300), needsPerson: z.boolean().catch(false) }).passthrough()).max(50).catch([]),
}).passthrough();
export type RunQueued = z.infer<typeof RunQueuedReaderSchema>;
/**
 * Batch C, C5: a project whose Get ready start is still to be made (`waiting`: a create left it for the one-minute pass) or was dropped (`not_started`). Code puts it on the run read (`GET .../environment/session`) of a project that
 * has NO run, never beside one. `reason` is Code's typed word for why a start was dropped (`NOT_STARTED_REASONS` is the list this build knows; a newer Code's other word is kept as sent and worded generally), `words` is Code's fixed
 * person-facing sentence for it, and `since` the time Code first knew (an ISO time). Optional and never trusted: a Code without it sends nothing, and a state this build does not know reads as "unknown" and says no line at all.
 */
export const GET_READY_PENDING_STATES = ["waiting", "not_started"] as const;
export type GetReadyPendingState = (typeof GET_READY_PENDING_STATES)[number] | "unknown";
export const NOT_STARTED_REASONS = ["no_access", "project_gone", "not_a_member", "revoked", "refused", "gave_up", "expired", "not_recorded"] as const;
export const GetReadyPendingReaderSchema = z.object({
  // A state a newer Code adds reads as "unknown" (a reader of this field says nothing for it), never a failed read.
  state: z.string().transform((word): GetReadyPendingState => (GET_READY_PENDING_STATES as readonly string[]).includes(word) ? word as GetReadyPendingState : "unknown"),
  reason: z.string().max(64).optional().catch(undefined),
  words: z.string().max(500).optional().catch(undefined),
  since: z.union([z.string().max(64), z.number().finite()]).optional().catch(undefined),
}).passthrough();
export type GetReadyPending = z.infer<typeof GetReadyPendingReaderSchema>;
export const RunViewReaderSchema = z.object({
  status: z.enum(RUN_STATUSES).catch("failed"),
  sessionId: z.string().optional().catch(undefined),
  /** L3: set while the run waits in line (see RunQueuedReaderSchema). */
  queued: RunQueuedReaderSchema.optional().catch(undefined),
  taskId: z.string().optional().catch(undefined),
  startedAt: z.string().optional().catch(undefined),
  stop: z.string().optional().catch(undefined),
  failure: z.string().optional().catch(undefined),
  todos: z.array(z.object({ id: z.string(), label: z.string(), state: z.enum(["todo", "doing", "done", "skipped"]).catch("todo") }).passthrough()).catch([]),
  repos: z.array(RunRepoReaderSchema).catch([]),
  /** How the run was started: the first press, or again (a person's press after a run). Read as a word only. */
  reason: z.string().optional().catch(undefined),
  /** Counts by readiness and the one headline sentence (Code's words). Absent from an older Code. */
  summary: RunSummary.optional().catch(undefined),
  /** The end of the run, once it is not going. Absent from an older Code and while the run goes. */
  report: RunReportReaderSchema.optional().catch(undefined),
  /** Press Continue to run the repositories that are not finished. `repos` is AT LEAST what a Continue runs (a ready repository whose code, saved setup or machine image changed runs too): the start's answer is the truth.
   * ABSENT from a Code that does not serve Continue: that absence, not a version number, is what hides the new controls. A member that does not read counts as absent. */
  continue: z.object({ available: z.boolean().catch(false), repos: z.array(z.string()).catch([]) }).passthrough().optional().catch(undefined),
  cost: z.object({ aiCents: z.number().catch(0), earlierAiCents: z.number().optional().catch(undefined) }).passthrough().catch({ aiCents: 0 }),
  /** Batch C, C5: the project has no run and its Get ready start is waiting or was dropped (see GetReadyPendingReaderSchema). Never present beside a run. */
  getReady: GetReadyPendingReaderSchema.optional().catch(undefined),
}).passthrough();
export type RunView = z.infer<typeof RunViewReaderSchema>;
/** Whether this Code serves the SESSION-2 run (Continue, the report, messages): its read carries the `continue` member. Never a version number. */
export const serves2 = (view: Pick<RunView, "continue"> | undefined): boolean => view?.continue !== undefined;
/** Code's session id (`ses_` and 20 characters): the only form a message to the run is sent to. The one copy for Cloud's route, its `codeSessionOf` and the page. */
export const CODE_SESSION_ID = /^ses_[0-9a-z]{20}$/u;
/** Whether a message can be sent to this run now: Code serves it, the run is going, and Code's read names a usable session. The page hides the box by this; the route checks the same. */
export const mayMessage = (view: Pick<RunView, "continue" | "status" | "sessionId">): boolean => serves2(view) && view.status === "running" && view.sessionId !== undefined && CODE_SESSION_ID.test(view.sessionId);
export const RunStartedReaderSchema = z.object({
  sessionId: z.string(), taskId: z.string(),
  repos: z.array(z.object({ repo: z.string() }).passthrough()).optional().catch(undefined),
  /** The repositories kept from the earlier run (a Continue): they are not run again. */
  carried: z.array(z.object({ repo: z.string() }).passthrough()).optional().catch(undefined),
  /** L3: set when the press queued the run instead of starting it (a press at the open-workspace limit waits in line; it is no longer refused). */
  queued: RunQueuedReaderSchema.optional().catch(undefined),
}).passthrough();
/** `continueOf`: the project's last run, which this press continues; `note`: what the person typed with the press (1 to 500 characters, never text a program made). An older Code refuses both. */
export const RUN_NOTE_MAX = 500;
export const RunStartBodySchema = z.object({
  requestId: z.string().uuid(), repos: z.array(z.string()).min(1).optional(),
  continueOf: z.string().regex(/^[A-Za-z0-9_-]{1,100}$/u).optional(), note: z.string().min(1).max(RUN_NOTE_MAX).optional(),
  /** With `continueOf` and `repos` (Try again for one repository): run ONLY those; every other repository is kept as it stands. Code API 1.14 (package-key-wiring); an older Code refuses it. */
  only: z.literal(true).optional(),
}).strict();
/** Skip for now: the person's choice to go on without a package token for one repository (`skipped: true`), or to take it back. Code keeps it. */
export const RunSkipBodySchema = z.object({ repo: z.string().regex(/^[a-z][a-z0-9-]{0,62}$/u), skipped: z.boolean() }).strict();
export const RunSkippedReaderSchema = z.object({ repo: z.string(), skipped: z.boolean() }).passthrough();
/** A message to a run that is going (Code's own messages route; Cloud sends it to the run's session, read from Code, never one the browser names). */
export const RUN_MESSAGE_MAX = 2000;
export const RunMessageBodySchema = z.object({ requestId: z.string().uuid(), text: z.string().min(1).max(RUN_MESSAGE_MAX) }).strict();
/** What Code answered to a message, rebuilt from the members the page draws: where it stands and Code's words for why. */
export const RunMessageAnswerSchema = z.object({
  state: z.enum(["queued", "delivered", "not_delivered"]).catch("queued"),
  reason: z.string().optional().catch(undefined),
});
export type RunMessageAnswer = z.infer<typeof RunMessageAnswerSchema>;
export const RunStopBodySchema = z.object({ requestId: z.string().uuid() }).strict();
export const RunJournalReaderSchema = z.object({
  entries: z.array(z.object({ n: z.number(), command: z.string(), exitCode: z.number().nullable().optional().catch(undefined), tail: z.string().optional().catch(undefined), timedOut: z.boolean().optional().catch(undefined), startedAt: z.string().optional().catch(undefined), blockedHosts: z.array(z.string()).optional().catch(undefined) }).passthrough()).catch([]),
  hosts: z.array(z.object({ host: z.string(), state: z.string() }).passthrough()).catch([]),
}).passthrough();
export type RunJournal = z.infer<typeof RunJournalReaderSchema>;

/** The save request for a run's draft of one repository: the draft's lines and checks (their source and result are dropped: Code sets sources itself), over the revision the person has now. */
export function environmentSaveFromDraft(expectedRevision: number, draft: NonNullable<RunRepoView["draft"]>): EnvironmentSaveRequest {
  return environmentSaveFrom({ revision: expectedRevision, checks: draft.checks, ...(draft.noAutomatedTests === undefined ? {} : { noAutomatedTests: draft.noAutomatedTests }) }, draft.install.map((line) => line.text));
}

/**
 * GET READY LOCAL AWS (12-13): whether Rovara local AWS (the AWS emulator that runs a repository's tests without an AWS account, in Get ready and in a task's checks) can be started on this install, and for which of the project's
 * AWS services. Code's `localAws` member of its test-environment answer (`GET /v1/app/projects/{p}/test-environment`, Code `LocalAwsView`); `words` is Code's one line. Tolerant: an unknown state reads `not_available`, a missing member reads
 * as none (an older Code), and unknown members pass through.
 */
export const LocalAwsReaderSchema = z.object({
  state: z.enum(["available", "not_available"]).catch("not_available"),
  engine: z.string().optional().catch(undefined),
  services: z.array(z.string()).catch([]),
  notServed: z.array(z.string()).catch([]),
  words: z.string().catch(""),
}).passthrough();
export type LocalAwsView = z.infer<typeof LocalAwsReaderSchema>;
/** The part of Code's test-environment answer the Setup tab draws (`localAws`); everything else in the answer is left where it is. */
export const LocalAwsAnswerReaderSchema = z.object({ localAws: LocalAwsReaderSchema.optional().catch(undefined) }).passthrough();
export type LocalAwsAnswer = z.infer<typeof LocalAwsAnswerReaderSchema>;
