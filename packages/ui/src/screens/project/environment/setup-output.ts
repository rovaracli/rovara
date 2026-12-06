// What a setup run's own output says a project needs, found in the words Code wrote (the run's readiness detail, notes, asks, report and the commands' output): a project secret that is not set, and a service (a database)
// that has to be running. Cloud reads the words only to point at the right next step; it never invents a name, and it never keeps or shows a value.
import type { RunJournal, RunView } from "@agentx/contracts/web";
import { PROJECT_SECRET_NAME } from "@agentx/contracts/web";

/** Code's sentences for a missing secret: "X is missing. Add it as a project secret in Rovara" (a check's output) and "This line needs the project secret X, Y, which are not set" (a setup line). */
export function missingSecretNames(text: string): string[] {
 const found: string[] = [], add = (name: string) => { if (PROJECT_SECRET_NAME.test(name) && !found.includes(name)) found.push(name); };
 for (const match of text.matchAll(/\b([A-Z][A-Z0-9_]{1,63}) is missing\.? Add it as a project secret/gu)) add(match[1]!);
 for (const match of text.matchAll(/needs the project secrets? ([A-Z][A-Z0-9_]*(?:, [A-Z][A-Z0-9_]*)*),? which (?:is|are) not set/gu)) for (const name of match[1]!.split(", ")) add(name);
 return found;
}
/** Whether the output says a service has to be running first: a connection setting that is not set together with a "start the DB" or `docker compose up` line. */
export function needsServiceText(text: string): boolean {
 return /\bStart the (?:DB|database)\b/iu.test(text) || (/docker[ -]compose up\b/iu.test(text) && /\b[A-Z][A-Z0-9_]*(?:_URL|_HOST|_DSN) is (?:not set|missing)\b/u.test(text));
}
// Control characters and terminal colour codes are what this strips from a command's output.
// eslint-disable-next-line no-control-regex
const ENDS = /[\u0000-\u0008\u000b-\u001f\u007f]|\u001b\[[0-9;?]*[ -/]*[@-~]/gu;
/** Every sentence of the run that can carry the output, as one text. */
export function setupWords(view: Pick<RunView, "repos" | "report">, journal: Pick<RunJournal, "entries"> | undefined): string {
 const parts: string[] = [];
 for (const repo of view.repos) {
  parts.push(repo.readiness.detail, ...repo.notes);
  for (const ask of repo.asks) parts.push(ask.why ?? "", ask.kind === "secret" && ask.name !== undefined ? `${ask.name} is missing. Add it as a project secret` : "");
 }
 for (const action of view.report?.actionRequired ?? []) parts.push(action.words);
 for (const entry of journal?.entries ?? []) parts.push(entry.command, entry.tail ?? "");
 return parts.join("\n").replace(ENDS, "");
}
/** What the setup output says is needed. */
export function setupNeeds(view: Pick<RunView, "repos" | "report">, journal: Pick<RunJournal, "entries"> | undefined): { secrets: string[]; service: boolean } {
 const words = setupWords(view, journal);
 return { secrets: missingSecretNames(words), service: needsServiceText(words) };
}
/** What the page shows for a setup's needs: secrets still to add (names already saved left out) and whether a service is needed. */
export interface SetupNeedsRead { secrets: readonly string[]; service: boolean }
