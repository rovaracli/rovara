/**
 * What each number badge counts, in one place (G1204-114). The sidebar badge says it as its accessible name, and the page the badge opens shows the same words as a visible chip, so the meaning does not
 * depend on a hover (a touch screen has none). Today's number is what waits on the person (decisions, questions, tasks, and for an admin the projects that need one); the Inbox and its number are gone.
 */
export const homeCountWords = (count: number): string => `${String(count)} ${count === 1 ? "thing needs" : "things need"} you`;
/**
 * The one badge (12-13 Today design): what waits for this person on Today, "3 things need you", and, when at least one of the "Needs you" rows is new since they last looked, ", 1 new". The number alone is hidden from
 * screen readers; this is its name. Up to 99 the number is exact, then "99+".
 */
export const todayBadgeWords = (count: number, fresh: number): string => `${count > 99 ? "99+" : String(count)} ${count === 1 ? "thing needs" : "things need"} you${fresh > 0 ? `, ${String(fresh)} new` : ""}`;
