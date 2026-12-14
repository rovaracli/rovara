// One "Waiting on others" row (C1 of the 12-13 Today design): ONE line, no buttons column. It leads with who the task waits on and for what, in Code's own sentence ("Waiting on Dana to approve the plan"), then the task, its
// project and how long it has waited. Over two working days the age turns amber (and says "waiting 2 days" in words, never colour alone). Where Code offers a reminder (`task.remind-admins`) the line ends with a small
// Remind button and, once admins were reminded, says when ("Reminded 3 h ago") so nobody sends them twice. Where Code offers none the row just opens the task.
import { useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Anchor, Box, Group, Text, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ApiError } from "../../api/errors.js";
import { useActionDoor } from "../../api/task-view.js";
import type { TodayRow } from "../../api/today.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText } from "../../design/VisibleText.js";
import { VisuallyHidden } from "../../design/VisuallyHidden.js";

export const WAITING_WORDS = Object.freeze({ remind: "Remind", reminded: "Reminded", justNow: "just now", failed: "Couldn't send the reminder." });
/** After this many working days a waiting row shows its age in amber. */
export const WAITING_AMBER_WORKING_DAYS = 2;

/** Whole working days (Monday to Friday) between two moments. */
export function workingDaysBetween(from: number, to: number): number {
 let days = 0;
 for (let cursor = new Date(from); cursor.getTime() + 864e5 <= to; cursor = new Date(cursor.getTime() + 864e5)) { const weekday = cursor.getDay();if (weekday !== 0 && weekday !== 6) days += 1; }
 return days;
}
/** How long a row has waited, in plain words: "12 min", "5 h", "2 days". */
export function waitedWords(from: number, now: number): string {
 const minutes = Math.max(0, Math.floor((now - from) / 60_000));
 if (minutes < 60) return `${String(minutes)} min`;
 if (minutes < 1440) return `${String(Math.floor(minutes / 60))} h`;
 const days = Math.floor(minutes / 1440);
 return `${String(days)} ${days === 1 ? "day" : "days"}`;
}

function Remind({ row, remind }: { row: TodayRow & { sessionId: string; version: number }; remind: NonNullable<TodayRow["remind"]> }) {
 const query = useQueryClient(), door = useActionDoor(row.sessionId), [busy, setBusy] = useState(false), [sentAt, setSentAt] = useState<number>(), [error, setError] = useState<string>();
 async function press() {
  setBusy(true);setError(undefined);
  try {
   const answer = await door(remind.id, row.version, crypto.randomUUID(), false);
   if (answer.done === true) { setSentAt(Date.now());await query.invalidateQueries({ queryKey: ["work"] }); }
   else setError(WAITING_WORDS.failed);
  } catch (failure) { setError(failure instanceof ApiError ? failure.message : WAITING_WORDS.failed); }
  finally { setBusy(false); }
 }
 const last = sentAt ?? (row.remindedAt === undefined ? undefined : Date.parse(row.remindedAt));
 return <Group gap={8} wrap="nowrap">
  {last !== undefined && <Text size="sm" c="dimmed" data-testid="waiting-reminded">{WAITING_WORDS.reminded} {sentAt !== undefined ? WAITING_WORDS.justNow : <RelativeTime at={last} />}</Text>}
  <UnstyledButton fz="sm" fw={600} c="var(--rv-accent-text)" td="underline" disabled={busy} onClick={() => { void press(); }} aria-label={`${WAITING_WORDS.remind}: ${row.title}`} data-testid="waiting-remind">{WAITING_WORDS.remind}</UnstyledButton>
  {error !== undefined && <Text size="sm" c="dimmed" role="alert" data-testid="waiting-remind-error"><VisibleText text={error} /></Text>}
 </Group>;
}

export function WaitingRow({ row, now }: { row: TodayRow; now: number }) {
 const narrow = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false }), waited = Date.parse(row.updatedAt), amber = Number.isFinite(waited) && workingDaysBetween(waited, now) >= WAITING_AMBER_WORKING_DAYS, words = Number.isFinite(waited) ? waitedWords(waited, now) : undefined;
 return <Box component="li" data-testid="waiting-row" data-row-id={row.id} data-status="waiting" data-amber={amber || undefined} py="xs" px={4} style={{ borderBottom: "1px solid var(--rv-border)" }}>
  <Group justify="space-between" align="baseline" gap="sm" wrap="wrap">
   <Group gap={8} align="baseline" wrap="wrap" miw={0} flex="1 1 18rem">
    {/* A phone wraps to two lines: who and what on the first, the task and its age on the second. */}
    <Text span fw={500} data-testid="waiting-on" style={{ overflowWrap: "anywhere", ...(narrow ? { flexBasis: "100%" } : {}) }}><VisibleText text={row.waitingOn ?? row.word} /></Text>
    {!narrow && <Text span c="dimmed" aria-hidden="true">·</Text>}
    <Anchor component={Link} to={row.to} title={row.title} c="var(--rv-text)" underline="hover" style={{ overflowWrap: "anywhere" }}><VisibleText text={row.title} /></Anchor>
    <Text span size="sm" c="dimmed"><VisibleText text={row.project} /></Text>
    {words !== undefined && <Text span size="sm" c={amber ? "var(--rv-status-needs-you)" : "dimmed"} fw={amber ? 600 : 400} data-testid="waiting-age"><VisuallyHidden>waiting </VisuallyHidden>{words}</Text>}
   </Group>
   {row.remind !== undefined && row.sessionId !== undefined && row.version !== undefined && <Remind row={{ ...row, sessionId: row.sessionId, version: row.version }} remind={row.remind} />}
  </Group>
 </Box>;
}
