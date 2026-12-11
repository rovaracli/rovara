/**
 * What each number badge counts, in one place (G1204-114). The sidebar badge says it as its accessible name, and the page the badge opens shows the same words as a visible chip, so the meaning does not
 * depend on a hover (a touch screen has none). Home's number is what waits on the person (decisions, questions, tasks); Inbox's is the updates they have not read.
 */
export const homeCountWords = (count: number): string => `${String(count)} ${count === 1 ? "thing needs" : "things need"} you`;
/** Code counts at most 10 unread rows for the badge (it checks no more), so ten or more reads "9+". */
export const inboxCountShown = (count: number): string => (count > 9 ? "9+" : String(count));
export const inboxCountWords = (count: number): string => `${inboxCountShown(count)} unread ${count === 1 ? "update" : "updates"}`;
