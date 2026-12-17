import type { SetupOutcome } from "./setup-outcome.js";
/** The registry a restore could not reach: its name as a person says it, and the host the manager tried when the text names one. */
export interface SetupNetworkBlock {
    registry: string;
    host?: string;
}
/**
 * The registry the failing step could not reach, or undefined when the failure is anything else (a step that exited for its own reasons, a registry that answered with a refusal, an address that is not a registry).
 * Reads the stored fields through the same scrubbers the task page reads them with; the host it returns is only letters, digits, dots and hyphens.
 */
export declare function setupNetworkBlockOf(outcome: SetupOutcome | undefined): SetupNetworkBlock | undefined;
/**
 * The same reader for the text of one failing step: its command and the end of its output. Each line that says the name or the connection failed is read ON ITS OWN, never with the lines around it (a build that printed a registry's
 * name and later failed to reach a database is not a registry failure):
 *   - a known registry host on that line decides it;
 *   - else the manager's own command (`dotnet restore`, `pip install`, `npm ci`) names the ecosystem, and the line is a name-resolution failure or names the address it tried, never an address of this machine;
 *   - else the manager's own output names the ecosystem and the line names the address it tried (a company's own mirror).
 * The host shown is only ever a name found in the text; for a line that names none, the lines beside it may.
 */
export declare function networkBlockOfText(text: string, command?: string): SetupNetworkBlock | undefined;
