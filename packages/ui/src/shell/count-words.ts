/**
 * What each number badge counts, in one place (G1204-114). The sidebar badge says it as its accessible name, and the page the badge opens shows the same words as a visible chip, so the meaning does not
 * depend on a hover (a touch screen has none). Home's number is what waits on the person (decisions, questions, tasks); Inbox's is the updates they have not read.
 */
export const homeCountWords = (count: number): string => `${String(count)} ${count === 1 ? "thing needs" : "things need"} you`;
export const inboxCountWords = (count: number): string => `${String(count)} unread ${count === 1 ? "update" : "updates"}`;
