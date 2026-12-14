import { LearningViewAnswerSchema } from "@agentx/contracts/web";
import type { ApiRequest, ApiResponse } from "../../../packages/ui/src/host.js";
import { agentProfile } from "./agent-fixture.js";
import { meFixture, FIXTURE_DEVELOPER } from "./fixtures.js";
import { fakeHost } from "./fake-host.js";
import { projectFixture } from "./project-fixture.js";
import { LAYER, diffBody, draftBody, howWeWorkView } from "./how-we-work-view.js";
export { LAYER, diffBody, draftBody, howWeWorkView };
export type Handler = (request: ApiRequest, url: URL) => Promise<ApiResponse | undefined> | ApiResponse | undefined;
/** A cell that answers every route the tab uses; `handle` can answer first (return undefined to fall through). */
export function howWeWorkHost(options: { view?: unknown; canEdit?: boolean; overlay?: Record<string, unknown>; handle?: Handler } = {}) {
 const state = { view: options.view ?? howWeWorkView(), overlay: options.overlay ?? { instructions: "Keep changes small.", steps: { build: { instructions: "Run the linter." } } }, revision: 3 };
 const fake = fakeHost(async request => {
  const url = new URL(request.path, "https://cell.example"), custom = await options.handle?.(request, url);
  if (custom !== undefined) return custom;
  if (url.pathname === "/v1/app/me") return { status: 200, body: meFixture({ developer: { id: FIXTURE_DEVELOPER, name: "Priya", orgRole: "owner" } }) };
  if (url.pathname === "/v1/app/changes") return { status: 200, body: { notices: [], next: "settled" } };
  if (url.pathname.startsWith("/v1/app/projects/payments/overview")) return { status: 200, body: projectFixture({ you: { role: options.canEdit === false ? "viewer" : "maintainer", canStartWork: options.canEdit !== false, canEditSettings: options.canEdit !== false, canViewSpend: false } }) };
  if (url.pathname === "/v1/app/projects/payments/how-we-work") return { status: 200, body: state.view };
  // The rebuilt Rules view (G4) also reads the project's playbook for its Design review row.
  if (url.pathname === "/v1/app/projects/payments/playbook") return { status: 200, body: { playbook: { revision: 1, defaultProcess: { kind: "builtin" } }, designReviewAllowed: false } };
  // The Suggested rules section reads this on the same tab: a project with nothing to decide.
  if (url.pathname === "/v1/app/projects/payments/learning") return { status: 200, body: LearningViewAnswerSchema.parse({ settings: { prComments: "off", locked: false }, suggestions: [], dismissed: [], rules: [], skippedUnlinked: 0, canDecide: options.canEdit !== false }) };
  // The page is one page now: the Learned section reads the project's lessons on the same tab. A project with nothing learned yet.
  if (url.pathname === "/v1/app/projects/payments/lessons/weekly") return { status: 200, body: { project: "payments", weekly: { needLook: [], picks: [] } } };
  if (url.pathname === "/v1/app/projects/payments/lessons/repeats") return { status: 200, body: { project: "payments", month: "2026-11", repeated: 0, corrections: 0, enoughData: false, split: {}, truncated: false } };
  if (url.pathname === "/v1/app/projects/payments/lessons/mode") return { status: 200, body: { project: "payments", mode: "suggest", effective: "suggest", lockedByCompany: false, canChange: true } };
  if (url.pathname === "/v1/app/projects/payments/lessons/retire-requests") return { status: 200, body: { project: "payments", requests: [], more: false } };
  if (url.pathname === "/v1/app/projects/payments/lessons/graduation") return { status: 200, body: { project: "payments", canDecide: options.canEdit !== false, drafts: [], rules: [] } };
  if (url.pathname === "/v1/app/projects/payments/lessons") return { status: 200, body: { project: "payments", list: url.searchParams.get("list") ?? "approved", canDecide: options.canEdit !== false, lessons: [] } };
  if (url.pathname === "/v1/app/projects/payments/playbook/process") return { status: 200, body: { agentId: LAYER, draftRevision: state.revision, currentVersion: 2 } };
  if (url.pathname === `/v1/app/agents/${LAYER}/draft` && request.method === "GET") return { status: 200, body: draftBody(state.overlay, state.revision) };
  if (url.pathname === `/v1/app/agents/${LAYER}/draft` && request.method === "PUT") { const body = request.body as { overlay: Record<string, unknown> };state.overlay = body.overlay;state.revision += 1;return { status: 200, body: draftBody(state.overlay, state.revision) }; }
  if (url.pathname === `/v1/app/agents/${LAYER}/diff`) return { status: 200, body: diffBody(url.searchParams.get("from") === "base" ? "base" : Number(url.searchParams.get("from")), ["Changes the build instructions"], [], url.searchParams.get("to") === "draft" ? "draft" : Number(url.searchParams.get("to"))) };
  if (url.pathname === `/v1/app/agents/${LAYER}/versions`) return { status: 200, body: { versions: [{ version: 2, current: true, publishedAt: "2026-10-26T12:00:00.000Z", publishedBy: "a".repeat(64), note: "Added build rules" }, { version: 1, publishedAt: "2026-10-25T12:00:00.000Z", note: "First rules", safety: "less_safe", lessSafe: ["Changes the instructions of the review step \"Review\""] }] } };
  // The member names read (useAgentMembers) now resolves the caller's identity first, so the cell must answer /me.
  if (url.pathname === "/v1/app/org/members") return { status: 200, body: { members: [{ developerId: "a".repeat(64), name: "Priya", role: "admin" }] } };
  return { status: 404, body: { error: { code: "NOT_FOUND", message: "Not found." } } };
 });
 return { ...fake, state, // 2026-11-04 (0.5.5 integration): the project page's start box asks POST .../start-preview when it opens (admin-v11-finish); that is a read in effect and the cell answers it 404 here, so it is not a write these tests count.
 sent: () => fake.request.mock.calls.map(([request]) => request).filter(request => request.method !== "GET" && !request.path.endsWith("/start-preview")), calls: () => fake.request.mock.calls.map(([request]) => request.method + " " + request.path.split("?")[0]) };
}
export const publishedAgent = () => agentProfile().agent;
