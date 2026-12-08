import { createContext, createElement, useContext, useEffect, useRef, useState, type ReactNode } from "react";

// Where the task page's own composition wants the Stop control: inside the current-step card (1a). The control itself stays
// owned by SessionControls (its request, lock and dialog); this only says where its trigger is drawn. Without a provider
// (the unchanged live page) there is no slot and Stop stays among the page's controls.
type TaskChip = "ready_to_merge" | "checking" | "waiting_for_approval" | "waiting_for_merger" | undefined;
/** "Continue in my tool" is a task-level action drawn inside "Task actions" (mock 4d). TaskActions owns its guarded handler; this only carries the menu entry to the menu. */
export type TaskContinueEntry = { disabled: boolean; onSelect: () => void; /** A short visible reason the entry is blocked (DEC 254zzz374: a plan waiting at plan review says "approve the plan first"). */ reason?: string };
/** "Retry" is a task-level action SessionControls owns (its pins, saved request and lock). This only carries a handle to it, so a notice on the page can offer "Try again" with the same handler. */
export type TaskRetryEntry = { disabled: boolean; onSelect: () => void; /** Why the action is disabled, in one short line, when it is. */ why?: string | undefined; /** Where a press of Retry is (Retry only): the buttons that offer it show "Retrying…", the answer and the way to try again, beside the button that was pressed. */ progress?: RetryProgress | undefined; /** Reads the task again (Retry only), for "Check again" under a retry that has not shown a change. */ onCheck?: (() => void) | undefined };
/** Where a press of Retry is: sent and waiting for Code's answer (`pending`), accepted and waiting for the page to show a change (`asked`; `late` when it took too long), or refused or lost (`failed`, with its words). */
export type RetryProgress = { phase: "idle" | "pending" | "asked" | "late" } | { phase: "failed"; words: string };
type Slots = { closeEntry: TaskRetryEntry | undefined; setCloseEntry: (entry: TaskRetryEntry | undefined) => void; retryEntry: TaskRetryEntry | undefined; setRetryEntry: (entry: TaskRetryEntry | undefined) => void; continueEntry: TaskContinueEntry | undefined; setContinueEntry: (entry: TaskContinueEntry | undefined) => void; planNote: HTMLElement | null; setPlanNote: (element: HTMLElement | null) => void; stop: HTMLElement | null; setStop: (element: HTMLElement | null) => void; chip: TaskChip; setChip: (chip: TaskChip) => void; feedbackRefused: boolean; setFeedbackRefused: (refused: boolean) => void };
const TaskSlots = createContext<Slots | undefined>(undefined);
export function TaskSlotsProvider({ children }: { children: ReactNode }) {
 const [closeEntry, setCloseEntry] = useState<TaskRetryEntry>(), [retryEntry, setRetryEntry] = useState<TaskRetryEntry>(), [continueEntry, setContinueEntry] = useState<TaskContinueEntry>(), [planNote, setPlanNote] = useState<HTMLElement | null>(null), [stop, setStop] = useState<HTMLElement | null>(null), [chip, setChip] = useState<TaskChip>(undefined), [feedbackRefused, setFeedbackRefused] = useState(false);
 return createElement(TaskSlots.Provider, { value: { closeEntry, setCloseEntry, retryEntry, setRetryEntry, continueEntry, setContinueEntry, planNote, setPlanNote, stop, setStop, chip, setChip, feedbackRefused, setFeedbackRefused } }, children);
}
export const useTaskStopSlot = (): HTMLElement | null => useContext(TaskSlots)?.stop ?? null;
export const useRegisterTaskStopSlot = (): ((element: HTMLElement | null) => void) | undefined => useContext(TaskSlots)?.setStop;

/** The status chip the merge section says the page should show (Ready to merge), when its own read is the source of that state. */
export const useTaskChip = (): TaskChip => useContext(TaskSlots)?.chip;
/** The PR feedback card's fix was refused before it started (its own answer, shown in the card): the page chip and rail say so from the same answer. */
export const useTaskFeedbackRefused = (): boolean => useContext(TaskSlots)?.feedbackRefused ?? false;
export const useRegisterTaskFeedbackRefused = (): ((refused: boolean) => void) | undefined => useContext(TaskSlots)?.setFeedbackRefused;
export const useRegisterTaskChip = (): ((chip: TaskChip) => void) | undefined => useContext(TaskSlots)?.setChip;

/** Where the plan decision card draws the one line that says how it was reached (the handoff note), so it sits inside the card under its title (mocks 1c, 1j). */
export const useTaskPlanNoteSlot = (): HTMLElement | null => useContext(TaskSlots)?.planNote ?? null;
export const useRegisterTaskPlanNoteSlot = (): ((element: HTMLElement | null) => void) | undefined => useContext(TaskSlots)?.setPlanNote;

/** The Task actions entry for "Continue in my tool", when the page offers it. */
export const useTaskContinueEntry = (): TaskContinueEntry | undefined => useContext(TaskSlots)?.continueEntry;
/** TaskActions registers its own guarded handler as the menu entry; the entry always calls the latest handler and is withdrawn when the action is not offered. */
export function useRegisterTaskContinue(entry: { disabled: boolean; onSelect: () => void; reason?: string } | undefined): void {
 const register = useContext(TaskSlots)?.setContinueEntry, latest = useRef(entry?.onSelect), offered = entry !== undefined, disabled = entry?.disabled === true, onSelect = entry?.onSelect, reason = entry?.reason;
 useEffect(() => { latest.current = onSelect; });
 useEffect(() => {
  if (register === undefined || !offered) return;
  register({ disabled, ...(reason === undefined ? {} : { reason }), onSelect: () => { latest.current?.(); } });
  return () => { register(undefined); };
 }, [register, offered, disabled, reason]);
}

/** The page's retry handle, when its controls offer Retry. */
export const useTaskRetryEntry = (): TaskRetryEntry | undefined => useContext(TaskSlots)?.retryEntry;
/** SessionControls registers its own retry handler; the handle always calls the latest handler and is withdrawn when Retry is not offered. */
export function useRegisterTaskRetry(entry: TaskRetryEntry | undefined): void {
 const register = useContext(TaskSlots)?.setRetryEntry, latest = useRef(entry?.onSelect), latestCheck = useRef(entry?.onCheck), offered = entry !== undefined, disabled = entry?.disabled === true, onSelect = entry?.onSelect, onCheck = entry?.onCheck;
 const why = entry?.why, phase = entry?.progress?.phase, words = entry?.progress?.phase === "failed" ? entry.progress.words : undefined, checks = onCheck !== undefined;
 useEffect(() => { latest.current = onSelect;latestCheck.current = onCheck; });
 useEffect(() => {
  if (register === undefined || !offered) return;
  const progress: RetryProgress | undefined = phase === undefined ? undefined : phase === "failed" ? { phase, words: words ?? "" } : { phase };
  register({ disabled, why, ...(progress === undefined ? {} : { progress }), ...(checks ? { onCheck: () => { latestCheck.current?.(); } } : {}), onSelect: () => { latest.current?.(); } });
  return () => { register(undefined); };
 }, [register, offered, disabled, why, phase, words, checks]);
}

/** The page's close handle, when its controls offer Close task: a notice on the page can offer "Close task" with the same dialog the menu opens. */
export const useTaskCloseEntry = (): TaskRetryEntry | undefined => useContext(TaskSlots)?.closeEntry;
/** SessionControls registers its own close handler (it opens the close dialog); the handle always calls the latest handler and is withdrawn when Close is not offered. */
export function useRegisterTaskClose(entry: TaskRetryEntry | undefined): void {
 const register = useContext(TaskSlots)?.setCloseEntry, latest = useRef(entry?.onSelect), offered = entry !== undefined, disabled = entry?.disabled === true, onSelect = entry?.onSelect, why = entry?.why;
 useEffect(() => { latest.current = onSelect; });
 useEffect(() => {
  if (register === undefined || !offered) return;
  register({ disabled, why, onSelect: () => { latest.current?.(); } });
  return () => { register(undefined); };
 }, [register, offered, disabled, why]);
}
