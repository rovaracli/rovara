// A task that stopped or failed says so at the top of its page ("This task stopped" / "This task failed"), with the reason in plain words and what to do next,
// so a person does not have to scroll to the bottom to find out. Drawn on both views (the live stream and the full task page) from the same facts.
import type { ReactNode } from "react";
import { Alert, Code, Group, Stack, Text } from "@mantine/core";
import { Link, useNavigate } from "react-router";
import { limitWords, spentWords, taskMoneyValue, type TaskMoneyV1 } from "@agentx/contracts/web";
import { paths } from "../../paths.js";
import { plainFailure } from "../../text/failure-words.js";
import { Button } from "../../design/Button.js";
import { useTaskCloseEntry, useTaskRetryEntry } from "./task-slots.js";
import { taskWords } from "../../text/task-words.js";
import { VisibleText } from "../../design/VisibleText.js";
import { PAUSED_NOT_YOURS_WORDS } from "./stop-record.js";
import { RetryButton, RetryNote } from "./RetryProgress.js";

import { failedChecksOf, isReviewBlock, taskEnding, type BlockedWhy, type EndingFacts, type FailedCheck, type TaskEnding } from "../../api/task-ending.js";
export { failedChecksOf, isReviewBlock, taskEnding };
export type { BlockedWhy, EndingFacts, FailedCheck, TaskEnding };

/** What the person can do next, from what the page offers them (never a promise of an action that is not there). */
function nextWords(actions: readonly string[] | undefined, tryAgain: boolean, checks: boolean): string {
 // With a failed check named, the person's real choices are the page's own: tell the agent what to change (comment or steer), try again, or close.
 const tell = checks && (actions?.includes("steer") === true || actions?.includes("comment") === true) ? "tell the agent what to change, " : "";
 if (actions?.includes("retry") === true) return tryAgain ? `You can ${tell}try this step again, or close the task.` : `You can ${tell}retry it from Task actions, or close the task.`;
 if (actions?.includes("close") === true) return `You can ${tell}close the task, or start a new one.`;
 return "Start a new task if you still need this done.";
}

/** What a spending limit stop says: the spend and the limit as served, whether the task made anything, and the project (for "Start again" and "Settings"). */
export interface LimitStop { spent: string | undefined; limit: string | undefined; made: boolean; project: string | undefined }

/** What the stop's spend says before it can be said: usage for the task's last calls may still be arriving. */
export const CHECKING_SPENT = "checking";
/** A limit stop with no spend at all: the notice says "Nothing was spent", never "about $0.00". */
export const NOTHING_SPENT = "nothing";
/**
 * Spend of 0 is only "nothing" once the stop has settled: the task is over, Code counts every call it knows of as final, and none is held or still waiting for its usage. Until then a 0 may be a call still being booked.
 */
function settledNothing(money: TaskMoneyV1): boolean {
 const none = (field: TaskMoneyV1["heldMicros"]): boolean => taskMoneyValue(field) === 0;
 return money.terminal && money.state === "current" && none(money.heldMicros) && none(money.unpricedCalls) && none(money.awaitingUsageCalls) && money.coverage.estimatedCalls === 0 && money.coverage.awaitingUsageCalls === 0;
}

/**
 * The limit stop of a session, when its spending limit stopped it (`stoppedBy: "limit"`, read from Code's typed stop, never from its sentence). The spend reads "about $0.02" (a stopped task passes its limit by what its last call
 * cost, booked a moment later) and the limit "$0.01", each to the cent as served; a figure that was not served is left out. A spend of 0 reads "nothing" once the stop has settled, and "checking" before that.
 */
export function limitStopOf(session: { stoppedBy?: "limit" | "unknown" | undefined; money?: TaskMoneyV1 | undefined; project?: string | undefined }, made: boolean): LimitStop | undefined {
 if (session.stoppedBy !== "limit") return undefined;
 const spent = session.money === undefined ? undefined : taskMoneyValue(session.money.spentMicros), limit = session.money === undefined ? undefined : taskMoneyValue(session.money.stop.taskMaximumMicros);
 const project = session.project === undefined || session.project === "" ? undefined : session.project;
 const nothing = spent === 0 && session.money !== undefined && settledNothing(session.money) ? NOTHING_SPENT : CHECKING_SPENT;
 return { spent: spent === undefined ? undefined : spent === 0 ? nothing : (/^under/u.test(spentWords(spent)) ? "" : "about ") + spentWords(spent), limit: limit === undefined ? undefined : limitWords(limit), made, project };
}
/**
 * The reason sentence of a stop, in whole sentences. "Stopped at this task's spending limit. It spent about $0.02 of its $0.01 limit and stopped before making any changes." The last clause is left out once the task changed anything.
 * Nothing spent, settled: "It stopped before making any changes, and nothing was spent." Spend not settled yet: "Checking what was spent…".
 */
export const limitStopWords = (stop: LimitStop): string => {
 const lead = "Stopped at this task's spending limit.", before = "It stopped before making any changes";
 if (stop.spent === undefined) return stop.made ? lead : `${lead} ${before}.`;
 if (stop.spent === NOTHING_SPENT) return stop.made ? `${lead} Nothing was spent.` : `${lead} ${before}, and nothing was spent.`;
 if (stop.spent === CHECKING_SPENT) return stop.made ? `${lead} Checking what was spent…` : `${lead} ${before}. Checking what was spent…`;
 const spent = "It spent " + stop.spent + (stop.limit === undefined ? "" : " of its " + stop.limit + " limit");
 return `${lead} ${spent}${stop.made ? "" : " and stopped before making any changes"}.`;
};
export const RAISE_LIMIT_WORDS = "A project admin, or a company owner or admin, can raise the limit in ";
/** What a task that ended at its own limit says to do (Code PR 1923): nothing can raise that task's limit any more, so a new task starts; the limit new tasks start with is in the project's Settings. */
export const LIMIT_ENDED_WORDS = "Start a new task to go on. A project admin, or a company owner or admin, can change the limit new tasks start with in ";

function LimitStopNotice({ stop }: { stop: LimitStop }) {
 const close = useTaskCloseEntry(), navigate = useNavigate();
 return <Alert color="orange" role="status" title="This task stopped" data-testid="task-ended-notice" my="xs">
  <Text size="sm" data-testid="task-limit-reason">{limitStopWords(stop)}</Text>
  <Text size="sm" mt={4}>{LIMIT_ENDED_WORDS}{stop.project === undefined ? "Settings" : <Link to={paths.project(stop.project) + "?tab=settings"}>Settings</Link>}.</Text>
  <Group mt="xs" gap="xs">
   <Button variant="primary" onClick={() => { void navigate(paths.newSession(stop.project === undefined ? {} : { project: stop.project })); }}>Start again</Button>
   {close !== undefined && <Button variant="secondary" disabled={close.disabled} {...(close.disabled && close.why !== undefined ? { lockedReason: close.why } : {})} onClick={close.onSelect}>Close task</Button>}
  </Group>
 </Alert>;
}

/** `decision`: the owner's review decision (the findings, a note, Send back to coding, Accept), drawn inside a review block by a page that has no decision card of its own. */
export function TaskEndedNotice({ ending, hasThread, actions, limit, decision, mayAnswer = true, onCheck, retryInBar = false }: { ending: TaskEnding; hasThread: boolean; actions: readonly string[] | undefined; limit?: LimitStop | undefined; decision?: ReactNode; /** Whether the viewer is the task's owner or a co-owner: only they may choose Keep going or close a task paused at its limit. */ mayAnswer?: boolean; /** Reads the task again (Code's "check again" for a limit it could not read). */ onCheck?: (() => void) | undefined; /** The Now bar below already offers Retry (named for the step) for this stop: the notice keeps the words and does not draw a second Retry button. */ retryInBar?: boolean }) {
 if (limit !== undefined && ending.kind === "stopped") return <LimitStopNotice stop={limit} />;
 return ending.blocked !== undefined ? <BlockedNotice blocked={ending.blocked} actions={actions} decision={decision} mayAnswer={mayAnswer} onCheck={onCheck} retryInBar={retryInBar} /> : <PlainEndedNotice ending={ending} hasThread={hasThread} actions={actions} retryInBar={retryInBar} />;
}

/** The one primary action of a Blocked task: the first move Code names that this page can make. Retry and Close are the page's own handlers. */
type BlockedAction = { kind: "retry" } | { kind: "close" } | { kind: "check" } | undefined;
function blockedAction(blocked: BlockedWhy, actions: readonly string[] | undefined, canRetry: boolean, canClose: boolean, canCheck: boolean): BlockedAction {
 for (const id of blocked.actions ?? []) {
  if (id === "step.retry" && canRetry && actions?.includes("retry") === true) return { kind: "retry" };
  if (id === "task.close" && canClose && actions?.includes("close") === true) return { kind: "close" };
  // Code's "check again" is a pure re-read of the task (a limit it could not read): nothing is sent.
  if (id === "check_again" && canCheck) return { kind: "check" };
 }
 return undefined;
}

/** A Blocked task (one Code reports as Blocked, with its own reason), in Code's own words: why (one sentence), what to do next, one primary button, and the failed check's last output behind a disclosure. */
function BlockedNotice({ blocked, actions, decision, mayAnswer, onCheck, retryInBar }: { blocked: BlockedWhy; actions: readonly string[] | undefined; decision?: ReactNode; mayAnswer: boolean; onCheck: (() => void) | undefined; retryInBar: boolean }) {
 const retry = useTaskRetryEntry(), close = useTaskCloseEntry();
 // A task its own limit paused is not failed and has nothing to retry: Code's typed kind says so (an older Code that sends no kind still names Keep going among its moves).
 const paused = blocked.kind === "paused_at_limit" || blocked.actions?.includes("keep_going") === true;
 const action = blockedAction(blocked, actions, retry !== undefined && !paused && !retryInBar, close !== undefined, onCheck !== undefined);
 const output = blocked.failedCheck?.output;
 // Only the task's owner or a co-owner may choose Keep going or close it: anyone else is told who can, not "Choose Keep going".
 const next = paused && !mayAnswer ? PAUSED_NOT_YOURS_WORDS : blocked.next;
 return <Alert color="orange" role="status" title={paused ? "This task is paused" : "This task is blocked"} data-testid="task-ended-notice" my="xs">
  <Text size="sm" data-testid="task-blocked-reason"><VisibleText text={blocked.reason ?? ""} /></Text>
  {next !== undefined && <Text size="sm" mt={4} data-testid="task-blocked-next"><VisibleText text={next} /></Text>}
  {isReviewBlock(blocked) && <ReviewBlockDetails blocked={blocked} decided={decision !== undefined} />}
  {decision}
  {action !== undefined && <Group mt="xs" data-testid="task-blocked-action">
   {action.kind === "retry" && retry !== undefined && <RetryButton entry={retry} label="Retry this step" />}
   {action.kind === "close" && close !== undefined && <Button variant="primary" disabled={close.disabled} onClick={close.onSelect}>Close task</Button>}
   {action.kind === "check" && onCheck !== undefined && <Button variant="primary" onClick={onCheck}>Check again</Button>}
  </Group>}
  {action?.kind === "retry" && retry !== undefined && <RetryNote entry={retry} />}
  {output !== undefined && output !== "" && <details data-testid="task-blocked-output"><summary>{blocked.failedCheck?.name === undefined ? "Last output of the check" : "Last output of " + blocked.failedCheck.name}</summary><Code block style={{ overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}><VisibleText text={output} /></Code></details>}
 </Alert>;
}

/** A review block's findings (Code's own list, risks first) and who can accept them. The findings are left out when the decision card below lists them. */
function ReviewBlockDetails({ blocked, decided }: { blocked: BlockedWhy; decided: boolean }) {
 const findings = blocked.findings ?? [];
 return <>
  {!decided && findings.length > 0 && <Stack gap={2} mt="xs" data-testid="task-blocked-findings">
   {findings.map((finding, index) => <Text key={index} size="sm"><Text span size="sm" c="dimmed">{finding.role === "security" ? "Security review" : "Code review"}{finding.risk === true ? " (risk)" : ""}{finding.file === undefined ? "" : " · " + finding.file + (finding.line === undefined ? "" : ":" + String(finding.line))}</Text>{" "}<VisibleText text={finding.title ?? ""} /></Text>)}
   {blocked.moreFindings !== undefined && <Text size="sm" c="dimmed">{"and " + String(blocked.moreFindings) + " more"}</Text>}
  </Stack>}
  {blocked.acceptBy !== undefined && blocked.acceptBy.trim() !== "" && <Text size="sm" mt={4} data-testid="task-blocked-accept-by">Who can accept: <VisibleText text={blocked.acceptBy} /></Text>}
 </>;
}

/** What a cancelled task says: one sentence, the same state as the page header. */
export const CANCELLED_WORDS = "This task was cancelled before it finished.";
function PlainEndedNotice({ ending, hasThread, actions, retryInBar }: { ending: TaskEnding; hasThread: boolean; actions: readonly string[] | undefined; retryInBar: boolean }) {
 const failed = ending.kind === "failed", retry = useTaskRetryEntry(), tryAgain = retry !== undefined && actions?.includes("retry") === true;
 const why = ending.reason === undefined ? undefined : plainFailure(taskWords(ending.reason, hasThread));
 return <Alert color={failed ? "red" : "orange"} role="status" title={failed ? "This task failed" : ending.cancelled === true ? "This task was cancelled" : "This task stopped"} data-testid="task-ended-notice" my="xs">
  {ending.checks !== undefined && <Stack gap={2} mb="xs" data-testid="task-ended-checks">
   <Text size="sm" fw={600}>{ending.checks.length === 1 ? "This check failed:" : "These checks failed:"}</Text>
   {ending.checks.slice(0, 5).map((check, index) => <Text key={index} size="sm"><VisibleText text={check.label} />{check.summary === undefined ? null : <>: <VisibleText text={check.summary} /></>}</Text>)}
   {ending.checks.length > 5 && <Text size="sm" c="dimmed">{"and " + String(ending.checks.length - 5) + " more"}</Text>}
  </Stack>}
  <Text size="sm">{ending.cancelled === true ? CANCELLED_WORDS : why === undefined ? (ending.checks === undefined ? "Rovara didn't say why." : "The task stopped after a check failed.") : <VisibleText text={why.words} />} {nextWords(actions, tryAgain, ending.checks !== undefined)}</Text>
  {tryAgain && !retryInBar && <Group mt="xs"><RetryButton entry={retry} label="Try again" /></Group>}
  {tryAgain && !retryInBar && <RetryNote entry={retry} />}
  {why?.technical !== undefined && <Text size="xs" c="dimmed" mt="xs" data-testid="task-ended-technical">Technical detail: <Code><VisibleText text={why.technical} /></Code></Text>}
 </Alert>;
}
