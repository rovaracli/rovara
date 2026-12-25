// Opt-in measurement, independent of permissions, funding, audit and work admission.
// Raw identifiers never leave this request. No arbitrary payload or free-form tag can enter a row.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHmac, randomBytes } from "node:crypto";
import { GetCommand, PutCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import type { CloudRequest, CloudResponse } from "./handler.js";
import type { CodeAccess, PendingSignIn } from "./code-client.js";
import type { RouteAnswer } from "./routes.js";

const lifetime = 30 * 24 * 3600;
const signals = ["landing_viewed", "signup_started", "github_connect_started", "repo_selected", "support_opened"] as const;
type Name = typeof signals[number] | "auth_completed" | "workspace_created" | "github_connected" | "github_connect_result" | "trial_decided" | "repo_listed" |
  "project_created" | "setup_changed" | "ai_ready" | "task_submitted" | "task_accepted" | "task_running" | "decision_requested" |
  "decision_answered" | "check_recorded" | "evidence_viewed" | "activation_confirmed" | "first_pass" | "task_repeated" |
  "pr_opened" | "merged" | "step_blocked" | "step_recovered";
const outcomes = ["granted", "held", "used", "pending", "capacity", "mismatch", "unknown", "byok", "active", "choose", "requested", "denied",
  "unavailable", "public", "invite", "accepted", "code", "empty", "partial", "listed", "ready", "queued", "running", "needs_action", "degraded", "failed",
  "quick", "full", "plan", "question", "merge", "approve", "reject", "changes", "answer", "pass", "fail", "throttled", "refused",
  "github", "slack", "oidc", "setup", "create", "project", "task", "repository"] as const;
type Outcome = typeof outcomes[number];
type Cohort = "visitor" | "self_serve" | "returning" | "invited" | "internal" | "pilot" | "synthetic";
type Stage = "create" | "project" | "repository" | "task";
interface Fields { stage?: Stage; company?: string; project?: string; task?: string; candidate?: string; check?: string; outcome?: Outcome; change?: string }
export interface FunnelEvent {
  stage?: Stage; id: string; event: Name; at: string; expiresAt: number; journey: string; cohort: Cohort;
  source: "direct" | "producthunt"; surface: "home" | "pricing" | "quickstart" | "app";
  person?: string; company?: string; project?: string; task?: string; candidate?: string; check?: string; outcome?: Outcome;
}
export interface FunnelStore {
  once(event: FunnelEvent): Promise<void>;
  get(id: string): Promise<FunnelEvent | undefined>;
}
export class LocalFunnelStore implements FunnelStore {
  readonly events = new Map<string, FunnelEvent>();
  async once(event: FunnelEvent) {
    if ((this.events.get(event.id)?.expiresAt ?? 0) <= Date.parse(event.at) / 1000) this.events.set(event.id, event);
  }
  async get(id: string) { return this.events.get(id); }
}
export class DynamoFunnelStore implements FunnelStore {
  constructor(private readonly db: DynamoDBDocumentClient, private readonly table: string) {}
  async once(event: FunnelEvent) {
    try {
      await this.db.send(new PutCommand({ TableName: this.table,
        Item: { pk: "FUNNEL#" + event.id, sk: "EVENT", gsi1pk: "FUNNEL#" + event.at.slice(0, 10), gsi1sk: event.at + "#" + event.id, ...event },
        ConditionExpression: "attribute_not_exists(pk) OR expiresAt <= :now", ExpressionAttributeValues: { ":now": Math.floor(Date.parse(event.at) / 1000) },
      }), { abortSignal: AbortSignal.timeout(450) });
    } catch (error) { if (!(error instanceof Error && error.name === "ConditionalCheckFailedException")) throw error; }
  }
  async get(id: string) {
    const result = await this.db.send(new GetCommand({ TableName: this.table, Key: { pk: "FUNNEL#" + id, sk: "EVENT" }, ConsistentRead: true }), { abortSignal: AbortSignal.timeout(450) });
    return result.Item as FunnelEvent | undefined;
  }
}
/** A malformed or duplicate roster admits nobody. Membership is a measurement label only. */
export function pilotRoster(value: string | undefined): ReadonlySet<string> {
  if (!value || value.length > 900) return new Set();
  const members = value.split(",");
  return members.length <= 10 && members.every(member => /^org_[0-9a-z]{20}:[a-f0-9]{64}$/u.test(member)) && new Set(members).size === members.length
    ? new Set(members) : new Set();
}
export interface FunnelOptions { secret: string; store: FunnelStore; cohort?: "synthetic" | "internal"; pilots?: ReadonlySet<string> }
interface Scope {
  options: FunnelOptions; now: number; journey: string; source: FunnelEvent["source"]; surface: FunnelEvent["surface"];
  pilotCompany?: string; recovered?: Stage; cohort: Cohort; person?: string; company?: string; rows: Map<string, FunnelEvent>;
}
const scope = new AsyncLocalStorage<Scope>();
const digest = (options: FunnelOptions, ...args: unknown[]) => createHmac("sha256", options.secret).update("rovara.funnel.v1\0" + JSON.stringify(args)).digest("base64url");
export function bindJourney(pending: PendingSignIn): PendingSignIn {
  const here = scope.getStore();
  return here === undefined ? pending : { ...pending, funnelJourney: here.journey };
}
export function identifyFunnel(access: CodeAccess, pending?: PendingSignIn) {
  const here = scope.getStore();
  if (here === undefined || (pending && pending.funnelJourney !== here.journey)) return;
  here.person = digest(here.options, "person", access.developerId);
  if (access.companyId !== undefined) here.company = digest(here.options, "company", access.companyId);
  const pilot = access.companyId && here.options.pilots?.has(access.companyId + ":" + access.developerId);
  if (pilot && access.companyId) here.pilotCompany = access.companyId;
  here.cohort = here.options.cohort ?? (access.administrator ? "internal" : pilot ? "pilot" : pending?.invite || access.joinedByInvite ? "invited" :
    pending && access.companyId ? "returning" : (access.companyId?.startsWith("org_plg1") || (!access.companyId && access.signInMethod === "github")) ? "self_serve" : "returning");
  if (pending) recordFunnel("auth_completed", { outcome: access.signInMethod ?? "unknown" });
}
const unique = new Set<Name>(["activation_confirmed", "first_pass", "task_repeated"]);
function key(here: Scope, name: Name, fields: Fields) {
  const who = here.person ?? here.journey;
  if (unique.has(name)) return digest(here.options, name, who, here.cohort === "pilot" ? here.company : "individual");
  if (name === "auth_completed") return digest(here.options, name, who, here.cohort, fields.outcome);
  if (name === "signup_started") return digest(here.options, name, here.journey);
  if (name === "step_blocked" || name === "step_recovered") return digest(here.options, name, who, fields.stage);
  if (name === "task_accepted") return digest(here.options, name, who, fields.task);
  return digest(here.options, name, who, fields.company ?? here.company, fields.project, fields.task, fields.candidate, fields.check, fields.outcome, fields.change);
}
export function recordFunnel(event: Name, fields: Fields = {}): void {
  const here = scope.getStore();
  if (!here || here.rows.size >= 128) return;
  const { journey, cohort, source, surface, person, now } = here;
  const id = key(here, event, fields);
  const row: FunnelEvent = { id, event, journey, cohort, source, surface, at: new Date(now).toISOString(), expiresAt: Math.floor(now / 1000) + lifetime };
  if (fields.stage) row.stage = fields.stage;
  if (person) row.person = person;
  if (here.company) row.company = here.company;
  for (const field of ["company", "project", "task", "candidate", "check"] as const) {
    const value = fields[field];
    if (typeof value === "string" && value) row[field] = digest(here.options, field, value);
  }
  if (fields.outcome && outcomes.includes(fields.outcome)) row.outcome = fields.outcome;
  here.rows.set(id, row);
}

const object = (x: unknown): Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x) ? x as Record<string, unknown> : {};
const surfaceOf = (value: unknown) => value === "home" || value === "pricing" || value === "quickstart" ? value : "app";
const reply = (status: number): CloudResponse => ({ status, headers: { "cache-control": "no-store" }, body: "" });
export async function withFunnel(options: FunnelOptions | undefined, request: CloudRequest, origin: string, secure: boolean, now: number,
  run: () => Promise<CloudResponse | undefined>): Promise<CloudResponse | undefined> {
  const signal = request.path === "/v1/funnel", blocked = request.headers["sec-gpc"] === "1" || request.headers.dnt === "1";
  // Measurement off: the address is not claimed at all, so it answers as any unknown address of the app does (GET 404, HEAD and POST 405), exactly as before the measurement existed.
  if (!options?.secret) return run();
  const cookie = (secure ? "__Host-" : "") + "rovara_journey";
  const raw = request.headers.cookie?.split(/;\s*/u).find(value => value.startsWith(cookie + "="))?.slice(cookie.length + 1);
  const [nonce, expires, mac] = (raw ?? "").split(".");
  const consent = !blocked && nonce?.length === 32 && Number(expires) > now && mac === digest(options, "cookie", nonce, expires);
  let input: Record<string, unknown> = {};
  if (signal) {
    if (request.method !== "POST" || request.headers.origin !== origin || request.headers["content-type"] !== "application/json" ||
      request.query.size || !request.body || request.body.length > 180) return reply(403);
    try { input = object(JSON.parse(request.body)); } catch { return reply(400); }
    if (Object.keys(input).some(k => !["event", "source", "surface"].includes(k))) return reply(400);
    if (input.event === "allow" || input.event === "deny") {
      const allow = input.event === "allow" && !blocked, id = randomBytes(24).toString("base64url"), end = String(now + lifetime * 1000);
      const suffix = `; Path=/; SameSite=Lax; Max-Age=${allow ? lifetime : 0}${secure ? "; Secure" : ""}`;
      const value = allow ? `${id}.${end}.${digest(options, "cookie", id, end)}` : "";
      return { ...reply(204), cookies: [`${cookie}=${value}; HttpOnly${suffix}`, `rovara_metrics=${allow ? "on" : ""}${suffix}`] };
    }
    if (!signals.some(s => s === input.event)) return reply(400);
  }
  if (!consent) return signal ? reply(204) : run();
  const here: Scope = { options, now, journey: digest(options, "journey", nonce), source: input.source === "producthunt" ? "producthunt" : "direct",
    surface: surfaceOf(input.surface), cohort: options.cohort ?? "visitor", rows: new Map() };
  return scope.run(here, async () => {
    const response = signal ? reply(204) : await run();
    if (signal) recordFunnel(input.event as typeof signals[number], { change: here.surface });
    if (here.recovered) {
      const stage = here.recovered;
      const prior = await options.store.get(key(here, "step_blocked", { stage })).catch(() => undefined);
      if (prior && prior.expiresAt * 1000 > now && Date.parse(prior.at) <= now) recordFunnel("step_recovered", { stage });
    }
    // Omit measurement on failure. Never let a telemetry timeout fail a product action.
    if (here.rows.size) await Promise.allSettled([...here.rows.values()].map(async row => options.store.once(row)));
    return response;
  });
}

const decisions = new Map<string, Outcome>([["plan.approve", "approve"], ["plan.request-changes", "changes"], ["plan.reject", "reject"], ["task.answer", "answer"], ["task.merge", "merge"]]);
export function answeredDecision(task: string, action: string, version: number | undefined, id: string) {
  const outcome = decisions.get(action);
  if (outcome) recordFunnel("decision_answered", { task, outcome, change: version === undefined ? id : String(version) });
}

export function observeRoute(method: string, path: string, input: unknown, answer: RouteAnswer) {
  const here = scope.getStore();
  if (!here) return;
  const body = object(answer.body), args = object(input), code = /^\/projects\/([^/]+)\/code$/u.exec(path);
  const stage = code ? "task" : path === "/companies" ? "create" : path === "/projects" && method === "POST" ? "project" : path === "/github/repository-choices" ? "repository" : undefined;
  if (code && method === "POST" && typeof args.requestId === "string") recordFunnel("task_submitted", { project: code[1]!, change: args.requestId, outcome: args.path === "full" ? "full" : "quick" });
  if (answer.status >= 400) {
    if (stage) recordFunnel("step_blocked", { stage, outcome: answer.status === 429 ? "throttled" : answer.status >= 500 ? "unavailable" : "refused" });
    return;
  }
  if (stage && (answer.status === 201 || (stage === "repository" && Array.isArray(body.repositories) && body.repositories.length > 0))) here.recovered = stage;
  if (path === "/companies/funding" && body.ownKey === true && body.state === "used") recordFunnel("trial_decided", { outcome: "byok" });
  if (path === "/github/repository-choices" && Array.isArray(body.repositories)) recordFunnel("repo_listed", { outcome: body.incomplete ? "partial" : body.repositories.length ? "listed" : "empty" });
  if (path === "/projects" && method === "POST") {
    const project = object(object(body.project).definition).name;
    if (typeof project === "string") recordFunnel("project_created", { project });
  }
  if (path.endsWith("/setup-status") && typeof body.project === "string") {
    const project = body.project, run = object(body.setupRun);
    if (run.state) recordFunnel("setup_changed", { project, outcome: run.partial ? "degraded" : run.state === "done" ? "ready" : run.status === "running" ? "running" : run.status === "failed" ? "failed" : "needs_action" });
    if (object(body.aiAndSpend).state === "done" && object(body.firstTask).canStart === true) recordFunnel("ai_ready", { project });
  }
  const accepted = object(body.task);
  if ((code || (path.startsWith("/task-start-requests/") && body.outcome === "confirmed")) && typeof accepted.taskId === "string") {
    const task = accepted.taskId;
    recordFunnel("task_accepted", { task, ...(code ? { project: code[1]! } : {}), outcome: body.queued ? "queued" : "accepted" });
  }
  const view = object(body.view), task = view.id;
  if (typeof task !== "string") return;
  if (object(view.source).kind !== "web") return;
  if (view.firstStepStarted === true && view.status !== "done") recordFunnel("task_running", { task });
  const wait = object(view.wait).code;
  if (wait === "PLAN_APPROVAL" || wait === "QUESTION" || wait === "READY_TO_MERGE") recordFunnel("decision_requested", { task, outcome: wait === "PLAN_APPROVAL" ? "plan" : wait === "QUESTION" ? "question" : "merge", change: String(view.version) });
  if (Array.isArray(view.prs) && view.prs.length) {
    recordFunnel("pr_opened", { task });
    if (view.prs.every(pr => object(pr).state === "merged")) recordFunnel("merged", { task });
  }
}

export function measuringProof() { return scope.getStore()?.person !== undefined; }
export function proofTickets(view: Record<string, unknown>, reader: string) {
  const here = scope.getStore(), proof = object(view.proof), checked = object(view.checked), task = view.id;
  const candidate = checked.candidate, source = object(view.source), rows = checked.rows, checks = proof.checks;
  const initiator = object(source.requestedBy).id;
  if (typeof initiator !== "string" || (initiator !== reader && !(here?.cohort === "pilot" && here.pilotCompany && here.options.pilots?.has(here.pilotCompany + ":" + initiator)))) return [];
  if (!here?.person || !here.company || typeof task !== "string" || source.kind !== "web" ||
      proof.earlierVersion || typeof candidate !== "string" || !/^[a-f0-9]{64}$/u.test(candidate) || !Array.isArray(checks) || !Array.isArray(rows)) return [];
  return rows.slice(0, 100).flatMap((index: unknown) => {
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= checks.length) return [];
    const row = object(checks[index]);
    if (typeof row.name !== "string" || !row.name.trim() || (row.result !== "pass" && row.result !== "fail")) return [];
    const fields: Fields = { task, candidate, check: String(index), outcome: row.result };
    const ticket = digest(here.options, "proof", here.person, here.company, here.journey, initiator, task, candidate, view.version, index, row.name, row.result);
    return [{ index, ticket, fields }];
  });
}
export function proofReceipt(view: Record<string, unknown>, reader: string) {
  const tickets = proofTickets(view, reader);
  for (const { fields } of tickets) recordFunnel("check_recorded", fields);
  return tickets.map(({ ticket, index }) => ({ ticket, index }));
}
export async function confirmProof(view: Record<string, unknown>, reader: string, tickets: string[]) {
  const here = scope.getStore();
  if (!here?.person || !here.company || typeof view.id !== "string") return;
  const matches = proofTickets(view, reader).filter(item => tickets.includes(item.ticket));
  if (!matches.length) return;
  const read = async (name: Name, fields: Fields) => {
    const event = await here.options.store.get(key(here, name, fields));
    return event && event.expiresAt > here.now / 1000 ? event : undefined;
  };
  const initiator = object(object(view.source).requestedBy).id;
  const initiatorKey = digest(here.options, "person", initiator);
  const accepted = await here.options.store.get(digest(here.options, "task_accepted", initiatorKey, view.id));
  if (!accepted || accepted.expiresAt * 1000 <= here.now || accepted.company !== here.company ||
      (here.cohort === "pilot" && accepted.cohort !== "pilot")) return;
  const first = await read("activation_confirmed", {});
  for (const { fields } of matches) {
    // The initial authorized GET must have persisted this exact result before the browser saw it.
    const recorded = await read("check_recorded", fields);
    if (!recorded || recorded.company !== here.company || recorded.task !== accepted.task) continue;
    recordFunnel("evidence_viewed", fields);
    if (initiator !== reader) continue; // A second pilot human inspected the work. Only the initiator activates.
    if (!first && !here.rows.has(key(here, "activation_confirmed", {}))) recordFunnel("activation_confirmed", fields);
    if (fields.outcome === "pass") recordFunnel("first_pass", fields);
    if (first && first.task !== accepted.task && first.at < accepted.at) recordFunnel("task_repeated", fields);
  }
}
