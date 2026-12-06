// @vitest-environment jsdom
// Batch 1205G, gap 7 and B4: the project's secrets, names only. Add, Replace and Remove (an in-page confirm, no browser dialog) for the people Code says may change them; a value is typed once, sent once and never shown;
// a reader sees the names and no control. Also the setup output reader: the secret a run asks for, and the service it cannot start.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ProjectSecrets, SECRET_WORDS as W } from "../../packages/ui/src/screens/project/environment/ProjectSecrets.js";
import { missingSecretNames, needsServiceText, setupNeeds } from "../../packages/ui/src/screens/project/environment/setup-output.js";
import { SetupNeeds, needsAttention } from "../../packages/ui/src/screens/project/environment/SetupNeeds.js";
import { RepoTable } from "../../packages/ui/src/screens/project/environment/RepoTable.js";
import { resultHeadline, secretHeadline } from "../../packages/ui/src/screens/project/environment/environment-text.js";
import { MantineAppearance } from "../../packages/ui/src/design/MantineAppearance.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const PATH = "/v1/app/projects/web/secrets";
const VALUE = "test-value-not-a-real-key";
const set = (name: string, revision = 1) => ({ name, state: "set", revision, setAt: "2026-12-04T12:00:00.000Z" });
const list = (secrets: object[], canEdit = true) => ({ status: 200, body: { project: "web", canEdit, secrets } });

function mount(options: { read: () => ApiResponse; write?: (request: ApiRequest) => ApiResponse; prefill?: string }) {
  const f = fakeHost(async (request) => {
    if (request.path === PATH && request.method === "GET") return options.read();
    if (request.path.startsWith(PATH + "/")) return options.write?.(request) ?? { status: 200, body: set("X", 2) };
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "route not found" } } };
  });
  const query = createQueryClient();
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineAppearance, { children: h(ProjectSecrets, { project: "web", ...(options.prefill === undefined ? {} : { prefill: options.prefill }) }) }) }) }));
  return { ...f, close() { ui.unmount(); query.clear(); } };
}
const writes = (f: ReturnType<typeof mount>) => f.request.mock.calls.map(([r]) => r).filter((r) => r.method !== "GET");

describe("the secrets screen", () => {
  it("lists names with no value, and offers Add, Replace and Remove to a person who may", async () => {
    const f = mount({ read: () => list([set("STRIPE_TEST_KEY"), { name: "GONE", state: "not_set", revision: 0 }]) });
    const row = await screen.findByTestId("project-secret-STRIPE_TEST_KEY");
    expect(row.textContent).toContain("STRIPE_TEST_KEY");
    expect(screen.queryByTestId("project-secret-GONE")).toBeNull();
    expect(screen.getByTestId("project-secrets-add")).toBeTruthy();
    expect(screen.getByTestId("project-secret-replace-STRIPE_TEST_KEY")).toBeTruthy();
    expect(screen.getByTestId("project-secret-remove-STRIPE_TEST_KEY")).toBeTruthy();
    f.close();
  });
  it("shows a reader the names and no control", async () => {
    const f = mount({ read: () => list([set("STRIPE_TEST_KEY")], false) });
    await screen.findByTestId("project-secret-STRIPE_TEST_KEY");
    expect(screen.getByTestId("project-secrets-readonly").textContent).toBe(W.readOnly);
    expect(screen.queryByTestId("project-secrets-add")).toBeNull();
    expect(screen.queryByTestId("project-secret-remove-STRIPE_TEST_KEY")).toBeNull();
    expect(screen.queryByTestId("project-secret-replace-STRIPE_TEST_KEY")).toBeNull();
    f.close();
  });
  it("says so when there are none, and when Code does not serve secrets yet", async () => {
    const none = mount({ read: () => list([]) });
    expect((await screen.findByTestId("project-secrets-none")).textContent).toBe(W.none);
    none.close();
    const absent = mount({ read: () => ({ status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "not yet" } } }) });
    expect(await screen.findByText(W.notYet)).toBeTruthy();
    absent.close();
  });
  it("adds a secret: refuses a bad name or a short value without sending, then sends once and clears the value", async () => {
    let revision = 0;
    const f = mount({ read: () => list(revision === 0 ? [] : [set("API_TOKEN", revision)]), write: () => { revision = 1;return { status: 200, body: set("API_TOKEN", 1) }; } });
    fireEvent.click(await screen.findByTestId("project-secrets-add"));
    fireEvent.change(screen.getByLabelText(W.nameLabel, { exact: false }), { target: { value: "api_token" } });
    fireEvent.change(screen.getByLabelText(W.valueLabel, { exact: false }), { target: { value: "short" } });
    fireEvent.click(screen.getByTestId("project-secrets-save"));
    expect(await screen.findByText(W.valueBad)).toBeTruthy();
    expect(writes(f)).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(W.valueLabel, { exact: false }), { target: { value: VALUE } });
    fireEvent.click(screen.getByTestId("project-secrets-save"));
    await waitFor(() => expect(writes(f)).toHaveLength(1));
    const sent = writes(f)[0]!;
    expect(sent.method).toBe("PUT");
    expect(sent.path).toBe(PATH + "/API_TOKEN");
    expect(sent.body).toMatchObject({ expectedRevision: 0, value: VALUE });
    expect((await screen.findByTestId("project-secrets-said")).textContent).toBe(W.saved("API_TOKEN"));
    expect(document.body.textContent).not.toContain(VALUE);
    await screen.findByTestId("project-secret-API_TOKEN");
    f.close();
  });
  it("opens the add form with the name a setup banner asked for", async () => {
    const f = mount({ read: () => list([]), prefill: "DATABASE_PASSWORD" });
    await screen.findByTestId("project-secrets-form");
    expect(screen.getByTestId<HTMLInputElement>("project-secrets-name").value).toBe("DATABASE_PASSWORD");
    f.close();
  });
  it("removes in the page: asks first, sends nothing on Keep it, sends once on confirm, and never opens a browser dialog", async () => {
    let gone = false;
    const f = mount({ read: () => list(gone ? [] : [set("OLD_KEY", 3)]), write: () => { gone = true;return { status: 200, body: { ...set("OLD_KEY", 3), state: "being_removed" } }; } });
    fireEvent.click(await screen.findByTestId("project-secret-remove-OLD_KEY"));
    expect((await screen.findByTestId("project-secret-confirm-OLD_KEY")).textContent).toContain(W.confirmRemove("OLD_KEY"));
    fireEvent.click(screen.getByRole("button", { name: W.keep }));
    expect(writes(f)).toHaveLength(0);
    fireEvent.click(screen.getByTestId("project-secret-remove-OLD_KEY"));
    fireEvent.click(await screen.findByTestId("project-secret-confirm-yes-OLD_KEY"));
    await waitFor(() => expect(writes(f)).toHaveLength(1));
    expect(writes(f)[0]).toMatchObject({ method: "DELETE", path: PATH + "/OLD_KEY", body: { expectedRevision: 3 } });
    expect((await screen.findByTestId("project-secrets-said")).textContent).toBe(W.removed("OLD_KEY"));
    f.close();
  });
  it("shows Code's refusal as sent and keeps the list", async () => {
    const f = mount({ read: () => list([set("OLD_KEY")]), write: () => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "Only an admin can change the project's secrets." } } }) });
    fireEvent.click(await screen.findByTestId("project-secret-replace-OLD_KEY"));
    fireEvent.change(screen.getByLabelText(W.valueLabel, { exact: false }), { target: { value: VALUE } });
    fireEvent.click(screen.getByTestId("project-secrets-save"));
    expect((await screen.findByTestId("project-secrets-problem")).textContent).toContain("Only an admin can change the project's secrets.");
    expect(screen.getByTestId("project-secret-OLD_KEY")).toBeTruthy();
    f.close();
  });
});

describe("what a setup run's output asks for", () => {
  it("finds the secret names Code's sentences give, and nothing it was not told", () => {
    expect(missingSecretNames("STRIPE_TEST_KEY is missing. Add it as a project secret in Rovara.")).toEqual(["STRIPE_TEST_KEY"]);
    expect(missingSecretNames("This line needs the project secrets API_KEY, DB_PASSWORD, which are not set")).toEqual(["API_KEY", "DB_PASSWORD"]);
    expect(missingSecretNames("everything is fine; maybe set something")).toEqual([]);
    expect(missingSecretNames("lower is missing. Add it as a project secret")).toEqual([]);
  });
  it("sees a service a run needs but Rovara cannot start", () => {
    expect(needsServiceText("Error: DATABASE_URL is not set. Start the DB first.")).toBe(true);
    expect(needsServiceText("run docker compose up -d; DATABASE_URL is missing")).toBe(true);
    expect(needsServiceText("all tests passed")).toBe(false);
  });
  it("reads a run's needs from its repos, report and command output", () => {
    const view = { repos: [{ readiness: { detail: "" }, notes: [], asks: [{ kind: "secret", name: "TOKEN_A", why: "needed" }] }], report: { actionRequired: [{ words: "STRIPE_KEY is missing. Add it as a project secret" }] } };
    const journal = { entries: [{ command: "npm test", tail: "ECONNREFUSED. Start the DB first" }] };
    expect(setupNeeds(view as never, journal as never)).toEqual({ secrets: ["TOKEN_A", "STRIPE_KEY"], service: true });
  });
});

describe("keyboard focus in the secrets screen", () => {
  it("moves focus into the form when it opens, back to Add when it is cancelled, and onto the saved line after Save", async () => {
    const f = mount({ read: () => list([set("OLD_KEY")]), write: () => ({ status: 200, body: set("NEW_KEY", 1) }) });
    fireEvent.click(await screen.findByTestId("project-secrets-add"));
    await waitFor(() => { expect(document.activeElement).toBe(screen.getByTestId("project-secrets-name")); });
    fireEvent.click(screen.getByText(W.cancel));
    await waitFor(() => { expect(document.activeElement).toBe(screen.getByTestId("project-secrets-add")); });
    fireEvent.click(screen.getByTestId("project-secret-replace-OLD_KEY"));
    // The name is fixed on a Replace, so focus goes to the value.
    await waitFor(() => { expect(document.activeElement).toBe(screen.getByLabelText(W.valueLabel, { exact: false })); });
    fireEvent.change(screen.getByLabelText(W.valueLabel, { exact: false }), { target: { value: VALUE } });
    fireEvent.click(screen.getByTestId("project-secrets-save"));
    const said = await screen.findByTestId("project-secrets-said");
    await waitFor(() => { expect(document.activeElement).toBe(said); });
    expect(said.getAttribute("role")).toBe("status");
    f.close();
  });
  it("opens a banner's name with focus on the value, and asks Remove in place with focus on the safe answer", async () => {
    const asked = mount({ read: () => list([]), prefill: "STRIPE_TEST_KEY" });
    await screen.findByTestId("project-secrets-form");
    await waitFor(() => { expect(document.activeElement).toBe(screen.getByLabelText(W.valueLabel, { exact: false })); });
    asked.close();
    const f = mount({ read: () => list([set("OLD_KEY")]) });
    fireEvent.click(await screen.findByTestId("project-secret-remove-OLD_KEY"));
    const confirm = await screen.findByTestId("project-secret-confirm-OLD_KEY");
    expect(confirm.getAttribute("role")).toBe("group");
    await waitFor(() => { expect(document.activeElement).toBe(screen.getByText(W.keep).closest("button")); });
    // Every button has its own name for a screen reader, and no browser dialog is used.
    expect(screen.getByTestId("project-secret-confirm-yes-OLD_KEY").textContent).toBe(W.confirmYes);
    f.close();
  });
});

describe("one status line and one next action for a setup that needs something", () => {
  const view = (key = "needs_you") => ({ status: "done", repos: [{ repo: "web", readiness: { key, words: "Needs you", detail: "Rovara has not finished this repository." }, asks: [], notes: [] }] }) as never;
  it("leads with what to add and the one step after it, for a person who may and for one who may not", () => {
    expect(resultHeadline(view(), 0, 1, { secrets: ["STRIPE_TEST_KEY"], service: false })).toBe("Add the secret STRIPE_TEST_KEY, then Get ready again.");
    expect(secretHeadline(["A_KEY", "B_KEY"], true)).toBe("Add the secrets A_KEY and B_KEY, then Get ready again.");
    expect(secretHeadline(["A_KEY"], false)).toBe("A project administrator needs to add the secret A_KEY, then run Get ready again.");
    expect(resultHeadline(view(), 0, 1, { secrets: [], service: true })).toBe("This project needs a database service. Rovara can't start services yet.");
  });
  it("draws one button for the first secret (and only that), a quiet sentence for a service, and nothing for no need", () => {
    const secret = renderUi(h(MantineAppearance, { children: h(SetupNeeds, { needs: { secrets: ["A_KEY", "B_KEY"], service: false }, canEdit: true, onAddSecret: () => undefined }) }));
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByTestId("setup-needs-add-A_KEY").textContent).toBe("Add A_KEY");
    expect(screen.queryByText(/This project needs a secret named/)).toBeNull();
    secret.unmount();
    const reader = renderUi(h(MantineAppearance, { children: h(SetupNeeds, { needs: { secrets: ["A_KEY"], service: false }, canEdit: false, onAddSecret: () => undefined }) }));
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByText(W.bannerReader)).toBeTruthy();
    reader.unmount();
    const service = renderUi(h(MantineAppearance, { children: h(SetupNeeds, { needs: { secrets: [], service: true }, canEdit: true, onAddSecret: () => undefined }) }));
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getByTestId("setup-needs-service").textContent).not.toContain("This project needs a database service");
    service.unmount();
    expect(needsAttention({ secrets: [], service: false })).toBe(false);
    expect(renderUi(h(SetupNeeds, { needs: { secrets: [], service: false }, canEdit: true, onAddSecret: () => undefined })).container.textContent).toBe("");
  });
  it("shows Add install script only where it is the next step", () => {
    const repos = [{ repo: "web", state: "not_set_up", words: "x" }] as never;
    const draw = (addIsNext: (repo: string) => boolean) => { const ui = renderUi(h(MantineAppearance, { children: h(RepoTable, { repos, canEdit: true, disabled: false, onOpen: () => undefined, addIsNext }) })); const text = screen.getByTestId("environment-detail-web").textContent, button = screen.queryByTestId("environment-open-web"); ui.unmount(); return { text, button }; };
    const next = draw(() => true), notNext = draw(() => false);
    expect(next.button).not.toBeNull();expect(next.text).toBe("No saved setup yet. Use Add install script to save one.");
    expect(notNext.button).toBeNull();expect(notNext.text).toBe("No saved setup yet.");
  });
});
