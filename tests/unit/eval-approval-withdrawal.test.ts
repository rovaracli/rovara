// PRODUCT-EVAL-APPROVER-REREAD: an eval approval counts at the gateway's stage hold only while it is fresh (15 minutes from the
// role check Cloud made with Code) and its approver has not been withdrawn (Cloud's member and invite flows call
// ProductKeyStore.withdrawApprovals before they change a person). Here, what Cloud's store saves and reads back: the approval's
// state (current, stale or withdrawn) and the company's withdrawal row; anything unreadable fails closed. Two companies never meet.
// (The stage hold itself, and its eval_approval_stale answer, are the model gateway's, in Rovara Code.)
import { randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { APPROVAL_WITHDRAWALS_MAX, EVAL_APPROVAL_FRESH_MS, InMemoryProductKeyTable, ProductKeyError, ProductKeyStore, type ProductActor, type TableWrite } from "../../packages/cloud-server/src/gateway-client/product-keys.js";
import { hmacFingerprinter, localProductKeyService, ProductKeySealer } from "../../packages/cloud-server/src/gateway-client/product-seal.js";
import { now } from "./gateway-client-fixture.js";

const ISS = "https://install-a.example/v1/auth";
const A = `org_${"a".repeat(20)}`;
const B = `org_${"b".repeat(20)}`;
const pam: ProductActor = { id: "a".repeat(64), role: "project_maintainer" };
const ada: ProductActor = { id: "d".repeat(64), role: "company_admin" };
const approval = { selection: "all-questions", inputsDigest: "d".repeat(64), maxCalls: 400, maxCostMicros: 4_000_000 };

function kit(beforeCommit?: (writes: readonly TableWrite[]) => boolean | void) {
  const clock = { at: now };
  const table = new InMemoryProductKeyTable(beforeCommit);
  const store = new ProductKeyStore({ table, sealer: new ProductKeySealer(localProductKeyService(randomBytes(32))), fingerprint: hmacFingerprinter(randomBytes(32)), now: () => clock.at });
  /** The approval's state as the store reads it now (the gateway's stage hold reads the same). */
  const state = async (cid: string, owner = "web") => (await store.evalFor(ISS, cid, owner)).approvalState;
  const approver = async (cid: string, owner = "web") => (await store.evalFor(ISS, cid, owner)).approval?.approver.personId;
  return { clock, table, store, state, approver };
}
const approve = (k: ReturnType<typeof kit>, cid: string, actor: ProductActor, expectedRevision: number, roleCheckedAt?: number) =>
  k.store.setEvalApproval({ iss: ISS, cid, owner: "web", requestId: randomUUID(), expectedRevision, actor, approval, provider: "rovara-code", ...(roleCheckedAt === undefined ? {} : { roleCheckedAt }) });

describe("eval approval freshness (15 minutes)", () => {
  it("counts while fresh, then is stale (not none): the app is told to approve again", async () => {
    const k = kit();
    await approve(k, A, pam, 0);
    expect(await k.store.evalFor(ISS, A, "web")).toEqual({ approval: { ...approval, approver: { personId: pam.id, provider: "rovara-code" }, role: "maintainer", approvedAt: now }, approvalState: "current" });
    expect((await k.store.view(ISS, A, "web")).evalApprovalState).toBe("current");
    k.clock.at = now + EVAL_APPROVAL_FRESH_MS - 1;
    expect(await k.state(A)).toBe("current");
    k.clock.at = now + EVAL_APPROVAL_FRESH_MS;
    expect(await k.state(A)).toBe("stale");
    expect((await k.store.view(ISS, A, "web")).evalApprovalState).toBe("stale");
    // An approval dated after the store's clock (a clock running ahead) does not count either.
    k.clock.at = now - 1;
    expect(await k.state(A)).toBe("stale");
    // No approval at all is still "none", and no budget was saved.
    expect(await k.store.evalFor(ISS, B, "web")).toEqual({});
    expect((await k.store.evalFor(ISS, A, "web")).budget).toBeUndefined();
  });

  it("counts from the role check, not from the save", async () => {
    const k = kit();
    await approve(k, A, pam, 0, now - EVAL_APPROVAL_FRESH_MS + 1000);
    expect((await k.store.evalFor(ISS, A, "web")).approval?.approvedAt).toBe(now - EVAL_APPROVAL_FRESH_MS + 1000);
    k.clock.at = now + 1000;
    expect(await k.state(A)).toBe("stale");
    // A role check time later than the save is never taken (the save's own time wins), and a bad one is refused.
    await approve(k, A, pam, 1, now + 1_000_000);
    expect((await k.store.evalFor(ISS, A, "web")).approval?.approvedAt).toBe(now + 1000);
    await expect(approve(k, A, pam, 2, -1)).rejects.toThrow(new ProductKeyError("invalid"));
  });
});

describe("withdrawing a person's approvals (membership or role changed)", () => {
  it("withdraws every approval the person made up to now, in every project of the company, at once", async () => {
    const k = kit();
    await approve(k, A, pam, 0);
    await k.store.setEvalApproval({ iss: ISS, cid: A, owner: "api", requestId: randomUUID(), expectedRevision: 0, actor: pam, approval, provider: "rovara-code" });
    k.clock.at = now + 1000;
    await k.store.withdrawApprovals(ISS, A, pam.id);
    expect(await k.state(A)).toBe("withdrawn");
    expect(await k.state(A, "api")).toBe("withdrawn");
    expect((await k.store.view(ISS, A, "web")).evalApprovalState).toBe("withdrawn");
    // A new approval after the change (with a new role check) counts again.
    k.clock.at = now + 2000;
    await approve(k, A, pam, 1);
    expect(await k.state(A)).toBe("current");
    expect(await k.approver(A)).toBe(pam.id);
  });

  it("catches an approval whose role check began before the withdrawal, even when it is saved after it", async () => {
    const k = kit();
    const checkedAt = now;
    k.clock.at = now + 500;
    await k.store.withdrawApprovals(ISS, A, pam.id);
    k.clock.at = now + 1000;
    await approve(k, A, pam, 0, checkedAt);
    expect(await k.state(A)).toBe("withdrawn");
  });

  it("touches only that person, and only in that company (two companies)", async () => {
    const k = kit();
    await approve(k, A, ada, 0);
    await approve(k, B, pam, 0);
    k.clock.at = now + 1000;
    await k.store.withdrawApprovals(ISS, A, pam.id);
    expect([await k.state(A), await k.approver(A)]).toEqual(["current", ada.id]);
    expect([await k.state(B), await k.approver(B)]).toEqual(["current", pam.id]);
    // The withdrawal row sits under company A's partition only.
    expect([...k.table.rows.keys()].filter((key) => key.includes("withdrawn")).every((key) => key.startsWith(`CO#${JSON.stringify([ISS, A])}#`))).toBe(true);
  });

  it("past the limit of named people, every approval made up to now is withdrawn (fail closed)", async () => {
    const k = kit();
    await approve(k, A, ada, 0);
    for (let i = 0; i <= APPROVAL_WITHDRAWALS_MAX; i++) { k.clock.at = now + 1 + i; await k.store.withdrawApprovals(ISS, A, i.toString(16).padStart(64, "0")); }
    expect(await k.state(A)).toBe("withdrawn");
    const row = [...k.table.rows.entries()].find(([key]) => key.includes("withdrawn"))![1];
    expect(row.item).toMatchObject({ people: {}, allBefore: expect.any(Number) as unknown });
  });

  it("an unreadable withdrawal row fails the read: no approval counts, nothing is guessed", async () => {
    const k = kit();
    await approve(k, A, pam, 0);
    await k.store.withdrawApprovals(ISS, A, "e".repeat(64));
    const key = [...k.table.rows.keys()].find((each) => each.includes("withdrawn"))!;
    for (const bad of [{ people: { [pam.id]: "soon" } }, { people: { short: 1 } }, { people: {}, allBefore: -1 }, { people: {}, extra: 1 }, { people: [] }]) {
      k.table.rows.set(key, { version: 9, item: bad });
      await expect(k.store.evalFor(ISS, A, "web")).rejects.toThrow(new ProductKeyError("unavailable"));
    }
  });

  it("a withdrawal that can't be saved throws (the caller must not make the change), and bad input is refused", async () => {
    const k = kit(() => false);
    await expect(k.store.withdrawApprovals(ISS, A, pam.id)).rejects.toThrow(new ProductKeyError("unavailable"));
    const k2 = kit(() => { throw new Error("down"); });
    await expect(k2.store.withdrawApprovals(ISS, A, pam.id)).rejects.toThrow(new ProductKeyError("unavailable"));
    for (const [cid, person] of [[A, "not-a-person"], ["org_bad", pam.id]] as const) await expect(kit().store.withdrawApprovals(ISS, cid, person)).rejects.toThrow(new ProductKeyError("invalid"));
  });

  it("drops withdrawals older than twice the freshness window (their approvals are stale anyway)", async () => {
    const k = kit();
    await k.store.withdrawApprovals(ISS, A, pam.id);
    k.clock.at = now + 2 * EVAL_APPROVAL_FRESH_MS + 1;
    await k.store.withdrawApprovals(ISS, A, ada.id);
    const row = [...k.table.rows.entries()].find(([key]) => key.includes("withdrawn"))![1];
    expect(Object.keys((row.item as { people: Record<string, number> }).people)).toEqual([ada.id]);
  });
});
