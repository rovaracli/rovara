// The one line said while a task or setup waits for its machine and no step has started (text/machine-start.ts). Calm: muted text and a quiet dot. `stop` is the screen's own Stop, drawn beside the line once the wait is longer than usual.
import { useEffect, useState, type ReactNode } from "react";
import { Box, Group } from "@mantine/core";
import { machineStartWords } from "../../text/machine-start.js";

function useMinuteClock(): number {
 const [now, setNow] = useState(() => Date.now());
 useEffect(() => { const tick = setInterval(() => { setNow(Date.now()); }, 15_000);return () => { clearInterval(tick); }; }, []);
 return now;
}

export function MachineStartNote({ startedAt, stop, now }: { startedAt: string | number | undefined; stop?: ReactNode; now?: number }) {
 const clock = useMinuteClock(), line = machineStartWords(startedAt, now ?? clock);
 return <Group gap={8} my={8} fz="xs" c="var(--rv-muted, #5b6778)" role="status" data-testid="machine-start" data-slow={line.slow ? "true" : "false"}>
  <Box component="span" w={8} h={8} bg="var(--rv-accent, #244fc2)" opacity={0.6} aria-hidden="true" style={{ borderRadius: "50%" }} />
  <span>{line.words}</span>
  {line.slow && stop}
 </Group>;
}

/** The same words as text alone, for a place that already has its own paragraph (the work list's "Getting ready" card). */
export function MachineStartText({ startedAt }: { startedAt: string | number | undefined }) {
 return <>{machineStartWords(startedAt, useMinuteClock()).words}</>;
}
