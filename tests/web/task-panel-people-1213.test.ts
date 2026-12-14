// @vitest-environment jsdom
// ONE-PLAN 1213 C4: the People tab of the task page's side panel. These restore the cases of the deleted People panel (`session-people.test.ts`, `people-panel-plain-error.test.ts`, `task-page-people-authority.test.ts`) against the
// new tab, and add the new rules: one confirm before a removal or a new owner, "Who can decide now" at the foot, a read-only reader, and the sign-in label only when two people share a name.
import { describe, expect, it } from "vitest";
import { screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { PeopleTab } from "../../packages/ui/src/screens/task-view/PeopleTab.js";
import { panelError, peopleFailure } from "../../packages/ui/src/screens/task-view/people-failure.js";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { AppHostProvider, type ApiResponse } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { expectNoAxeViolations } from "./support/axe.js";
import { renderUi } from "./support/render.js";
import { meFixture } from "./support/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { h } from "./support/h.js";
import { SESSION_FIXTURE_ID } from "./support/session-fixture.js";

const ADA = "22222222-2222-4222-8222-222222222222", CAL = "11111111-1111-4111-8111-111111111111", DAN_DEV = "d".repeat(64), EVE = "e".repeat(64);
const PEOPLE = `/v1/app/sessions/${SESSION_FIXTURE_ID}/people`, KEY = ["session", SESSION_FIXTURE_ID, "people"];
const RAW = "task person identity could not be verified";
const person = (personId: string, name: string, role: string, extra: Record<string, unknown> = {}) => ({ personId, name, role, you: false, effectiveRole: role === "owner" || role === "commenter" || role === "viewer" ? role : null, ...extra });
const viewOf = (over: Record<string, unknown> = {}) => ({ revision: 3, orphaned: false, canManage: true, canTakeOwnership: false, people: [person(ADA, "Ada", "owner", { you: true, method: "github" }), person(CAL, "Cal", "commenter", { method: "slack" })], ...over });
const refusal = (status: number, code: string, message = RAW) => ({ status, body: { error: { code, message } } });
const candidatesBody = { candidates: [{ developerId: DAN_DEV, name: "Dan" }], complete: true };

type Handle = (request: { method: string; path: string; body?: unknown }) => ApiResponse | Promise<ApiResponse>;
function setup(handle: Handle, deciders?: string) {
  const f = fakeHost(async request => request.path === "/v1/app/me" ? { status: 200, body: meFixture() } : handle(request));
  const query = createQueryClient();
  const tree = () => h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, null, h(PeopleTab, { id: SESSION_FIXTURE_ID, ...(deciders === undefined ? {} : { deciders }) })) }) });
  const ui = renderUi(tree());
  const sent = (method: string, suffix = "") => f.request.mock.calls.map(([request]) => request).filter(request => request.method === method && request.path === PEOPLE + suffix);
  const writes = () => f.request.mock.calls.map(([request]) => request).filter(request => request.method !== "GET");
  return { f, query, ui, tree, sent, writes };
}
const reads = (over: Record<string, unknown> = {}, candidates: unknown = candidatesBody): Handle => request => request.path.endsWith("/candidates") ? { status: 200, body: candidates } : { status: 200, body: { people: viewOf(over) } };
const settled = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); }); };
const enabledRemove = async () => { const remove = await screen.findByRole<HTMLButtonElement>("button", { name: "Remove Cal" });await waitFor(() => expect(remove.disabled).toBe(false));return remove; };

describe("People tab: the list", () => {
  it("lists who is on the task with their roles; a reader who may not manage sees plain words, no controls, and the one-line reason", async () => {
    const { f } = setup(reads({ canManage: false }));
    const rows = await screen.findAllByTestId("people-row");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.textContent).toContain("Ada (you)");
    expect(rows[0]!.textContent).toContain("Owner");
    expect(rows[1]!.textContent).toContain("Cal");
    expect(rows[1]!.textContent).toContain("Can comment");
    expect(screen.queryByRole("button", { name: /^Remove/u })).toBeNull();
    expect(screen.queryByRole("group", { name: "Add a person" })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByTestId("people-read-only").textContent).toBe("Only an owner of this task can change who is on it.");
    // No candidates are asked for by a reader who may not add.
    expect(f.request.mock.calls.map(([request]) => request.path)).toEqual([PEOPLE]);
  });

  it("shows the sign-in label only when two people share a name", async () => {
    setup(reads({ canManage: false, people: [person(ADA, "Lee Moss", "commenter", { method: "slack" }), person(CAL, "Lee Moss", "viewer", { method: "github" }), person("33333333-3333-4333-8333-333333333333", "Ada", "owner", { you: true, method: "github" })] }));
    const rows = await screen.findAllByTestId("people-row");
    expect(rows[0]!.textContent).toContain("Lee Moss · Slack");
    expect(rows[1]!.textContent).toContain("Lee Moss · GitHub");
    expect(rows[2]!.textContent).not.toMatch(/GitHub|Slack/u);
  });

  it("ends with Code's own 'who can decide now' sentence", async () => {
    setup(reads({ canManage: false }), "Abhi (who asked), a project maintainer or a company admin");
    await screen.findAllByTestId("people-row");
    expect(screen.getByTestId("people-deciders").textContent).toBe("Who can decide nowAbhi (who asked), a project maintainer or a company admin");
  });

  it("uses Slack-free wording and shows an unknown role or sign-in word as a neutral one", async () => {
    setup(request => request.path.endsWith("/candidates") ? { status: 200, body: candidatesBody } : { status: 200, body: { people: viewOf({ canManage: false, people: [person(ADA, "Ada", "owner", { you: true, method: "passkey" }), person(CAL, "Cal", "superuser")] }) } });
    const rows = await screen.findAllByTestId("people-row");
    expect(rows[0]!.textContent).toBe("AAda (you)Owner");
    expect(rows[1]!.textContent).toBe("CCalAccess unavailable");
    expect(screen.getByTestId("people-panel").textContent).not.toMatch(/slack|channel|invite/iu);
  });

  it("has no axe violations (the panel's list, the add form and a confirm)", async () => {
    const { ui } = setup(reads());
    fireEvent.click(await enabledRemove());
    await screen.findByTestId("people-confirm");
    await screen.findByRole("combobox", { name: "Person" });
    await expectNoAxeViolations(ui.container);
  });
});

describe("People tab: changing people", () => {
  it("changes a role with the revision the page read and a fresh request id, and shows the list Code answers", async () => {
    const { sent } = setup(request => request.method === "GET" ? reads()(request) : { status: 200, body: { status: "COMMITTED", people: viewOf({ revision: 4, people: [person(ADA, "Ada", "owner", { you: true }), person(CAL, "Cal", "viewer")] }) } });
    fireEvent.change(await screen.findByRole("combobox", { name: "Role for Cal" }), { target: { value: "viewer" } });
    expect(await screen.findByTestId("people-message")).toHaveProperty("textContent", "Done");
    const body = sent("POST", "/role")[0]!.body as Record<string, unknown>;
    expect(body).toMatchObject({ expectedPeopleRevision: 3, personId: CAL, role: "viewer" });
    expect(body["requestId"]).toMatch(/^[0-9a-f-]{36}$/u);
    expect(Object.keys(body).sort()).toEqual(["expectedPeopleRevision", "personId", "requestId", "role"]);
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Role for Cal" }).value).toBe("viewer");
  });

  it("asks once before making someone an owner, and sends nothing until the person says yes", async () => {
    const { sent } = setup(request => request.method === "GET" ? reads()(request) : { status: 200, body: { status: "COMMITTED", people: viewOf({ revision: 4 }) } });
    fireEvent.change(await screen.findByRole("combobox", { name: "Role for Cal" }), { target: { value: "owner" } });
    const confirm = await screen.findByTestId("people-confirm");
    expect(confirm.textContent).toContain("Make Cal an owner? Owners can approve, merge and change people on this task.");
    expect(sent("POST", "/role")).toHaveLength(0);
    fireEvent.click(within(confirm).getByRole("button", { name: "Make owner" }));
    await screen.findByTestId("people-message");
    expect(sent("POST", "/role")[0]!.body).toMatchObject({ personId: CAL, role: "owner", expectedPeopleRevision: 3 });
  });

  it("asks once before removing a person; Cancel sends nothing; Remove sets the role to removed", async () => {
    const { sent } = setup(request => request.method === "GET" ? reads()(request) : { status: 200, body: { status: "COMMITTED", people: viewOf({ revision: 4, people: [person(ADA, "Ada", "owner", { you: true }), person(CAL, "Cal", "denied")] }) } });
    fireEvent.click(await enabledRemove());
    let confirm = await screen.findByTestId("people-confirm");
    expect(confirm.textContent).toContain("Remove Cal from this task? They will no longer see it.");
    fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("people-confirm")).toBeNull();
    expect(sent("POST", "/role")).toHaveLength(0);
    fireEvent.click(await enabledRemove());
    confirm = await screen.findByTestId("people-confirm");
    fireEvent.click(within(confirm).getByRole("button", { name: "Remove" }));
    await screen.findByText("Done");
    expect(sent("POST", "/role")[0]!.body).toMatchObject({ personId: CAL, role: "denied", expectedPeopleRevision: 3 });
    expect(screen.queryByRole("button", { name: "Remove Cal" })).toBeNull();
  });

  it("adds a person from the candidates and keeps its lock when only Code's list revision moves", async () => {
    let revision = 3;
    const confirmUrl = "https://code.example/review/6f9d0c1e-2b3a-4c5d-8e7f-001122334455/task/people/confirm/33333333-3333-4333-8333-333333333333";
    const { f, sent, query } = setup(request => {
      if (request.method === "POST") return { status: 202, body: { status: "PENDING", requestId: "33333333-3333-4333-8333-333333333333", confirmUrl, expiresAt: new Date(Date.now() + 600_000).toISOString() } };
      return { status: 200, body: request.path.endsWith("/candidates") ? candidatesBody : { people: viewOf({ revision }) } };
    });
    fireEvent.change(await screen.findByRole("combobox", { name: "Person" }), { target: { value: DAN_DEV } });
    fireEvent.change(screen.getByRole("combobox", { name: "Add as" }), { target: { value: "viewer" } });
    fireEvent.click(screen.getByRole("button", { name: "Add person" }));
    const waiting = await screen.findByTestId("people-waiting");
    expect(waiting.textContent).toContain("Waiting for you to confirm this change in Rovara Code.");
    expect(sent("POST", "/add")[0]!.body).toMatchObject({ developerId: DAN_DEV, role: "viewer", expectedPeopleRevision: 3 });
    expect(Object.keys(sent("POST", "/add")[0]!.body as object).sort()).toEqual(["developerId", "expectedPeopleRevision", "requestId", "role"]);
    fireEvent.click(within(waiting).getByRole("button", { name: "Open confirmation" }));
    expect(f.host.openExternal).toHaveBeenCalledWith(confirmUrl);
    // Nothing else can be changed while one change waits.
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add person" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Role for Cal" }).disabled).toBe(true);
    revision = 4;
    await act(async () => { await query.invalidateQueries({ queryKey: KEY }); });
    // The served personId list cannot bind this Cloud developerId addition.
    await screen.findByTestId("people-waiting");
    expect(screen.queryByText("Done")).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add person" }).disabled).toBe(true);
    expect(sent("POST", "/add")).toHaveLength(1);
  });

  it("asks before adding someone as an owner", async () => {
    const { sent } = setup(request => request.method === "GET" ? reads()(request) : { status: 200, body: { status: "COMMITTED", people: viewOf({ revision: 4 }) } });
    fireEvent.change(await screen.findByRole("combobox", { name: "Person" }), { target: { value: DAN_DEV } });
    fireEvent.change(screen.getByRole("combobox", { name: "Add as" }), { target: { value: "owner" } });
    fireEvent.click(screen.getByRole("button", { name: "Add person" }));
    const confirm = await screen.findByTestId("people-confirm");
    expect(confirm.textContent).toContain("Make Dan an owner?");
    expect(sent("POST", "/add")).toHaveLength(0);
    fireEvent.click(within(confirm).getByRole("button", { name: "Make owner" }));
    await screen.findByTestId("people-message");
    expect(sent("POST", "/add")[0]!.body).toMatchObject({ developerId: DAN_DEV, role: "owner" });
  });

  it("offers Open confirmation only for a safe https address, and lets the person stop waiting", async () => {
    setup(request => request.method === "POST" ? { status: 202, body: { status: "PENDING", requestId: "33333333-3333-4333-8333-333333333333", confirmUrl: "http://evil.example/x", expiresAt: new Date(Date.now() + 600_000).toISOString() } } : reads()(request));
    fireEvent.click(await enabledRemove());
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    const waiting = await screen.findByTestId("people-waiting");
    expect(within(waiting).queryByRole("button", { name: "Open confirmation" })).toBeNull();
    fireEvent.click(within(waiting).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("people-waiting")).toBeNull();
  });

  it("says a change was not confirmed in time when its proposal has ended", async () => {
    setup(request => request.method === "POST" ? { status: 202, body: { status: "PENDING", requestId: "33333333-3333-4333-8333-333333333333", confirmUrl: "https://code.example/review/x/task/people/confirm/y", expiresAt: new Date(Date.now() - 1000).toISOString() } } : reads()(request));
    fireEvent.click(await enabledRemove());
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    expect((await screen.findByTestId("people-message")).textContent).toBe("This change wasn't confirmed in time. Check before making another change.");
    expect(screen.queryByTestId("people-waiting")).toBeNull();
  });

  it("takes ownership only when Code says the person may, with the revision shown", async () => {
    const { sent } = setup(request => request.method === "POST" ? { status: 200, body: { status: "COMMITTED", people: viewOf({ canTakeOwnership: false, revision: 4 }) } } : { status: 200, body: { people: viewOf({ canManage: false, canTakeOwnership: true }) } });
    expect((await screen.findByTestId("people-no-owner")).textContent).toContain("This task has no owner.");
    fireEvent.click(await screen.findByRole("button", { name: "Take ownership" }));
    await screen.findByTestId("people-message");
    expect(sent("POST", "/take-ownership")[0]!.body).toMatchObject({ expectedPeopleRevision: 3 });
    expect(Object.keys(sent("POST", "/take-ownership")[0]!.body as object).sort()).toEqual(["expectedPeopleRevision", "requestId"]);
    expect(screen.queryByRole("button", { name: "Take ownership" })).toBeNull();
  });

  it("shows no take-ownership line when Code does not offer it", async () => {
    setup(() => ({ status: 200, body: { people: viewOf({ canManage: false, canTakeOwnership: false }) } }));
    await screen.findAllByTestId("people-row");
    expect(screen.queryByRole("button", { name: "Take ownership" })).toBeNull();
    expect(screen.queryByTestId("people-no-owner")).toBeNull();
  });

  it("says adding is not available on this install when Code answers 404 or 501 for the candidates, and the list still works", async () => {
    for (const status of [404, 501]) {
      const { ui } = setup(request => request.path.endsWith("/candidates") ? refusal(status, status === 404 ? "NOT_FOUND" : "NOT_ON_CORE_ENGINE", "from code") : { status: 200, body: { people: viewOf() } });
      expect((await screen.findByTestId("people-add-unavailable")).textContent).toBe("Adding people from the web isn't available on this install yet.");
      expect(screen.getAllByTestId("people-row")).toHaveLength(2);
      expect(screen.getByRole("combobox", { name: "Role for Cal" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Add person" })).toBeNull();
      ui.unmount();
    }
  });

  it("says the same when Code does not serve the list at all, with nothing else in the panel", async () => {
    const { f } = setup(() => refusal(501, "NOT_ON_CORE_ENGINE", "This isn't on the core engine"));
    expect((await screen.findByTestId("people-unavailable")).textContent).toBe("Adding people from the web isn't available on this install yet.");
    expect(screen.queryByTestId("people-row")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(f.request).toHaveBeenCalledTimes(1);
  });

  it("keeps an unaudited People conflict locked, says in plain words that the list changed and refreshes the list", async () => {
    let count = 0;
    const { sent, f } = setup(request => request.method === "POST" ? refusal(409, "IDEMPOTENCY_CONFLICT", "Task access changed before the role could be saved")
      : request.path.endsWith("/candidates") ? { status: 200, body: { candidates: [], complete: true } } : (count += 1, { status: 200, body: { people: viewOf({ revision: count >= 3 ? 4 : 3 }) } }));
    fireEvent.click(await enabledRemove());
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Who is on this task changed. Check the list, then try again.");
    expect(screen.queryByText(/before the role could be saved/u)).toBeNull();
    await waitFor(() => expect(count).toBe(3));
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Remove Cal" }).disabled).toBe(true));
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Role for Cal" }).disabled).toBe(true);
    expect(sent("POST", "/role")).toHaveLength(1);
    expect([...f.storage.values()].some(raw => raw.includes('"action":"role"'))).toBe(true);
    expect(screen.getAllByTestId("people-row")).toHaveLength(2);
  });

  it("shows an unaudited People access failure without clearing its durable lock", async () => {
    setup(request => request.method === "POST" ? refusal(403, "TASK_ACCESS_DENIED", "Only a task owner can change who is on this task") : reads()(request));
    fireEvent.click(await enabledRemove());
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Rovara couldn't confirm you can change who is on this task.");
    expect(screen.getByTestId("people-failure-ref").textContent).toBe("Ref TASK_ACCESS_DENIED");
    expect(screen.queryByText(/Only a task owner/u)).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Remove Cal" }).disabled).toBe(true);
  });

  it("announces the returned committed add and its returned person list", async () => {
    const dan = person("33333333-3333-4333-8333-333333333333", "Dan", "viewer");
    const { f, sent } = setup(request => request.method === "POST" ? { status: 200, body: { status: "COMMITTED", people: viewOf({ revision: 4, people: [...viewOf().people, dan] }) } } : reads()(request));
    fireEvent.change(await screen.findByRole("combobox", { name: "Person" }), { target: { value: DAN_DEV } });
    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Add person" });await waitFor(() => expect(button.disabled).toBe(false));fireEvent.click(button);
    expect((await screen.findByTestId("people-message")).textContent).toBe("Done");
    expect(sent("POST", "/add")).toHaveLength(1);expect(f.request.mock.calls.filter(([r]) => r.method === "POST")).toHaveLength(1);
  });
});

for (const operation of ["role", "remove", "add", "ownership"] as const) for (const code of ["CSRF_INVALID", "CSRF_STALE", "UNRECOGNISED"]) it(`People ${operation}: 500/${code} cannot unlock another write`, async () => {
  const { f, ui, query } = setup(request => request.method === "GET" ? { status: 200, body: request.path.endsWith("/candidates") ? candidatesBody : { people: viewOf({ canTakeOwnership: true, people: [person(ADA, "Ada", "viewer", { you: true }), person(CAL, "Cal", "commenter")] }) } } : refusal(500, code, "Unknown result"));
  const label = operation === "role" ? "Role for Cal" : operation === "remove" ? "Remove Cal" : operation === "add" ? "Add person" : "Take ownership";
  const kind = operation === "role" ? "combobox" : "button";
  const control = await screen.findByRole<HTMLButtonElement | HTMLSelectElement>(kind, { name: label });
  if (operation === "add") fireEvent.change(await screen.findByRole("combobox", { name: "Person" }), { target: { value: DAN_DEV } });
  await waitFor(() => expect(control.disabled).toBe(false));
  if (operation === "role") fireEvent.change(control, { target: { value: "viewer" } });
  else if (operation === "remove") { fireEvent.click(control);fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" })); }
  else fireEvent.click(control);
  await waitFor(() => expect(f.request.mock.calls.filter(([r]) => r.method === "POST")).toHaveLength(1));
  await screen.findByText(/Rovara didn't confirm this yet/u);
  expect(control.disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Check" }));
  await settled();
  expect(control.disabled).toBe(true);expect(f.request.mock.calls.filter(([r]) => r.method === "POST")).toHaveLength(1);
  ui.unmount();query.clear();
});

describe("People tab: a failed read is said in plain words", () => {
  const cases: Array<{ name: string; answer: ApiResponse | "network"; sentence: string; ref?: string }> = [
    { name: "403 PROJECT_ACCESS_DENIED (the live owner case)", answer: refusal(403, "PROJECT_ACCESS_DENIED"), sentence: "Rovara couldn't confirm your access to this task's people.", ref: "PROJECT_ACCESS_DENIED" },
    { name: "403 TASK_ACCESS_DENIED", answer: refusal(403, "TASK_ACCESS_DENIED"), sentence: "Rovara couldn't confirm your access to this task's people.", ref: "TASK_ACCESS_DENIED" },
    { name: "401 AUTH_REQUIRED", answer: refusal(401, "AUTH_REQUIRED"), sentence: "Sign in again to see who is on this task.", ref: "AUTH_REQUIRED" },
    { name: "404 TASK_NOT_FOUND", answer: refusal(404, "TASK_NOT_FOUND"), sentence: "This task wasn't found, or you no longer have access.", ref: "TASK_NOT_FOUND" },
    { name: "500", answer: refusal(500, "INTERNAL_ERROR"), sentence: "Couldn't load who is on this task. Try again in a moment.", ref: "INTERNAL_ERROR" },
    { name: "503", answer: refusal(503, "SERVICE_UNAVAILABLE"), sentence: "Couldn't load who is on this task. Try again in a moment.", ref: "SERVICE_UNAVAILABLE" },
    { name: "network failure", answer: "network", sentence: "Couldn't reach Rovara. Check your connection and try again." },
  ];
  it.each(cases)("$name", async ({ answer, sentence, ref }) => {
    const f = fakeHost(async request => { if (request.path === "/v1/app/me") return { status: 200, body: meFixture() }; if (answer === "network") throw new TypeError("Failed to fetch " + RAW);return answer; });
    renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MantineDesktopArea, null, h(PeopleTab, { id: SESSION_FIXTURE_ID })) }) }));
    const alert = await screen.findByRole("alert", {}, { timeout: 12_000 });
    expect(alert.textContent).toBe(sentence + "Try again");
    if (ref === undefined) expect(screen.queryByTestId("people-failure-ref")).toBeNull(); else expect(screen.getByTestId("people-failure-ref").textContent).toBe("Ref " + ref);
    const text = screen.getByTestId("people-panel").textContent ?? "";
    expect(text).not.toContain(RAW);
    expect(text).not.toMatch(/could not be verified|Failed to fetch|still running|Nothing was changed/u);
  }, 20_000);

  it("keeps the Try again button, which reads again", async () => {
    let count = 0;
    setup(() => { count += 1;return count === 1 ? refusal(403, "PROJECT_ACCESS_DENIED") : { status: 200, body: { people: viewOf() } }; });
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findAllByTestId("people-row")).toHaveLength(2);
  });

  it("says the candidates failure in plain words too", async () => {
    setup(request => request.path.endsWith("/candidates") ? refusal(403, "PROJECT_ACCESS_DENIED") : { status: 200, body: { people: viewOf() } });
    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map(alert => alert.textContent)).toContain("Rovara couldn't confirm your access to this task's people.");
    expect(screen.getByTestId("people-panel").textContent).not.toContain(RAW);
  });

  it("peopleFailure and panelError keep their fixed sentences", () => {
    expect(peopleFailure(new ApiError(409, "X", RAW), "write").text).toBe("Who is on this task changed. Check the list, then try again.");
    expect(peopleFailure(panelError(403, "FORBIDDEN", "Own words."), "write").text).toBe("Own words.");
  });
});

// ---- Authority: a retained or stale read never grants a write (the deleted task-page-people-authority cases).
function expectPeopleWiped() {
  for (const name of ["Ada", "Cal", "Dan"]) expect(screen.queryByText(name, { exact: false })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Remove /u })).toBeNull();
  expect(screen.queryByRole("combobox", { name: /^Role for /u })).toBeNull();
  expect(screen.queryByRole("button", { name: "Take ownership" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Add person" })).toBeNull();
  expect(screen.queryByRole("combobox", { name: "Person" })).toBeNull();
  expect(screen.queryByText(/Reconnecting/u)).toBeNull();
}
const accessFailures = [...[401, 403, 404].map(status => ({ status, code: "REQUEST_FAILED" })), ...[200, 503].map(status => ({ status, code: "TASK_ACCESS_DENIED" }))];
const success = (over: Record<string, unknown> = {}): ApiResponse => ({ status: 200, body: { people: viewOf({ canTakeOwnership: true, ...over }) } });
function authority(read: () => ApiResponse | Promise<ApiResponse>) {
  return setup(request => request.method !== "GET" ? refusal(403, "FORBIDDEN", "Write refused") : request.path === PEOPLE ? read() : { status: 200, body: { candidates: [{ developerId: EVE, name: "Eve" }], complete: true } });
}
describe("People tab: authority", () => {
  it.each(accessFailures)("access refusal $status/$code wipes People and sends zero writes after remount", async ({ status, code }) => {
    let failed = false;
    const { query, writes, ui, tree } = authority(() => failed ? refusal(status, code, "People read refused") : success());
    const remove = await enabledRemove();
    fireEvent.change(screen.getByRole("combobox", { name: "Person" }), { target: { value: EVE } });
    failed = true;
    await act(async () => { await query.refetchQueries({ queryKey: KEY, exact: true }); });
    await waitFor(() => expect(query.getQueryState(KEY)?.status).toBe("error"));
    if (status === 404) expect(screen.getByTestId("people-unavailable")).toBeTruthy();
    else expect((await screen.findByRole("alert")).textContent).toContain(status === 401 ? "Sign in again to see who is on this task." : "Rovara couldn't confirm your access to this task's people.");
    if (status !== 404) expect(screen.queryByText(/People read refused/u)).toBeNull();
    expectPeopleWiped();expect(query.getQueryData(KEY)).toBeUndefined();
    fireEvent.click(remove);await settled();expect(writes()).toEqual([]);
    ui.unmount();renderUi(tree());
    await waitFor(() => expect(query.getQueryState(KEY)?.status).toBe("error"));
    expectPeopleWiped();
    await settled();expect(writes()).toEqual([]);
    query.clear();
  });

  it("a pure 503 keeps People with one reconnecting line, disables every destructive control and sends zero writes", async () => {
    let failed = false;
    const { query, writes } = authority(() => failed ? refusal(503, "SERVICE_UNAVAILABLE", "x") : success());
    await enabledRemove();
    fireEvent.change(screen.getByRole("combobox", { name: "Person" }), { target: { value: EVE } });
    const lastRead = query.getQueryState(KEY)!.dataUpdatedAt;
    failed = true;
    await act(async () => { await query.refetchQueries({ queryKey: KEY, exact: true }); });
    expect(query.getQueryState(KEY)?.status).toBe("error");
    expect(query.getQueryState(KEY)?.dataUpdatedAt).toBe(lastRead);
    expect(await screen.findAllByText(/^Updated \d{2}:\d{2} · Reconnecting$/u)).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
    for (const button of [...screen.getAllByRole<HTMLButtonElement>("button", { name: /^Remove / }), screen.getByRole<HTMLButtonElement>("button", { name: "Take ownership" }), screen.getByRole<HTMLButtonElement>("button", { name: "Add person" })]) { expect(button.disabled).toBe(true);fireEvent.click(button); }
    for (const label of ["Role for Ada", "Role for Cal", "Person", "Add as"]) expect(screen.getByRole<HTMLSelectElement>("combobox", { name: label }).disabled).toBe(true);
    await settled();expect(writes()).toEqual([]);
    query.clear();
  });

  it.each(["refused", "cannot manage", "revision changed"])("removing a person rechecks People at send time (%s)", async change => {
    let changed = false;
    const { f, writes } = authority(() => !changed ? success() : change === "refused" ? refusal(403, "TASK_ACCESS_DENIED", "x") : success(change === "cannot manage" ? { canManage: false } : { revision: 4 }));
    const remove = await enabledRemove();changed = true;
    fireEvent.click(remove);
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    await screen.findAllByRole("alert");await settled();
    expect(writes()).toEqual([]);
    expect(f.request.mock.calls.filter(([request]) => request.path === PEOPLE)).toHaveLength(2);
  });

  it("a current successful People read still permits the exact role change", async () => {
    const { f, writes } = authority(() => success());
    fireEvent.click(await enabledRemove());
    fireEvent.click(within(await screen.findByTestId("people-confirm")).getByRole("button", { name: "Remove" }));
    await screen.findAllByRole("alert");
    expect(writes()).toHaveLength(1);
    expect(writes()[0]).toMatchObject({ method: "POST", path: `${PEOPLE}/role` });
    const requests = f.request.mock.calls.map(([request]) => request), index = requests.findIndex(request => request.method === "POST");
    expect(requests[index - 1]).toMatchObject({ method: "GET", path: PEOPLE });
  });
});
