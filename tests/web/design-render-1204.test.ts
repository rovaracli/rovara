// Batch 1204AF (website): the design reader keeps the design a design document carries and drops what is not its shape; paths are repository-relative.
import { expect, it } from "vitest";
import { readPlan } from "../../packages/ui/src/api/work.js";
import { readDesign, repositoryRelative } from "../../packages/ui/src/api/plan-design.js";

const TASK = "11111111-1111-4111-8111-111111111111";
const REQUIREMENTS = [
 { id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }] },
 { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
];
const DESIGN_MEMBER = {
 approach: "A retry loop wraps the charge call and waits longer after each failure. A stored key makes a repeated charge a no-op.",
 changes: [{ area: "repo/shop/src/retry.ts", change: "Adds the retry loop.", why: "The loop is the requested behaviour." }, { area: "The sign-in screen", change: "Shows the retry count.", why: "People see why a charge is slow." }],
 interfaces: [{ what: "charge() options", change: "Takes an optional retry limit." }],
 alternatives: [{ option: "Retry in the queue worker", whyNot: "It would retry charges the caller already gave up on." }],
 risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "Each try has its own timeout." }],
 covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }],
};
const base = { taskId: TASK, document: "design", version: 1, approved: false, current: true, summary: { headline: "Retry failed payments", checks: [] }, requirements: REQUIREMENTS, notChanging: [], files: ["repo/shop/src/retry.ts"], risks: ["A slow gateway could hold a retry open."], cited: [] };
const NEW_DESIGN = { ...base, design: DESIGN_MEMBER };
it("a path under repo/<name>/ is shown repository-relative; anything else is kept as written", () => {
 expect(repositoryRelative("repo/shop/src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("/mnt/workspace/repo/shop/src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("repo/shop/src/retry.ts:10-24")).toBe("src/retry.ts:10-24");
 expect(repositoryRelative("src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("The sign-in screen")).toBe("The sign-in screen");
 expect(repositoryRelative("repo/shop")).toBe("repo/shop");
});

it("the page's reader accepts a design with and without the design member, and never throws on a malformed one", () => {
 expect(readPlan(NEW_DESIGN).design).toMatchObject({ approach: DESIGN_MEMBER.approach, covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }] });
 expect(readPlan(NEW_DESIGN).design?.changes).toHaveLength(2);
 expect(readPlan(base).design).toBeUndefined();
 for (const bad of [null, "x", 5, [], {}, { approach: 3, changes: "no" }, { approach: "", changes: [{ area: 1 }] }]) expect(() => readPlan({ ...base, design: bad })).not.toThrow();
 for (const bad of [null, "x", 5, [], {}, { approach: 3, changes: "no" }]) expect(readPlan({ ...base, design: bad }).design).toBeUndefined();
 // Parts that are not the shape are dropped, the rest is kept; a bare requirement id is a cover too.
 expect(readDesign({ approach: "A.", changes: [{ area: "a.ts", change: "x", why: "y" }, { area: 2 }, "z"], interfaces: "no", alternatives: [{ option: "o" }], risks: [{ risk: "r", mitigation: 3 }], covers: ["1", { requirementId: "2" }, 3, {}] }))
  .toEqual({ approach: "A.", changes: [{ area: "a.ts", change: "x", why: "y" }], covers: [{ requirementId: "1", how: undefined }, { requirementId: "2", how: undefined }], interfaces: undefined, alternatives: [{ option: "o", whyNot: undefined }], risks: [{ risk: "r", mitigation: undefined }] });
});
