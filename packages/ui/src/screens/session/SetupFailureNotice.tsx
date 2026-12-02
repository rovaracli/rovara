// The step that stopped the task's own setup, near the top of the task page: "Project setup failed at step 9: `uv sync` — exit 2", and the scrubbed end of the step's output in an expandable block. Everything shown is
// Code's own (redacted there); here it is drawn as text only, with control characters made visible.
import { Alert, Code, Text } from "@mantine/core";
import { visibleText } from "../../design/VisibleText.js";
import type { ReadTask } from "../../api/work.js";

type SetupFailure = NonNullable<ReadTask["setupFailure"]>;

/** How the step ended, in the page's words: "exit 2", "timed out", "stopped", "could not run". */
export function setupFailureEnding(failure: SetupFailure): string {
 switch (failure.reason) {
  case "timed_out": return "timed out";
  case "killed": return "stopped";
  case "could_not_run": return "could not run";
  case "exited": return failure.exitCode === undefined ? "failed" : `exit ${failure.exitCode}`;
 }
}

export function SetupFailureNotice({ failure }: { failure: SetupFailure }) {
 const what = failure.stage === "setup" ? "Project setup failed at step " + failure.step : "Project test command " + failure.step + " failed";
 return <Alert color="red" role="status" aria-label="Project setup failed" data-testid="task-setup-failure" my="xs">
  <Text size="sm"><strong>{what}</strong>{failure.command === undefined ? null : <>: <Code>{visibleText(failure.command)}</Code></>} — {setupFailureEnding(failure)}</Text>
  {failure.outputTail !== undefined && <details><Text component="summary" size="sm" style={{ cursor: "pointer" }}>Show the end of the output</Text><Code block tabIndex={0} aria-label="End of the failed step's output" mt="xs" style={{ maxHeight: "20rem", overflow: "auto", whiteSpace: "pre-wrap" }}>{visibleText(failure.outputTail)}</Code></details>}
 </Alert>;
}
