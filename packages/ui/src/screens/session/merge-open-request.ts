// The Now bar's "Merge #4" button asks the Merge section in the Pull request panel to open its own confirm (one confirm, one press path: the section decides whether it may open). The panel may not be on screen yet
// (the button also opens it), so the ask is kept for a few seconds and the section takes it when it can answer it. Nothing here sends anything.
const KEEP_MS = 15_000;
let asked: { sessionId: string; at: number } | undefined;
const listeners = new Set<() => void>();

/** The bar asks for the confirm of this session's Merge section. */
export function askMergeConfirm(sessionId: string, now = Date.now()): void {
 asked = { sessionId, at: now };
 for (const listener of [...listeners]) listener();
}
/** The section takes the ask (once) if it is for its session and still fresh. */
export function takeMergeConfirmAsk(sessionId: string, now = Date.now()): boolean {
 const found = asked !== undefined && asked.sessionId === sessionId && now - asked.at <= KEEP_MS;
 if (found || (asked !== undefined && now - asked.at > KEEP_MS)) asked = undefined;
 return found;
}
/** Whether an ask for this session is waiting. */
export const mergeConfirmAsked = (sessionId: string, now = Date.now()): boolean => asked !== undefined && asked.sessionId === sessionId && now - asked.at <= KEEP_MS;
export function subscribeMergeConfirmAsk(listener: () => void): () => void {
 listeners.add(listener);
 return () => { listeners.delete(listener); };
}
