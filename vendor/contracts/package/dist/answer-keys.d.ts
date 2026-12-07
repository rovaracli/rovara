import { type OrgId } from "./browser-ids.js";
import { type WikiKey } from "./wiki-keys.js";
/** The partition of the company's per-person answer counters. */
export declare const answerRatePartition: (orgId: OrgId) => string;
/** One person's counter for one hour (`windowStart` in milliseconds, a whole hour). */
export declare const answerRateKey: (orgId: OrgId, personId: string, windowStart: number) => WikiKey;
/** The partition of the company's per-person start box suggestion counters (L4-HC): `ORG#<company>#START_SUGGEST_RATE`, one row per project, person and hour. Ids only, never words. */
export declare const startSuggestRatePartition: (orgId: OrgId) => string;
/** The sort-key prefix of one person's counters on one project (every hour of it): the company is the partition, the project and the person are both in the key. A typing hint's counters (`kind: "hint"`) sit under `HINT#` after the project: no person id (letters, digits, `_`, `.`, `-`) can make a hint row look like a row of the press of Start, or the other way round. */
export declare const startSuggestRatePrefix: (project: string, personId: string, kind?: "suggest" | "hint") => string;
/** One person's counter on one project for one hour (`windowStart` in milliseconds, a whole hour). */
export declare const startSuggestRateKey: (orgId: OrgId, project: string, personId: string, windowStart: number, kind?: "suggest" | "hint") => WikiKey;
/** The sort-key family of thread memory inside a project's wiki partition. */
export declare const ANSWER_THREAD_SK = "THREAD#";
/** A thread's row. `scope` keeps a private thread apart: a person's own thread id is hashed with the person, so another person who guesses the id reads a different (empty) thread. */
export declare function answerThreadKey(orgId: OrgId, project: string, threadId: string, scope: {
    personId: string;
} | "shared"): WikiKey;
/** The id of an answer record: the same company, project, person and request id give the same id, so a repeat is the same answer. */
export declare function answerIdFor(orgId: OrgId, project: string, personId: string, requestId: string): string;
