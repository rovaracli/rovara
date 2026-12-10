// @vitest-environment jsdom
// "Started from Slack": the task read's optional `startedFrom` (Code's words for where the task came from) reaches the server's list row, the app's readers and the task page's "About this task" line.
// Absent says nothing (no "unknown"); an odd value is plain, capped text.
import { afterEach, describe, expect, it } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { AppNavReaderSchema, DeveloperTaskViewSchema, SessionViewReaderSchema } from "@agentx/contracts/web";
import { workTask, detailedRow } from "../../packages/cloud-server/src/work-reads.js";
import { sessionView, type CodeTask } from "../../packages/cloud-server/src/session-view.js";
import { readTask } from "../../packages/ui/src/api/work.js";
import { readTask as readTaskLite } from "../../packages/ui/src/api/work-read.js";
import { STARTED_FROM_MAX, startedFromLine, startedFromText } from "../../packages/ui/src/api/started-from.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { appRoutes } from "../../packages/ui/src/routes.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { renderUi } from "./support/render.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { meFixture, navFixture } from "./support/fixtures.js";
import { TASKS, PLAN, PROOF, EVENTS, ID, decisionsView } from "./support/work-fixture.js";
import { sceneReplies, unitScenes } from "./support/work-inbox-scenes.js";
import { sessionFixture, sessionPerson, SESSION_FIXTURE_ID, taskFixture } from "./support/session-fixture.js";

const base = { taskId: "6f9d0c1e-2b3a-4c5d-8e7f-001122334455", title: "Fix refunds", project: "payments", status: "RUNNING", updatedAt: "2026-12-10T12:00:00.000Z" };

describe("the readers keep `startedFrom` as plain, capped text", () => {
  it.each(["Slack", "the web app", "the CLI", "Linear", "Jira", "GitHub", "rovara_start_task"])("passes %s on as sent", (value) => {
    expect(workTask({ ...base, startedFrom: value })!["startedFrom"]).toBe(value);
    expect(readTask({ ...base, startedFrom: value })!.startedFrom).toBe(value);
    expect(readTaskLite({ ...base, startedFrom: value })!.startedFrom).toBe(value);
    expect(DeveloperTaskViewSchema.parse(taskFixture({ startedFrom: value })).startedFrom).toBe(value);
  });

  it("leaves it out when Code does not send it or sends something unreadable", () => {
    for (const bad of [undefined, null, 7, true, ["Slack"], { name: "Slack" }, "", "   ", "\u0000‮"]) {
      const raw = { ...base, startedFrom: bad };
      expect(workTask(raw)).not.toHaveProperty("startedFrom");
      expect(readTask(raw)).not.toHaveProperty("startedFrom");
      expect(readTaskLite(raw)).not.toHaveProperty("startedFrom");
    }
    expect(workTask(base)).not.toHaveProperty("startedFrom");
    expect(DeveloperTaskViewSchema.parse(taskFixture({ startedFrom: 7 })).startedFrom).toBeUndefined();
    expect(DeveloperTaskViewSchema.parse(taskFixture()).startedFrom).toBeUndefined();
  });

  it("keeps markup as inert text on one line and cuts a long value", () => {
    expect(startedFromText("<img src=x onerror=alert(1)>\nSlack‮")).toBe("<img src=x onerror=alert(1)> Slack");
    const long = "x".repeat(500);
    for (const value of [startedFromText(long), workTask({ ...base, startedFrom: long })!["startedFrom"], readTask({ ...base, startedFrom: long })!.startedFrom]) {
      expect([...(value as string)]).toHaveLength(STARTED_FROM_MAX);
      expect(value).toMatch(/…$/u);
    }
  });

  it("makes the line, and none for a task that does not say", () => {
    expect(startedFromLine({ startedFrom: "Slack" })).toBe("Started from Slack");
    expect(startedFromLine({ startedFrom: "the web app" })).toBe("Started from the web app");
    expect(startedFromLine({})).toBeUndefined();
  });
});

describe("the server paths", () => {
  it("the session read Cloud serves keeps `startedFrom` on the task, and an older Code's task reads as before", () => {
    const record = { sessionId: SESSION_FIXTURE_ID, taskId: base.taskId, project: "payments", owner: sessionPerson, startedBy: sessionPerson, createdAt: "2026-12-10T12:00:00.000Z", revision: 1 };
    for (const [value, said] of [["Slack", "Slack"], [undefined, undefined]] as const) {
      const task = { ...taskFixture({ ...(value === undefined ? {} : { startedFrom: value }) }), taskId: base.taskId } as unknown as CodeTask;
      const body = SessionViewReaderSchema.parse(sessionView(record, task, sessionPerson, "https://cell.example")).body as { task?: { startedFrom?: string } };
      expect(body.task?.startedFrom).toBe(said);
    }
  });

  it("the detailed list row keeps it too (Code's detail list rows are passed on whole)", () => {
    expect((detailedRow({ ...base, startedFrom: "Linear" }) as Record<string, unknown>)["startedFrom"]).toBe("Linear");
  });
});

function mount(task: Record<string, unknown>) {
  const nav = navFixture();
  const session = sessionFixture({ body: { kind: "task", task } as never });
  const f = fakeHost(async request => {
    const url = request.path.split("?")[0]!;
    if (request.method !== "GET") return { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "Not connected yet" } } };
    if (url === "/v1/app/me") return { status: 200, body: meFixture() };
    if (url === "/v1/app/nav") return { status: 200, body: nav };
    if (url === "/v1/app/sessions") return { status: 200, body: { tasks: TASKS } };
    if (url === "/v1/app/decisions") return { status: 200, body: decisionsView() };
    if (url === "/v1/app/sessions/" + SESSION_FIXTURE_ID) return { status: 200, body: { session } };
    if (url.endsWith("/people")) return { status: 200, body: { people: { revision: 1, orphaned: false, canManage: false, canTakeOwnership: false, people: [] } } };
    if (url.endsWith("/candidates")) return { status: 200, body: { candidates: [], complete: true } };
    if (url.endsWith("/documents/plan")) return { status: 200, body: PLAN };
    if (url.endsWith("/evidence")) return { status: 200, body: PROOF };
    if (url.endsWith("/events")) return { status: 200, body: EVENTS };
    if (url.endsWith("/comments")) return { status: 200, body: { comments: [] } };
    if (url.endsWith("/lessons")) return { status: 200, body: { lessons: [] } };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not served" } } };
  });
  const app = appRoutes(nav.features).find(route => route.path === "/app")!;
  const leaf = app.children!.find(route => route.path === "sessions/:id")!;
  const router = createMemoryRouter([{ path: "/app/sessions/:id", lazy: leaf.lazy! }], { initialEntries: ["/app/sessions/" + SESSION_FIXTURE_ID + "?view=details&legacy=1"] });
  const query = createQueryClient();
  query.setQueryData(["nav"], nav);
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
  return { ...ui, close() { ui.unmount(); router.dispose(); query.clear(); } };
}

const aboutSummary = async () => (await screen.findByText("About this task", { selector: "strong" }, { timeout: 15_000 })).closest("summary")!.querySelector(".rv-task-section-summary")!.textContent ?? "";

describe("the task page's About this task line", () => {
  let open: ReturnType<typeof mount> | undefined;
  afterEach(() => { open?.close(); open = undefined; });

  it.each([["Slack", "Started from Slack"], ["the web app", "Started from the web app"], ["the CLI", "Started from the CLI"]])("says where it came from: %s", async (value, line) => {
    open = mount(taskFixture({ startedFrom: value }));
    await screen.findByTestId("session-title");
    const summary = await aboutSummary();
    expect(summary).toContain("Project payments");
    expect(summary).toContain(line);
  });

  it("says nothing when Code does not say, and never draws unknown", async () => {
    open = mount(taskFixture());
    await screen.findByTestId("session-title");
    const summary = await aboutSummary();
    expect(summary).toContain("Project payments");
    expect(summary).not.toMatch(/Started from|unknown/iu);
  });

  it("draws an odd value as capped plain text, not markup", async () => {
    open = mount(taskFixture({ startedFrom: "<b>Slack</b>" + "y".repeat(300) }));
    await screen.findByTestId("session-title");
    const summary = await aboutSummary();
    expect(summary).toContain("Started from <b>Slack</b>");
    expect(summary).toContain("…");
    expect(summary.length).toBeLessThan(200);
    expect(document.querySelector(".rv-task-section-summary b")).toBeNull();
  });
});


// The Work page's selected-task peek reads the list row (a task started elsewhere has no Cloud session), so it says the same line from the row's `startedFrom`.
function mountWork(startedFrom: unknown) {
  const replies = sceneReplies(unitScenes.find(item => item.id === "work-all")!);
  replies["/v1/app/sessions"] = { status: 200, body: { tasks: TASKS.map(task => task.taskId === ID.plan && startedFrom !== undefined ? { ...task, startedFrom } : task) } };
  replies["/v1/app/me"] = { status: 200, body: meFixture() };
  const f = fakeHost(async request => replies[request.path.split("?")[0]!] ?? { status: 404, body: { error: { code: "NOT_FOUND", message: "not served" } } });
  const nav = AppNavReaderSchema.parse(replies["/v1/app/nav"]!.body), query = createQueryClient();
  const router = createMemoryRouter(appRoutes(nav.features), { initialEntries: ["/app/live?task=" + ID.plan] });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(Announcer, { children: h(RouterProvider, { router }) }) }) }));
  return { close() { ui.unmount(); router.dispose(); query.clear(); } };
}

describe("the Work peek", () => {
  let open: ReturnType<typeof mountWork> | undefined;
  afterEach(() => { open?.close(); open = undefined; });

  it("says where the selected task came from", async () => {
    open = mountWork("Slack");
    const peek = await screen.findByRole("region", { name: "Selected task" }, { timeout: 15_000 });
    expect((await within(peek).findByTestId("peek-started-from")).textContent).toBe("Started from Slack");
  });

  it("says nothing when the row does not say, and draws odd text inert", async () => {
    open = mountWork(undefined);
    const peek = await screen.findByRole("region", { name: "Selected task" }, { timeout: 15_000 });
    await within(peek).findByRole("link", { name: "Open task" });
    expect(within(peek).queryByTestId("peek-started-from")).toBeNull();
    expect(peek.textContent).not.toMatch(/Started from|unknown/iu);
    open.close();
    open = mountWork("<b>Slack</b>");
    const odd = await screen.findByRole("region", { name: "Selected task" }, { timeout: 15_000 });
    expect((await within(odd).findByTestId("peek-started-from")).textContent).toBe("Started from <b>Slack</b>");
    expect(odd.querySelector("[data-testid=peek-started-from] b")).toBeNull();
  });
});
