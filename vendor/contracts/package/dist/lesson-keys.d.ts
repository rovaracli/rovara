import { type OrgId } from "./browser-ids.js";
export interface LessonKey {
    pk: string;
    sk: string;
}
/** The project segment of a partition for a row that belongs to no project. A project name starts with a letter, so this never collides. */
export declare const TEAM_RECORD_NO_PROJECT = "_workspace";
/** The partition holding one project's lessons, load manifests and learning settings in one company. */
export declare function teamRecordPk(orgId: OrgId, project?: string): string;
export declare function lessonKey(orgId: OrgId, project: string, lessonId: string): LessonKey;
export declare const LESSON_SK_PREFIX = "LESSON#";
export declare function lessonVersionKey(orgId: OrgId, project: string, lessonId: string, version: number): LessonKey;
/** The project's lesson-set version counter (monotonic; a load manifest records it so a task's context can be reproduced). */
export declare function lessonSetKey(orgId: OrgId, project: string): LessonKey;
/** What the agent loaded for one stage dispatch. An eval run writes `EVALLOAD#` instead, so the live counters never see it. */
export declare function loadManifestKey(orgId: OrgId, project: string, taskId: string, stage: string, round: number, evalRun?: boolean): LessonKey;
/** The project's learning mode (Off, Collect, Suggest, On), where the settings writer stores it. */
export declare function learningModeKey(orgId: OrgId, project: string): LessonKey;
/** The company lock on the learning mode, in the company's own (project-less) partition. */
export declare function learningModeLockKey(orgId: OrgId): LessonKey;
/** A hash of a text for a key segment (so a `#` in it can't move a key boundary). */
export declare const lessonKeyHash: (text: string) => string;
/** A lesson waiting for people is dropped after this many days; a change that nobody approved does not wait for ever. */
export declare const LESSON_APPROVAL_TTL_DAYS = 7;
/** The queue a finished task's reflection waits in, and its dead-letter queue. */
export declare const LESSONS_REFLECT_QUEUE = "lessons-reflect";
export declare const LESSONS_REFLECT_DEAD_LETTER_QUEUE = "lessons-reflect-dead";
/** A reflection that is received five times lands in the dead-letter queue. */
export declare const LESSONS_REFLECT_MAX_RECEIVES = 5;
/** A reflection that failed before anything was spent is tried again at most this many times, each after the backoff below. */
export declare const LESSONS_REFLECT_MAX_ATTEMPTS = 3;
/** The wait before a failed message becomes visible again, by how many times it has been received (the last figure holds for every later receive). */
export declare const LESSONS_REFLECT_RETRY_BACKOFF_SECONDS: readonly [60, 300, 900];
/** A reflection's lease lasts the worker's timeout and this much more; a lease past it belongs to a worker that died. */
export declare const LESSONS_REFLECT_LEASE_GRACE_SECONDS = 60;
/** How long the model step may take, and the work around it: the work stops starting model calls at the deadline. */
export declare const LESSONS_BROKER_MODEL_WAIT_SECONDS = 130;
export declare const LESSONS_WORKER_TIMEOUT_SECONDS = 300;
export declare const LESSONS_WORKER_DEADLINE_SECONDS = 240;
export declare const LESSONS_REFLECT_VISIBILITY_SECONDS: number;
