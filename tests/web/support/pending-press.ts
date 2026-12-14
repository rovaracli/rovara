// The strict v1 pending-press and accepted-answer readers the merge section once used (deleted with the old task page, owner 12-13). The shared action-record machinery in packages/ui/src/safe-action.ts is
// still live (Close task, PR feedback, the Work queue), and its tests need a real pair of readers, so they keep this copy.
import { type ActionSubject, type ActionPendingState } from "../../../packages/ui/src/safe-action.js";
import { PENDING_STALE_MS } from "../../../packages/ui/src/safe-action.js";
/** Existing strict v1 readers and namespaces are retained for reload/tab compatibility. Subject = orgId|developerId|sessionId (R6g).
 * No replay: Code stores success only (hosted-merge-routes.ts 168-218); Check only reads.
 */
const UNAVAILABLE = "\u0000unavailable";
const SHA = /^[a-f0-9]{40}$/u, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
export interface PendingHead { repositoryId: string; number: number; headSha: string }
export interface PendingPress { v: 1; sessionId: ActionSubject; requestId: string; startedAt: string; heads: PendingHead[]; risk: "low" | "medium" | "high" | undefined; sent: string[] }
export type PendingState = ActionPendingState<PendingPress>;
/** The record, strictly checked: anything that does not read as exactly what this module wrote is "unreadable", which stays locked. */
export function parsePending(raw: string | null, sessionId: ActionSubject, now = Date.now()): PendingState {
 if (raw === UNAVAILABLE) return { kind: "unavailable" };
 if (raw === null) return { kind: "none" };
 try {
  const value = JSON.parse(raw) as Partial<PendingPress> | null;
  if (value === null || typeof value !== "object" || value.v !== 1 || value.sessionId !== sessionId || typeof value.requestId !== "string" || !UUID.test(value.requestId) || typeof value.startedAt !== "string" || !Number.isFinite(Date.parse(value.startedAt))) return { kind: "unreadable" };
  if (!Array.isArray(value.heads) || value.heads.length > 32 || !value.heads.every(head => typeof head === "object" && head !== null && typeof head.repositoryId === "string" && head.repositoryId.length > 0 && head.repositoryId.length <= 200 && Number.isInteger(head.number) && head.number > 0 && typeof head.headSha === "string" && SHA.test(head.headSha))) return { kind: "unreadable" };
  if (value.risk !== undefined && value.risk !== "low" && value.risk !== "medium" && value.risk !== "high") return { kind: "unreadable" };
  if (!Array.isArray(value.sent) || !value.sent.every(item => typeof item === "string" && item.length <= 300) || value.sent.length > 32) return { kind: "unreadable" };
  const entry: PendingPress = { v: 1, sessionId, requestId: value.requestId, startedAt: value.startedAt, heads: value.heads, risk: value.risk, sent: value.sent };
  return { kind: "pending", entry, stale: now - Date.parse(value.startedAt) >= PENDING_STALE_MS };
 } catch { return { kind: "unreadable" }; }
}


export interface AcceptedAnswer { v: 1; subject: ActionSubject; requestId: string; acceptedAt: string; words: string; keys: string[]; heads: PendingHead[] }
export function parseAccepted(raw: string | null, subject: ActionSubject): AcceptedAnswer | undefined {
 if (raw === null) return undefined;
 try {
  const v = JSON.parse(raw) as Partial<AcceptedAnswer> | null;
  if (v === null || typeof v !== "object" || v.v !== 1 || v.subject !== subject || typeof v.requestId !== "string" || !UUID.test(v.requestId) || typeof v.acceptedAt !== "string" || typeof v.words !== "string" || v.words.length > 600) return undefined;
  if (!Array.isArray(v.keys) || v.keys.length > 32 || !v.keys.every(key => typeof key === "string" && key.length <= 260)) return undefined;
  if (!Array.isArray(v.heads) || v.heads.length > 32 || !v.heads.every(head => typeof head === "object" && head !== null && typeof head.repositoryId === "string" && head.repositoryId.length > 0 && head.repositoryId.length <= 200 && Number.isInteger(head.number) && head.number > 0 && typeof head.headSha === "string" && SHA.test(head.headSha))) return undefined;
  return { v: 1, subject, requestId: v.requestId, acceptedAt: v.acceptedAt, words: v.words, keys: v.keys, heads: v.heads };
 } catch { return undefined; }
}

