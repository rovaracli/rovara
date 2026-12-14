// Shared by mounted jsdom proof and the controller's real-route capture fixture.
import { AppNavReaderSchema, DecisionCardsViewReaderSchema, InboxPageReaderSchema, ProjectNoticesReaderSchema, ProjectSetupChecklistSchema } from "@agentx/contracts/web";
import { readDecisions } from "../../../packages/ui/src/api/decisions.js";
import { InboxReader } from "../../../packages/ui/src/api/learned.js";
import { readComments, readEvents, readPlan, readProofIndex, readTaskList } from "../../../packages/ui/src/api/work.js";
import type { ApiResponse } from "../../../packages/ui/src/host.js";
import { navFixture } from "./fixtures.js";
import { EVENTS, PLAN, PROOF, TASKS, decisionsView, task } from "./work-fixture.js";

const ok = (body: unknown): ApiResponse => ({ status: 200, body });
const denied = { status: 403, body: { error: { code: "FORBIDDEN", message: "You no longer have access to this." } } };
const missing = { status: 501, body: { error: { code: "NOT_ON_CODE_YET", message: "/v1/app/sessions isn't connected to Rovara Code yet." } } };
const empty = { "/v1/app/sessions": ok({ tasks: [] }), "/v1/app/decisions": ok(decisionsView([])) };
export const setupScene = ProjectSetupChecklistSchema.parse({
 project: "web", viewer: { companyRole: "member", projectAdmin: false, canSkip: false },
 progress: { done: 2, total: 8, percent: 25, nextRequired: "setupRun" },
 repos: { state: "done", count: 1, items: [{ name: "web", fullName: "acme/web", defaultBranch: "main" }] },
 setupRun: { state: "needs_you", status: "ready", approval: "none" }, evalConfirm: { state: "needs_you", report: "none", blockedBy: "setupRun" },
 aiAndSpend: { state: "done", source: "default", companyModelSaved: false, modelBudgetUsd: null }, slackChannel: { state: "optional", channels: [] }, linear: { state: "optional", team: null }, invites: { state: "optional" }, firstTask: { state: "needs_you", hasTask: false, canStart: false },
});
const lesson = { id: "les_pend0001", version: 1, title: "Retry only idempotent calls", type: "convention", status: "pending", canApprove: true, canReject: true, counters: { loaded: 0, helpful: 0, harmful: 0 }, createdAt: 1794744000000, updatedAt: 1794744000000, expiresAt: 1797336000000 };
const lessons = ok({ state: "on", batches: [{ project: "web", lessons: [lesson] }], unavailable: [] });
export interface UnitScene { id: string; route: string; board: string; selector: string; text: string; replies?: Record<string, ApiResponse>; later?: Record<string, ApiResponse>; invalidate?: readonly string[]; forbidden?: string[]; pending?: string[] }
export const unitScenes: readonly UnitScene[] = [
 { id: "work-all", route: "/app/live", board: "2c", selector: "[data-testid=work]", text: "Search work" },
 { id: "work-needs-someone", route: "/app/live?filter=needs-someone", board: "2c", selector: "[aria-label='Work list']", text: "Document the router fallbacks" },
 { id: "work-finished", route: "/app/live?filter=finished", board: "2c", selector: "[aria-label='Work list']", text: "Add request IDs to eval logs" },
 { id: "work-search-empty", route: "/app/live?q=absent", board: "2c", selector: "[aria-label='Work list']", text: "No tasks match this filter" },
 { id: "work-unknown-selection", route: "/app/live?task=missing", board: "2c/States", selector: "[data-testid=work-selection-unavailable]", text: "can't tell yet which task", forbidden: ["Open the full page"] },
 { id: "work-empty", route: "/app/live", board: "2c", selector: "[data-testid=work-empty]", text: "Start a task from a project", replies: empty },
 { id: "work-task-refused", route: "/app/live", board: "F835", selector: "[data-testid=load-error]", text: "You no longer have access to this", replies: { "/v1/app/sessions": denied } },
 { id: "work-unavailable", route: "/app/live", board: "F836", selector: "[data-testid=load-error]", text: "The Work page is not available on this installation", replies: { "/v1/app/sessions": missing } },
 { id: "work-shared-refused", route: "/app/live", board: "F837", selector: "[data-testid=involved-unavailable]", text: "list is incomplete", replies: { "/v1/app/involved": denied } },
 { id: "work-lessons-refused", route: "/app/live", board: "F838", selector: "[data-testid=lessons-unavailable]", text: "This does not mean there are none", replies: { "/v1/app/lessons/inbox": denied } },
 { id: "work-loading", route: "/app/live", board: "States", selector: "[role=progressbar]", text: "Loading your work", pending: ["/v1/app/sessions"] },
 { id: "work-shared-populated", route: "/app/live", board: "2c", selector: "[aria-label='Work list']", text: "Shared task", replies: { "/v1/app/involved": ok({ tasks: [task("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "Shared task")] }) } },
 { id: "work-lessons-batch", route: "/app/live?task=lessons%3Aweb", board: "2c/legacy lesson detail", selector: "[data-testid=lesson-batch]", text: "Retry only idempotent calls", replies: { "/v1/app/lessons/inbox": lessons } },
 { id: "work-lessons-off", route: "/app/live", board: "2c", selector: "[aria-label='Work list']", text: "Add a retry to the billing webhook", replies: { "/v1/app/lessons/inbox": ok({ state: "off", batches: [], unavailable: [] }) }, forbidden: ["Lessons needing your review could not be loaded"] },
 { id: "work-lessons-partial", route: "/app/live", board: "2c/F838", selector: "[data-testid=lessons-unavailable]", text: "couldn't be loaded for api", replies: { "/v1/app/lessons/inbox": ok({ state: "on", batches: [], unavailable: ["api"] }) } },
 { id: "work-decisions-refused", route: "/app/live", board: "F834", selector: "[data-testid=decisions-unavailable]", text: "not a confirmed empty queue", replies: { "/v1/app/decisions": denied } },

];
export function sceneReplies(scene: UnitScene): Record<string, ApiResponse> {
 return {
  "/v1/app/nav": ok(navFixture({ projects: [{ name: "web", agents: [] }] })),
  "/v1/app/sessions": ok({ tasks: TASKS }), "/v1/app/involved": ok({ tasks: [] }), "/v1/app/decisions": ok(decisionsView()),
  "/v1/app/inbox": ok({ items: [], unread: 0 }), "/v1/app/inbox/project-notices": ok({ items: [] }),
  "/v1/app/lessons/inbox": ok({ state: "on", batches: [], unavailable: [] }),
  "/v1/app/projects/web/setup-status": ok(setupScene),
  ...Object.fromEntries(TASKS.flatMap(t => [[`/v1/app/tasks/${t.taskId}/documents/plan`, ok(PLAN)], [`/v1/app/tasks/${t.taskId}/evidence`, ok(PROOF)], [`/v1/app/tasks/${t.taskId}/events`, ok(EVENTS)], [`/v1/app/tasks/${t.taskId}/comments`, ok({ comments: [] })]])),
  ...scene.replies,
 };
}
/** All successful capture payloads pass the same readers that the mounted application consumes. */
export function validateSceneReplies(replies: Record<string, ApiResponse>) {
 for (const [path, response] of Object.entries(replies)) {
  if (response.status !== 200) continue;
  const body = response.body;
  if (path === "/v1/app/nav") AppNavReaderSchema.parse(body);
  else if (path === "/v1/app/sessions" || path === "/v1/app/involved") readTaskList(body);
  else if (path === "/v1/app/decisions") readDecisions(DecisionCardsViewReaderSchema.parse(body));
  else if (path === "/v1/app/inbox") InboxPageReaderSchema.parse(body);
  else if (path === "/v1/app/inbox/project-notices") ProjectNoticesReaderSchema.parse(body);
  else if (path === "/v1/app/lessons/inbox") InboxReader.parse(body);
  else if (path.endsWith("/setup-status")) ProjectSetupChecklistSchema.parse(body);
  else if (path.endsWith("/documents/plan")) readPlan(body);
  else if (path.endsWith("/evidence")) readProofIndex(body);
  else if (path.endsWith("/events")) readEvents(body);
  else if (path.endsWith("/comments")) readComments(body);
  else throw new Error("No capture reader for " + path);
 }
}
