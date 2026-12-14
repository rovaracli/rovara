// @vitest-environment jsdom
// GET READY LOCAL AWS (12-13): the Setup (Environment) tab draws Code's `localAws` line: whether Rovara local AWS is available, the engine, the project's AWS services it serves and Code's one sentence. A Code that serves none (an
// older one, a failed read) leaves the tab exactly as it was.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ApiResponse } from "../../packages/ui/src/host.js";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { ProjectScreen } from "../../packages/ui/src/screens/project/ProjectScreen.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { meFixture } from "./support/fixtures.js";
import { projectFixture } from "./support/project-fixture.js";
import { expectNoAxeViolations } from "./support/axe.js";

afterEach(cleanup);
const BASE = "/v1/app/projects/payments";
const err = (status: number, code: string, message: string): ApiResponse => ({ status, body: { error: { code, message } } });
const view = { repos: [{ repo: "api", state: "not_set_up", words: "No setup is saved for this repository yet. Run Get ready to save one." }] };
const WORDS_AVAILABLE = "Rovara local AWS (AWS Emulator 1.0.1222) is available: Get ready and a task's checks run a test against a local copy of AWS, with no AWS account. For this project: S3, DynamoDB, SQS.";

function mount(localAws: () => ApiResponse) {
  const reads: string[] = [];
  const f = fakeHost(async request => {
    const path = request.path.split("?")[0]!;
    if (path === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
    if (path === `${BASE}/overview`) return { status: 200, body: projectFixture({}) };
    if (path === "/v1/app/me") return { status: 200, body: meFixture() };
    if (path === `${BASE}/environment` && request.method === "GET") return { status: 200, body: view };
    if (path === `${BASE}/environment/local-aws`) { reads.push(path); return localAws(); }
    if (path === `${BASE}/environment/session`) return err(404, "NOT_FOUND", "route not found");
    return err(404, "NOT_FOUND", "Not found.");
  });
  const query = createQueryClient();
  const element = h(MemoryRouter, { initialEntries: ["/app/projects/payments?tab=environment"], children: h(Announcer, { children: h(Routes, { children: h(Route, { path: "/app/projects/:name", element: h(ProjectScreen, {}) }) }) }) });
  const ui = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: element }) }), { theme: "light" });
  return { ...f, ...ui, reads, query, close() { ui.unmount(); query.clear(); } };
}

describe("Setup tab: local AWS", () => {
  it("draws the state, the engine, the project's services and Code's one sentence when local AWS is available", async () => {
    const f = mount(() => ({ status: 200, body: { localAws: { state: "available", engine: "1.0.1222", services: ["S3", "DynamoDB", "SQS"], notServed: [], words: WORDS_AVAILABLE } } }));
    const line = within(await screen.findByTestId("local-aws"));
    expect(line.getByTestId("local-aws-state").textContent).toBe("Available");
    expect(line.getByTestId("local-aws-engine").textContent).toBe("AWS Emulator 1.0.1222");
    expect(line.getByTestId("local-aws-services").textContent).toBe("For this project: S3, DynamoDB, SQS");
    expect(line.getByTestId("local-aws-words").textContent).toBe(WORDS_AVAILABLE);
    expect(screen.getByTestId("local-aws").getAttribute("data-state")).toBe("available");
    await expectNoAxeViolations(document.body);
    f.close();
  });

  it("says not available with Code's reason, and names no engine or services", async () => {
    const reason = "Rovara local AWS is not available: test services are switched off on this install.";
    const f = mount(() => ({ status: 200, body: { localAws: { state: "not_available", services: [], notServed: ["S3"], words: reason } } }));
    const line = within(await screen.findByTestId("local-aws"));
    expect(line.getByTestId("local-aws-state").textContent).toBe("Not available");
    expect(line.getByTestId("local-aws-words").textContent).toBe(reason);
    expect(line.queryByTestId("local-aws-engine")).toBeNull();
    expect(line.queryByTestId("local-aws-services")).toBeNull();
    f.close();
  });

  it("draws nothing when Code serves none: an older Code (404), a Code that answers no localAws, or a failed read; the rest of the tab is as it was", async () => {
    for (const answer of [(): ApiResponse => err(404, "NOT_FOUND", "route not found"), (): ApiResponse => ({ status: 200, body: {} }), (): ApiResponse => err(502, "CODE_UNREADABLE", "The environment could not be read.")]) {
      const f = mount(answer);
      expect(await screen.findByTestId("environment-headline")).toBeTruthy();
      await screen.findByTestId("environment-repo-api");
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(f.reads.length).toBeGreaterThan(0);
      expect(screen.queryByTestId("local-aws")).toBeNull();
      f.close();
      cleanup();
    }
  });

  // Beta 12-14: a Go project (fx-go-small) showed "Local AWS AVAILABLE ... This project's files show no AWS services it serves." A project whose files show no AWS service has nothing to say about local AWS.
  it("draws nothing for a project whose files show no AWS service, available or not", async () => {
    const none = "Rovara local AWS (AWS Emulator 1.0.1222) is available: Get ready and a task's checks run a test against a local copy of AWS, with no AWS account. This project's files show no AWS services it serves.";
    for (const localAws of [{ state: "available", engine: "1.0.1222", services: [], notServed: [], words: none }, { state: "not_available", services: [], notServed: [], words: "Rovara local AWS is not available: test services are switched off on this install." }]) {
      const f = mount(() => ({ status: 200, body: { localAws } }));
      await screen.findByTestId("environment-repo-api");
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(f.reads.length).toBeGreaterThan(0);
      expect(screen.queryByTestId("local-aws")).toBeNull();
      f.close();
      cleanup();
    }
  });

  it("still draws the block when the project uses AWS services the emulator does not serve", async () => {
    const f = mount(() => ({ status: 200, body: { localAws: { state: "available", engine: "1.0.1222", services: [], notServed: ["Bedrock"], words: "Rovara local AWS is available. Not served: Bedrock." } } }));
    expect(await screen.findByTestId("local-aws")).toBeTruthy();
    f.close();
  });
});
