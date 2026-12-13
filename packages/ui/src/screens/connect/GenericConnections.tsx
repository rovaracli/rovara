// CONNECTIONS-CLOUD (design CONNECTOR-FRAMEWORK-DESIGN-1213 section 3.9): ONE Connections card for every source connector Code lists that has no hand-built row (Jira first). Code sends the card: the source's name, what it calls its parts,
// its live status, how a person connects (a form of fields from its manifest) and what THIS person may do. This file draws that and nothing per source: a new source is a manifest in Code, never new screen code here.
//
//   - Status: Working, Needs reconnecting, Not connected, or Status unavailable (Code could not read it just now; the card never guesses). Code's own one sentence for a connection that needs attention is shown as sent.
//   - What this person may do: from the card's `may` (the live role); Cloud and Code check again on every call.
//   - Connect or reconnect: the form of the manifest's fields. A `secret` field is masked, goes out in ONE request and is gone from the page after it, whatever the answer; it is never echoed or kept. An address to paste into the
//     tool and its signing secret, when the source asks for them, are shown once, from the connect's own answer.
//   - Disconnect: a company owner, after confirming.
//   - Your own link (Jira): when an admin matched a Jira account to this person, the card says so and offers "Confirm this link" (the link cannot decide from a ticket comment until the person says it is theirs).
//   - Slack and Linear keep their own rows (people, channels, teams, re-approval): they are not drawn here.
import { useRef, useState, type ReactNode } from "react";
import { Alert, Badge, Button, Card, Code, Group, List, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CONNECTION_WORDS, HAND_BUILT_CONNECTORS, LINKED_CONNECTORS, type ConnectionCard, type ConnectionField, type ConnectResult } from "@agentx/contracts/web";
import { connectionWords, connectionsAbsent, connectionsKey, useConnectionsApi } from "../../api/connections.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { viewerTime } from "../../design/viewer-time.js";
import { VisibleText } from "../../design/VisibleText.js";

type Role = "owner" | "admin" | "member";
const when = (at: string | undefined) => { const date = at === undefined ? undefined : new Date(at); return date === undefined || Number.isNaN(date.getTime()) ? undefined : viewerTime(date, { dateStyle: "medium" }); };
const STATE_WORDS: Record<ConnectionCard["state"], { label: string; color: string }> = {
 working: { label: "Working", color: "green" }, needs_reconnect: { label: "Needs reconnecting", color: "red" }, disconnected: { label: "Not connected", color: "gray" }, unavailable: { label: "Status unavailable", color: "yellow" },
};
/** The cards this screen draws: a source with a hand-built row, or one that names extra hand-built rows (`custom`), keeps its own row. */
export const genericCardsOf = (cards: readonly ConnectionCard[]): ConnectionCard[] => cards.filter((card) => !HAND_BUILT_CONNECTORS.includes(card.connector) && card.custom.length === 0);
/** What this person may do with this source, in one sentence (from the card's live `may`, not from the role the page was given). */
export function mayWords(card: Pick<ConnectionCard, "label" | "may">): string {
 if (card.may.connect && card.may.disconnect) return `You can connect, reconnect and disconnect ${card.label}.`;
 if (card.may.connect) return `You can connect and reconnect ${card.label}. Only a company owner can disconnect it.`;
 return `Only a company owner or admin can connect ${card.label}.`;
}
/** The field's own check from the manifest, run only to say what is wrong before anything is sent (Code checks again). A pattern that is not a valid expression is ignored. */
function fieldProblem(field: ConnectionField, value: string): string | undefined {
 if (value === "") return `Enter the ${field.label.toLowerCase()}.`;
 if (field.pattern === undefined) return undefined;
 try { return new RegExp(field.pattern, "u").test(value) ? undefined : `Check the ${field.label.toLowerCase()}.`; } catch { return undefined; }
}

function ConnectForm({ card, onDone, onCancel }: { card: ConnectionCard; onDone: (result: ConnectResult) => void; onCancel?: (() => void) | undefined }) {
 const api = useConnectionsApi();
 const fields = card.connect.kind === "form" ? card.connect.fields : [], scopes = card.connect.kind === "form" ? card.connect.scopes ?? [] : [];
 const [values, setValues] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>();
 async function submit() {
  const sent: Record<string, string> = {};
  for (const field of fields) {
   const value = (values[field.id] ?? "").trim(), bad = fieldProblem(field, value);
   if (bad !== undefined) { setProblem(bad); return; }
   sent[field.id] = value;
  }
  setProblem(undefined); setBusy(true);
  // The values leave this component's state before the request answers: whatever happens next, the page no longer holds them.
  setValues({});
  try { onDone(await api.connect(card.connector, { fields: sent })); }
  catch (caught) { setProblem(connectionWords(caught, Object.values(sent))); }
  finally { setBusy(false); }
 }
 return <form data-testid={`connections-${card.connector}-form`} onSubmit={(event) => { event.preventDefault(); void submit(); }}>
  <Stack gap="sm">
   {fields.map((field) => field.kind === "secret"
    ? <PasswordInput key={field.id} label={field.label} value={values[field.id] ?? ""} onChange={(event) => { setValues({ ...values, [field.id]: event.currentTarget.value }); }} autoComplete="new-password" spellCheck={false} data-1p-ignore data-lpignore="true" data-form-type="other" description={<><VisibleText text={field.help ?? ""} /> Pasted once. Rovara never shows it again.</>} />
    : <TextInput key={field.id} label={field.label} value={values[field.id] ?? ""} onChange={(event) => { setValues({ ...values, [field.id]: event.currentTarget.value }); }} autoComplete="off" spellCheck={false} {...(field.kind === "url" ? { inputMode: "url" as const } : {})} description={field.help === undefined ? undefined : <VisibleText text={field.help} />} />)}
   {scopes.length > 0 && <Text size="sm" data-testid={`connections-${card.connector}-scopes`}>Give the token only these permissions: <VisibleText text={scopes.join(", ")} />.</Text>}
   {problem !== undefined && <Alert color="red" role="alert" data-testid={`connections-${card.connector}-error`}><VisibleText text={problem} /></Alert>}
   <Group><Button type="submit" loading={busy}>{card.state === "disconnected" ? `Connect ${card.label}` : `Reconnect ${card.label}`}</Button>{onCancel !== undefined && <Button variant="default" disabled={busy} onClick={onCancel}>Cancel</Button>}</Group>
  </Stack>
 </form>;
}

/** The address (and signing secret) a connect answered with, for the admin to paste into the tool. Shown from the answer only; kept nowhere else. */
function WebhookNotice({ card, result, onClose }: { card: ConnectionCard; result: ConnectResult; onClose: () => void }) {
 const hook = result.webhook;
 return <Alert color="green" role="status" data-testid={`connections-${card.connector}-done`}>
  <Stack gap="xs">
   <Text><VisibleText text={result.outcome === "reconnected" ? `${card.label} was reconnected${result.site === undefined ? "" : ` to ${result.site}`}.` : `${card.label} is connected${result.site === undefined ? "" : ` to ${result.site}`}.`} /></Text>
   {hook !== undefined && <>
    <Text>To hear about new work at once, add this address as a webhook in {card.label}{hook.secret === undefined ? "" : ", with this secret as its signing secret"}. It is shown once: copy it now.</Text>
    <Text>Address: <Code data-testid={`connections-${card.connector}-webhook-address`}><VisibleText text={hook.address} /></Code></Text>
    {hook.secret !== undefined && <Text>Secret: <Code data-testid={`connections-${card.connector}-webhook-secret`}><VisibleText text={hook.secret} /></Code></Text>}
   </>}
   <Group><Button variant="default" onClick={onClose} data-testid={`connections-${card.connector}-done-close`}>Done</Button></Group>
  </Stack>
 </Alert>;
}

/** One "Disconnect" with its confirm. Only a company owner is offered it (the card's `may`). */
function DisconnectButton({ card, onDone }: { card: ConnectionCard; onDone: () => void }) {
 const api = useConnectionsApi();
 const [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 async function go() {
  setBusy(true); setError(undefined);
  try { await api.disconnect(card.connector); setConfirming(false); onDone(); }
  catch (caught) { setError(connectionWords(caught)); }
  finally { setBusy(false); }
 }
 if (!confirming) return <Button variant="outline" color="red" data-testid={`connections-${card.connector}-disconnect`} onClick={() => { setConfirming(true); setError(undefined); }}>Disconnect</Button>;
 return <Alert color="red" title={`Disconnect ${card.label}?`} data-testid={`connections-${card.connector}-confirm`}>
  <Stack gap="xs">
   <Text>Rovara stops using this connection and deletes its credential. New work from {card.label} stops until it is connected again.</Text>
   <Group><Button color="red" loading={busy} data-testid={`connections-${card.connector}-disconnect-confirm`} onClick={() => { void go(); }}>Disconnect {card.label}</Button><Button variant="default" disabled={busy} onClick={() => { setConfirming(false); }}>Cancel</Button></Group>
   {error !== undefined && <Text role="alert" data-testid={`connections-${card.connector}-disconnect-error`}><VisibleText text={error} /></Text>}
  </Stack>
 </Alert>;
}

/**
 * The person's OWN link to their account in the source, for a source that keeps one (Jira). An admin may match an account to a member: that link serves intake and attribution but cannot decide from a ticket comment until the member
 * confirms it is theirs. Nothing is drawn while it reads, when there is no link, when this Rovara does not serve the read, or for a link the person made or already confirmed (a line says it is linked).
 */
function OwnLink({ card }: { card: ConnectionCard }) {
 const api = useConnectionsApi(), query = useQueryClient();
 const key = connectionsKey([card.connector, "link"]);
 const read = useQuery({ queryKey: key, queryFn: () => api.link(card.connector), retry: false, gcTime: 0, refetchOnWindowFocus: false });
 const [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [done, setDone] = useState(false);
 async function confirm() {
  setBusy(true); setError(undefined);
  try { await api.confirmLink(card.connector); setDone(true); await query.invalidateQueries({ queryKey: key }); }
  catch (caught) { setError(connectionWords(caught)); }
  finally { setBusy(false); }
 }
 const link = read.data;
 if (link === undefined || !link.linked) return null;
 const who = link.display === undefined || link.display === "" ? link.accountId : link.display;
 if (link.confirmed === false && !done) return <Alert color="blue" role="note" data-testid={`connections-${card.connector}-link`}>
  <Stack gap="xs">
   <Text><VisibleText text={CONNECTION_WORDS.confirmNeeded} /></Text>
   {who !== undefined && <Text size="sm">{card.label} account: <b><VisibleText text={who} /></b></Text>}
   <Group><Button loading={busy} data-testid={`connections-${card.connector}-link-confirm`} onClick={() => { void confirm(); }}>{CONNECTION_WORDS.confirmButton}</Button></Group>
   {error !== undefined && <Text role="alert" data-testid={`connections-${card.connector}-link-error`}><VisibleText text={error} /></Text>}
  </Stack>
 </Alert>;
 return <Text size="sm" data-testid={`connections-${card.connector}-link`}><VisibleText text={done ? CONNECTION_WORDS.confirmedDone : `Your ${card.label} account${who === undefined ? "" : ` (${who})`} is linked to you.`} /></Text>;
}

function CardView({ card, onChanged }: { card: ConnectionCard; onChanged: () => void }) {
 const [reconnecting, setReconnecting] = useState(false), [result, setResult] = useState<ConnectResult>();
 const state = STATE_WORDS[card.state], connectedOn = when(card.connectedAt), checkedOn = when(card.checkedAt);
 const form = card.connect.kind === "form" && card.may.connect;
 const answer = useRef<HTMLDivElement>(null);
 const connectedNow = card.state !== "disconnected";
 return <Card component="section" withBorder padding="md" aria-label={card.label} data-testid={`connections-${card.connector}`}>
  <Stack gap="sm">
   <Group gap="xs"><Title order={3} size="h4">{card.label}</Title><Badge color={state.color} variant="light" data-testid={`connections-${card.connector}-state`}>{state.label}</Badge></Group>
   {card.tenant !== undefined && connectedNow && <Text>{card.nouns.tenant.charAt(0).toUpperCase() + card.nouns.tenant.slice(1)}: <b><VisibleText text={card.tenant.label} /></b></Text>}
   {connectedOn !== undefined && connectedNow && <Text size="sm" c="dimmed">Connected on <VisibleText text={connectedOn} />{checkedOn === undefined ? "" : `. Last checked on ${checkedOn}`}.</Text>}
   {card.notice !== undefined && <Alert color={card.state === "working" ? "blue" : "yellow"} role="note" data-testid={`connections-${card.connector}-notice`}><VisibleText text={card.notice} /></Alert>}
   <Text size="sm" data-testid={`connections-${card.connector}-may`}><VisibleText text={mayWords(card)} /></Text>
   {LINKED_CONNECTORS.includes(card.connector) && connectedNow && <OwnLink card={card} />}
   {result !== undefined && <div ref={answer} tabIndex={-1}><WebhookNotice card={card} result={result} onClose={() => { setResult(undefined); }} /></div>}
   {result === undefined && form && (card.state === "disconnected" || reconnecting) && <ConnectForm card={card} onCancel={card.state === "disconnected" ? undefined : () => { setReconnecting(false); }} onDone={(done) => { setReconnecting(false); setResult(done); onChanged(); }} />}
   {result === undefined && form && card.state !== "disconnected" && !reconnecting && <Group><Button variant="default" data-testid={`connections-${card.connector}-reconnect`} onClick={() => { setReconnecting(true); }}>Reconnect {card.label}</Button>{card.may.disconnect && <DisconnectButton card={card} onDone={onChanged} />}</Group>}
   {result === undefined && !form && card.may.disconnect && card.state !== "disconnected" && <Group><DisconnectButton card={card} onDone={onChanged} /></Group>}
  </Stack>
 </Card>;
}

/** The generic cards, below the three hand-built rows. Draws nothing while it reads, when this Rovara does not serve the route, or when no source needs a generic card. */
export function GenericConnections({ role }: { role: Role }): ReactNode {
 const api = useConnectionsApi(), query = useQueryClient();
 const key = connectionsKey([role]);
 const read = useQuery({ queryKey: key, queryFn: async () => genericCardsOf(await api.read()), retry: false, gcTime: 0, refetchOnWindowFocus: false });
 if (read.isPending || (read.isError && connectionsAbsent(read.error))) return null;
 if (read.isError) return <MantineAppearance><Stack gap="xs" data-testid="connections-generic-error"><Text role="alert"><VisibleText text={connectionWords(read.error)} /></Text><Group><Button variant="default" onClick={() => { void read.refetch(); }}>Try again</Button></Group></Stack></MantineAppearance>;
 const cards = read.data;
 if (cards.length === 0) return null;
 return <MantineAppearance><Stack gap="md" data-testid="connections-generic">
  <List listStyleType="none" m={0} p={0} spacing="md">{cards.map((card) => <List.Item key={card.connector}><CardView card={card} onChanged={() => { void query.invalidateQueries({ queryKey: key }); }} /></List.Item>)}</List>
 </Stack></MantineAppearance>;
}
