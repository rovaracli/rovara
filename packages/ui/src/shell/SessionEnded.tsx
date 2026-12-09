// #26 (design 1209): the person's session ended while a page was open. The page stays exactly as it is (nothing typed is lost); a dialog asks to sign in again in a small window. When it
// finishes, the page's data is read again; if a different person signed in, the page reloads instead (never one person's page under another's sign-in). No window (blocked, or a host
// without one): "Sign in on this page" is the old way, and the page is left for the sign-in page with the way back.
import { useEffect, useRef, useState } from "react";
import { Group, Stack, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import type { AppNav } from "@agentx/contracts/web";
import { onSessionEnded, rearmSessionEnd } from "../api/session-ended.js";
import { useAppHost } from "../host.js";
import { Button } from "../design/Button.js";
import { Dialog } from "../design/Dialog.js";

type Step = "closed" | "ask" | "waiting" | "cancelled" | "blocked";
export function SessionEnded() {
  const host = useAppHost(), query = useQueryClient(), [step, setStep] = useState<Step>("closed"), who = useRef<string | undefined>(undefined);
  useEffect(() => onSessionEnded(() => {
    // Nothing on the page to keep (the app never loaded for this person): the usual sign-in page.
    const nav = query.getQueryData<AppNav>(["nav"]);
    if (nav === undefined) return false;
    who.current = nav.me.developerId;
    setStep("ask");
    return true;
  }), [query]);

  async function signInHere() {
    if (host.signInInPlace === undefined) { host.signIn(host.currentPath(), { automatic: true }); return; }
    setStep("waiting");
    const result = await host.signInInPlace();
    if (result === "blocked") { setStep("blocked"); return; }
    if (result === "cancelled") { setStep("cancelled"); return; }
    rearmSessionEnd(host);
    const readBefore = query.getQueryState<AppNav>(["nav"])?.dataUpdatedAt ?? 0;
    await query.refetchQueries({ queryKey: ["nav"] });
    // Only a fresh, successful read counts: a failed read keeps the old person's data in the cache, and the "signed-in" word can come from any page of this site
    // (anyone can open /app/signed-in), so the dialog stays until the server itself answers for a signed-in person.
    const read = query.getQueryState<AppNav>(["nav"]);
    if (read === undefined || read.status !== "success" || read.dataUpdatedAt <= readBefore) { setStep("ask"); return; }
    const after = read.data?.me.developerId;
    // Someone else (or nobody we can read) is signed in now: a clean start, never one person's page under another's sign-in.
    if (after === undefined || after !== who.current) { host.navigate("/app"); return; }
    setStep("closed");
    await query.invalidateQueries();
  }
  const leave = () => { host.signIn(host.currentPath(), { automatic: true }); };

  return <Dialog title="Your session ended" description="Sign in again to carry on. This page stays as it is." open={step !== "closed"} onOpenChange={() => undefined}>
    <Stack gap="sm" data-testid="session-ended">
      {step === "cancelled" && <Text role="alert" data-testid="session-ended-cancelled">The sign-in window was closed before you finished. Try again.</Text>}
      {step === "blocked" && <Text role="alert" data-testid="session-ended-blocked">Your browser didn't open the sign-in window. You can sign in on this page instead.</Text>}
      {step === "waiting" && <Text role="status" data-testid="session-ended-waiting">Finish signing in in the other window.</Text>}
      <Group gap="sm">
        {step !== "blocked" && <Button variant="primary" data-testid="session-ended-sign-in" busy={step === "waiting"} onClick={() => { void signInHere(); }}>Sign in again</Button>}
        <Button data-testid="session-ended-leave" onClick={leave}>Sign in on this page</Button>
      </Group>
    </Stack>
  </Dialog>;
}
