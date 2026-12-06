// The step that stopped the task's own setup, near the top of the task page: "Project setup failed at step 9: `uv sync` (exit code 2)", and the scrubbed end of the step's output in an expandable block. Everything shown is
// Code's own (redacted there); here it is drawn as text only, with control characters made visible.
import { createContext, useContext, type MouseEvent } from "react";
import { Alert, Code, Text } from "@mantine/core";
import { visibleText } from "../../design/VisibleText.js";
import type { ReadTask } from "../../api/work.js";
import { VisibleText } from "../../design/VisibleText.js";
import { statusWords } from "./stream/rail-words.js";

// The task page reads the strict field; the stream reads the forward-compatible one, where a stage or ending a newer Code added reads as "unknown". Both are drawn the same.
type SetupFailure = Omit<NonNullable<ReadTask["setupFailure"]>, "stage" | "reason"> & { stage: NonNullable<ReadTask["setupFailure"]>["stage"] | "unknown"; reason: NonNullable<ReadTask["setupFailure"]>["reason"] | "unknown" };

/** How the step ended, in the page's words: "(exit code 2)", "timed out", "stopped", "could not run". */
export function setupFailureEnding(failure: SetupFailure): string {
 switch (failure.reason) {
  case "timed_out": return "timed out";
  case "killed": return "stopped";
  case "could_not_run": return "could not run";
  case "unknown": return "failed";
  case "exited": return failure.exitCode === undefined ? "failed" : `(exit code ${String(failure.exitCode)})`;
 }
}

/** The anchor of the notice on the page, so a step line can lead to it. */
export const SETUP_NOTICE_ID = "task-setup-failure-notice";

/**
 * What the page shows of a failed setup step: `true` while it draws the notice (so the "Getting the project ready" line can say a step failed and lead to it), `"quiet"` for a task that ended
 * Answered (Code outcome ANSWERED: nothing was built, so a setup step that did not finish is not a failure to the person: no notice, only a quiet line inside Activity), `false` for none.
 */
export const SetupFailedContext = createContext<boolean | "quiet">(false);

/** The setup-failure state of a task page: an Answered task never shows the red notice (G1205-246). */
export const setupFailedOf = (task: { setupFailure?: unknown; workflow?: { outcome?: string | undefined } | undefined } | undefined): boolean | "quiet" => task?.setupFailure === undefined ? false : task.workflow?.outcome === "ANSWERED" ? "quiet" : true;

/** The quiet line in Activity on an Answered task whose setup step did not finish. */
export const QUIET_SETUP_WORDS = "finished; a setup step did not complete, and this answer did not need it";

/** A step's status in the page's words; best-effort setup reports the prepare step as done even when one of its steps failed, so with the notice on the page that line says so and links to the notice. */
export function StepStatusText({ label, status }: { label: string; status: string }) {
 const failed = useContext(SetupFailedContext);
 if (!failed || label.trim().toLowerCase() !== "prepare" || status.trim().toLowerCase() !== "succeeded") return <VisibleText text={statusWords(status, label)} />;
 if (failed === "quiet") return <VisibleText text={QUIET_SETUP_WORDS} />;
 const show = (event: MouseEvent<HTMLAnchorElement>) => {
  const notice = document.getElementById(SETUP_NOTICE_ID);
  if (notice === null) return;
  event.preventDefault();
  notice.scrollIntoView({ block: "center" });
 };
 return <a href={"#" + SETUP_NOTICE_ID} onClick={show}>finished with a failed step</a>;
}

/** True when the command's own text already ends with its exit ("... ; exit 2"), so the exit code is on the line once, in the command. */
const commandEndsWithExit = (failure: SetupFailure): boolean => failure.reason === "exited" && failure.exitCode !== undefined && failure.command !== undefined && new RegExp("\\bexit\\s+" + String(failure.exitCode) + "\\s*$", "u").test(failure.command.trim());

export function SetupFailureNotice({ failure }: { failure: SetupFailure }) {
 const ending = commandEndsWithExit(failure) ? "" : setupFailureEnding(failure), join = ending === "" ? "" : ending.startsWith("(") ? " " : ", ";
 const what = failure.stage === "readiness" ? "Project test command " + failure.step + " failed" : "Project setup failed at step " + failure.step;
 return <Alert id={SETUP_NOTICE_ID} color="red" role="status" aria-label="Project setup failed" data-testid="task-setup-failure" my="xs">
  <Text size="sm"><strong>{what}</strong>{failure.command === undefined ? null : <>: <Code>{visibleText(failure.command)}</Code></>}{join}{ending}</Text>
  {failure.outputTail !== undefined && <details><Text component="summary" size="sm" style={{ cursor: "pointer" }}>Show the end of the output</Text><Code block tabIndex={0} aria-label="End of the failed step's output" mt="xs" style={{ maxHeight: "20rem", overflow: "auto", whiteSpace: "pre-wrap" }}>{visibleText(failure.outputTail)}</Code></details>}
 </Alert>;
}

/** Code's fixed one-line notice when a task's own setup did not finish (contracts `SETUP_UNFINISHED_NOTICE`). */
export const SETUP_UNFINISHED_LINE = "Setup did not finish; work continues.";

/** Why the unfinished-setup line has no step to name: Code kept no readable record of the failing step. */
export const SETUP_NO_STEP_WORDS = "Rovara has no record of which step stopped it.";

/**
 * The one line under the header about the project's setup (Code's `setupRecheck`). The unfinished-setup line alone says nothing about why, so it carries the reason: the failing step when Code served it
 * (the notice above has the command and its output), else that no record of the step exists.
 */
export function SetupLine({ line, failure, ended = false, testId = "task-setup-evidence" }: { line: string; failure: SetupFailure | undefined; /** The task has ended (failed, stopped or closed): "work continues" is no longer true, so that line is not said. */ ended?: boolean; testId?: string }) {
 const unfinished = line === SETUP_UNFINISHED_LINE;
 if (ended && unfinished) {
  const step = failure === undefined ? undefined : (failure.stage === "readiness" ? "Test command " : "Setup step ") + failure.step + " " + setupFailureEnding(failure) + ".";
  return step === undefined ? null : <Text size="sm" c="dimmed" mt={4} mb="sm" role="status" data-testid={testId}><VisibleText text={"Setup did not finish. " + step} /></Text>;
 }
 const reason = !unfinished ? undefined : failure === undefined ? SETUP_NO_STEP_WORDS : (failure.stage === "readiness" ? "Test command " : "Setup step ") + failure.step + " " + setupFailureEnding(failure) + ".";
 return <Text size="sm" c="dimmed" mt={4} mb="sm" role="status" data-testid={testId}><VisibleText text={line} />{reason === undefined ? null : <> <VisibleText text={reason} /></>}</Text>;
}
