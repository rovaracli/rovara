// ONE-PLAN 1210 (PLAN.md 5.3, 7.4): a task's status as a list row says it: one of the six words from Code's task view (with "Done · Merged" and "Waiting on an admin"), the same as the task page's pill.
import { Badge, Box } from "@mantine/core";
import type { OneTaskView } from "@agentx/contracts/web";
import { TONE_COLOR, statusLine, statusTone } from "./words.js";

/**
 * A dot and the word, never colour alone (7.11). `small` is the list row's size; the task page's own pill is the larger one. The words always show whole (12-25): the badge keeps its full width (`miw`, no shrink), so a long title or a narrow table column
 * gives way instead; only a stop's own long reason is cut, at 40 characters, by an ellipsis (`styles.label`).
 */
export function TaskStatusWord({ view, small = true, testId = "task-status-word" }: { view: Pick<OneTaskView, "status" | "outcome" | "move">; small?: boolean; testId?: string }) {
 const tone = statusTone(view), color = TONE_COLOR[tone], running = view.status === "working" || view.status === "queued" || view.status === "waiting";
 return <Badge variant="outline" size={small ? "md" : "lg"} h={small ? 22 : 30} px={small ? 8 : 10} miw="max-content" flex="none" styles={{ label: { maxWidth: "40ch" } }} tt="none" fw={small ? 500 : 600} c={color ?? "var(--rv-text)"} bd={`1px solid ${color ?? "var(--rv-border)"}`} data-tone={tone} data-status={view.status} data-testid={testId}
  leftSection={<Box w={8} h={8} bg={color ?? (running ? "var(--rv-status-running)" : "var(--rv-status-stopped)")} aria-hidden="true" style={{ borderRadius: "50%" }} />}>{statusLine(view)}</Badge>;
}
