// Where a task came from, in Code's own words ("Slack", "the web app", "the CLI", "Linear", "Jira", "GitHub", or the name of an MCP tool). Code's optional top-level `startedFrom` on the task read.
// It is shown as plain text (React escapes it) and read tolerantly: anything that is not a readable string leaves it out, and no placeholder is drawn for a task that does not say.

/** The longest place a task is said to have come from; a longer one is cut at this length with an ellipsis. */
export const STARTED_FROM_MAX = 40;
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** Code's `startedFrom` as one line of plain text: no control or format character, spaces collapsed, trimmed, cut to the cap. undefined when it is not a string or nothing readable is left. */
export function startedFromText(value: unknown): string | undefined {
 if (typeof value !== "string") return undefined;
 const clean = value.replace(/[\r\n\t\u2028\u2029]+/gu, " ").replace(UNSAFE, "").replace(/ {2,}/gu, " ").trim();
 if (clean === "") return undefined;
 const characters = [...clean];
 return characters.length <= STARTED_FROM_MAX ? clean : `${characters.slice(0, STARTED_FROM_MAX - 1).join("").trimEnd()}…`;
}

/** The line the task page says ("Started from Slack"), or undefined for a task that does not say where it came from. */
export const startedFromLine = (task: { startedFrom?: string | undefined }): string | undefined => (task.startedFrom === undefined ? undefined : "Started from " + task.startedFrom);
