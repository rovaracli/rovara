// Batch 1204AF (website): Cloud passes the design member of a design document through (Code API 1.26), reads it leniently, and answers an old design (no member) exactly as before.
import { expect, it } from "vitest";
import { workDesign, workPlan } from "../../packages/cloud-server/src/work-reads.js";

const claims = [{ id: "1", text: "Payments that time out are retried." }, { id: "2", text: "A payment is never charged twice." }];
const DESIGN = {
  approach: "A retry loop wraps the charge call.",
  changes: [{ area: "repo/shop/src/retry.ts", change: "Adds the retry loop.", why: "It is the requested behaviour." }],
  interfaces: [{ what: "charge() options", change: "Takes a retry limit." }],
  alternatives: [{ option: "Retry in the worker", whyNot: "It retries abandoned charges." }],
  risks: [{ risk: "A slow gateway.", mitigation: "Each try has a timeout." }],
  covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }],
};
const answer = (content: Record<string, unknown>) => ({ plan: { taskId: "11111111-1111-4111-8111-111111111111", document: "design", version: 1, versions: [1], approved: false, current: true, content: { title: "Retry", claims, ...content }, summary: { checks: [] } } });

it("a design document with a design member is served with it, whole", () => {
  expect(workPlan(answer({ design: DESIGN }))["design"]).toEqual(DESIGN);
});

it("an old design (no design member) is served with no design key, and the requirements as before", () => {
  const served = workPlan(answer({}));
  expect("design" in served).toBe(false);
  expect((served["requirements"] as unknown[]).length).toBe(2);
});

it("a malformed design member never fails the read: bad parts are left out, a design with no approach and no change is none", () => {
  for (const bad of [null, "x", 5, [], {}, { approach: 3, changes: "no" }, { changes: [{ area: 1 }] }]) {
    expect(() => workPlan(answer({ design: bad }))).not.toThrow();
    expect("design" in workPlan(answer({ design: bad }))).toBe(false);
  }
  expect(workDesign({ approach: "A.", changes: [{ area: "a.ts", change: "x" }, { area: "b.ts" }, 7], interfaces: "no", alternatives: [{ option: "o", whyNot: 4 }], risks: [{ mitigation: "m" }], covers: ["1", { requirementId: "bad id!" }, { requirementId: "2" }, 3] }))
    .toEqual({ approach: "A.", changes: [{ area: "a.ts", change: "x" }], alternatives: [{ option: "o" }], covers: [{ requirementId: "1" }, { requirementId: "2" }] });
});
