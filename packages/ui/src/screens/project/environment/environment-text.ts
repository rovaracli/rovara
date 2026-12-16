// The words the Environment tab says itself. Everything about a repository that Code says (its `words`) is shown as Code wrote it; these are only the labels, the headline and the buttons.
import { spentWords, type EnvironmentState, type GetReadyPending, type NOT_STARTED_REASONS, type RunView } from "@agentx/contracts/web";
import { viewerTime } from "../../../design/viewer-time.js";

export type Tone = "good" | "neutral" | "warn" | "bad";
export const STATE_LABEL: Readonly<Record<EnvironmentState, { label: string; tone: Tone }>> = {
 set_up: { label: "Saved", tone: "good" },
 not_set_up: { label: "Not saved", tone: "neutral" },
 unreadable: { label: "Can't read", tone: "bad" },
 address_changed: { label: "Other address", tone: "warn" },
 too_large: { label: "Too large", tone: "warn" },
 unknown: { label: "Unknown", tone: "neutral" },
};
const plural = (n: number, one: string, many: string) => `${String(n)} ${n === 1 ? one : many}`;
/** The one sentence at the top, from the repositories' states only: it says "saved", never "ready" (Code serves no readiness yet). */
export function headline(saved: number, total: number): string {
 if (total === 0) return "This project has no repositories.";
 if (saved === 0) return "No setup is saved yet.";
 if (saved === total) return total === 1 ? "This repository has a saved setup." : `All ${String(total)} repositories have a saved setup.`;
 return `${String(saved)} of ${String(total)} repositories have a saved setup.`;
}
const ASK_WORDS: Readonly<Record<string, string>> = { token: "a package token", secret: "a secret", address: "an address decision", version: "a tool version", choice: "a choice" };
const joinWords = (parts: readonly string[]) => parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]!}`;
/** What a repository that needs a person waits for, in a few words ("a package token"), or undefined when it waits for nothing. */
export const waitingFor = (repo: RunView["repos"][number]): string | undefined => repo.readiness.key === "needs_you" && repo.asks.length > 0 ? joinWords([...new Set(repo.asks.map(ask => ASK_WORDS[ask.kind] ?? ASK_WORDS["choice"]!))]) : undefined;
/** The one status line for a setup that stopped on a project secret: what to add, then the one step after it. */
export const secretHeadline = (names: readonly string[], canEdit: boolean): string => canEdit ? `Add the ${names.length === 1 ? "secret" : "secrets"} ${joinWords(names)}, then Get ready again.` : `A project administrator needs to add the ${names.length === 1 ? "secret" : "secrets"} ${joinWords(names)}, then run Get ready again.`;
/** The one headline of the tab once a Get ready run has been read: it says what the RESULT is (ready, needs you, failed), never how many steps were tried, so it cannot disagree with the report below it. */
export function resultHeadline(view: Pick<RunView, "status" | "repos"> & Partial<Pick<RunView, "report">>, saved: number, total: number, needsOutput?: { secrets: readonly string[]; service: boolean }, canEdit = true): string | undefined {
 if (view.status === "none") return undefined;
 if (view.status === "running") return "Rovara is getting this project ready.";
 if (view.status === "stopped") return "The run was stopped before it finished.";
 if (view.repos.length === 0) return view.status === "done" ? headline(saved, total) : "The run could not finish.";
 const keys = view.repos.map(repo => repo.readiness.key), failed = keys.filter(key => key === "failed").length, needs = keys.filter(key => key === "needs_you").length;
 // What the setup's own output names wins over the generic words: a missing secret or a service the project needs is the one thing to do next.
 if (needsOutput !== undefined && needsOutput.secrets.length > 0) return secretHeadline(needsOutput.secrets, canEdit);
 if (needsOutput?.service === true) return RUN.serviceNeeded;
 if (view.status === "failed" && failed === 0 && needs === 0) return "The run could not finish.";
 if (needs > 0) {
  const kinds = [...new Set(view.repos.flatMap(repo => repo.readiness.key === "needs_you" ? repo.asks.map(ask => ASK_WORDS[ask.kind] ?? ASK_WORDS["choice"]!) : []))];
  return `Needs you: ${kinds.length === 0 ? plural(needs, "repository waits", "repositories wait") + " for a person" : joinWords(kinds)}.`;
 }
 if (failed > 0) return `Failed: ${failed === view.repos.length && failed === 1 ? "the repository" : `${String(failed)} of ${String(view.repos.length)} repositories`} could not be set up.`;
 if (keys.some(key => key === "getting_ready" || key === "not_started")) return "Not finished: some repositories have not been run yet.";
 // Install passed but a saved check did not: not "Ready", whatever the readiness words say.
 const checkFailed = view.report?.validation.filter(row => row.checks.failed > 0).map(row => row.repo) ?? [];
 if (checkFailed.length > 0) return `Install passed, but a check failed in ${joinWords(checkFailed)}.`;
 const limited = keys.some(key => key === "works_with_limits");
 return `${limited ? "Ready, with limits" : "Ready"}${saved >= total && total > 0 ? ". The setup is saved." : ". Save the setup below to keep it."}`;
}
/** Code's sentences end with "Contact us if this looks wrong." for a self-serve person, who cannot contact anyone from this page: Cloud drops that sentence and says the fix itself. */
export const withoutContactUs = (text: string): string => text.replace(/\s*Contact us if this looks wrong\.?/giu, "").trim();
/** Start and re-run are one action with one label, "Get ready" (the state decides whether it is the main button). Code's sentences still say "Update with Rovara" for the second press: the page says the one label. */
export const oneStartLabel = (text: string): string => text.replace(/Update with Rovara/gu, RUN.start);
/** Code's words as the page shows them: no "contact us" sentence, and the one start label. */
export const codeWords = (text: string): string => oneStartLabel(withoutContactUs(text));
/** A to-do Code marks done for a step that never really ran (the install lines or the clean copy of a repository that waited for a person) reads "skipped", so the list agrees with the report. */
export function todoState(todo: RunView["todos"][number], view: Pick<RunView, "status" | "repos" | "report">): string {
 if (todo.state !== "done") return todo.state;
 const [kind, ...rest] = todo.id.split(":"), repo = rest.join(":"), row = view.report?.validation.find(one => one.repo === repo), ready = view.repos.find(one => one.repo === repo)?.readiness.key;
 if (kind === "install") return row !== undefined ? (row.install === "not_checked" || row.install === "not_run" ? "skipped" : "done") : ready === "needs_you" || ready === "failed" ? "skipped" : "done";
 if (kind === "verify") return row !== undefined ? (row.cleanCopy === "not_checked" ? "skipped" : "done") : ready === "needs_you" || ready === "failed" ? "skipped" : "done";
 return "done";
}
/** Where a suggested line came from, by the kind Code names (scan, ci, agent, person, learned): a repository file, the CI setup, added by Rovara while it got ready, typed by a person, or learned from earlier tasks. A kind not named here says so, never "found in the repository". */
export function sourceWords(source: { kind: string; file?: string | undefined } | undefined): string {
 const file = source?.file;
 switch (source?.kind) {
  case "ci": return file === undefined ? "from the CI setup" : `from the CI file ${file}`;
  case "agent": return "added by Rovara while getting ready";
  case "person": return "typed by a person";
  case "learned": return "learned from an earlier task";
  case "scan": return file === undefined ? "found in the repository" : `found in ${file}`;
  default: return file === undefined ? "source not recorded" : `found in ${file}`;
 }
}
const SAVED_VIA: Readonly<Record<string, string>> = { person: "by a person", session: "by Rovara while getting ready", auto_save: "by Rovara on its own after a task", cli: "from the command line" };
/** When and how a repository's setup was saved, from the saved revision (`via` is Code's word: person, session, auto_save, cli). Undefined when the revision says neither. */
export function savedByWords(current: { savedAt?: string | undefined; via?: string | undefined } | undefined): string | undefined {
 const when = current?.savedAt === undefined || !Number.isFinite(Date.parse(current.savedAt)) ? undefined : viewerTime(current.savedAt, { month: "short", day: "numeric", year: "numeric" }), who = current?.via === undefined ? undefined : SAVED_VIA[current.via];
 return when === undefined && who === undefined ? undefined : "saved" + (who === undefined ? "" : " " + who) + (when === undefined ? "" : " on " + when);
}
/** What the person's latest task found when it set the project up, said beside what Get ready proved: the two are different runs and can differ. */
export const LATEST_SETUP = {
 ok: (title: string) => `Your latest task, "${title}", set the project up without a failed step.`,
 failed: (title: string, failure: { stage: string; step: number; command?: string | undefined }) =>
  `Your latest task, "${title}", could not finish setting up: ${failure.stage === "readiness" ? "project test command" : "setup step"} ${String(failure.step)}${failure.command === undefined ? "" : ` (${failure.command})`} failed. The status above comes from Get ready's own run, so the two can differ.`,
 open: "Open that task",
 /** Get ready passed, but on lines nobody has saved: new tasks still use the saved lines, so the old failure is not called stale until they are saved. */
 draftPassed: "Get ready passed with your unsaved changes. Save them so tasks use them.",
 draftPassedMember: "Get ready passed with unsaved changes. A project admin can save them so tasks use them.",
 review: "Review and save",
} as const;
/**
 * Whether the Get ready run supersedes a task's failed setup: the run began AFTER that task did, finished, and every repository it read is ready (or ready with limits). A task's failure older than a clean Get ready is stale,
 * so the tab drops its banner instead of saying "Ready" beside "could not finish setting up" (beta 1213 round 2, X9). A run still going, stopped or failed, or one with no start time, never clears it.
 * This says the run is newer and clean, not which lines it passed on: the tab then asks `unsavedDrafts` (GetReady.tsx) whether those lines are saved, and says so instead of hiding the banner when they are not.
 */
export function getReadyClearsLatestSetup(view: Pick<RunView, "status" | "repos" | "startedAt"> | undefined, taskAt: string): boolean {
  if (view === undefined || view.status !== "done" || view.startedAt === undefined || view.repos.length === 0) return false;
  const started = Date.parse(view.startedAt), task = Date.parse(taskAt);
  return Number.isFinite(started) && Number.isFinite(task) && started > task && view.repos.every(repo => repo.readiness.key === "ready" || repo.readiness.key === "works_with_limits");
}
/** GET READY LOCAL AWS: the Setup tab's line about Rovara local AWS. Code's own sentence (`words`) is the one line; these name its parts. */
export const LOCAL_AWS = {
 label: "Local AWS",
 state: { available: "Available", not_available: "Not available" },
 engine: (engine: string) => `AWS Emulator ${engine}`,
 services: (names: readonly string[]) => `For this project: ${names.join(", ")}`,
} as const;

export const WORDS = {
 title: "Environment",
 sub: "Tasks install a repository's saved install lines before they start.",
 loading: "Reading the environment",
 readFailed: "Couldn't read the environment. Try again.", retry: "Try again",
 reconnecting: (time: string) => `Updated ${time}, reconnecting`,
 startTask: "Start a task",
 repo: "Repository", status: "Saved setup", detail: "Detail", action: "Install script",
 notSetUp: (canEdit: boolean) => canEdit ? "No saved setup yet. Use Add install script to save one." : "No saved setup yet. A project admin can add one.",
 notSavedYet: "No saved setup yet.",
 view: "View install script", edit: "Edit install script", add: "Add install script",
 detailSaved: (revision: number, lines: number, checks: number) => `Revision ${String(revision)}. ${plural(lines, "install line", "install lines")} and ${plural(checks, "check", "checks")} saved with this script.${checks === 0 ? " The checks tasks run are listed in How we work." : ""}`,
 drawerTitle: (repo: string) => `Install script: ${repo}`,
 label: "One command per line, run in this order", noLines: "No install lines are saved.",
 memberNote: "A project admin can change this.",
 save: "Save", saving: "Saving", cancel: "Close", reload: "Reload",
 saved: (repo: string, revision: number) => `Saved the install script for ${repo} as revision ${String(revision)}.`,
 reloaded: (revision: number) => `Reloaded. The saved setup is now revision ${String(revision)}; your lines are unchanged. Read the newer lines below before you save.`,
 newerTitle: (revision: number) => `Saved now (revision ${String(revision)}), by someone else:`, useThese: "Use these lines", newerNone: "No install lines.",
 checksTitle: "Checks saved with this script (kept as they are)", noChecks: "No checks will be saved; tasks run no checks for this repository.", actionFailed: "Couldn't reach Rovara. Try again.",
 notConfirmed: "Not confirmed", notConfirmedBody: "Rovara didn't hear back, so this may or may not have been saved. Check before you try again.", check: "Check",
 checkSaved: "It was saved.", checkNotSaved: "It was not saved. Your lines are still here.",
 suggest: "Suggest from repo", suggestFailed: "Couldn't read the repository. Try again.", suggestPartial: "Only part of the repository could be read.", suggestUnavailable: "Rovara couldn't read this repository.",
 found: "What Rovara proposes, and where each line came from. Edit the lines above, then save.", foundNothing: "Nothing to install was found in this repository's files.", checkWord: "Check", failedInRun: "Failed in this run",
} as const;

/** The Get ready run: Cloud's labels. What Code says about a repository's readiness (its words and detail) is shown as Code wrote it; these are the run's own parts. */
export const RUN_TONE: Readonly<Record<string, Tone>> = { ready: "good", works_with_limits: "warn", needs_you: "warn", failed: "bad", getting_ready: "neutral", not_started: "neutral" };
export const RUN = {
 addPackageToken: "Add a package token", addOrReplaceToken: "Add or replace the package token", addToken: "Add the package token", tokenCardTitle: "Private packages", hideTokenCard: "Hide the token form", askAdminForToken: "Ask a company admin to add a package token (Admin, Connections, Private packages).", skipToken: "Skip for now", tryAgain: "Try again", tryingAgain: "Trying again", skipFailed: "Rovara could not keep that choice. Try again.", tokenSavedTryAgain: "Token saved.", otherRegistryToken: "Rovara can't store tokens for this registry yet. Skip it for now: tasks still read and edit this repository.",
 skippedToken: "Not tested (no package token). Setup is finished for the rest, and tasks can start: they read and edit this repository but never test it.",
 start: "Get ready", starting: "Starting", stop: "Stop", stopping: "Stopping", holderNeedsYou: "(needs you)",
 serviceNeeded: "This project needs a database service. Rovara can't start services yet.",
 serviceDetail: "Checks that need it can't run. You can still start a task: it reads and edits this repository, but runs no checks against the database.",
 title: "Getting ready",
 status: { running: "Rovara is getting this project ready.", done: "The run finished.", stopped: "The run was stopped.", failed: "The run could not finish." } as Readonly<Record<string, string>>,
 todos: (done: number, total: number, skipped: number) => `${String(done)} of ${String(total)} steps done${skipped > 0 ? `, ${String(skipped)} skipped` : ""}`,
 ai: (cents: number) => `AI used so far: ${spentWords(cents * 10_000)}`,
 asks: { token: "A token for a private package registry is needed.", secret: "A secret the install needs.", address: "The install reaches an address that is not allowed yet.", version: "The install needs a tool version a person has to choose.", choice: "The install needs a choice only a person can make." } as Readonly<Record<string, string>>,
 review: "Review", save: "Save", saveNamed: (names: readonly string[]) => names.length === 1 ? `Save ${names[0]!}` : names.length === 2 ? `Save ${names[0]!} and ${names[1]!}` : `Save ${String(names.length)} setups`,
 saved: "Saved", waitingAdmin: "Waiting for a project admin to save.",
 draftEmpty: "Rovara proposes no install lines for this repository.",
 savedSome: (done: number, total: number, unsure: number) => `Saved ${String(done)} of ${String(total)}${unsure > 0 ? `; ${String(unsure)} not confirmed` : ""}.`, reload: "Reload",
 savedSince: "Saved since this run started. Review the draft against it before you save.", reviewedHere: "Saved. Edit it any time with Edit install script.", savedAsRevision: (revision: number) => `Saved as revision ${String(revision)}`, newer: "A newer setup is saved. Press Review to read it before you save.",
 damaged: "Part of this draft could not be read, so it is saved only through Review.", reading: "Reading.", journalFailed: "Couldn't read the commands. Try again.", stopFailed: "Couldn't stop. Try again.",
 checkResult: (status: string, seconds: number | undefined) => `${status === "passed" ? "passed" : status === "failed" ? "failed" : status === "slow" ? "slow" : status}${seconds === undefined ? "" : ` (took ${String(Math.round(seconds))} s)`}`,
 // Code serves no cap for a run (its limit is a fixed number inside Code, not a field), so no figure is said here: what a run used is shown on the run itself.
 costLine: () => "Free unless a step needs fixing.",
 terminal: "What each command printed, read only.", terminalNone: "No commands have run yet.", terminalNoneDone: "This run recorded no command output.", terminalOpen: "Show commands", terminalClose: "Hide commands",
 startFailed: "Couldn't start. Try again.",
 // PR2b (SESSION-2): Continue, the message box, the cost across presses, the chips and the end report. Code's headline, readiness words and "what to do next" sentences are shown as Code wrote them; these are the labels around them.
 continue: "Continue", continuing: "Continuing",
 // `continue.repos` is at least what a Continue runs (a repository whose code, saved setup or machine image changed runs too), so the words say "at least"; the start's own answer is the truth afterwards.
 continueLeft: (names: readonly string[]) => names.length === 0 ? "Continue runs the repositories that are not finished." : `Continue runs at least ${String(names.length)} ${names.length === 1 ? "repository" : "repositories"}: ${names.join(", ")}.`,
 continueKept: "Repositories that already worked are kept, at no cost, when their code, setup and machine are unchanged. Rovara says which after you press.",
 continued: (running: number, kept: number) => `Continuing: ${String(running)} to run, ${String(kept)} kept from the earlier run.`,
 noteLabel: "Note for Rovara (optional)", noteHelp: "Rovara reads it if it has to fix an install step. Up to 500 characters.",
 aiBoth: (now: number, before: number) => `AI used: ${spentWords(now * 10_000)} in this run, ${spentWords(before * 10_000)} before.`,
 kept: "Kept from the earlier run", stillWorks: "Still works, nothing to save", differs: "Different from the saved setup",
 tellTitle: "Tell Rovara", tellLabel: "Message for Rovara", tellSend: "Send", tellSending: "Sending",
 tellHelp: "Say what to try on a repository that fails, such as another package manager or a working folder. It can't change limits, open addresses or take secrets.",
 tellDelivered: "Delivered", tellNotDelivered: "Not delivered", tellQueued: "Sent, not confirmed yet", tellFailed: "Couldn't send. Try again.", tellStopFirst: "To change what Rovara does, press Stop, then Continue with a note.",
 tellUnknown: "Rovara didn't hear back, so it may have got your message. You can send it again: Rovara takes the same message only once.",
 reportTitle: "Report", reportNothing: "Nothing is left to do.", reportNext: "What to do next", reportInstall: "Install", reportChecks: "Checks", reportCopy: "Clean copy", reportSources: "Where the lines came from",
 install: { passed: "Install lines passed", failed: "Install lines failed", not_checked: "Skipped", not_run: "Skipped" } as Readonly<Record<string, string>>,
 cleanCopy: { checked: "Checked on a clean copy", not_checked: "Skipped" } as Readonly<Record<string, string>>,
 skippedWaiting: (what: string) => `Skipped, waiting for ${what}`,
 checks: (passed: number, total: number, failed: number, slow: number, notRun: number) => total === 0 ? "No checks" : passed === 0 && failed === 0 && slow === 0 && notRun === total ? `${plural(total, "check", "checks")} skipped` : `${String(passed)} of ${String(total)} ${total === 1 ? "check" : "checks"} passed${failed > 0 ? `, ${String(failed)} failed` : ""}${slow > 0 ? `, ${String(slow)} slow` : ""}${notRun > 0 ? `, ${String(notRun)} not run` : ""}`,
 fix: { ask: "Needs you", update: "Get ready", save: "Save", code_change: "Change the code", continue: "Continue" } as Readonly<Record<string, string>>,
} as const;

/** The addresses a Get ready run could not reach: Cloud's fixed words (the wildcard and international notes are Code's, PROJECT_ADDRESSES_WORDS; asks are always exact names, so only the international note applies here). */
export const HOST_ASK = {
 title: (open: number) => open === 0 ? "Addresses you decided" : open === 1 ? "A blocked address needs your decision" : `${String(open)} blocked addresses need your decision`,
 from: (path: string, line: number) => `Asked for in ${path}, line ${String(line)}.`,
 why: "Rovara did not connect to it, because it is not on this project's allowed list yet.",
 allowMeans: (host: string) => `Allow: this project's machines may reach ${host}. It applies to this project only, and to machines that start after you allow it.`,
 refuseMeans: "Don't allow: it stays blocked. Getting ready carries on without it and may stop again if it needs it.",
 international: "An international name: it may look like another name.",
 allow: "Allow", refuse: "Don't allow",
 waiting: "Waiting for a company owner or admin, or this project's administrator, to decide.",
 allowed: "Allowed.", refused: "Not allowed.", youAllowed: "You allowed it.", youRefused: "You did not allow it.",
 tryAgainHint: "Try again on the repository that asked for it to go on with it.", laterMachines: "Machines that start from now on may reach it.",
 moved: "Someone already decided this address. The list has been read again.",
 stale: "Couldn't read the list just now, so nothing was sent. Reconnecting.",
 noReply: "Rovara didn't hear back, so it doesn't know if your answer was saved.", check: "Check", checking: "Checking",
 checkFailed: "Couldn't check just now. Nothing more can be decided until this page reads again.",
 failed: "Couldn't send that. Check before deciding again.",
} as const;

/**
 * Batch C, C5: a project whose Get ready start is pending (Code's `getReady` on the run read of a project with no run). "Waiting" is a start still to be made (a create queued it); "not started" is one that was dropped.
 * For a dropped one Code's own sentence (`words`) is shown as sent; without it the line says it in the page's own words for Code's typed `reason`, and a reason this build does not know gets the general line.
 * The action either way is the Get ready button the tab already has (its own words, drawn beside the line).
 */
export const GET_READY_PENDING_WORDS = { waiting: "Get ready waiting\u2026", notStarted: "Get ready didn't start" } as const;
export const NOT_STARTED_REASON_WORDS: Readonly<Record<(typeof NOT_STARTED_REASONS)[number], string>> = {
 no_access: "the person who connected the project no longer manages it",
 project_gone: "the project is archived or no longer there",
 not_a_member: "the person who connected the project is no longer in the company",
 revoked: "the sign-in of the person who connected the project was revoked",
 refused: "Rovara could not start it",
 gave_up: "Rovara tried several times and could not start it",
 expired: "it waited a day for a free place",
 not_recorded: "Rovara could not record that the project needs it",
};
export function getReadyPendingLine(pending: Pick<GetReadyPending, "state" | "reason" | "words"> | undefined): string | undefined {
 if (pending === undefined || (pending.state !== "waiting" && pending.state !== "not_started")) return undefined;
 if (pending.state === "waiting") return GET_READY_PENDING_WORDS.waiting;
 const words = pending.words?.trim();
 if (words !== undefined && words !== "") return words;
 const reason = pending.reason !== undefined && Object.hasOwn(NOT_STARTED_REASON_WORDS, pending.reason) ? NOT_STARTED_REASON_WORDS[pending.reason as keyof typeof NOT_STARTED_REASON_WORDS] : undefined;
 return reason === undefined ? GET_READY_PENDING_WORDS.notStarted + "." : `${GET_READY_PENDING_WORDS.notStarted}: ${reason}.`;
}
