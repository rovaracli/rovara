/**
 * Web task channel K6: Rovara Code writes some of its sentences for a task that lives in a Slack thread ("in the task's Slack thread or on the task page", "in the thread").
 * A task started and kept on the web (a GitHub, Cloud or any other sign-in) has no thread, so the same sentence is shown with the ways that exist for it. A task that does have
 * a thread keeps Code's words exactly. Only these phrases are changed, each by its own rule; any other sentence is shown as Code wrote it. `tests/web/task-words.test.ts` reads every
 * one of Code's block reasons through this, so a new reason that names Slack or a thread cannot reach a task without one.
 */
import { rovaraWords } from "./rovara-words.js";
const RULES: ReadonlyArray<readonly [RegExp, string]> = [
 [/ \(in the task's Slack thread or on the task page\)/gu, " (on the task page)"],
 [/ in the thread\./gu, " on the task page."],
];
export function taskWords(text: string, hasThread: boolean): string {
 // Code keeps some block reasons in its old "AgentX" wording; the app says Rovara, thread or not.
 const said = rovaraWords(text);
 return hasThread ? said : RULES.reduce((words, [pattern, replacement]) => words.replace(pattern, replacement), said);
}

/**
 * Code's "Next" line for a plan priced from its own plan reads "Builds in 20 to 45 minutes, This plan: usually about $1.20, up to $2.80, and opens a pull request": a comma and a capital in the middle of one sentence.
 * It is said as one sentence ("Builds in 20 to 45 minutes, usually about $1.20, up to $2.80, and opens a pull request"). Any other line is returned as it was. Display only: the marked text is what tells a priced plan.
 */
export const nextWords = (text: string): string => onceTime(text.replace(/,\s*This plan:\s*/u, ", "));
const TIME_PHRASE = /\b(?:about )?\d+(?: to \d+)? minutes?\b/u;
/** The time a build takes is said once: "Builds in 12 to 25 minutes, about $1.20 to $3.10, 12 to 25 minutes, and opens a pull request" repeats it after the price, and the second one goes. */
function onceTime(text: string): string {
 const first = TIME_PHRASE.exec(text);
 if (first === null) return text;
 const end = first.index + first[0].length, again = new RegExp(",\\s*" + first[0].replace(/[.*+?^${}()|[\]\\]/gu, "\\$&") + "(?![\\w])", "gu");
 return text.slice(0, end) + text.slice(end).replace(again, "");
}
