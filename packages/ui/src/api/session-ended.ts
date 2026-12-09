// #26 (design 1209): sign in again in place. When a person's session ends while a page is open, the app shell asks to sign in again in a small window and keeps the page as it is
// (nothing typed is lost). The API client announces the end here; the shell (shell/SessionEnded.tsx) listens. With no listener, or one that says it cannot keep the page,
// the client does what it always did: move to the sign-in page with the way back.
import type { AppHost } from "../host.js";
type Listener = () => boolean;
const listeners = new Set<Listener>();
/** The shell listens while it is mounted. The listener returns true when it took the announcement (it shows the sign-in dialog), false to let the client move to the sign-in page. */
export function onSessionEnded(listener: Listener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** True when some listener took it. */
export function announceSessionEnded(): boolean {
  let taken = false;
  for (const listener of [...listeners]) if (listener()) taken = true;
  return taken;
}

const handled = new WeakSet<AppHost>();
/** After a sign-in in place the next ended session is announced again. */
export function rearmSessionEnd(host: AppHost): void { handled.delete(host); }
/**
 * A session ended (once per host, from whichever request layer saw it): the shell keeps the page and asks to sign in again in place; with no shell listening, or a host that
 * cannot open a sign-in window, the app moves to its sign-in page with the way back, as it always did.
 */
export function sessionEnded(host: AppHost): void {
  if (handled.has(host)) return;
  handled.add(host);
  if (host.signInInPlace !== undefined && announceSessionEnded()) return;
  host.signIn(host.currentPath(), { automatic: true });
}
