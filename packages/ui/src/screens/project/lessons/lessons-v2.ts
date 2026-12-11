// The Lessons page, second version (mocks 12-11 frame 07): the words of a card's one meta line and of an in-use row, from what Code sends today.
// The repeat count ("Seen 4 times") is the one field Code has not shipped; it is read here, from the lesson's loose keys, and drawn only when present.
import type { LessonItem } from "../../../api/learned.js";
import { fromWords } from "../../../api/learned.js";

export const LESSON_TABS = [["noticed", "Noticed"], ["waiting", "Waiting for you"], ["in-use", "In use"], ["removed", "Removed"]] as const;
export type LessonTab = (typeof LESSON_TABS)[number][0];
export const isLessonTab = (value: unknown): value is LessonTab => LESSON_TABS.some(([id]) => id === value);
/** The provisional name of the repeat count on a lesson (Code lane M). */
export const SEEN_TIMES_FIELD = "seenTimes";
const plural = (n: number, one: string, many = one + "s") => `${String(n)} ${n === 1 ? one : many}`;
export function seenTimes(lesson: unknown): number | undefined {
 const value = typeof lesson === "object" && lesson !== null ? (lesson as Record<string, unknown>)[SEEN_TIMES_FIELD] : undefined;
 return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
}
/** The one meta line of a waiting card: "Seen 4 times · from 3 tasks · From Sam's correction · needs one maintainer's OK". Every part appears only when it is known. */
export function metaLine(lesson: LessonItem): string {
 const seen = seenTimes(lesson), needs = lesson.needs;
 const approval = needs === undefined || needs.required < 2 ? "needs one maintainer's OK" : needs.have >= 1 ? `needs one more person's OK${needs.first === undefined ? "" : `, ${needs.first.name} approved first`}` : "needs two people's OK";
 return [seen === undefined ? undefined : `Seen ${plural(seen, "time")}`, lesson.supportTasks > 0 ? `from ${plural(lesson.supportTasks, "task")}` : undefined, fromWords(lesson), approval].filter((part): part is string => part !== undefined).join(" · ");
}
const DAY = 864e5;
/** "last 2 days ago" for the time a lesson was last given to a task, when Code says. */
export function lastUsedWords(lastUsedAt: number | undefined, now: number): string | undefined {
 if (lastUsedAt === undefined) return undefined;
 const days = Math.floor((now - lastUsedAt) / DAY);
 return days <= 0 ? "last today" : days === 1 ? "last yesterday" : days < 14 ? `last ${String(days)} days ago` : days < 60 ? `last ${String(Math.floor(days / 7))} weeks ago` : `last ${String(Math.floor(days / 30))} months ago`;
}
/** What an in-use row says under Helped: "7 tasks · last 2 days ago" (the tasks it was given to), else how often it was loaded. */
export function helpedWords(lesson: LessonItem, now: number): string {
 const used = lesson.usedInTasks !== undefined ? plural(lesson.usedInTasks, "task") : lesson.counters.loaded > 0 ? `loaded ${plural(lesson.counters.loaded, "time")}` : "not used yet";
 return [used, lastUsedWords(lesson.lastUsedAt, now)].filter((part): part is string => part !== undefined).join(" · ");
}
