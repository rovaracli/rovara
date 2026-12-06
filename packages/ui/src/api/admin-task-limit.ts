// The company's default task limit (owner decisions 2026-12-06, "task ceiling"): Cloud's `GET` and `PUT /v1/app/org/task-limit`. A company owner changes it; an admin reads it. The reader is total over untrusted data:
// a body that is not the shape is unreadable, and the page draws no figure it did not read.
export const TASK_LIMIT_PATH = "/v1/app/org/task-limit";
/** The most a task limit may be, in dollars (Code's hard maximum for a run). */
export const TASK_LIMIT_MAX_USD = 1000;
export interface TaskLimitRead {
 version: number; canChange: boolean;
 /** What the company saved; null: nothing saved, so Code's bootstrap applies. */
 defaultUsd: number | null;
 /** What a task of a project that sets none starts with. */
 ceilingUsd: number;
 /** What one "Keep going" adds, and how far the task's own owner may take it (twice the limit). */
 keepGoingStepUsd: number; ownerUpToUsd: number;
 /** The gateway's hard stop per task (null: none), and whether it leaves room for what the task's owner may approve. */
 hardStopUsd: number | null; hardStopHoldsRaises: boolean;
}
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const dollars = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
export function readTaskLimit(body: unknown): TaskLimitRead {
 if (!isRecord(body)) throw new Error("not a task limit");
 const { version, canChange, defaultUsd, ceilingUsd, keepGoingStepUsd, ownerUpToUsd, hardStopUsd, hardStopHoldsRaises } = body;
 if (typeof version !== "number" || !Number.isSafeInteger(version) || version < 0 || typeof canChange !== "boolean" || !(defaultUsd === null || dollars(defaultUsd)) || !dollars(ceilingUsd) || !dollars(keepGoingStepUsd) || !dollars(ownerUpToUsd)
  || !(hardStopUsd === null || dollars(hardStopUsd)) || typeof hardStopHoldsRaises !== "boolean") throw new Error("not a task limit");
 return { version, canChange, defaultUsd, ceilingUsd, keepGoingStepUsd, ownerUpToUsd, hardStopUsd, hardStopHoldsRaises };
}
/** Dollars typed by a person: "" is none (null), an amount above 0 up to the maximum with at most two decimals; undefined is "not an amount". */
export function parseTaskLimit(text: string): number | null | undefined {
 const t = text.trim();
 if (t === "") return null;
 if (!/^\d{1,4}(?:\.\d{1,2})?$/u.test(t)) return undefined;
 const usd = Number(t);
 return usd > 0 && usd <= TASK_LIMIT_MAX_USD ? usd : undefined;
}
