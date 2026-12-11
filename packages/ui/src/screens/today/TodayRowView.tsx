// One Today row (mocks 12-11 frames 01 and 02): the status word, what is asked (bold), why it came to this reader, the facts, and the main action ON the row. A low-risk Approve or Merge (Code says so with
// `needs.actionId`) is pressed here, through the task's one action door; a high-risk or problem item opens the task.
// Mantine components and style props only (the legacy-UI ratchet counts `rv-` class names and own CSS files). On a phone the row is one column: the ask takes the place of the status word and the buttons go full width.
import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Anchor, Box, Button as MButton, Group, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import type { TaskViewAction } from "@agentx/contracts/web";
import { ApiError } from "../../api/errors.js";
import { useActionDoor } from "../../api/task-view.js";
import { approvedByWords } from "../../api/home-extras.js";
import type { ProofCounts, TodayRow } from "../../api/today.js";
import { Button } from "../../design/Button.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";

/** Status by word and dot together, never colour alone. */
const DOT: Readonly<Record<string, string>> = { needs_you: "var(--rv-status-needs-you)", stopped: "var(--rv-status-stopped, var(--rv-status-failed))", done: "var(--rv-status-done)", working: "var(--rv-status-running)" };
const CHIP: Readonly<Record<string, readonly [string, string]>> = { ok: ["var(--rv-status-done-bg)", "var(--rv-status-done)"], warn: ["var(--rv-status-needs-you-bg)", "var(--rv-status-needs-you)"], bad: ["var(--rv-status-failed-bg)", "var(--rv-status-failed)"], none: ["var(--rv-bg-sunken, #eef0f4)", "var(--rv-text)"] };
const COUNTS: ReadonlyArray<readonly [keyof ProofCounts, string, string]> = [["proven", "Proven", "ok"], ["notProven", "Not proven", "none"], ["couldNotCheck", "Couldn't check", "warn"], ["failed", "Failed", "bad"]];
const LINE: CSSProperties = { margin: "2px 0 0", maxWidth: "64ch", overflowWrap: "anywhere" };
const dot = (background: string, hollow = false): CSSProperties => ({ display: "inline-block", width: 8, height: 8, borderRadius: "50%", flexShrink: 0, boxSizing: "border-box", background: hollow ? "transparent" : background, border: hollow ? "2px solid var(--rv-status-running)" : undefined });

function ProofChips({ counts }: { counts: ProofCounts }) {
 return <Group component="ul" gap={8} m={0} p={0} aria-label="Proof" data-testid="today-proof-counts" style={{ listStyle: "none" }}>{COUNTS.map(([key, label, tone]) => { const [background, color] = CHIP[counts[key] === 0 ? "none" : tone]!;return <li key={key} style={{ padding: "2px 12px", borderRadius: 999, fontSize: "var(--rv-font-sm)", background, color, fontVariantNumeric: "tabular-nums" }}>{label} {counts[key]}</li>; })}</Group>;
}

/** The main action pressed on the row: low risk only. A press that asks to be confirmed, or any failure, opens the task at the action instead of deciding blind. */
function DirectButton({ row, action, narrow }: { row: TodayRow & { sessionId: string; version: number }; action: TaskViewAction; narrow: boolean }) {
 const host = useAppHost(), query = useQueryClient(), door = useActionDoor(row.sessionId), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const open = () => { host.navigate(row.to + "?action=" + encodeURIComponent(action.id)); };
 async function press() {
  setBusy(true);setError(undefined);
  try {
   const answer = await door(action.id, row.version, crypto.randomUUID(), false);
   if (answer.pending !== undefined || answer.done !== true) { open();return; }
   if (answer.href !== undefined) { host.openExternal(answer.href);return; }
   await query.invalidateQueries({ queryKey: ["work"] });
  } catch (failure) { setError(failure instanceof ApiError ? failure.message : "Couldn't do this from here. Open the task."); }
  finally { setBusy(false); }
 }
 return <><Button variant="primary" busy={busy} onClick={() => { void press(); }} data-testid="today-action-direct" style={narrow ? { width: "100%" } : undefined}><VisibleText text={action.label} /></Button>{error !== undefined && <Text size="sm" c="dimmed" role="alert" data-testid="today-action-error"><VisibleText text={error} /> <Anchor component={Link} to={row.to}>Open the task</Anchor></Text>}</>;
}

function Actions({ row, narrow }: { row: TodayRow; narrow: boolean }) {
 const action = row.action, to = (id: string) => row.to + "?action=" + encodeURIComponent(id), full = narrow ? { width: "100%" } : {};
 return <Box style={{ display: "flex", flexDirection: "column", alignItems: narrow ? "stretch" : "flex-end", gap: 8, minWidth: narrow ? 0 : "8rem" }}>
  {!narrow && <Text size="sm" c="dimmed" component="span"><RelativeTime at={row.updatedAt} /></Text>}
  {action?.allowed === true && row.answers !== undefined
   // A question with answers Code sent: each is a button (and "Write an answer"); a choice opens the task at the question with that answer named in the address, so nothing is sent from here.
   ? <Box style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: narrow ? "stretch" : "flex-end" }} data-testid="today-answers">
    {row.answers.map(answer => <MButton key={answer} component={Link} to={to(action.id) + "&answer=" + encodeURIComponent(answer)} size="sm" {...full}><VisibleText text={answer} /></MButton>)}
    <MButton component={Link} to={to(action.id)} size="sm" variant="default" {...full}>Write an answer</MButton>
   </Box>
  : action !== undefined && (action.allowed
   ? row.direct === true && row.sessionId !== undefined && row.version !== undefined && action.href === undefined && action.confirm === undefined
    ? <DirectButton row={{ ...row, sessionId: row.sessionId, version: row.version }} action={action} narrow={narrow} />
    : action.href !== undefined && /^https:\/\//u.test(action.href)
     ? <MButton component="a" href={action.href} target="_blank" rel="noreferrer noopener" size="sm" data-testid="today-action" {...full}><VisibleText text={action.label} /><span aria-hidden="true">{" ↗"}</span></MButton>
     : <MButton component={Link} to={to(action.id)} size="sm" data-testid="today-action" {...full}><VisibleText text={action.label} /></MButton>
   : <Text size="sm" c="dimmed" ta={narrow ? "left" : "right"} maw={narrow ? undefined : "16rem"} data-testid="today-action-why-not"><VisibleText text={action.whyNot ?? "Someone else decides this."} /></Text>)}
  {action === undefined && !narrow && <MButton component={Link} to={row.to} size="sm" variant="default" aria-label={"Open " + row.title} {...full}>Open</MButton>}
  {action?.allowed === true && row.secondary !== undefined && row.secondary.length > 0 && <Box style={narrow ? { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } : { display: "flex", gap: 12, alignItems: "center", justifyContent: "flex-end" }}>
   {row.secondary.map((one, index) => one.allowed && (index === 0 || narrow
    ? <MButton key={one.id} component={Link} to={to(one.id)} size="sm" variant="default" {...full}><VisibleText text={one.label} /></MButton>
    : <Anchor key={one.id} component={Link} to={to(one.id)} size="sm" ta="center"><VisibleText text={one.label} /></Anchor>))}
  </Box>}
 </Box>;
}

/** The lines that say why a row is where it is: the place in line, or who decided. Home never lists who else can decide (owner decision 2026-12-11: a waiting plan shows only to the asker and the task's co-owners). */
function Notes({ row }: { row: TodayRow }) {
 const approved = approvedByWords(row.approvedBy);
 return <>
  {row.queue !== undefined && <Text size="sm" c="dimmed" style={LINE} data-testid="today-queue-line"><Text span fw={700} c="var(--rv-text)">{row.queue.place}</Text> {row.queue.rest}</Text>}
  {row.queue === undefined && (row.headline !== "" || approved !== undefined) && <Text size="sm" c="dimmed" style={LINE}>
   {approved !== undefined && <span data-testid="today-approved-by">{approved}. </span>}
   {row.headline !== "" && <VisibleText text={row.headline} />}
  </Text>}
  {row.reason !== undefined && <Text size="sm" c="dimmed" style={LINE} data-testid="today-reason"><VisibleText text={row.reason} /></Text>}
 </>;
}

export function TodayRowView({ row }: { row: TodayRow }) {
 const narrow = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false });
 const colour = DOT[row.status] ?? "var(--rv-text-muted)";
 return <Box component="li" data-status={row.status} data-has-ask={row.ask !== undefined || undefined} data-starting={row.starting === true || undefined} data-testid="today-row"
  style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "9.5rem minmax(0,1fr) auto", columnGap: 16, rowGap: 8, alignItems: "start", padding: narrow ? "16px 0" : "16px 4px", borderBottom: "1px solid var(--rv-border)" }}>
  {!(narrow && row.ask !== undefined) && <Group gap={8} wrap="nowrap" fz="sm" fw={600} pt={2} style={{ whiteSpace: "nowrap" }}>
   {row.word !== "" && <span aria-hidden="true" style={dot(colour, row.starting === true)} />}{row.word}
  </Group>}
  <Box miw={0}>
   {/* A phone leads with the ask (the mock's status slot); a computer names the task first and the ask under it. */}
   {narrow && row.ask !== undefined && <Text fw={600} m={0} mb={2} data-testid="today-ask" style={{ overflowWrap: "anywhere" }}><span aria-hidden="true" style={{ ...dot(colour), marginRight: 8 }} /><VisibleText text={row.ask} /></Text>}
   <Group gap={8} align="baseline" wrap="wrap" miw={0}>
    <Anchor component={Link} to={row.to} title={row.title} c="var(--rv-text)" fw={500} underline="hover" style={{ overflowWrap: "anywhere" }}><VisibleText text={row.title} /></Anchor>
    <Text span size="sm" c="dimmed"><VisibleText text={row.project} /></Text>
   </Group>
   {!narrow && row.ask !== undefined && <Text fw={600} m={0} mt={2} data-testid="today-ask" style={{ overflowWrap: "anywhere" }}><VisibleText text={row.ask} /></Text>}
   <Notes row={row} />
   {row.proofCounts !== undefined && <Group gap="sm" mt={8}><ProofChips counts={row.proofCounts} />{row.proofLine !== undefined && <Text span size="sm" c="dimmed" data-testid="today-proof">{row.proofLine}</Text>}</Group>}
   {row.proofCounts === undefined && row.proofLine !== undefined && <Text size="sm" c="dimmed" style={LINE}><span data-testid="today-proof">{row.proofLine}</span></Text>}
  </Box>
  <Actions row={row} narrow={narrow} />
 </Box>;
}
