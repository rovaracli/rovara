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
export const EnvironmentRepoReaderSchema = z.object({
  repo: z.string(),
  state: z.string().transform((word): EnvironmentState => (ENVIRONMENT_STATES as readonly string[]).includes(word) ? word as EnvironmentState : "unknown").catch("unknown"),
  words: z.string().optional().catch(undefined),
  current: EnvironmentRevisionReaderSchema.optional().catch(undefined),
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
export const RUN_STATUSES = ["none", "running", "done", "stopped", "failed"] as const;
export const RUN_READINESS_KEYS = ["ready", "works_with_limits", "needs_you", "failed", "getting_ready", "not_started"] as const;
export type RunReadinessKey = (typeof RUN_READINESS_KEYS)[number];
/** The most the AI may spend in a run and on each repository: Code's fixed numbers (`SESSION_BUDGET_CENTS`, not a setting), copied so the cost can be said before Get ready is pressed. */
export const RUN_BUDGET_CENTS = { run: 300, repo: 100 } as const;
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
  asks: z.array(z.object({ kind: z.enum(RUN_ASK_KINDS).catch("choice"), name: z.string().optional().catch(undefined), host: z.string().optional().catch(undefined), why: z.string().optional().catch(undefined) }).passthrough()).catch([]),
  notes: z.array(z.string()).catch([]),
  aiCents: z.number().catch(0),
}).passthrough();
export type RunRepoView = z.infer<typeof RunRepoReaderSchema>;
export const RunViewReaderSchema = z.object({
  status: z.enum(RUN_STATUSES).catch("failed"),
  sessionId: z.string().optional().catch(undefined),
  taskId: z.string().optional().catch(undefined),
  startedAt: z.string().optional().catch(undefined),
  stop: z.string().optional().catch(undefined),
  failure: z.string().optional().catch(undefined),
  todos: z.array(z.object({ id: z.string(), label: z.string(), state: z.enum(["todo", "doing", "done", "skipped"]).catch("todo") }).passthrough()).catch([]),
  repos: z.array(RunRepoReaderSchema).catch([]),
  cost: z.object({ aiCents: z.number().catch(0) }).passthrough().catch({ aiCents: 0 }),
}).passthrough();
export type RunView = z.infer<typeof RunViewReaderSchema>;
export const RunStartedReaderSchema = z.object({ sessionId: z.string(), taskId: z.string() }).passthrough();
export const RunStartBodySchema = z.object({ requestId: z.string().uuid(), repos: z.array(z.string()).min(1).optional() }).strict();
export const RunStopBodySchema = z.object({ requestId: z.string().uuid() }).strict();
export const RunJournalReaderSchema = z.object({
  entries: z.array(z.object({ n: z.number(), command: z.string(), exitCode: z.number().nullable().optional().catch(undefined), tail: z.string().optional().catch(undefined), timedOut: z.boolean().optional().catch(undefined) }).passthrough()).catch([]),
  hosts: z.array(z.object({ host: z.string(), state: z.string() }).passthrough()).catch([]),
}).passthrough();
export type RunJournal = z.infer<typeof RunJournalReaderSchema>;

/** The save request for a run's draft of one repository: the draft's lines and checks (their source and result are dropped: Code sets sources itself), over the revision the person has now. */
export function environmentSaveFromDraft(expectedRevision: number, draft: NonNullable<RunRepoView["draft"]>): EnvironmentSaveRequest {
  return environmentSaveFrom({ revision: expectedRevision, checks: draft.checks, ...(draft.noAutomatedTests === undefined ? {} : { noAutomatedTests: draft.noAutomatedTests }) }, draft.install.map((line) => line.text));
}
