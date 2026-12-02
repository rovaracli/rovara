// The step that stopped the task's own setup, near the top of the task page: "Project setup failed at step 9: `uv sync`, exit 2", and the scrubbed end of the step's output in an expandable block. Everything shown is
// Code's own (redacted there); here it is drawn as text only, with control characters made visible.
import { createContext, useContext, type MouseEvent } from "react";
import { Alert, Code, Text } from "@mantine/core";
import { visibleText } from "../../design/VisibleText.js";
import type { ReadTask } from "../../api/work.js";
import { VisibleText } from "../../design/VisibleText.js";
import { statusWords } from "./stream/rail-words.js";

// The task page reads the strict field; the stream reads the forward-compatible one, where a stage or ending a newer Code added reads as "unknown". Both are drawn the same.
type SetupFailure = Omit<NonNullable<ReadTask["setupFailure"]>, "stage" | "reason"> & { stage: NonNullable<ReadTask["setupFailure"]>["stage"] | "unknown"; reason: NonNullable<ReadTask["setupFailure"]>["reason"] | "unknown" };

/** How the step ended, in the page's words: "exit 2", "timed out", "stopped", "could not run". */
export function setupFailureEnding(failure: SetupFailure): string {
 switch (failure.reason) {
  case "timed_out": return "timed out";
  case "killed": return "stopped";
  case "could_not_run": return "could not run";
  case "unknown": return "failed";
  case "exited": return failure.exitCode === undefined ? "failed" : `exit ${failure.exitCode}`;
 }
}

/** The anchor of the notice on the page, so a step line can lead to it. */
export const SETUP_NOTICE_ID = "task-setup-failure-notice";

/** True while the page draws the setup-failure notice, so the "Getting the project ready" line can say a step failed and lead to it. */
export const SetupFailedContext = createContext(false);

/** A step's status in the page's words; best-effort setup reports the prepare step as done even when one of its steps failed, so with the notice on the page that line says so and links to the notice. */
export function StepStatusText({ label, status }: { label: string; status: string }) {
 const failed = useContext(SetupFailedContext);
 if (!failed || label.trim().toLowerCase() !== "prepare" || status.trim().toLowerCase() !== "succeeded") return <VisibleText text={statusWords(status)} />;
 const show = (event: MouseEvent<HTMLAnchorElement>) => {
  const notice = document.getElementById(SETUP_NOTICE_ID);
  if (notice === null) return;
  event.preventDefault();
  notice.scrollIntoView({ block: "center" });
 };
 return <a href={"#" + SETUP_NOTICE_ID} onClick={show}>finished with a failed step</a>;
}

export function SetupFailureNotice({ failure }: { failure: SetupFailure }) {
 const what = failure.stage === "readiness" ? "Project test command " + failure.step + " failed" : "Project setup failed at step " + failure.step;
 return <Alert id={SETUP_NOTICE_ID} color="red" role="status" aria-label="Project setup failed" data-testid="task-setup-failure" my="xs">
  <Text size="sm"><strong>{what}</strong>{failure.command === undefined ? null : <>: <Code>{visibleText(failure.command)}</Code></>}, {setupFailureEnding(failure)}</Text>
  {failure.outputTail !== undefined && <details><Text component="summary" size="sm" style={{ cursor: "pointer" }}>Show the end of the output</Text><Code block tabIndex={0} aria-label="End of the failed step's output" mt="xs" style={{ maxHeight: "20rem", overflow: "auto", whiteSpace: "pre-wrap" }}>{visibleText(failure.outputTail)}</Code></details>}
 </Alert>;
}
