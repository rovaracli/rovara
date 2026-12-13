// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
afterEach(() => { vi.unstubAllEnvs(); });

import { screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { ProjectScopeContext } from "../../packages/ui/src/screens/admin/admin-context.js";
import { ReadSection } from "../../packages/ui/src/screens/admin/models/read.js";
import { ReadState } from "../../packages/ui/src/screens/admin/projects/read.js";
import { mount as mountCompanyAdmin } from "./read-only/company-admin-read/mount.js";
import { reply as companyAdminReply } from "./read-only/company-admin-read/fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { inViewerZones, VIEWER_INSTANT } from "./support/viewer-zones.js";
import type { ReactElement } from "react";
import type { ApiRequest, ApiResponse } from "../../packages/ui/src/host.js";

const scope = { orgId: "org_aaaaaaaaaaaaaaaaaaaa", company: "Acme", developerId: "a".repeat(64), role: "owner", checking: false } as const;
function mountScreen(element: ReactElement, respond: (request: ApiRequest) => ApiResponse) {
 const f = fakeHost(async request => respond(request)), query = createQueryClient();
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MemoryRouter, { children: h(ProjectScopeContext.Provider, { value: scope, children: element }) }) }) }));
 return { ...view, query, close() { view.unmount();query.clear(); } };
}
// Use a real query result with retained data, rather than fabricating UseQueryResult fields.
function ReadTimes({ project = false, stale = false }: { project?: boolean; stale?: boolean }) {
 const read = useQuery({ queryKey: ["viewer-local-read"], queryFn: () => Promise.reject(new Error("offline")), enabled: stale, retry: false });
 return project ? h(ReadState, { read, label: "projects", children: () => "Kept project" }) : h(ReadSection, { read, label: "models", children: () => "Kept model" });
}
for (const project of [false, true]) it(`renders ${project ? "project" : "model"} stale-read times in both viewer zones`, async () => {
 await inViewerZones(async expected => {
  const f = mountScreen(h(ReadTimes, { project, stale: true }), () => ({ status: 404, body: {} }));
  f.query.setQueryData(["viewer-local-read"], { value: "kept" }, { updatedAt: Date.parse(VIEWER_INSTANT) });
  try { expect(await screen.findByText(`Updated ${expected.timestamp} · Reconnecting`)).toBeTruthy(); } finally { f.close(); }
 });
});
it("renders the model snapshot's successful read time in both viewer zones", async () => {
 await inViewerZones(async expected => {
  const f = mountScreen(h(ReadTimes), () => ({ status: 404, body: {} }));
  f.query.setQueryData(["viewer-local-read"], { value: "kept" }, { updatedAt: Date.parse(VIEWER_INSTANT) });
  try { expect(await screen.findByText(`Read at ${expected.timestamp}. This is a stored snapshot.`)).toBeTruthy(); } finally { f.close(); }
 });
});
// G1 replaced the retired AuditScreen with CompanyAuditReadScreen (real router mount). Its row time is the viewer's own day and 24-hour clock ("21 Nov 17:30"), literal here, never the production formatter.
// Only Date is faked (a fixed "now" on another day), so "Today" never replaces the day; timers stay real.
it("renders audit record instants locally while retaining explicitly UTC range inputs", async () => {
 const stamps: Record<string, string> = { "America/Los_Angeles": "21 Nov 17:30", "Pacific/Auckland": "22 Nov 14:30" };
 vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T12:00:00.000Z") });
 try {
  await inViewerZones(async expected => {
   const f = await mountCompanyAdmin("/app/admin/audit", request => request.path.split("?")[0] === "/v1/app/company/audit" ? { status: 200, body: { records: [{ id: "one", source: "cloud", at: VIEWER_INSTANT, actor: { developerId: scope.developerId, name: "Priya" }, action: "company.rules.changed", subject: "Rules", outcome: "recorded" }], engine: { state: "connected" } } } : companyAdminReply(request));
   try { expect(await screen.findByText(stamps[expected.zone]!)).toBeTruthy();expect(screen.getByLabelText("From (UTC)")).toBeTruthy();expect(screen.getByLabelText("Through (UTC)")).toBeTruthy(); } finally { f.close(); }
  });
 } finally { vi.useRealTimers(); }
});
import { KnownFailingMarks } from "../../packages/ui/src/screens/project/KnownFailingMarks.js";
import { dateWords } from "../../packages/ui/src/screens/project/lessons/lessons-text.js";
it("renders known-failing mark dates locally in both viewer zones", async () => {
 await inViewerZones(async expected => {
  const f = mountScreen(h(KnownFailingMarks, { project: "web" }), () => ({ status: 200, body: { max: 500, marks: [{ name: "unit", checkId: "check", markedBy: "b".repeat(64), markedByName: "Maya", markedByYou: false, markedAt: VIEWER_INSTANT, epoch: 1 }] } }));
  try { expect(await screen.findByText(`Check check · Marked by Maya on ${expected.date}`)).toBeTruthy(); } finally { f.close(); }
 });
});
it("formats lesson dates locally rather than slicing the UTC date", async () => {
 await inViewerZones(async expected => { expect(dateWords(Date.parse(VIEWER_INSTANT))).toBe(expected.date); });
});

import { BedrockConnection } from "../../packages/ui/src/screens/admin/ai-spending/BedrockConnection.js";
it("renders the Bedrock check and recovery deadline locally in both viewer zones", async () => {
 await inViewerZones(async expected => {
  const at = Date.parse(VIEWER_INSTANT);
  const identity = { developer: { id: scope.developerId, name: "Priya", orgRole: "owner" }, org: { orgId: scope.orgId, name: "Acme", plan: "team" }, identities: [] };
  const f = mountScreen(h(BedrockConnection), request => ({ status: 200, body: request.path === "/v1/app/me" ? identity : {
   revision: 1, canChange: true, usage: "AWS bills your account.", removedUntil: at,
   connection: { connected: true, connectedAt: at, updatedAt: at, checkedAt: at, roleArn: "arn:aws:iam::123456789012:role/fixture", region: "us-west-2", allowGlobal: false, models: [], productModels: [] },
  } }));
  try {
   expect(await screen.findByText(`Region: us-west-2. Connected: Yes. Checked: ${expected.timestamp}`)).toBeTruthy();
   expect(await screen.findByText(`Recovery available until ${expected.timestamp}.`)).toBeTruthy();
  } finally { f.close(); }
 });
});
