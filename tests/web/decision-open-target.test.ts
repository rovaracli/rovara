// DECIDE-LINK-1201: Code's decision link names ITS session id (`ses_` + hex of the task id), a page Cloud's web app has no session for ("Not found"). The app opens the card's task by its task id
// (`/t/<task>`, which finds or makes the person's own session) and keeps the decision focus; a page that already knows its own session goes straight to it.
import { describe, expect, it } from "vitest";
import { decisionOpenTarget, type ReadDecisionCard } from "../../packages/ui/src/api/decisions.js";

const TASK = "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", CODE_SESSION = "ses_d3be1ae2e5d7d3ba10b8", CLOUD_SESSION = "ses_ztyhecyb37thgi28dl5j", ORIGIN = "https://app.beta.rovara.dev";
const CARD_ID = "approve_plan:1fb4970d-945e-470a-bbae-21f0ab9bcdfd";
const card = (over: Record<string, unknown> = {}) => ({
  id: CARD_ID, kind: "approve_plan", taskId: TASK, risk: "high",
  actions: [{ kind: "open", label: "Open", href: `/app/sessions/${CODE_SESSION}?decision=${encodeURIComponent(CARD_ID)}`, method: "GET" }],
  ...over,
}) as unknown as ReadDecisionCard;

describe("where a decision card's Open goes", () => {
  it("opens the task by its id with the card focused, never Code's own session id", () => {
    expect(decisionOpenTarget(card(), ORIGIN)).toEqual({ kind: "internal", to: `/t/${TASK}?decision=${encodeURIComponent(CARD_ID)}` });
  });
  it("goes straight to the page's own session when the page knows it", () => {
    expect(decisionOpenTarget(card(), ORIGIN, CLOUD_SESSION)).toEqual({ kind: "internal", to: `/app/sessions/${CLOUD_SESSION}?decision=${encodeURIComponent(CARD_ID)}` });
  });
  it("leaves a card with no task id, and every other page, as Code gave it", () => {
    const noTask = card({ taskId: undefined });
    expect(decisionOpenTarget(noTask, ORIGIN)).toEqual({ kind: "internal", to: `/app/sessions/${CODE_SESSION}?decision=${encodeURIComponent(CARD_ID)}` });
    const project = card({ actions: [{ kind: "open", label: "Open", href: "/app/projects/web?tab=environment", method: "GET" }] });
    expect(decisionOpenTarget(project, ORIGIN)).toEqual({ kind: "internal", to: "/app/projects/web?tab=environment" });
    const confirm = card({ actions: [{ kind: "open", label: "Open", href: "/v1/app/approve/abc", method: "GET" }] });
    expect(decisionOpenTarget(confirm, ORIGIN)).toEqual({ kind: "external", href: ORIGIN + "/v1/app/approve/abc" });
  });
  it("ignores a task id that is not a task id", () => {
    expect(decisionOpenTarget(card({ taskId: "../x" }), ORIGIN)).toEqual({ kind: "internal", to: `/app/sessions/${CODE_SESSION}?decision=${encodeURIComponent(CARD_ID)}` });
  });
});
