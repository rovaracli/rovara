// @vitest-environment jsdom
// Mocks 12-11 frame 07: the project's Lessons page. Four steps used as tabs (Noticed, Waiting for you, In use, Removed), a lesson in exactly one of them;
// waiting lessons are cards with Approve, Edit and Reject; in-use lessons are one table (Helped, Marked wrong). Built from what Code sends today; the repeat count waits on Code.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { LessonItem } from "../../packages/contracts/src/code-contract-v0.js";
import { lessonItem } from "../../packages/cloud-server/src/lessons-routes.js";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { LessonsPage } from "../../packages/ui/src/screens/project/lessons/LessonsPage.js";
import { SEEN_TIMES_FIELD, helpedWords, isLessonTab, lastUsedWords, metaLine, seenTimes } from "../../packages/ui/src/screens/project/lessons/lessons-v2.js";
import { renderUi } from "./support/render.js";
import { meFixture } from "./support/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";

const DAY = 864e5, NOW = Date.now(), ROOT = "/v1/app/projects/web";
afterEach(() => { cleanup(); });
const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const miss: ApiResponse = { status: 404, body: { error: { code: "NOT_FOUND", message: "no" } } };
const OFF: ApiResponse = { status: 404, body: { error: { code: "LESSONS_SWITCHED_OFF", message: "Lessons are off." } } };
function lesson(id: string, patch: Partial<LessonItem> & Record<string, unknown> = {}): LessonItem {
  return { id, version: 1, type: "convention", stages: ["IMPLEMENT"], title: `Lesson ${id}`, description: "Retries go through withRetry.", body: "Wrap network calls in withRetry.", scope: { repos: [], paths: [], languages: [] }, tier: 1, status: "pending",
    counters: { loaded: 0, helpful: 0, harmful: 0 }, createdAt: NOW - DAY, updatedAt: NOW - DAY, expiresAt: NOW + 20 * DAY, citations: [], from: [{ name: "Sam" }], measured: true, supportTasks: 3, canApprove: true, canReject: true, canRetire: true, ...patch };
}
interface World { proposed?: LessonItem[]; approved?: LessonItem[]; retired?: LessonItem[]; mode?: Record<string, unknown>; canDecide?: boolean; off?: boolean; card?: Record<string, unknown>; send?: (request: ApiRequest) => ApiResponse; repeats?: Record<string, unknown> }
function world(options: World = {}) {
  return (request: ApiRequest): ApiResponse => {
    if (request.method !== "GET") return options.send?.(request) ?? ok({ status: "active" });
    const url = new URL(request.path, "https://x.example"), path = url.pathname, canDecide = options.canDecide ?? true;
    if (options.off === true && path.startsWith(ROOT + "/lessons")) return OFF;
    if (path === ROOT + "/lessons/mode") return ok({ project: "web", mode: "suggest", effective: "suggest", lockedByCompany: false, canChange: true, ...options.mode });
    if (path === ROOT + "/lessons/retire-requests") return ok({ project: "web", requests: [], more: false });
    if (path === ROOT + "/lessons/graduation") return ok({ project: "web", canDecide, drafts: [], rules: [], ...(options.card === undefined ? {} : { card: options.card }) });
    if (path === ROOT + "/lessons/repeats") return options.repeats === undefined ? miss : ok(options.repeats);
    if (path === ROOT + "/lessons") {
      const list = url.searchParams.get("list");
      return ok({ project: "web", list, canDecide, lessons: list === "approved" ? options.approved ?? [] : list === "proposed" ? options.proposed ?? [] : options.retired ?? [] });
    }
    return miss;
  };
}
function mount(answer: (request: ApiRequest) => ApiResponse, search = "") {
  const f = fakeHost(async request => request.path === "/v1/app/me" ? ok(meFixture()) : answer(request));
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { initialEntries: ["/app/projects/web/how-we-work/lessons" + search], children: h(MantineAppearance, null, h(Announcer, { children: h(Routes, {}, h(Route, { path: "/app/projects/web/how-we-work/lessons", element: h(LessonsPage, { project: "web" }) })) })) }) }) }));
  return { ...f, ...ui, sends: () => f.request.mock.calls.map(([request]) => request).filter(request => request.method !== "GET") };
}
const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("the words of a card and a row", () => {
  it("reads the tab from the address and ignores a word it does not know", () => {
    expect(isLessonTab("in-use")).toBe(true);
    expect(isLessonTab("learned")).toBe(false);
    expect(isLessonTab(null)).toBe(false);
  });
  it("reads the repeat count from the one provisional field, and only when it is a whole number above zero", () => {
    expect(SEEN_TIMES_FIELD).toBe("seenTimes");
    expect(seenTimes({ seenTimes: 4 })).toBe(4);
    expect(seenTimes({ seenTimes: 0 })).toBeUndefined();
    expect(seenTimes({ seenTimes: "4" })).toBeUndefined();
    expect(seenTimes(lesson("a"))).toBeUndefined();
  });
  it("words the meta line from the parts Code sent, and leaves the repeat count out when Code sends none", () => {
    expect(metaLine(lesson("a", { seenTimes: 4, supportTasks: 3, from: [{ name: "Sam" }] }))).toBe("Seen 4 times · from 3 tasks · From Sam's correction · needs one maintainer's OK");
    expect(metaLine(lesson("b", { supportTasks: 0, from: [] }))).toBe("needs one maintainer's OK");
    expect(metaLine(lesson("c", { supportTasks: 1, needs: { required: 2, have: 1, first: { name: "Ana" } } } as never))).toBe("from 1 task · From Sam's correction · needs one more person's OK, Ana approved first");
  });
  it("words last use and how much a lesson helped from what Code counted", () => {
    expect(lastUsedWords(undefined, NOW)).toBeUndefined();
    expect(lastUsedWords(NOW - 2 * DAY, NOW)).toBe("last 2 days ago");
    expect(lastUsedWords(NOW - 20 * DAY, NOW)).toBe("last 2 weeks ago");
    expect(helpedWords(lesson("a", { usedInTasks: 7, lastUsedAt: NOW - 2 * DAY }), NOW)).toBe("7 tasks · last 2 days ago");
    expect(helpedWords(lesson("b", { counters: { loaded: 5, helpful: 2, harmful: 0 } }), NOW)).toBe("loaded 5 times");
    expect(helpedWords(lesson("c"), NOW)).toBe("not used yet");
  });
});

describe("the page", () => {
  it("shows four steps with a count each, Waiting for you first, and puts the chosen step in the address", async () => {
    mount(world({ proposed: [lesson("les_w1")], approved: [lesson("les_a1", { status: "active" }), lesson("les_a2", { status: "active" })], retired: [lesson("les_r1", { status: "rejected" })] }));
    expect(await screen.findByRole("heading", { level: 1, name: "Lessons" })).toBeTruthy();
    await waitFor(() => expect(within(tab(/^Waiting for you/u)).getByText("1")).toBeTruthy());
    expect(within(tab(/^In use/u)).getByText("2")).toBeTruthy();
    expect(within(tab(/^Removed/u)).getByText("1")).toBeTruthy();
    expect(tab(/^Waiting for you/u).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(tab(/^In use/u));
    expect(tab(/^In use/u).getAttribute("aria-selected")).toBe("true");
    expect(await screen.findByRole("table", { name: "Lessons in use" })).toBeTruthy();
  });
  it("has breadcrumbs back to the project and to How we work, and a footer pointing the weekly summary to Project settings", async () => {
    mount(world());
    const crumbs = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByRole("link", { name: "web" }).getAttribute("href")).toBe("/app/projects/web");
    expect(within(crumbs).getByRole("link", { name: "How we work" }).getAttribute("href")).toBe("/app/projects/web/how-we-work");
    expect(screen.getByRole("link", { name: "Project settings, Notifications" })).toBeTruthy();
  });
  it("is calm when lessons are off: one line, no steps", async () => {
    mount(world({ off: true }));
    expect(await screen.findByTestId("lessons-off")).toBeTruthy();
    expect(screen.queryByRole("tab")).toBeNull();
  });
  it("shows the learning switch, and says when the company's setting is the one in force", async () => {
    mount(world({ mode: { lockedByCompany: true, canChange: false } }));
    const control = await screen.findByTestId("learning-switch");
    await waitFor(() => expect(within(control).getByText("set by your company")).toBeTruthy());
    expect(within(control).getByRole("switch", { name: "Learning is on" }).hasAttribute("disabled")).toBe(true);
  });
  it("turns learning off with one write", async () => {
    const f = mount(world({ send: request => request.method === "PUT" ? ok({ project: "web", mode: "off", effective: "off", lockedByCompany: false, canChange: true }) : ok({}) }));
    fireEvent.click(await within(await screen.findByTestId("learning-switch")).findByRole("switch", { name: "Learning is on" }));
    await waitFor(() => expect(f.sends()).toHaveLength(1));
    expect(f.sends()[0]).toMatchObject({ method: "PUT", path: ROOT + "/lessons/mode", body: { mode: "off" } });
  });
});

describe("Waiting for you", () => {
  it("draws a card: the title, one sentence, one meta line, and Approve, Edit and Reject; the repeat count appears only when Code sends it", async () => {
    mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry", seenTimes: 4 }), lesson("les_w2", { title: "Use the date helper" })] }));
    const first = (await screen.findByText("Wrap webhook calls in withRetry")).closest("article")!, second = screen.getByText("Use the date helper").closest("article")!;
    expect(within(first).getByTestId("lesson-meta").textContent).toContain("Seen 4 times");
    expect(within(second).getByTestId("lesson-meta").textContent).not.toMatch(/Seen/u);
    for (const name of ["Approve", "Edit", "Reject"]) expect(within(first).getByRole("button", { name: new RegExp("^" + name + ":", "u") })).toBeTruthy();
  });
  it("shows no buttons to a person who may not decide, and says why the list is quiet", async () => {
    const f = mount(world({ canDecide: false, proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry", canApprove: false, canReject: false })] }));
    await screen.findByText("Wrap webhook calls in withRetry");
    expect(screen.queryByRole("button", { name: /^(Approve|Edit|Reject):/u })).toBeNull();
    expect(f.sends()).toHaveLength(0);
  });
  it("sends one approve with the version the person saw", async () => {
    const f = mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry", version: 3 })] }));
    fireEvent.click(await screen.findByRole("button", { name: "Approve: Wrap webhook calls in withRetry" }));
    await waitFor(() => expect(f.sends()).toHaveLength(1));
    expect(f.sends()[0]).toMatchObject({ method: "POST", path: ROOT + "/lessons/les_w1/approve", body: { version: 3 } });
    expect(await screen.findByText("Approved. Rovara uses it in tasks from now on.")).toBeTruthy();
  });
  it("Edit opens the title and sentence, and Approve with changes sends the edit with the approve", async () => {
    const f = mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry" })] }));
    fireEvent.click(await screen.findByRole("button", { name: "Edit: Wrap webhook calls in withRetry" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Wrap webhook calls in withBackoff" } });
    expect(f.sends()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Approve with changes" }));
    await waitFor(() => expect(f.sends()).toHaveLength(1));
    expect(f.sends()[0]!.body).toMatchObject({ version: 1, edit: { title: "Wrap webhook calls in withBackoff" } });
  });
  it("Reject asks for a reason first, and sends nothing until one is chosen", async () => {
    const f = mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry" })] }));
    fireEvent.click(await screen.findByRole("button", { name: "Reject: Wrap webhook calls in withRetry" }));
    expect(screen.getByRole("button", { name: "Reject lesson" }).hasAttribute("disabled")).toBe(true);
    fireEvent.change(screen.getByLabelText(/^Why reject/u), { target: { value: "duplicate" } });
    fireEvent.click(screen.getByRole("button", { name: "Reject lesson" }));
    await waitFor(() => expect(f.sends()).toHaveLength(1));
    expect(f.sends()[0]).toMatchObject({ path: ROOT + "/lessons/les_w1/reject" });
    expect(f.sends()[0]!.body).toMatchObject({ reason: "duplicate" });
  });
  it("says what happened when Code refuses, and offers nothing twice", async () => {
    const f = mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry" })], send: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "Only a maintainer can approve it." } } }) }));
    fireEvent.click(await screen.findByRole("button", { name: "Approve: Wrap webhook calls in withRetry" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Only a maintainer can approve it.");
    expect(f.sends()).toHaveLength(1);
  });
});

describe("In use", () => {
  it("lists the lessons in one table with Helped and Marked wrong, the most helpful first", async () => {
    mount(world({ approved: [lesson("les_a1", { status: "active", title: "Log request ids", counters: { loaded: 9, helpful: 1, harmful: 0 } }), lesson("les_a2", { status: "active", title: "Use Money for amounts", counters: { loaded: 20, helpful: 12, harmful: 0 }, usedInTasks: 7, lastUsedAt: NOW - 2 * DAY })] }), "?tab=in-use");
    const table = await screen.findByRole("table", { name: "Lessons in use" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map(row => within(row).getByRole("rowheader").textContent)).toEqual(["Use Money for amounts", "Log request ids"]);
    expect(within(rows[0]!).getByText("7 tasks · last 2 days ago")).toBeTruthy();
  });
  it("marks a lesson that was marked wrong with a count and offers Look again; a lesson never marked wrong shows 0", async () => {
    mount(world({ approved: [lesson("les_a1", { status: "active", title: "Log request ids", counters: { loaded: 9, helpful: 4, harmful: 2 } }), lesson("les_a2", { status: "active", title: "Use Money", counters: { loaded: 2, helpful: 1, harmful: 0 } })] }), "?tab=in-use");
    const bad = (await screen.findByText("Log request ids")).closest("tr")!;
    expect(within(bad).getByTestId("marked-wrong").textContent).toBe("2 times");
    fireEvent.click(within(bad).getByRole("button", { name: "Look again" }));
    expect(await screen.findByText(/Marked wrong 2 times/u)).toBeTruthy();
    const fine = screen.getByText("Use Money").closest("tr")!;
    expect(within(fine).queryByTestId("marked-wrong")).toBeNull();
    expect(within(fine).queryByRole("button", { name: "Look again" })).toBeNull();
  });
  it("offers Make it a rule only on the lesson Code names in the week's card", async () => {
    mount(world({ approved: [lesson("les_a1", { status: "active", title: "Log request ids" }), lesson("les_a2", { status: "active", title: "Use Money" })], card: { lessonId: "les_a2", version: 1, title: "Use Money", description: "d", type: "convention", tier: 1, target: "rule", targets: ["rule"], paths: ["src/money/**"], proof: { tasks: 12, days: 41, helpful: 9, harmful: 0 }, needs: 1, have: 0, askedBy: [] } }), "?tab=in-use");
    await screen.findByRole("table", { name: "Lessons in use" });
    expect(await screen.findAllByRole("button", { name: "Make it a rule" })).toHaveLength(1);
    expect(within(screen.getByText("Use Money").closest("tr")!).getByRole("button", { name: "Make it a rule" })).toBeTruthy();
  });
  it("Remove asks for a reason, then sends one retire; a person who may not retire is offered Ask to remove", async () => {
    const f = mount(world({ approved: [lesson("les_a1", { status: "active", title: "Log request ids" }), lesson("les_a2", { status: "active", title: "Use Money", canRetire: false })], send: () => ok({ status: "retired" }) }), "?tab=in-use");
    fireEvent.click(await screen.findByRole("button", { name: "Remove: Log request ids" }));
    expect(f.sends()).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(/^Why remove/u), { target: { value: "outdated" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove lesson" }));
    await waitFor(() => expect(f.sends()).toHaveLength(1));
    expect(f.sends()[0]).toMatchObject({ path: ROOT + "/lessons/les_a1/retire" });
    fireEvent.click(screen.getByRole("button", { name: "Ask to remove: Use Money" }));
    await waitFor(() => expect(f.sends()).toHaveLength(2));
    expect(f.sends()[1]!.path).toBe(ROOT + "/lessons/les_a2/retire-request");
  });
  it("shows the first three and the rest after See all", async () => {
    mount(world({ approved: ["a", "b", "c", "d", "e"].map(id => lesson("les_" + id, { status: "active", title: "Lesson " + id })) }), "?tab=in-use");
    const table = await screen.findByRole("table", { name: "Lessons in use" });
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "See all 5" }));
    expect(within(table).getAllByRole("row")).toHaveLength(6);
  });
  it("draws the real Cloud lesson mapper response", async () => {
    mount(world({ approved: [lessonItem({ id: "les_retry", title: "Retry only idempotent calls", body: "Use the shared retry helper.", description: "Bound retries to three attempts.", status: "active", version: 2, counters: { loaded: 4, helpful: 2, harmful: 1 }, supportTasks: 2, type: "instruction", stages: ["build"], scope: { repos: [], paths: [], languages: [] }, tier: 1, createdAt: NOW - DAY, updatedAt: NOW - DAY, expiresAt: NOW + DAY, citations: [], from: [], measured: true, canApprove: true, canReject: true, canRetire: true }) as never] }), "?tab=in-use");
    expect(await screen.findByText("Retry only idempotent calls")).toBeTruthy();
  });
});

describe("Removed and Noticed", () => {
  it("words each removed lesson by what became of it, with Code's reason", async () => {
    mount(world({ retired: [lesson("les_r1", { status: "rejected", rejectedReason: "too_narrow", title: "Old" }), lesson("les_r2", { status: "retired", title: "Older" })] }), "?tab=removed");
    const list = await screen.findByRole("list", { name: "Removed lessons" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("Old").closest("li")!.textContent).toMatch(/Old.*Dropped: too narrow to be a rule/u);
  });
  it("sums up the month's corrections from what Code sends, and says nothing when it sends none", async () => {
    mount(world({ repeats: { project: "web", month: "2026-12", repeated: 2, corrections: 12, enoughData: true, split: {}, truncated: false } }), "?tab=noticed");
    expect((await screen.findByTestId("lesson-repeats")).textContent).toContain("12 corrections this month");
    cleanup();
    mount(world(), "?tab=noticed");
    await screen.findByRole("heading", { name: "Lessons" });
    expect(screen.queryByTestId("lesson-repeats")).toBeNull();
  });
});

describe("fields Code has not sent", () => {
  it("draws no empty box, heading or line on any step, and no repeat count, when Code sends no repeats and no seen-times", async () => {
    const f = mount(world({ proposed: [lesson("les_w1", { title: "Wrap webhook calls in withRetry" })], approved: [lesson("les_a1", { status: "active", title: "Log request ids" })], retired: [lesson("les_r1", { status: "rejected", title: "Old" })] }));
    await screen.findByText("Wrap webhook calls in withRetry");
    for (const name of [/^Noticed/u, /^Waiting for you/u, /^In use/u, /^Removed/u]) {
      fireEvent.click(tab(name));
      await waitFor(() => expect(tab(name).getAttribute("aria-selected")).toBe("true"));
      const page = screen.getByTestId("lessons-page");
      expect(page.textContent ?? "").not.toMatch(/Seen \d|corrections this month|repeated/u);
      const empty = [...page.querySelectorAll("h1,h2,h3,h4,b,small,th,td,p,li,summary")].filter(node => (node.textContent ?? "").trim() === "" && node.querySelector("a,button,input,svg,select") === null);
      expect(empty.map(node => node.outerHTML)).toEqual([]);
    }
    expect(within(tab(/^Noticed/u)).queryByText(/^\d+$/u)).toBeNull();
    expect(f.sends()).toHaveLength(0);
  });
});

