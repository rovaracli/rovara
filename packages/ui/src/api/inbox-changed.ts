// The badge's freshness signal. Every write the app sends to Cloud (a read mark, a decision answer, a dismiss, an assign, a stop, ...) may change the person's inbox, and
// another Cloud instance may still hold a shared badge answer older than that write (cloud-server task-list-cache.ts: each instance clears only its own). So after any
// write that Cloud accepted, the badge's next read says `fresh=1` (Cloud then drops only this login's own entry) and the badge is read again now, not at the next poll.
let changed = 0, seen = 0;
/** One listener per query client, shared by every mounted reader of the list (the sidebar's badge, the shell's tab title, Today): it is dropped only when the last of them goes. */
const listeners = new Map<object, { listener: () => void; users: number }>();

/** A write was accepted: the badge's next read asks fresh, and any mounted badge reads again. */
export function noteInboxChanged(): void {
 changed++;
 for (const entry of listeners.values()) entry.listener();
}

/** `listener` runs when a write is accepted (one per `owner`, the query client, however many readers mount); returns the unsubscribe. */
export function onInboxChanged(owner: object, listener: () => void): () => void {
 const held = listeners.get(owner);
 if (held === undefined) listeners.set(owner, { listener, users: 1 });
 else held.users++;
 let done = false;
 return () => {
  if (done) return;
  done = true;
  const now = listeners.get(owner);
  if (now === undefined) return;
  now.users--;
  if (now.users <= 0) listeners.delete(owner);
 };
}

/** For one badge read: whether it must ask fresh, and `done()` to call once it was answered (a later write keeps the next read fresh). */
export function badgeFreshness(): { fresh: boolean; done: () => void } {
 const asked = changed;
 return { fresh: asked > seen, done: () => { seen = Math.max(seen, asked); } };
}
