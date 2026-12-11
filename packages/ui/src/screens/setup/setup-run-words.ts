// What the checklist says about the project's Get ready run, from the real run Code reports (`setupRun.status`), never from a guess: "No setup is saved yet" only when there was no run.
import { spentWords, type ProjectSetupChecklist } from "@agentx/contracts/web";

type SetupRun = ProjectSetupChecklist["setupRun"];

/** What an ended run cost, as Code reports it (its own cents), in the one money form; nothing when Code sent no cost. */
function costWords(run: SetupRun): string {
 const cents = run.costCents;
 return cents === undefined || !Number.isSafeInteger(cents * 10_000) ? "" : ` It cost ${spentWords(cents * 10_000)}.`;
}

/** The run's one line: its result when one ended (with what it cost), that it is going now, or that nothing is saved because nothing ran. */
export function lastRunLine(run: SetupRun): string {
 switch (run.status) {
  case "running": return "Rovara is getting the project ready now.";
  case "ready": return `Last run: ready.${costWords(run)}`;
  case "failed": return `Last run: failed.${costWords(run)}`;
  default: return "No setup is saved yet.";
 }
}

/** The broker's own fixed sentence for a run that failed (never a log line or a model's words), when there is one to show. */
export function lastRunFailure(run: SetupRun): string | undefined {
 return run.status === "failed" && typeof run.failure === "string" && run.failure !== "" ? run.failure : undefined;
}
