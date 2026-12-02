import { useEffect, useState } from "react";
import { Text } from "@mantine/core";

/** A new worker machine takes about three minutes to start; after five the page says this is taking longer than usual. */
export const MACHINE_START_MS = 180_000;
export const MACHINE_LATE_MS = 300_000;
export const FIRST_UPDATE_WORDS = "A new machine is starting for this task. That usually takes about 3 minutes, and the agent's first update appears here when it is ready.";
export const FIRST_UPDATE_LATE_WORDS = "Still waiting for the agent's first update. A new machine usually takes about 3 minutes to start, so this is taking longer than usual.";
export const RESTART_WORDS = "Your decision is in. The task's machine may have stopped while it waited for you, so a new one may need to start to carry on. That usually takes about 3 minutes.";
/** A task that waited this long for a person may have lost its machine meanwhile (the worker stops after about 8 minutes idle). */
export const RESTART_AFTER_WAIT_MS = 300_000;

function useNow(everyMs = 10_000): number {
 const [now, setNow] = useState(() => Date.now());
 useEffect(() => { const tick = setInterval(() => { setNow(Date.now()); }, everyMs);return () => { clearInterval(tick); }; }, [everyMs]);
 return now;
}

/** Said while a task that has just started shows no line yet: a machine is starting, and about how long that takes. */
export function FirstUpdateNote({ startedAt }: { startedAt: string }) {
 const now = useNow(), since = now - Date.parse(startedAt);
 return <Text size="sm" c="dimmed" role="status" mt="sm" data-testid="session-stream-empty">{Number.isFinite(since) && since >= MACHINE_LATE_MS ? FIRST_UPDATE_LATE_WORDS : FIRST_UPDATE_WORDS}</Text>;
}

/** What the person decided a task's plan, and when: the page then says a worker may be starting while no new line has come in. */
export type DecidedWhile = { at: number; waitedMs: number; lines: number };
export const decidedWhile = (cardCreatedAt: string | undefined, lines: number, at = Date.now()): DecidedWhile => {
 const waited = cardCreatedAt === undefined ? NaN : at - Date.parse(cardCreatedAt);
 return { at, waitedMs: Number.isFinite(waited) ? waited : 0, lines };
};

/** Said after an approval that came after a long wait, until the task's next line arrives (or five minutes pass). */
export function RestartNote({ decided, lines }: { decided: DecidedWhile | undefined; lines: number }) {
 const now = useNow();
 if (decided === undefined || decided.waitedMs < RESTART_AFTER_WAIT_MS || lines > decided.lines || now - decided.at >= MACHINE_LATE_MS) return null;
 return <Text size="sm" c="dimmed" role="status" mt="sm" data-testid="session-stream-restarting">{RESTART_WORDS}</Text>;
}
