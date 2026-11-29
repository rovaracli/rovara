// The words the Environment tab says itself. Everything about a repository that Code says (its `words`) is shown as Code wrote it; these are only the labels, the headline and the buttons.
import type { EnvironmentState } from "@agentx/contracts/web";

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
/** Where a suggested line came from: Cloud's labels for the two kinds Code names, with Code's file; any other kind is just "found in the repository". */
export function sourceWords(source: { kind: string; file?: string | undefined } | undefined): string {
 const file = source?.file;
 if (source?.kind === "ci") return file === undefined ? "from the CI setup" : `from the CI file ${file}`;
 if (source?.kind === "agent") return "added by Rovara while getting ready";
 return file === undefined ? "found in the repository" : `found in ${file}`;
}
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
 start: "Get ready", again: "Update with Rovara", starting: "Starting", stop: "Stop", stopping: "Stopping",
 title: "Getting ready",
 status: { running: "Rovara is getting this project ready.", done: "The run finished.", stopped: "The run was stopped.", failed: "The run could not finish." } as Readonly<Record<string, string>>,
 todos: (done: number, total: number) => `${String(done)} of ${String(total)} to-dos done`,
 ai: (cents: number) => `AI used so far: $${(cents / 100).toFixed(2)}`,
 asks: { token: "A token for a private package registry is needed.", secret: "A secret the install needs.", address: "The install reaches an address that is not allowed yet.", version: "The install needs a tool version a person has to choose.", choice: "The install needs a choice only a person can make." } as Readonly<Record<string, string>>,
 review: "Review", save: "Save", saveNamed: (names: readonly string[]) => names.length === 1 ? `Save ${names[0]!}` : names.length === 2 ? `Save ${names[0]!} and ${names[1]!}` : `Save ${String(names.length)} setups`,
 saved: "Saved", waitingAdmin: "Waiting for a project admin to save.",
 draftEmpty: "Rovara proposes no install lines for this repository.",
 savedSome: (done: number, total: number, unsure: number) => `Saved ${String(done)} of ${String(total)}${unsure > 0 ? `; ${String(unsure)} not confirmed` : ""}.`, reload: "Reload",
 savedSince: "Saved since this run started. Review the draft against it before you save.", reviewedHere: "You reviewed this one. It is not saved again from here.", newer: "A newer setup is saved. Press Review to read it before you save.",
 damaged: "Part of this draft could not be read, so it is saved only through Review.", reading: "Reading.", journalFailed: "Couldn't read the commands. Try again.", stopFailed: "Couldn't stop. Try again.",
 checkResult: (status: string, seconds: number | undefined) => `${status === "passed" ? "passed" : status === "failed" ? "failed" : status === "slow" ? "slow" : status}${seconds === undefined ? "" : ` (took ${String(Math.round(seconds))} s)`}`,
 costBefore: (run: number, repo: number) => `Uses your AI budget only when an install step needs fixing: up to $${(run / 100).toFixed(2)} for the run, $${(repo / 100).toFixed(2)} per repository.`,
 terminal: "Terminal (view)", terminalNone: "No commands have run yet.", terminalOpen: "Show commands", terminalClose: "Hide commands",
 startFailed: "Couldn't start. Try again.",
} as const;
