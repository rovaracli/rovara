// The words the Environment tab says itself. Everything about a repository that Code says (its `words`) is shown as Code wrote it; these are only the labels, the headline and the buttons.
import { limitWords, spentWords, type EnvironmentState } from "@agentx/contracts/web";
import { viewerTime } from "../../../design/viewer-time.js";

export type Tone = "good" | "neutral" | "warn" | "bad";
export const STATE_LABEL: Readonly<Record<EnvironmentState, { label: string; tone: Tone }>> = {
 set_up: { label: "Saved", tone: "good" },
 not_set_up: { label: "Not set up", tone: "neutral" },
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
} as const;
export const WORDS = {
 title: "Environment",
 sub: "Tasks install a repository's saved install lines before they start.",
 loading: "Reading the environment",
 readFailed: "Couldn't read the environment. Try again.", retry: "Try again",
 reconnecting: (time: string) => `Updated ${time}, reconnecting`,
 startTask: "Start a task",
 repo: "Repository", status: "Status", detail: "Detail", action: "Install script",
 notSetUp: (canEdit: boolean) => canEdit ? "No saved setup yet. Use Add install script to save one." : "No saved setup yet. A project admin can add one.",
 view: "View install script", edit: "Edit install script", add: "Add install script",
 detailSaved: (revision: number, lines: number, checks: number) => `Revision ${String(revision)}. ${plural(lines, "install line", "install lines")}, ${plural(checks, "check", "checks")}.`,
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
 found: "What Rovara proposes, and where each line came from. Edit the lines above, then save.", foundNothing: "Nothing to install was found in this repository's files.", checkWord: "Check",
} as const;

/** The Get ready run: Cloud's labels. What Code says about a repository's readiness (its words and detail) is shown as Code wrote it; these are the run's own parts. */
export const RUN_TONE: Readonly<Record<string, Tone>> = { ready: "good", works_with_limits: "warn", needs_you: "warn", failed: "bad", getting_ready: "neutral", not_started: "neutral" };
export const RUN = {
 addPackageToken: "Add a package token", askAdminForToken: "Ask a company admin to add a package token (Admin, Connections, Private packages).", skipToken: "Skip for now", tryAgain: "Try again", tryingAgain: "Trying again", skipFailed: "Rovara could not keep that choice. Try again.", tokenSavedTryAgain: "Token saved.", otherRegistryToken: "Rovara can't store tokens for this registry yet; contact us.",
 skippedToken: "Not tested (no package token). Setup is finished for the rest, and tasks can start: they read and edit this repository but never test it.",
 start: "Get ready", again: "Update with Rovara", starting: "Starting", stop: "Stop", stopping: "Stopping",
 title: "Getting ready",
 status: { running: "Rovara is getting this project ready.", done: "The run finished.", stopped: "The run was stopped.", failed: "The run could not finish." } as Readonly<Record<string, string>>,
 todos: (done: number, total: number) => `${String(done)} of ${String(total)} to-dos done`,
 ai: (cents: number) => `AI used so far: ${spentWords(cents * 10_000)}`,
 asks: { token: "A token for a private package registry is needed.", secret: "A secret the install needs.", address: "The install reaches an address that is not allowed yet.", version: "The install needs a tool version a person has to choose.", choice: "The install needs a choice only a person can make." } as Readonly<Record<string, string>>,
 review: "Review", save: "Save", saveNamed: (names: readonly string[]) => names.length === 1 ? `Save ${names[0]!}` : names.length === 2 ? `Save ${names[0]!} and ${names[1]!}` : `Save ${String(names.length)} setups`,
 saved: "Saved", waitingAdmin: "Waiting for a project admin to save.",
 draftEmpty: "Rovara proposes no install lines for this repository.",
 savedSome: (done: number, total: number, unsure: number) => `Saved ${String(done)} of ${String(total)}${unsure > 0 ? `; ${String(unsure)} not confirmed` : ""}.`, reload: "Reload",
 savedSince: "Saved since this run started. Review the draft against it before you save.", reviewedHere: "You reviewed this one. It is not saved again from here.", newer: "A newer setup is saved. Press Review to read it before you save.",
 damaged: "Part of this draft could not be read, so it is saved only through Review.", reading: "Reading.", journalFailed: "Couldn't read the commands. Try again.", stopFailed: "Couldn't stop. Try again.",
 checkResult: (status: string, seconds: number | undefined) => `${status === "passed" ? "passed" : status === "failed" ? "failed" : status === "slow" ? "slow" : status}${seconds === undefined ? "" : ` (took ${String(Math.round(seconds))} s)`}`,
 costBefore: (run: number, repo: number) => `Uses your AI budget only when an install step needs fixing: up to ${limitWords(run * 10_000)} for the run, ${limitWords(repo * 10_000)} per repository.`,
 terminal: "What each command printed, read only.", terminalNone: "No commands have run yet.", terminalNoneDone: "This run recorded no command output.", terminalOpen: "Show commands", terminalClose: "Hide commands",
 startFailed: "Couldn't start. Try again.",
 // PR2b (SESSION-2): Continue, the message box, the cost across presses, the chips and the end report. Code's headline, readiness words and "what to do next" sentences are shown as Code wrote them; these are the labels around them.
 continue: "Continue", continuing: "Continuing",
 // `continue.repos` is at least what a Continue runs (a repository whose code, saved setup or machine image changed runs too), so the words say "at least"; the start's own answer is the truth afterwards.
 continueLeft: (names: readonly string[]) => names.length === 0 ? "Continue runs the repositories that are not finished." : `Continue runs at least ${String(names.length)} ${names.length === 1 ? "repository" : "repositories"}: ${names.join(", ")}.`,
 continueKept: "Repositories that already worked are kept, at no cost, when their code, setup and machine are unchanged. Rovara says which after you press.",
 continueCost: (run: number, repo: number) => `Uses your AI budget only if an install step needs fixing: up to ${limitWords(run * 10_000)} for this Continue, at most ${limitWords(repo * 10_000)} of it on one repository.`,
 continued: (running: number, kept: number) => `Continuing: ${String(running)} to run, ${String(kept)} kept from the earlier run.`,
 noteLabel: "Note for Rovara (optional)", noteHelp: "Rovara reads it if it has to fix an install step. Up to 500 characters.",
 aiBoth: (now: number, before: number) => `AI used: ${spentWords(now * 10_000)} in this run, ${spentWords(before * 10_000)} before.`,
 kept: "Kept from the earlier run", stillWorks: "Still works, nothing to save", differs: "Different from the saved setup",
 tellTitle: "Tell Rovara", tellLabel: "Message for Rovara", tellSend: "Send", tellSending: "Sending",
 tellHelp: "Say what to try on a repository that fails, such as another package manager or a working folder. It can't change limits, open addresses or take secrets.",
 tellDelivered: "Delivered", tellNotDelivered: "Not delivered", tellQueued: "Sent, not confirmed yet", tellFailed: "Couldn't send. Try again.", tellStopFirst: "To change what Rovara does, press Stop, then Continue with a note.",
 tellUnknown: "Rovara didn't hear back, so it may have got your message. You can send it again: Rovara takes the same message only once.",
 reportTitle: "Report", reportNothing: "Nothing is left to do.", reportNext: "What to do next", reportInstall: "Install", reportChecks: "Checks", reportCopy: "Clean copy", reportSources: "Where the lines came from",
 install: { passed: "Install lines passed", failed: "Install lines failed", not_checked: "Install lines not checked", not_run: "Install lines not run" } as Readonly<Record<string, string>>,
 cleanCopy: { checked: "Checked on a clean copy", not_checked: "Not checked on a clean copy" } as Readonly<Record<string, string>>,
 checks: (passed: number, total: number, failed: number, slow: number, notRun: number) => total === 0 ? "No checks" : `${String(passed)} of ${String(total)} ${total === 1 ? "check" : "checks"} passed${failed > 0 ? `, ${String(failed)} failed` : ""}${slow > 0 ? `, ${String(slow)} slow` : ""}${notRun > 0 ? `, ${String(notRun)} not run` : ""}`,
 fix: { ask: "Needs you", update: "Update with Rovara", save: "Save", code_change: "Change the code", continue: "Continue" } as Readonly<Record<string, string>>,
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
