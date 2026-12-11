// The person's sign-in ended while a page was open (design 1209 #26, reshaped by mocks 12-11 frame 05, Triage #7). The page stays exactly as it is and stays readable: a full-width amber bar above the whole app says
// it ended and when the page stopped updating, and every action locks with its reason beside it (design/sign-in-ended.ts). Anything typed is kept. "Sign in again" opens a small window; when it finishes the page's data is
// read again; if a different person signed in, the page reloads instead (never one person's page under another's sign-in). No window (blocked, or a host without one): "Sign in on this page" is the old way, and the page is left
// for the sign-in page with the way back (and its scroll place kept). A page that shows money or secrets (Admin Spending and the other money pages, Connections, keys, project secrets) also gets a blocking dialog.
// A network drop never comes here: only the session-ended signal (api/session-ended.ts) does.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Group, Stack, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import type { AppNav } from "@agentx/contracts/web";
import { onSessionEnded, rearmSessionEnd } from "../api/session-ended.js";
import { useAppHost } from "../host.js";
import { Button } from "../design/Button.js";
import { Dialog } from "../design/Dialog.js";
import { SignInEndedContext, showsMoneyOrSecrets } from "../design/sign-in-ended.js";
import { viewerTime } from "../design/viewer-time.js";

type Step = "closed" | "ask" | "waiting" | "cancelled" | "blocked";
/** The scroll place of the page the person leaves to sign in on this page; the shell puts it back when the page comes back. */
export const SCROLL_STORAGE_KEY = "rovara.signin-return-scroll";
export const SIGNED_OUT_TITLE = "Signed out";
const clock = (ms: number): string => viewerTime(ms, { hour: "numeric", minute: "2-digit" }).replace(/\s?([AP])M$/iu, (_m, letter: string) => ` ${letter.toLowerCase()}m`);

/** `path` is the page's address with its query (the shell passes it so a move to another page is seen); without it the host's current path is read. */
export function SessionEnded({ path, children }: { path?: string; children?: ReactNode }) {
  const host = useAppHost(), query = useQueryClient(), [step, setStep] = useState<Step>("closed"), [endedAt, setEndedAt] = useState<number>(), who = useRef<string | undefined>(undefined);
  useEffect(() => onSessionEnded(() => {
    // Nothing on the page to keep (the app never loaded for this person): the usual sign-in page.
    const nav = query.getQueryData<AppNav>(["nav"]);
    if (nav === undefined) return false;
    who.current = nav.me.developerId;
    // The page stopped updating at the last read it got.
    const last = query.getQueryCache().getAll().reduce((latest, entry) => Math.max(latest, entry.state.dataUpdatedAt), 0);
    setEndedAt(last > 0 ? last : Date.now());
    setStep("ask");
    return true;
  }), [query]);
  const ended = step !== "closed";
  // The tab says so too: "Signed out" in front of the page's own title, and back to it afterwards.
  useEffect(() => {
    if (!ended) return undefined;
    const before = document.title;
    if (!before.startsWith(SIGNED_OUT_TITLE)) document.title = SIGNED_OUT_TITLE + " · " + before;
    const watch = new MutationObserver(() => { if (!document.title.startsWith(SIGNED_OUT_TITLE)) document.title = SIGNED_OUT_TITLE + " · " + document.title; });
    const titleElement = document.querySelector("title");
    if (titleElement !== null) watch.observe(titleElement, { childList: true, characterData: true, subtree: true });
    return () => { watch.disconnect();document.title = document.title.replace(new RegExp("^" + SIGNED_OUT_TITLE + " · "), ""); };
  }, [ended]);
  // The bar's height, so the sidebar sits under it (shell.css).
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    if (!ended || bar.current === null) { root.style.removeProperty("--ended-bar-h");return undefined; }
    const set = () => { root.style.setProperty("--ended-bar-h", String(bar.current?.offsetHeight ?? 0) + "px"); };
    set();window.addEventListener("resize", set);
    return () => { window.removeEventListener("resize", set);root.style.removeProperty("--ended-bar-h"); };
  }, [ended, step]);

  async function signInHere() {
    if (host.signInInPlace === undefined) { leave();return; }
    setStep("waiting");
    const result = await host.signInInPlace();
    if (result === "blocked") { setStep("blocked"); return; }
    if (result === "cancelled") { setStep("cancelled"); return; }
    rearmSessionEnd(host);
    const readBefore = query.getQueryState<AppNav>(["nav"])?.dataUpdatedAt ?? 0;
    await query.refetchQueries({ queryKey: ["nav"] });
    // Only a fresh, successful read counts: a failed read keeps the old person's data in the cache, and the "signed-in" word can come from any page of this site
    // (anyone can open /app/signed-in), so the bar stays until the server itself answers for a signed-in person.
    const read = query.getQueryState<AppNav>(["nav"]);
    if (read === undefined || read.status !== "success" || read.dataUpdatedAt <= readBefore) { setStep("ask"); return; }
    const after = read.data?.me.developerId;
    // Someone else (or nobody we can read) is signed in now: a clean start, never one person's page under another's sign-in.
    if (after === undefined || after !== who.current) { host.navigate("/app"); return; }
    setStep("closed");
    await query.invalidateQueries();
  }
  // The old way: the sign-in page, which brings the person back to this page; the scroll place goes with them.
  function leave() {
    try { host.storage.set(SCROLL_STORAGE_KEY, JSON.stringify({ path: host.currentPath(), top: window.scrollY })); } catch { /* A blocked store only loses the scroll place. */ }
    host.signIn(host.currentPath(), { automatic: true });
  }
  const where = path ?? host.currentPath(), blocking = ended && showsMoneyOrSecrets(where);
  const value = useMemo(() => ({ ended, endedAt }), [ended, endedAt]);
  const said = <>
    {step === "cancelled" && <Text role="alert" size="sm" data-testid="session-ended-cancelled">The sign-in window was closed before you finished. Try again.</Text>}
    {step === "blocked" && <Text role="alert" size="sm" data-testid="session-ended-blocked">Your browser didn't open the sign-in window. You can sign in on this page instead.</Text>}
    {step === "waiting" && <Text role="status" size="sm" data-testid="session-ended-waiting">Finish signing in in the other window.</Text>}
  </>;
  const buttons = (testId: string, leaveId: string) => <Group gap="sm" data-ended-buttons="">
    {step !== "blocked" && <Button variant="primary" data-sign-in-ended="allow" data-testid={testId} busy={step === "waiting"} onClick={() => { void signInHere(); }}>Sign in again</Button>}
    {step === "blocked" && <Button variant="primary" data-sign-in-ended="allow" data-testid={leaveId} onClick={leave}>Sign in on this page</Button>}
  </Group>;
  return <SignInEndedContext.Provider value={value}>
    {ended && <div ref={bar} data-ended-bar="" role="region" aria-label="Sign-in ended" data-testid="session-ended-bar">
      <p data-ended-text=""><strong>Your sign-in ended.</strong> This page stopped updating{endedAt === undefined ? "" : <> at <span data-testid="session-ended-time">{clock(endedAt)}</span></>}, so it may be out of date. Anything you typed is kept.</p>
      <div data-ended-actions="">{buttons("session-ended-sign-in", "session-ended-leave")}{said}</div>
    </div>}
    {children}
    <Dialog title="Your sign-in ended" description="This page shows money or secrets, so it is paused until you sign in again. Anything you typed is kept." open={blocking} blocking onOpenChange={() => undefined}>
      <Stack gap="sm" data-testid="session-ended">
        {said}
        {buttons("session-ended-dialog-sign-in", "session-ended-dialog-leave")}
      </Stack>
    </Dialog>
  </SignInEndedContext.Provider>;
}
