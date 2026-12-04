// The badge's freshness signal. Every write the app sends to Cloud (a read mark, a decision answer, a dismiss, an assign, a stop, ...) may change the person's inbox, and
// another Cloud instance may still hold a shared badge answer older than that write (cloud-server task-list-cache.ts: each instance clears only its own). So after any
// write that Cloud accepted, the badge's next read says `fresh=1` (Cloud then drops only this login's own entry) and the badge is read again now, not at the next poll.
let changed = 0, seen = 0;
/** One listener per query client (two mounted badges share one query, so they read again once). */
const listeners = new Map<object, () => void>();

/** A write was accepted: the badge's next read asks fresh, and any mounted badge reads again. */
export function noteInboxChanged(): void {
 changed++;
 for (const listener of listeners.values()) listener();
}

/** `listener` runs when a write is accepted (one per `owner`, the query client); returns the unsubscribe. */
export function onInboxChanged(owner: object, listener: () => void): () => void {
 listeners.set(owner, listener);
 return () => { if (listeners.get(owner) === listener) listeners.delete(owner); };
}

/** For one badge read: whether it must ask fresh, and `done()` to call once it was answered (a later write keeps the next read fresh). */
export function badgeFreshness(): { fresh: boolean; done: () => void } {
 const asked = changed;
 return { fresh: asked > seen, done: () => { seen = Math.max(seen, asked); } };
}
