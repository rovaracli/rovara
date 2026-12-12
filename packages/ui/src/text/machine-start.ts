// A new setup or task waits for a fresh machine to boot before its first step starts. Until that first step, the task page, the work list row and the Get ready run say so in one
// calm line instead of "Rovara is working… 0 of 4 steps done"; after 10 minutes the line says it is taking longer than usual (the Stop button beside it is the screen's own). UI only: Code sends no booting phase.

/** The one name for a task before its first step (its machine and workspace are being prepared): the status chip, the Now bar, the work list, the setup banner and the activity's prepare step all say it, never "Setting up" or "Getting the project ready" beside it (W1211-06). */
export const GETTING_READY_WORDS = "Getting ready";
export const MACHINE_START_WORDS = "Starting a machine for this work.";
export const MACHINE_SLOW_WORDS = "This is taking longer than usual.";
/** After this long without a first step, the line says it is taking longer than usual. */
export const MACHINE_SLOW_MS = 600_000;

/** The line while no step has started: `startedAt` is when the work was asked for (an ISO time or epoch ms); an unreadable time reads as just started. */
export function machineStartWords(startedAt: string | number | undefined, now: number): { words: string; slow: boolean } {
 const at = typeof startedAt === "number" ? startedAt : startedAt === undefined ? NaN : Date.parse(startedAt);
 const slow = Number.isFinite(at) && now - at >= MACHINE_SLOW_MS;
 return { words: slow ? MACHINE_SLOW_WORDS : MACHINE_START_WORDS, slow };
}
