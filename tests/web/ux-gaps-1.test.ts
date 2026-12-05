// @vitest-environment jsdom
// UX-GAPS-1: what a person sees on the task page and the project page, in words a person uses. The task activity no longer shows worker names ("prepare · accepted"), a step's own status line,
// the plan's JSON, or notes written for engineers; a project that never answers its first read says so and asks again; a Cloud with no project workflow list is asked once per page load.
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router";
import { renderHook, screen, waitFor } from "@testing-library/react";
import type { ActivityEvent, ActivityOperation } from "@agentx/contracts/web";
import { isTechnicalNote, messageParts, plainNote, statusWords, stepWords } from "../../packages/ui/src/screens/session/stream/rail-words.js";
import { StreamActivityItem } from "../../packages/ui/src/screens/session/stream/StreamActivity.js";
import { ActivityPanel } from "../../packages/ui/src/screens/session/ActivityPanel.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { useAgents } from "../../packages/ui/src/api/agents.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { projectFixture } from "./support/project-fixture.js";
import { renderUi } from "./support/render.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

afterEach(() => { vi.useRealTimers(); });
const AT = "2026-12-01T10:00:00.000Z";
const PLAN = "Now I have what I need.\n\n```agentx-plan\n{\n  \"schemaVersion\": 1,\n  \"title\": \"Add a line\",\n  \"claims\": []\n}\n```\n\nThat is the plan.";

describe("the agent's activity in plain words", () => {
  it("names the steps and their status the way a person says them", () => {
    expect(stepWords("prepare")).toBe("Getting the project ready");
    expect(stepWords("task")).toBe("Working on the task");
    expect(stepWords("plan_critic")).toBe("Checking the plan");
    expect(stepWords("deploy_check")).toBe("Deploy check");
    expect(statusWords("ACCEPTED")).toBe("waiting to start");
    expect(statusWords("SUCCEEDED")).toBe("done");
    expect(statusWords("TIMED_OUT")).toBe("timed out");
  });

  it("folds the plan's JSON and any other multi-line block behind a label, and leaves the prose and a one-line code span alone", () => {
    expect(messageParts(PLAN)).toEqual([
      { kind: "prose", text: "Now I have what I need." },
      { kind: "folded", label: "Show the plan as data", text: "{\n  \"schemaVersion\": 1,\n  \"title\": \"Add a line\",\n  \"claims\": []\n}" },
      { kind: "prose", text: "That is the plan." },
    ]);
    expect(messageParts("Run `npm test`.\n\n```sh\nnpm test\n```")).toEqual([{ kind: "prose", text: "Run `npm test`.\n\n```sh\nnpm test\n```" }]);
    expect(messageParts("{\n  \"schemaVersion\": 1,\n  \"title\": \"" + "x".repeat(150) + "\"\n}")[0]).toMatchObject({ kind: "folded" });
    expect(messageParts("```agentx-plan\n{\n  \"a\": 1")[0]).toMatchObject({ kind: "folded", label: "Show the plan as data" });
  });

  it("keeps notes written for engineers behind a fold and says the old 'could not be read' line in plain words", () => {
    expect(isTechnicalNote("skipped the context file of the-app: no usable base commit")).toBe(true);
    expect(isTechnicalNote("the plan read the repositories' rule files from the working tree: no base commit was sent for this planning run")).toBe(true);
    expect(isTechnicalNote("Rovara tried the proposed checks on the code as the task started.")).toBe(false);
    expect(plainNote("The plan could not be read; the agent is asked to answer again.")).toBe("The plan wasn't in the shape Rovara needs, so the agent is asked to write it again.");
    expect(plainNote("The plan cites code that does not match the files; the agent is asked to answer again.")).toBe("The plan cites code that does not match the files; the agent is asked to answer again.");
  });

  it("the stream draws the step in words, folds the plan, and folds the engineer note", () => {
    const step = renderUi(h(StreamActivityItem, { item: { kind: "step", operationId: "o", sequence: 0, at: AT, label: "prepare", status: "ACCEPTED" } }));
    expect(step.container.textContent).toBe("Getting the project ready · waiting to start");
    step.unmount();
    const message = renderUi(h(StreamActivityItem, { item: { kind: "message", role: "assistant", operationId: "o", sequence: 1, at: AT, text: PLAN } }));
    // The plan's JSON is for the Plan panel's draft, not the feed: only the prose around it is drawn, and no fold or label for it.
    expect(message.container.textContent).toContain("Now I have what I need.");
    expect(message.container.textContent).toContain("That is the plan.");
    expect(message.container.textContent).not.toContain("schemaVersion");
    expect(message.container.textContent).not.toContain("Show the plan as data");
    expect(message.container.querySelector("details")).toBeNull();
    message.unmount();
    const note = renderUi(h(StreamActivityItem, { item: { kind: "note", operationId: "o", sequence: 2, at: AT, text: "skipped the context file of the-app: no usable base commit" } }));
    expect(note.container.querySelector("summary")!.textContent).toBe("What Rovara could read of the project");
    expect(note.container.querySelector("details")!.open).toBe(false);
    note.unmount();
  });

  it("the panel shows no 'Step running.' line and names its steps in words", async () => {
    const OP: ActivityOperation = { operationId: "op-1", kind: "prepare", status: "RUNNING", createdAt: AT };
    const events: ActivityEvent[] = [{ operationId: "op-1", sequence: 1, type: "lifecycle", timestamp: AT, payload: { status: "RUNNING" } }, { operationId: "op-1", sequence: 2, type: "progress", timestamp: AT, payload: { message: "Getting the repository ready." } }];
    const f = fakeHost(async () => ({ status: 200, body: { operations: [OP], events, cursor: "c1", active: false } }));
    renderUi(h(AppHostProvider, { host: f.host, children: h(ActivityPanel, { id: SESSION_FIXTURE_ID }) }));
    const log = await screen.findByTestId("activity-log");
    await screen.findByText("Getting the repository ready.");
    expect(log.textContent).toContain("Getting the project ready · running");
    expect(log.textContent).not.toContain("Step running");
  });
});

describe("a Cloud with no project workflow list", () => {
  it("is asked once for the page load, not again by the next screen", async () => {
    const f = fakeHost(async () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "A project's agent list isn't available yet." } } }));
    const run = () => renderHook(() => useAgents("all", "payments"), { wrapper: ({ children }) => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children }) }) });
    const first = run();
    await waitFor(() => expect(first.result.current.isError).toBe(true));
    first.unmount();
    const second = run();
    await new Promise(resolve => setTimeout(resolve, 30));
    expect(second.result.current.fetchStatus).toBe("idle");
    expect(f.request.mock.calls.filter(([request]) => request.path.startsWith("/v1/app/agents?"))).toHaveLength(1);
    second.unmount();
  });
});

describe("a project page whose first read never comes back", () => {
  it("says so after a while and asks again, as a reload would", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let overviews = 0;
    const f = fakeHost(async request => request.path === "/v1/app/changes" ? { status: 200, body: { notices: [], next: "settled" } }
      : request.path.endsWith("/overview") ? (++overviews === 1 ? new Promise<never>(() => undefined) : { status: 200, body: projectFixture() }) : { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } });
    const query = createQueryClient();
    renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/payments"], children: h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) })) }) }) }) }));
    await screen.findByText("Loading the project");
    expect(screen.queryByText(/taking longer than usual/u)).toBeNull();
    await vi.advanceTimersByTimeAsync(12_100);
    expect(await screen.findByRole("heading", { name: "payments" })).toBeTruthy();
    expect(overviews).toBe(2);
    query.clear();
  });
});
