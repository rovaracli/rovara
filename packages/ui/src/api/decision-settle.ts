/**
 * What the app does the moment a decision (approve, reject, request changes) is answered "decided": it updates the ONE card, the task's own status and the counts in the query cache from the answer it already
 * has, and never reads the whole list of decisions to find out (on Code that list costs thousands of reads and 6 to 20 s, and the button used to spin for all of it).
 * The whole list is read again, in the background, only when the outcome is unknown (see `readDecisionsInBackground`).
 */
import { useEffect, useState } from "react";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import type { ReadDecision } from "./decisions.js";

export type SettledDecision = "approved" | "rejected" | "changes_requested";
/** What the card reads as once decided. A card sent back for changes is not approved or declined: it is replaced by the next one, so it reads as cancelled. */
const CARD_STATUS = { approved: "approved", rejected: "rejected", changes_requested: "cancelled" } as const;
/** How long the page keeps saying "Approved by you at HH:MM" for a card the list no longer carries. */
export const DECISION_RECEIPT_MS = 120_000;
/** How long after a decision the one task is read again to reconcile the optimistic status with the server (Code moves the workflow on a moment after it records the decision). */
export const DECISION_RECONCILE_MS = 4_000;
export interface DecisionReceipt { decision: ReadDecision; outcome: SettledDecision; at: number }
const RECEIPTS = ["decision-receipts"] as const;

interface TaskFacts { taskId: string; sessionId?: string | undefined; status?: string | undefined; workflow?: { stage?: string | undefined; state?: string | undefined; blockReason?: string | undefined } | undefined }
interface SessionFacts { sessionId?: string | undefined; status?: string; body?: { kind?: string; task?: TaskFacts } }
interface HomeFacts { cards: Array<{ sessionId?: string | undefined }>; total: number }

interface TaskMove { status?: string; stage?: string; state?: string; session?: string }
/**
 * Where the task goes once the person decided its card, as far as the answer proves. Approving or sending back sets Rovara working again (a plan approved at the plan review starts the build; a plan sent back is
 * written again); declining a plan, requirements or design closes the task. A merge, and any other decline, moves nothing the page can state: its card changes and the next read says the rest.
 */
function moveOf(kind: string, outcome: SettledDecision, stage: string | undefined): TaskMove | undefined {
 if (kind === "merge") return undefined;
 const spec = kind === "approve_plan" || kind === "approve_requirements" || kind === "approve_design";
 if (outcome === "rejected") return spec ? { status: "CLOSED", session: "stopped" } : undefined;
 if (outcome === "changes_requested") return { status: "RUNNING", state: "RUNNING", session: "running", ...(stage === "PLAN_REVIEW" ? { stage: "PLAN" } : {}) };
 // Code's decision moves the stage in the same write: the plan goes on to the build; approved requirements or design go back to writing the next document (so the line never reads "ready for review" while Rovara works).
 return { status: "RUNNING", state: "RUNNING", session: "running", ...(stage !== "PLAN_REVIEW" ? {} : kind === "approve_plan" ? { stage: "IMPLEMENT" } : kind === "approve_requirements" || kind === "approve_design" ? { stage: "PLAN" } : {}) };
}
function movedTask<T extends TaskFacts>(task: T, kind: string, outcome: SettledDecision): T {
 const move = moveOf(kind, outcome, task.workflow?.stage);
 if (move === undefined) return task;
 // The reason the task was held no longer holds once it is moving again.
 const workflow = { ...task.workflow, blockReason: undefined };
 return { ...task, ...(move.status === undefined ? {} : { status: move.status }), ...(task.workflow === undefined ? {} : { workflow: { ...workflow, ...(move.stage === undefined ? {} : { stage: move.stage }), ...(move.state === undefined ? {} : { state: move.state }) } }) };
}
/** The card kinds whose effect on the task is known (checked against Code's workflow decision): the three documents (decided, sent back, declined) and the merge (moves nothing the page can state). */
const MOVES_TASK: ReadonlySet<string> = new Set(["approve_plan", "approve_requirements", "approve_design", "merge"]);
const same = (a: string | undefined, b: string | undefined): boolean => a !== undefined && b !== undefined && a.toLowerCase() === b.toLowerCase();

/**
 * Records a decision that the server answered "decided": the card reads as decided, the task (list row and session) moves on, Home's own card for it goes and its total drops with it, and the receipt
 * ("Approved by you at HH:MM") is kept for the page. Nothing here sends a request. A card with tabs (requirements, then design) is several approvals and stays for the next one: the caller reads the cards again for it.
 */
export function settleDecision(client: QueryClient, decision: ReadDecision, outcome: SettledDecision, at: number = Date.now()): void {
 const { card } = decision, taskId = card.taskId;
 client.setQueryData<ReadDecision[]>(["decisions"], old => old?.map(entry => entry.card.id === card.id ? { ...entry, card: { ...entry.card, status: CARD_STATUS[outcome], actions: [] } } : entry));
 client.setQueryData<DecisionReceipt[]>(RECEIPTS, old => [...(old ?? []).filter(receipt => receipt.decision.card.id !== card.id), { decision, outcome, at }]);
 // Only the kinds checked against what Code does move the task here; any other kind marks its card decided and keeps the receipt, and the task is read again for the rest.
 if (taskId === undefined || !MOVES_TASK.has(card.kind)) return;
 const sessions = new Set<string>();
 client.setQueriesData<TaskFacts[]>({ queryKey: ["work", "tasks"] }, old => old?.map(task => { if (!same(task.taskId, taskId)) return task; if (task.sessionId !== undefined) sessions.add(task.sessionId);return movedTask(task, card.kind, outcome); }));
 client.setQueriesData<SessionFacts>({ predicate: query => query.queryKey[0] === "session" && query.queryKey.length === 2 }, old => {
  if (old?.body?.kind !== "task" || old.body.task === undefined || !same(old.body.task.taskId, taskId)) return old;
  if (old.sessionId !== undefined) sessions.add(old.sessionId);
  const move = moveOf(card.kind, outcome, old.body.task.workflow?.stage);
  return move === undefined ? old : { ...old, ...(move.session === undefined ? {} : { status: move.session }), body: { ...old.body, task: movedTask(old.body.task, card.kind, outcome) } };
 });
 client.setQueryData<HomeFacts>(["home"], old => {
  if (old === undefined || sessions.size === 0) return old;
  const cards = old.cards.filter(entry => entry.sessionId === undefined || !sessions.has(entry.sessionId));
  return cards.length === old.cards.length ? old : { ...old, cards, total: Math.max(0, old.total - (old.cards.length - cards.length)) };
 });
}

/** Whether the cached list already shows this card as decided: the optimistic update was applied, so nothing needs to read it again. */
export const settledInCache = (client: QueryClient, cardId: string | undefined): boolean => cardId !== undefined && client.getQueryData<ReadDecision[]>(["decisions"])?.some(entry => entry.card.id === cardId && entry.card.status !== "pending") === true;

/** The outcome is unknown (the press may or may not have been recorded): the whole list is read again, in the background. Nothing waits for it, and a failed read leaves what the page already shows. */
export function readDecisionsInBackground(client: QueryClient): void { void client.invalidateQueries({ queryKey: ["decisions"] }).catch(() => undefined); }

/** This task's own reads, asked again (after a decision, or while its page waits): the session read when it has one, otherwise the task list that is its only source, and the plan, proof and events that carry its id. Never the other tasks' reads, never the decisions list. */
export function refreshOneTask(client: QueryClient, taskId: string | undefined, sessionId: string | undefined): void {
 if (sessionId !== undefined) void client.invalidateQueries({ queryKey: ["session", sessionId], exact: true, refetchType: "active" }, { cancelRefetch: false }).catch(() => undefined);
 else void client.invalidateQueries({ predicate: query => query.queryKey[0] === "work" && query.queryKey[1] === "tasks" }, { cancelRefetch: false }).catch(() => undefined);
 if (taskId !== undefined) void client.invalidateQueries({ predicate: query => query.queryKey[0] === "work" && query.queryKey[1] !== "tasks" && query.queryKey.includes(taskId) }, { cancelRefetch: false }).catch(() => undefined);
}
/** The task's documents (requirements, design, plan) read again: their approval mark follows the task. */
export function refreshTaskDocuments(client: QueryClient, taskId: string | undefined): void {
 if (taskId !== undefined) void client.invalidateQueries({ predicate: query => query.queryKey[0] === "work" && query.queryKey[1] === "document" && query.queryKey.includes(taskId) }, { cancelRefetch: false }).catch(() => undefined);
}
/** How many of the task page's refreshes pass between two reads of the cards (the cards are a whole list, thousands of reads on Code): one minute at the page's 15 s pace. */
export const DECISIONS_EVERY_TICKS = 4;
/** One tick of the task page's own refresh (a task with no live session): this task's reads every time, the cards only every `DECISIONS_EVERY_TICKS`th. */
export function refreshTaskOnTick(client: QueryClient, tick: number, taskId: string | undefined, sessionId: string | undefined): void {
 refreshOneTask(client, taskId, sessionId);
 if (tick % DECISIONS_EVERY_TICKS === 0) void client.invalidateQueries({ queryKey: ["decisions"] }, { cancelRefetch: false }).catch(() => undefined);
}
/** After a decision: the one task is read again once Code has had a moment to move it on, so the optimistic status is checked against the server's and never replaces a newer one. */
export function reconcileOneTaskLater(client: QueryClient, taskId: string | undefined, sessionId: string | undefined): void { setTimeout(() => { refreshOneTask(client, taskId, sessionId); }, DECISION_RECONCILE_MS); }

/** The stages after the build has started: an approved plan's "Rovara is starting the build" is no longer true there (W1211-18: it stayed in the header after the pull request opened). */
const PAST_BUILD_START: ReadonlySet<string> = new Set(["VERIFY", "REVIEW", "PULL_REQUEST", "WAIT_FOR_MERGE", "MERGED", "CLOSED"]);
/** Whether a receipt still says what is true at the task's `stage` now. */
export const receiptCurrent = (receipt: Pick<DecisionReceipt, "decision">, stage: string | undefined): boolean => !(receipt.decision.card.kind === "approve_plan" && stage !== undefined && PAST_BUILD_START.has(stage));
/** The receipt of the latest decision this person made on the task, for as long as the page should keep saying it. Undefined when there is none, when it is old, when `hidden` (a card waits again), or when the task has moved past what it says. */
export function useDecisionReceipt(taskId: string | undefined, hidden = false, stage?: string): DecisionReceipt | undefined {
 const receipts = useQuery<DecisionReceipt[]>({ queryKey: RECEIPTS, queryFn: () => [], initialData: [], staleTime: Infinity, gcTime: Infinity, retry: false });
 const receipt = taskId === undefined ? undefined : [...receipts.data].reverse().find(entry => same(entry.decision.card.taskId, taskId));
 const [expired, setExpired] = useState<number>();
 const at = receipt?.at;
 useEffect(() => {
  if (at === undefined) return undefined;
  const timer = setTimeout(() => { setExpired(at); }, Math.max(0, at + DECISION_RECEIPT_MS - Date.now()));
  return () => { clearTimeout(timer); };
 }, [at]);
 return hidden || receipt === undefined || expired === receipt.at || !receiptCurrent(receipt, stage) ? undefined : receipt;
}
