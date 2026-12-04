import type { LessonItem } from "../../api/learned.js";
import { RETIRED_STATUS, reasonWords } from "../../api/learned.js";
import { becameWords } from "../../api/graduation.js";
import { approvalWords, skillStatus, waitingForApproval, type SkillRow } from "../../api/skills.js";

/**
 * What changed in How we work, drawn only from what Rovara Code serves today:
 *  - rules: each published version of the project's rules (who, when, the note);
 *  - lessons: the ones people kept (Code's last-change time) and the ones retired, dropped or lapsed (when they became a rule, a check or a skill, that time);
 *  - skills: where each skill stands now (the skill list has no dates or earlier versions).
 * AI model changes are not recorded anywhere Code serves, so nothing is made up for them.
 */
export type HistoryKind = "rules" | "lesson" | "skill";
export interface HistoryEntry { key: string; kind: HistoryKind; text: string; detail?: string | undefined; by?: string | undefined; at?: number | undefined; live?: boolean }
export interface RuleVersion { version: number; note?: string | undefined; publishedBy?: string | undefined; publishedAt?: string | undefined; current?: boolean | undefined }

export const KIND_WORDS: Record<HistoryKind, string> = { rules: "Rules", lesson: "Lesson", skill: "Skill" };
const parsed = (iso: string | undefined): number | undefined => { const time = iso === undefined ? Number.NaN : Date.parse(iso);return Number.isNaN(time) ? undefined : time; };

export function ruleEntries(versions: readonly RuleVersion[]): HistoryEntry[] {
  return versions.map((version) => ({
    key: "rules:" + String(version.version), kind: "rules" as const, text: version.note ?? `Rules changed to version ${String(version.version)}`,
    detail: `Version ${String(version.version)}`, ...(version.publishedBy === undefined ? {} : { by: version.publishedBy }), ...(parsed(version.publishedAt) === undefined ? {} : { at: parsed(version.publishedAt) }), live: version.current === true,
  }));
}
/** Kept lessons carry Code's last-change time: it is when the lesson last changed, not a recorded "kept on" date. */
export function keptEntries(lessons: readonly LessonItem[]): HistoryEntry[] {
  return lessons.map((lesson) => ({ key: "kept:" + lesson.id, kind: "lesson" as const, text: `Kept: ${lesson.title}`, at: lesson.updatedAt }));
}
export function retiredEntries(lessons: readonly LessonItem[]): HistoryEntry[] {
  return lessons.map((lesson) => {
    const reason = reasonWords(lesson.rejectedReason), status = RETIRED_STATUS[lesson.status] ?? "No longer used";
    const text = lesson.became === undefined ? `${status}: ${lesson.title}` : `${lesson.title}: ${becameWords(lesson.became.kind)}`;
    return { key: "retired:" + lesson.id, kind: "lesson" as const, text, ...(lesson.became === undefined && reason !== undefined ? { detail: reason } : {}), at: lesson.became !== undefined && lesson.became.at > 0 ? lesson.became.at : lesson.updatedAt };
  });
}
export function skillEntries(skills: readonly SkillRow[]): HistoryEntry[] {
  return skills.map((skill) => ({ key: "skill:" + skill.name, kind: "skill" as const, text: `${skill.name}: ${skillStatus(skill)}`, ...(waitingForApproval(skill) ? { detail: approvalWords(skill) } : {}) }));
}
/** Dated entries, newest first; the skills, which have no date, follow. */
export function sortHistory(entries: readonly HistoryEntry[]): HistoryEntry[] {
  return [...entries.filter((entry) => entry.at !== undefined).sort((a, b) => b.at! - a.at!), ...entries.filter((entry) => entry.at === undefined)];
}
/** A time as a plain date in the viewer's own zone ("15 Nov 2026"). */
export const dayWords = (at: number): string => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
