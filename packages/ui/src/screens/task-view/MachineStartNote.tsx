// The one line said while a task or setup waits for its machine and no step has started (text/machine-start.ts). Calm: muted text and a quiet dot. `stop` is the screen's own Stop, drawn beside the line once the wait is longer than usual.
import { useEffect, useState, type ReactNode } from "react";
import { Box, Group } from "@mantine/core";
import { machineStartWords } from "../../text/machine-start.js";
import { agoWords } from "./words.js";

/** The time now, read again every 15 s, so a line that says how long ago stays true when nothing else on the page changes. */
export function useClock(): number {
 const [now, setNow] = useState(() => Date.now());
 useEffect(() => { const tick = setInterval(() => { setNow(Date.now()); }, 15_000);return () => { clearInterval(tick); }; }, []);
 return now;
}

export function MachineStartNote({ startedAt, stop, now }: { startedAt: string | number | undefined; stop?: ReactNode; now?: number }) {
 const clock = useClock(), line = machineStartWords(startedAt, now ?? clock), since = startedAt === undefined ? NaN : new Date(startedAt).getTime();
 return <Group gap={8} my={8} fz="xs" c="dimmed" role="status" data-testid="machine-start" data-slow={line.slow ? "true" : "false"}>
  <Box component="span" w={8} h={8} bg="var(--rv-accent)" opacity={0.6} aria-hidden="true" style={{ borderRadius: "50%" }} />
  <span>{line.words}</span>{startedAt !== undefined && Number.isFinite(since) && <span data-testid="machine-start-since">Asked {agoWords(startedAt, new Date(now ?? clock))}.</span>}
  {line.slow && stop}
 </Group>;
}

/** The same words as text alone, for a place that already has its own paragraph (the work list's "Getting ready" card). */
export function MachineStartText({ startedAt }: { startedAt: string | number | undefined }) {
 return <>{machineStartWords(startedAt, useClock()).words}</>;
}
