// S4 "Is this you?" (design 1209): a person signed in with one method and Rovara Code found that their verified email belongs to an existing person who signs in another way.
// Cloud carries the browser through the provider and back (cloud-server identity-link.ts); this page shows method names only (never a company, a person, a role or an email).
// The return is consumed on the server and lands here on a clean address with one fixed word (`?linked=` or `?link=`). The page also strips any `link_*` or `state` words from its own address at once,
// before anything else, so a link code could never stay in the address bar or the history.
import { useState } from "react";
import { Group, Stack, Text, Title } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";
import { AuthStage } from "../signed-out/AuthStage.js";
import { IDENTITY_LINK_DECLINE_PATH, IDENTITY_LINK_PATH, IDENTITY_LINK_START_PATH, identityLinkNotice, methodLabel, readIdentityLink, readIdentityStart } from "../../api/auth-p2.js";
import { Good, Problem, failureText, notOnCode, useApi } from "./parts.js";

const SECRET_WORDS = ["link_code", "link_id", "link_error", "state", "code"];
/** The address this page was opened with: its words are read once, then every secret-looking word is removed from the address bar and the history. */
function readAndCleanAddress(): { linked: string | null; link: string | null } {
  const win = typeof window === "undefined" ? undefined : window;
  if (win === undefined) return { linked: null, link: null };
  const params = new URLSearchParams(win.location.search), linked = params.get("linked"), link = params.get("link");
  if (SECRET_WORDS.some(word => params.has(word)) || linked !== null || link !== null) {
    for (const word of [...SECRET_WORDS, "linked", "link"]) params.delete(word);
    const search = params.toString();
    try { win.history.replaceState(win.history.state, "", win.location.pathname + (search === "" ? "" : `?${search}`)); } catch { /* the words are already read */ }
  }
  return { linked, link };
}

export function LinkAccountScreen() {
  const host = useAppHost(), api = useApi();
  const [landing] = useState(readAndCleanAddress);
  const notice = identityLinkNotice(landing.linked, landing.link);
  // Connected (or lost in flight): that sign-in has ended, so there is nothing to read. The page says "sign in again".
  const ended = landing.linked !== null || landing.link === "unknown";
  const status = useQuery({ queryKey: ["identity-link"], queryFn: () => api.get(IDENTITY_LINK_PATH, { parse: readIdentityLink }), enabled: !ended, retry: false });
  const [busy, setBusy] = useState<string>(), [problem, setProblem] = useState<string>();

  async function connect(method: string) {
    setBusy(method); setProblem(undefined);
    try { const { authorizeUrl } = await api.sendAnswer("POST", IDENTITY_LINK_START_PATH, { method }, { parse: body => readIdentityStart(body, method) }, { retry: "never" }); host.navigate(authorizeUrl); }
    catch (error) { setProblem(failureText(error, "Couldn't start connecting. Try again.")); setBusy(undefined); }
  }
  async function decline() {
    setBusy("decline"); setProblem(undefined);
    try { await api.sendAnswer("POST", IDENTITY_LINK_DECLINE_PATH, {}, { parse: body => body }, { retry: "never" }); host.navigate("/app/no-company"); }
    catch (error) { setProblem(failureText(error, "Couldn't save that. Try again.")); setBusy(undefined); }
  }

  if (ended) {
    return <AuthStage testId="link-account" eyebrow="Rovara">
      <Stack gap="md">
        <Title order={1} size="h2" tabIndex={-1}>{landing.linked === null ? "Sign in again" : "Your sign-ins are connected"}</Title>
        {notice !== undefined && (notice.tone === "ok" ? <Good testId="link-account-notice">{notice.text}</Good> : <Problem testId="link-account-notice">{notice.text}</Problem>)}
        <Group><Button variant="primary" data-testid="link-account-sign-in" onClick={() => { host.signIn("/app"); }}>Sign in again</Button></Group>
      </Stack>
    </AuthStage>;
  }
  const offer = status.data?.offer;
  const existing = offer?.existingMethods.filter(method => method === "slack" || method === "github") ?? [];
  const open = status.data !== undefined && (status.data.state === "offered" || status.data.state === "started") && offer !== undefined;
  return <AuthStage testId="link-account" eyebrow="Rovara" identity>
    <Stack gap="md">
      <Title order={1} size="h2" tabIndex={-1}>{open ? "Is this you?" : "Connect your sign-ins"}</Title>
      {notice !== undefined && (notice.tone === "ok" ? <Good testId="link-account-notice">{notice.text}</Good> : <Problem testId="link-account-notice">{notice.text}</Problem>)}
      {status.isPending && <Skeleton label="Checking your account" />}
      {status.isError && <Problem testId="link-account-problem">{notOnCode(status.error) ? "Connecting a sign-in to an existing account isn't available yet." : failureText(status.error, "Couldn't check your account. Try again.")}</Problem>}
      {status.data !== undefined && !open && <Text data-testid="link-account-none">There's nothing to connect right now.</Text>}
      {open && <>
        <Text data-testid="link-account-offer">You signed in with <strong>{methodLabel(offer.signedInWith)}</strong>. It looks like you already have a Rovara account that signs in with {offer.existingMethods.map(methodLabel).join(" and ")}. If that's you, connect them so you keep one account, with your work and your company as they are.</Text>
        <Text size="sm" c="dimmed">You'll go to {existing.length > 0 ? existing.map(methodLabel).join(" or ") : "the other sign-in"} to prove it's you, then sign in once more.</Text>
        <Group gap="sm">
          {existing.map(method => <Button key={method} variant="primary" data-testid={`link-account-connect-${method}`} busy={busy !== undefined} pending={busy === method} pendingLabel="Opening…" onClick={() => { void connect(method); }}>{`Connect with ${methodLabel(method)}`}</Button>)}
          <Button data-testid="link-account-decline" busy={busy !== undefined} pending={busy === "decline"} onClick={() => { void decline(); }}>No, keep these separate</Button>
        </Group>
      </>}
      {problem !== undefined && <Problem testId="link-account-problem">{problem}</Problem>}
      {status.isError && <Group><Button data-testid="link-account-continue" onClick={() => { host.navigate("/app"); }}>Continue</Button></Group>}
    </Stack>
  </AuthStage>;
}
