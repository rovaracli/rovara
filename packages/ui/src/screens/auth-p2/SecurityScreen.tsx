// Account, Security (design 1209 C8, C11; items #24, #25): where the person is signed in (end one, end every other, sign out everywhere) and the sign-in alerts ("This wasn't me" and
// "That was me"). Cloud checks its own session CSRF on every write here, and Rovara Code's own value is read and sent by Cloud's server: this page sends nothing of the kind.
// Refusals show Cloud's fixed words as given; a refused "That was me" keeps the alert on the page and says why.
import { useState } from "react";
import { Badge, Group, Stack, Table, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import {
  MY_SESSIONS_PATH, SESSIONS_REVOKE_ALL_PATH, SESSIONS_REVOKE_OTHERS_PATH, SIGN_IN_ALERTS_PATH, alertSentence, methodLabel, mySessionPath, readAlerts, readDismissed, readNotMe, readRevoked, readSessions, signInAlertPath,
  type PersonSession, type SignInAlert,
} from "../../api/auth-p2.js";
import { Good, Problem, When, failureText, notOnCode, useApi } from "./parts.js";

const KIND: Record<PersonSession["kind"], string> = { browser: "Web app", web: "Web app", cli: "Command line" };

export function SecurityScreen() {
  const host = useAppHost(), api = useApi(), query = useQueryClient(), { id: focused } = useParams();
  const sessions = useQuery({ queryKey: ["security", "sessions"], queryFn: () => api.get(MY_SESSIONS_PATH, { parse: readSessions }), retry: false });
  const alerts = useQuery({ queryKey: ["security", "alerts"], queryFn: () => api.get(SIGN_IN_ALERTS_PATH, { parse: readAlerts }), retry: false });
  const [busy, setBusy] = useState<string>(), [problem, setProblem] = useState<{ on: string; text: string }>(), [done, setDone] = useState<string>();
  const [confirm, setConfirm] = useState<"all" | "others">();

  /** One write: busy while it runs; Cloud's refusal words kept beside the thing that was refused; a refusal changes nothing on the page. */
  async function run<T>(key: string, send: () => Promise<T>, after: (value: T) => void | Promise<void>, fallback: string) {
    setBusy(key); setProblem(undefined); setDone(undefined);
    try { await after(await send()); }
    catch (error) { setProblem({ on: key, text: failureText(error, fallback) }); }
    finally { setBusy(undefined); }
  }
  const reread = async () => { await Promise.all([query.invalidateQueries({ queryKey: ["security", "sessions"] }), query.invalidateQueries({ queryKey: ["security", "alerts"] })]); };
  /** This sign-in has ended (Cloud answered with its cookie expired): the next page is the sign-in page. */
  const signedOutHere = () => { host.signIn("/app/account/security", { automatic: true }); };

  const endOne = (session: PersonSession) => run(`end:${session.ref}`, () => api.sendAnswer("DELETE", mySessionPath(session.ref), undefined, { parse: readRevoked }, { retry: "never" }),
    async result => { if (result.current) { signedOutHere(); return; } setDone("That session was ended."); await reread(); }, "Couldn't end that session. Try again.");
  const endOthers = () => run("others", () => api.sendAnswer("POST", SESSIONS_REVOKE_OTHERS_PATH, {}, { parse: readRevoked }, { retry: "never" }),
    async () => { setConfirm(undefined); setDone("Every other session was ended. This one stays."); await reread(); }, "Couldn't end the other sessions. Try again.");
  const endAll = () => run("all", () => api.sendAnswer("POST", SESSIONS_REVOKE_ALL_PATH, {}, { parse: readRevoked }, { retry: "never" }),
    () => { signedOutHere(); }, "Couldn't sign you out everywhere. Try again.");
  const notMe = (alert: SignInAlert) => run(`notme:${alert.id}`, () => api.sendAnswer("POST", signInAlertPath(alert.id, "not-me"), {}, { parse: readNotMe }, { retry: "never" }),
    () => { signedOutHere(); }, "Couldn't do that. Try again.");
  const wasMe = (alert: SignInAlert) => run(`me:${alert.id}`, () => api.sendAnswer("POST", signInAlertPath(alert.id, "dismiss"), {}, { parse: readDismissed }, { retry: "never" }),
    async () => { setDone("Thanks. That alert is closed."); await reread(); }, "Couldn't close that alert. Try again.");

  const list = sessions.data?.sessions ?? [], others = list.filter(session => !session.current).length;
  const open = alerts.data?.alerts ?? [];
  return <Stack gap="lg" data-testid="security">
    <PageHeader focusOnMount title="Security" description="Where you're signed in, and changes to how you can sign in." breadcrumbs={[{ label: "Account", href: "/app/account" }]} />
    {done !== undefined && <Good testId="security-done">{done}</Good>}

    <Stack component="section" gap="sm" aria-label="Sign-in alerts">
      <Title order={2} size="h4">Sign-in alerts</Title>
      {alerts.isPending && <Skeleton label="Loading sign-in alerts" />}
      {alerts.isError && <Problem testId="alerts-problem">{notOnCode(alerts.error) ? "Sign-in alerts aren't available on this Rovara yet." : failureText(alerts.error, "Couldn't load sign-in alerts. Try again.")}</Problem>}
      {alerts.data !== undefined && open.length === 0 && <Text c="dimmed" data-testid="alerts-none">No sign-in alerts. You'll see one here if a way to sign in is added to or removed from your account.</Text>}
      {open.map(alert => <Stack key={alert.id} gap="xs" p="md" style={{ border: "1px solid var(--rv-border, #ddd)", borderRadius: 8 }} data-testid="alert" data-focused={alert.id === focused || undefined}>
        <Text fw={600}><VisibleText text={alertSentence(alert)} /></Text>
        <Text size="sm" c="dimmed"><When iso={alert.at} /></Text>
        <Group gap="sm">
          <Button data-testid="alert-not-me" variant="danger" busy={busy !== undefined} pending={busy === `notme:${alert.id}`} onClick={() => { void notMe(alert); }}>This wasn't me</Button>
          <Button data-testid="alert-was-me" busy={busy !== undefined} pending={busy === `me:${alert.id}`} onClick={() => { void wasMe(alert); }}>That was me</Button>
        </Group>
        <Text size="sm" c="dimmed">This wasn't me removes the new way to sign in and signs you out everywhere.</Text>
        {(problem?.on === `notme:${alert.id}` || problem?.on === `me:${alert.id}`) && <Problem testId="alert-problem">{problem.text}</Problem>}
      </Stack>)}
      {focused !== undefined && alerts.data !== undefined && !open.some(alert => alert.id === focused) && <Text size="sm" c="dimmed" data-testid="alert-gone">That alert is no longer open.</Text>}
    </Stack>

    <Stack component="section" gap="sm" aria-label="Where you're signed in">
      <Title order={2} size="h4">Where you're signed in</Title>
      {sessions.isPending && <Skeleton label="Loading your sessions" />}
      {sessions.isError && <Problem testId="sessions-problem">{notOnCode(sessions.error) ? "Your sessions aren't available on this Rovara yet." : failureText(sessions.error, "Couldn't load your sessions. Try again.")}</Problem>}
      {sessions.data !== undefined && <Table aria-label="Your sessions" data-testid="sessions">
        <Table.Thead><Table.Tr><Table.Th>Session</Table.Th><Table.Th>Signed in with</Table.Th><Table.Th>Signed in</Table.Th><Table.Th>Last used</Table.Th><Table.Th><span style={{ position: "absolute", left: -9999 }}>Action</span></Table.Th></Table.Tr></Table.Thead>
        <Table.Tbody>{list.map(session => <Table.Tr key={session.ref} data-testid="session" data-current={session.current || undefined}>
          <Table.Td><Text size="sm"><VisibleText text={session.device ?? KIND[session.kind]} /> {session.current && <Badge size="sm" data-testid="session-current">This one</Badge>}</Text></Table.Td>
          <Table.Td>{methodLabel(session.method)}</Table.Td>
          <Table.Td><When iso={session.createdAt} /></Table.Td>
          <Table.Td><When iso={session.lastSeenAt} /></Table.Td>
          <Table.Td>
            <Button data-testid="session-end" aria-label={session.current ? "Sign out of this session" : `End the session on ${session.device ?? KIND[session.kind]} signed in with ${methodLabel(session.method)}`} busy={busy !== undefined} pending={busy === `end:${session.ref}`} onClick={() => { void endOne(session); }}>{session.current ? "Sign out" : "End"}</Button>
            {problem?.on === `end:${session.ref}` && <Problem testId="session-problem">{problem.text}</Problem>}
          </Table.Td>
        </Table.Tr>)}</Table.Tbody>
      </Table>}
      {sessions.data !== undefined && list.length === 0 && <Text c="dimmed">No sessions were returned.</Text>}
      {sessions.data !== undefined && <Group gap="sm">
        {others > 0 && <Button data-testid="end-others" busy={busy !== undefined} onClick={() => { setConfirm(confirm === "others" ? undefined : "others"); }}>End all other sessions</Button>}
        <Button data-testid="end-all" variant="danger" busy={busy !== undefined} onClick={() => { setConfirm(confirm === "all" ? undefined : "all"); }}>Sign out everywhere</Button>
      </Group>}
      {confirm === "others" && <Stack gap="xs" data-testid="confirm-others"><Text>End the other {String(others)} {others === 1 ? "session" : "sessions"}? This one stays signed in.</Text>
        <Group><Button variant="primary" data-testid="confirm-others-yes" busy={busy !== undefined} pending={busy === "others"} onClick={() => { void endOthers(); }}>End other sessions</Button><Button onClick={() => { setConfirm(undefined); }}>Cancel</Button></Group>
        {problem?.on === "others" && <Problem testId="confirm-problem">{problem.text}</Problem>}</Stack>}
      {confirm === "all" && <Stack gap="xs" data-testid="confirm-all"><Text>Sign out of every session, including this one? You'll sign in again to carry on.</Text>
        <Group><Button variant="danger" data-testid="confirm-all-yes" busy={busy !== undefined} pending={busy === "all"} onClick={() => { void endAll(); }}>Sign out everywhere</Button><Button onClick={() => { setConfirm(undefined); }}>Cancel</Button></Group>
        {problem?.on === "all" && <Problem testId="confirm-problem">{problem.text}</Problem>}</Stack>}
    </Stack>
    <Text size="sm"><Link to="/app/account">Back to Account</Link></Text>
  </Stack>;
}
