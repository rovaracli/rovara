import { useSyncExternalStore } from "react";
// A refused press says why on the card, and the words outlive the card: the refused press re-reads the task, and a card that draws again (a refetch, a remount, a reload of the same revision) must not lose them,
// or the person reads silence as success (beta 2026-11-30: a Send back refused at Code left no words). Kept per task page and per revision and digest shown, so a change of the findings drops it.
const refusals = new Map<string, string>(), refusalListeners = new Set<() => void>();
export const refusalKey = (sessionId: string, revision: number, digest: string) => sessionId + ":" + String(revision) + ":" + digest;
/** Only the latest few are kept: the words are fixed rule sentences, and an old page's refusal is of no use once the findings it was about are gone. */
export const REFUSALS_KEPT = 20;
export function setRefusal(key: string, words: string | undefined) {
 if (words === undefined) refusals.delete(key); else { refusals.delete(key); refusals.set(key, words); }
 for (const old of [...refusals.keys()].slice(0, Math.max(0, refusals.size - REFUSALS_KEPT))) refusals.delete(old);
 for (const listener of refusalListeners) listener();
}
export function useRefusal(key: string): string | undefined {
 return useSyncExternalStore(listener => { refusalListeners.add(listener); return () => { refusalListeners.delete(listener); }; }, () => refusals.get(key), () => undefined);
}
/** What is kept now, oldest first (for the test of the bound). */
export const keptRefusals = (): ReadonlyArray<readonly [string, string]> => [...refusals.entries()];
