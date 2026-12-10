// The one line said while a task or setup waits for its machine and no step has started (text/machine-start.ts). `stop` is the screen's own Stop, drawn beside the line once the wait is longer than usual.
import { useEffect, useState, type ReactNode } from "react";
import { machineStartWords } from "../../text/machine-start.js";
import "./task-view.css";

function useMinuteClock(): number {
 const [now, setNow] = useState(() => Date.now());
 useEffect(() => { const tick = setInterval(() => { setNow(Date.now()); }, 15_000);return () => { clearInterval(tick); }; }, []);
 return now;
}

export function MachineStartNote({ startedAt, stop, now }: { startedAt: string | number | undefined; stop?: ReactNode; now?: number }) {
 const clock = useMinuteClock(), line = machineStartWords(startedAt, now ?? clock);
 return <div className="rv-machine-start" role="status" data-testid="machine-start" data-slow={line.slow ? "true" : "false"}>
  <span className="rv-machine-start-dot" aria-hidden="true" />
  <span>{line.words}</span>
  {line.slow && stop}
 </div>;
}

/** The same words as text alone, for a place that already has its own paragraph (the work list's "Getting ready" card). */
export function MachineStartText({ startedAt }: { startedAt: string | number | undefined }) {
 return <>{machineStartWords(startedAt, useMinuteClock()).words}</>;
}
