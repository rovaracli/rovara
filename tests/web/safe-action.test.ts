// @vitest-environment jsdom
// HELPER-NOTES pitfall labels are kept in test names for adversarial review.
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { actionSubject, basisOf, claimLockSupported, everyCovered, isCsrfFailure, fenceFor as actionFenceFor, fencedRead, fencedReadiness, itemsBound, sameItems, withActionClaim } from "../../packages/ui/src/safe-action.js";
import "./support/render.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
const subject = actionSubject({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", developerId: "person-a", subjectId: "subject-a" });
function deferred<T>() { let resolve!: (value: T) => void, reject!: (reason: Error) => void; const promise = new Promise<T>((yes, no) => { resolve = yes;reject = no; });return { promise, resolve, reject }; }
const fenceFor = (client: QueryClient, key: string) => actionFenceFor(client, key, "fixture-action");
const fence = () => fenceFor(new QueryClient(), subject);
afterEach(() => { vi.restoreAllMocks();vi.useRealTimers();localStorage.clear(); });
it("F1: older failed read cannot beat a newer success; body and fence survive remount", async () => {
 const client = new QueryClient(), f = fenceFor(client, subject), old = deferred<string>();
 const failed = fencedRead(f, () => old.promise).catch(() => undefined);
 const fresh = await fencedRead(f, async () => "new body");old.reject(new Error("old failure"));await failed;
 expect(fenceFor(client, subject)).toBe(f);expect(f.taskFailed).toBeUndefined();expect(f.latestRead).toEqual({ data: "new body", issued: fresh.issued });
});
it("L1: readiness uses issue order too, across out-of-order failure and recovery", async () => {
 const f = fence(), old = deferred<string>();const failed = fencedReadiness(f, () => old.promise).catch(() => undefined);
 await fencedReadiness(f, async () => "ready");old.reject(new Error("late"));await failed;expect(f.readinessDenied).toBeUndefined();
 const earlier = deferred<string>(), delayed = fencedReadiness(f, () => earlier.promise);
 await fencedReadiness(f, async () => { throw new Error("new refusal"); }).catch(() => undefined);
 earlier.resolve("old ready");await delayed;expect(f.readinessDenied).toBeDefined();
 await fencedReadiness(f, async () => "recovered");expect(f.readinessDenied).toBeUndefined();
});
it("P1-2/M1: every covered item must be observed; partial tracking and empty coverage resolve nothing", () => {
 const covered = ["tracked", "untracked"], observed = new Set(["tracked"]);
 expect(everyCovered(covered, item => observed.has(item))).toBe(false);expect(everyCovered([], () => true)).toBe(false);
 observed.add("untracked");expect(everyCovered(covered, item => observed.has(item))).toBe(true);
});
it("Low-1: absent, synchronously thrown and asynchronously rejected Web Lock APIs fail closed", async () => {
 const original = navigator.locks, claim = vi.fn();
 try {
  Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });expect(claimLockSupported()).toBe(false);expect(await withActionClaim(subject, claim)).toEqual({ kind: "unsupported" });
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request() { throw new Error("sync"); } } });expect(await withActionClaim(subject, claim)).toEqual({ kind: "failed" });
  Object.defineProperty(navigator, "locks", { configurable: true, value: { async request() { throw new Error("async"); } } });expect(await withActionClaim(subject, claim)).toEqual({ kind: "failed" });expect(claim).not.toHaveBeenCalled();
 } finally { Object.defineProperty(navigator, "locks", { configurable: true, writable: true, value: original }); }
});
it("P1-5: incomplete, extra, duplicate or unbound item sets cannot bind a payload", () => {
 expect(itemsBound([], ["a"])).toBe(false);expect(itemsBound(["a"], ["a", "b"])).toBe(false);expect(itemsBound(["a", "b"], ["a"])).toBe(false);expect(itemsBound(["a", "a"], ["a", "a"])).toBe(false);expect(itemsBound(["a", "b"], ["b", "a"])).toBe(true);
});

it("R6h: CSRF_INVALID/STALE mean nothing sent; ordinary authority refusal is distinct", () => {
 expect(isCsrfFailure(new ApiError(403, "CSRF_INVALID", "stale"))).toBe(true);
 expect(isCsrfFailure(new ApiError(403, "CSRF_STALE", "stale"))).toBe(true);
 expect(isCsrfFailure(new ApiError(403, "FORBIDDEN", "refused"))).toBe(false);
});

it("action namespaces isolate readiness refusal and body-bound facts on one subject", async () => {
 const client = new QueryClient(), one = actionFenceFor(client, subject, "one"), two = actionFenceFor(client, subject, "two");
 await fencedReadiness(one, async () => { throw new Error("denied"); }).catch(() => undefined);
 await fencedReadiness(two, async () => "ready");await fencedRead(two, async () => "other body");
 expect(one.readinessDenied).toBeDefined();expect(one.latestRead).toBeUndefined();expect(two.readinessDenied).toBeUndefined();
});
it("generic basis and item equality cannot collide or hide duplicate replacement", () => {
 expect(basisOf(["a|b", "c"])).not.toBe(basisOf(["a", "b|c"]));expect(sameItems(["a", "a"], ["a", "b"], item => item)).toBe(false);
});


it("F2: subject builder requires company, person and id and retains existing key format", () => {
 expect(actionSubject({ orgId: "org-a", developerId: "person-a", subjectId: "task-a" })).toBe("org-a|person-a|task-a");
 for (const field of ["orgId", "developerId", "subjectId"] as const) {
  for (const empty of ["", "   "]) expect(() => actionSubject({ orgId: "org-a", developerId: "person-a", subjectId: "task-a", [field]: empty })).toThrow();
 }
});
