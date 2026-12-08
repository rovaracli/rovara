// A short per-person memory of Code's task-list answer, and the one bound on per-task fan-out (beta slow-diagnosis 2026-12-04).
// Home, Work and the sidebar open together and each asked Code for the same list, which is Code's slowest read, so they now share one upstream call.
// Safety: an entry is keyed by the company AND the person (both from Code's own access check on the signed-in session) AND the login itself (a digest of its csrf token), so
// one login's failure (an ended sign-in) is never handed to the same person's other login; a session that does not name all three is not cached at all, so an answer is never handed to anyone else. An entry lives TASK_LIST_TTL_MS. Any write Cloud sends to Code through its client
// (approve, close, stop, steer, ...) clears every entry and drops any read that was in flight, so a read that began before the write cannot put its older
// answer back. Another Cloud instance does not see this write: its entry is at most TASK_LIST_TTL_MS old.
import { createHash } from "node:crypto";
import type { CodeSession } from "./sessions.js";

/** How long a list answer is shared by default (the owner's 10 to 15 s): the inbox badge and the Work list, which a person watches for a change. */
export const TASK_LIST_TTL_MS = 12_000;
/** How long Home's, Live's and the project overview's task list (and the whole-task reads beside it) is shared: these screens are read by every open tab on a timer, and a change on this instance clears them at once. Another instance's entry is at most this old (beta 2026-12-08 throttle). */
export const TASK_LIST_LONG_TTL_MS = 60_000;
/** How long Code's access answer is kept per login (the person, their company and role, their projects), for PAGE READS only (GET routes). Every action (POST, PUT, PATCH, DELETE) asks Code live and never uses it. A membership or role change made through this Cloud instance, a sign-out, and any live check that is denied or answers a different role clear it at once; a change made anywhere else is seen by a page read at most this late. Code checks the person again on every call Cloud makes as them. */
export const ACCESS_TTL_MS = 30_000;
/** The most whole-task reads (`GET /v1/dev/tasks/{id}`) one Home, Live or overview request makes beside the list read: the rest are shown as the list row says them. */
export const WHOLE_TASK_READS_MAX = 6;
/** The most reads of tasks the list does not hold (older than its newest page) one such request makes: Home asks for 20 sessions, Live for 100. The rest are left out, as a task Code no longer shows is. */
export const UNLISTED_TASK_READS_MAX = 20;
/** The most per-task reads that may be out to Code at once for one request (API Gateway throttles /v1/dev at 20 per second, burst 50). */
export const TASK_READ_CONCURRENCY = 4;
/** The most entries kept at once (live ones and reads in flight); expired entries are dropped on every new read, so memory follows the people active in the last minute. */
export const TASK_LIST_ENTRIES_MAX = 200;

/** `filledAt` is when the answer arrived; undefined while the read is still out (every caller then joins it). */
interface Entry { filledAt: number | undefined; /** How long it was asked to live (the asker's own). */ lives: number; answer: Promise<unknown> }

export class TaskListCache {
  private entries = new Map<string, Entry>();
  constructor(private readonly now: () => number = () => Date.now(), private readonly ttlMs: number = TASK_LIST_TTL_MS) {}

  /**
   * The answer for `key`: a read already in flight, or one that arrived less than `ttlMs` ago (this cache's own by default), else `load()` once. A failed read is never kept. Every caller gets its own copy.
   * The age is judged by the asker: a screen that asks for a short life never gets an answer older than that, whoever stored it, and a longer-lived screen takes the newer answer that one stored.
   */
  async read<T>(key: string, load: () => Promise<T>, ttlMs: number = this.ttlMs): Promise<T> {
    const held = this.entries.get(key);
    if (held !== undefined && (held.filledAt === undefined || this.now() - held.filledAt < ttlMs)) return structuredClone(await held.answer as T);
    if (held !== undefined) this.entries.delete(key);
    this.prune();
    const entry: Entry = { filledAt: undefined, lives: ttlMs, answer: load() };
    this.entries.set(key, entry);
    try {
      const answer = await entry.answer as T;
      if (this.entries.get(key) === entry) entry.filledAt = this.now();
      return structuredClone(answer);
    } catch (error) {
      if (this.entries.get(key) === entry) this.entries.delete(key);
      throw error;
    }
  }

  /** A write was sent (or may have been): forget every answer, in flight ones too. */
  invalidate(): void {
    this.entries.clear();
  }

  /** Keeps `value` as the answer for `key` from now on (a live check's own answer replaces an older kept one). */
  put(key: string, value: unknown): void {
    this.entries.delete(key);
    this.prune();
    this.entries.set(key, { filledAt: this.now(), lives: this.ttlMs, answer: Promise.resolve(value) });
  }

  /** Forget one key (the person's own fresh read of it); every other key stays. */
  forget(key: string): void {
    this.entries.delete(key);
  }

  /** How many entries are held (tests and memory checks). */
  get size(): number { return this.entries.size; }

  private prune(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) if (entry.filledAt !== undefined && now - entry.filledAt >= entry.lives) this.entries.delete(key);
    // Still full of live entries: the oldest go first (a Map keeps insertion order). A read whose entry goes still answers its own callers.
    for (const key of this.entries.keys()) { if (this.entries.size < TASK_LIST_ENTRIES_MAX) break; this.entries.delete(key); }
  }
}

/** The key for one login's read of `path`, or undefined (never cached) when the session does not name its company, its person and its login. */
export function taskListKey(session: Pick<CodeSession, "access" | "csrf">, path: string): string | undefined {
  const { companyId, developerId } = (session.access ?? {}) as { companyId?: unknown; developerId?: unknown };
  const login = typeof session.csrf === "string" && session.csrf !== "" ? createHash("sha256").update(session.csrf).digest("hex").slice(0, 32) : undefined;
  return typeof companyId === "string" && companyId !== "" && typeof developerId === "string" && developerId !== "" && login !== undefined ? JSON.stringify([companyId, developerId, login, path]) : undefined;
}

/** `load()` through the client's cache when the client has one and the session may use it; otherwise just `load()`. */
export function cachedTaskList<T>(client: { taskLists?: TaskListCache }, session: Pick<CodeSession, "access" | "csrf">, path: string, load: () => Promise<T>, ttlMs?: number): Promise<T> {
  const key = taskListKey(session, path);
  return client.taskLists === undefined || key === undefined ? load() : client.taskLists.read(key, load, ttlMs);
}

/** Drops this login's own entry for `path`, so its next read asks Code (the browser says it has just changed something, and another Cloud instance may hold the old answer). Nobody else's entry is touched. */
export function forgetTaskList(client: { taskLists?: TaskListCache }, session: Pick<CodeSession, "access" | "csrf">, path: string): void {
  const key = taskListKey(session, path);
  if (client.taskLists !== undefined && key !== undefined) client.taskLists.forget(key);
}

/** `fn` over `items`, at most `limit` at a time, results in the items' order. The first failure is thrown once the running ones finish. */
export async function mapLimit<T, R>(items: readonly T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let failure: { error: unknown } | undefined;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (failure === undefined && next < items.length) {
      const index = next++;
      try { results[index] = await fn(items[index]!, index); } catch (error) { failure ??= { error }; }
    }
  }));
  if (failure !== undefined) throw failure.error;
  return results;
}
