/**
 * "Start never ends silently" (Batch A, DEEP-CHECK-1215 item 32): every press of Start ends in exactly one of a task created, a task waiting in line, or a visible message
 * (an error or a prompt). This file holds the words for the presses that stop before anything is sent. A press with one of these reasons shows its words and keeps the text.
 */

/** What stands between a press and a start, in the order the box checks it. */
export type StartBlock =
 | "no_text" | "too_long" | "loading_projects" | "projects_failed" | "no_project" | "checking_project" | "project_unavailable" | "project_check_failed" | "no_workflow" | "workflow_unavailable" | "held_back" | "in_flight" | "already_started";

export const NO_START_WORDS: Readonly<Record<"no_text" | "too_long" | "loading_projects" | "no_project" | "checking_project" | "no_workflow", string>> = Object.freeze({
 no_text: "Describe the work first, then press Start.",
 too_long: "That text is too long to start. Shorten it, then press Start.",
 loading_projects: "Still loading your projects. Press Start again in a moment.",
 no_project: "Choose a project first, then press Start.",
 checking_project: "Still checking that you can start work on this project. Press Start again in a moment.",
 no_workflow: "Still loading the workflows for this project. Press Start again in a moment.",
});

/**
 * The reason a press cannot start yet, or undefined when it can. The first six carry words of their own (`NO_START_WORDS`). The rest already have a visible message beside the
 * box (a held-back line, the project alerts, the failed project list line, the starting or accepted line), so a press on them adds none.
 */
export function startBlock(input: { inFlight: boolean; alreadyStarted: boolean; text: string; tooLong: boolean; hasProject: boolean; projectsLoading?: boolean; projectsFailed?: boolean; projectAllowsStart: boolean; projectRefused: boolean; projectError: boolean; workflowFound: boolean; workflowGone?: boolean; heldBack: boolean }): StartBlock | undefined {
 if (input.inFlight) return "in_flight";
 if (input.alreadyStarted) return "already_started";
 if (!input.text.trim()) return "no_text";
 if (input.tooLong) return "too_long";
 // The page variant has no project until the sidebar's project list arrives: that moment gets its own words, never "Choose a project first".
 if (!input.hasProject && input.projectsFailed === true) return "projects_failed";
 if (!input.hasProject && input.projectsLoading === true) return "loading_projects";
 if (!input.hasProject) return "no_project";
 if (!input.projectAllowsStart) return input.projectRefused ? "project_unavailable" : input.projectError ? "project_check_failed" : "checking_project";
 // A workflow that is gone or whose list failed already has its own alert beside the box; only one still loading gets the "press again" words.
 if (!input.workflowFound) return input.workflowGone === true ? "workflow_unavailable" : "no_workflow";
 if (input.heldBack) return "held_back";
 return undefined;
}

/** The words a press adds for a block, or undefined when the box already shows the reason. */
export const noStartWords = (block: StartBlock): string | undefined => block === "no_text" || block === "too_long" || block === "loading_projects" || block === "no_project" || block === "checking_project" || block === "no_workflow" ? NO_START_WORDS[block] : undefined;

/** The prompt a press shows when the estimate moved since the person saw it. Never starts anything: the person chooses to start anyway or to review. */
export const ESTIMATE_CHANGED_PROMPT = (was: string, now: string): string => "The estimate changed from " + was + " to " + now + ".";
export const PLAN_FIRST_PROMPT = "Plan first is selected, and its estimate was not on screen yet.";
