// ENV-UI PR1: a project's saved Environment, one record per repository (Code API 1.7 `environment.read` and `environment.save`).
//   GET /v1/web/projects/{p}/environment          -> Code GET /v1/dev/projects/{p}/environment
//   PUT /v1/web/projects/{p}/environment/{repo}   -> Code PUT /v1/dev/projects/{p}/environment/{repo}
//   GET /v1/web/projects/{p}/environment/scan?repo=<name> -> Code GET /v1/dev/projects/{p}/environment/scan?repo=<name>   (one repository per call)
//   GET /v1/web/projects/{p}/environment/local-aws -> Code GET /v1/app/projects/{p}/test-environment, answering only its `localAws` member (state, engine, services, one line) that the Setup tab draws
//   GET|POST /v1/web/projects/{p}/environment/session, POST .../session/stop, GET .../session/journal?after=n -> Code's same paths under /v1/dev (the Get ready run)
//   POST /v1/web/projects/{p}/environment/session/skip {repo, skipped} -> Code POST .../session/skip (the person's "Skip for now" for a repository that waits for a package token; Code keeps it)
//   POST /v1/web/projects/{p}/environment/session/message {requestId, text} -> Code POST /v1/app/sessions/{session}/messages {requestId, kind: "steer", text}   (PR2b: a message to the run that is going; the session id is the one Code's own read of the run names)
// Cloud calls Code as the signed-in person and adds no rule of its own: who may save, the stale check, the line limits and the refusal of secrets are Code's, and Code's refusal (status, code, sentence) passes through
// unchanged, so the person reads Code's words. Cloud only (1) refuses a body that is not the SHAPE of a save (the rules inside it are Code's to judge), and (2) refuses to hand on an answer it cannot read: that is a 502, never a guess. An unknown outcome of the PUT
// (Code did not answer) passes through as Code's client made it, and the PUT is never sent twice.
import { z } from "zod";
import { LocalAwsAnswerReaderSchema, EnvironmentSavedReaderSchema, RunJournalReaderSchema, RunMessageAnswerSchema, RunMessageBodySchema, RunSkipBodySchema, RunSkippedReaderSchema, RunStartBodySchema, RunStartedReaderSchema, RunStopBodySchema, RunViewReaderSchema, ScanRepoReaderSchema, EnvironmentViewReaderSchema } from "@agentx/contracts";
import { codeOutcomeUnknown } from "./code-client.js";
import { CODE_NO_SESSION, codeSessionOf, refusalOf } from "./core-task-actions.js";
import type { Route, RouteAnswer } from "./routes.js";

/** The shape of a save, not its rules: Code's strict schema judges every line, check and path and answers in its own words. */
const SaveShape = z.object({ expectedRevision: z.number().int().min(0), install: z.array(z.object({ text: z.string() }).strict()), checks: z.array(z.record(z.string(), z.unknown())), noAutomatedTests: z.object({ looked: z.array(z.string()) }).strict().optional() }).strict();
const PROJECT = /^[a-z][a-z0-9-]{0,62}$/u;
const REPO = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/u;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const NOT_FOUND = failure(404, "PROJECT_NOT_FOUND", "That project doesn't exist, or you can't use it.");
const UNREADABLE = failure(502, "CODE_UNREADABLE", "The environment could not be read.");
const base = (project: string) => `/v1/dev/projects/${encodeURIComponent(project)}/environment`;

const TASK = /^[A-Za-z0-9_-]{1,100}$/u;
const NOT_RUNNING = failure(409, "CONFLICT", "Rovara is not getting this project ready right now, so there is nobody to tell.");
/** The run is going but Code's read names no usable session (Code falls back to the task id for a task with none): there is nowhere to send the words, and the honest way forward is Stop, then Continue with a note. */
const NO_SESSION = failure(409, "CONFLICT", "Rovara can't take messages on this run. Press Stop, then Continue with a note.");
const NO_LEVEL = failure(403, "FORBIDDEN", "Rovara Code doesn't let you message this run.");
/** The Get ready run (ENV-UI PR2, Code API 1.10 `environment.session`): read, start, stop and the commands it ran. Code decides who may start and stop (the people who may save); a refusal passes through. */
const RUN_ROUTES: readonly Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/environment\/session$/u,
    async answer({ client, session, params, query }) {
      const project = params[0]!, task = query.get("task");
      if (!PROJECT.test(project)) return NOT_FOUND;
      if (task !== null && !TASK.test(task)) return failure(400, "CONFIG_INVALID", "Name one run.");
      const view = RunViewReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session${task === null ? "" : `?task=${encodeURIComponent(task)}`}`));
      return view.success ? { status: 200, body: view.data } : UNREADABLE;
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/environment\/session$/u,
    async answer({ client, session, params, body }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const request = RunStartBodySchema.safeParse(body);
      if (!request.success) return failure(400, "CONFIG_INVALID", "The request is not valid.");
      const started = RunStartedReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session`, { method: "POST", body: request.data }));
      if (started.success) return { status: 200, body: started.data };
      // Code answered 2xx, so the run did start: an answer that does not read is an unknown outcome, never "could not be read".
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/environment\/session\/stop$/u,
    async answer({ client, session, params, body }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const request = RunStopBodySchema.safeParse(body);
      if (!request.success) return failure(400, "CONFIG_INVALID", "The request is not valid.");
      const view = RunViewReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session/stop`, { method: "POST", body: request.data }));
      if (view.success) return { status: 200, body: view.data };
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
  {
    method: "GET", path: /^\/projects\/([^/]+)\/environment\/session\/journal$/u,
    async answer({ client, session, params, query }) {
      const project = params[0]!, after = query.get("after") ?? "0";
      if (!PROJECT.test(project)) return NOT_FOUND;
      if (!/^\d{1,9}$/u.test(after)) return failure(400, "CONFIG_INVALID", "The request is not valid.");
      const journal = RunJournalReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session/journal?after=${after}`));
      return journal.success ? { status: 200, body: journal.data } : UNREADABLE;
    },
  },
  {
    method: "POST", path: /^\/projects\/([^/]+)\/environment\/session\/skip$/u,
    async answer({ client, session, params, body }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const request = RunSkipBodySchema.safeParse(body);
      if (!request.success) return failure(400, "CONFIG_INVALID", "The request is not valid.");
      const skipped = RunSkippedReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session/skip`, { method: "POST", body: request.data }));
      if (skipped.success) return { status: 200, body: skipped.data };
      // Code answered 2xx, so the choice was kept: an answer that does not read is an unknown outcome.
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
  {
    // NOT Cloud's `POST /v1/app/sessions/{id}/messages`: that is Cloud's own comment store (it has no record of a Get ready run and refuses steer by design). This door is project scoped and sends to CODE's session messages route.
    // A message to the run that is going. Cloud reads the run from Code (as the person), takes the session id from THAT answer (never from the request) and only while the run is going, then sends the
    // person's words once as a steer. Code decides who may send (a project administrator who can open the session) and every refusal passes through in Code's words. The answer is the delivery Code recorded.
    method: "POST", path: /^\/projects\/([^/]+)\/environment\/session\/message$/u,
    async answer({ client, session, params, body }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const request = RunMessageBodySchema.safeParse(body);
      if (!request.success) return failure(400, "CONFIG_INVALID", "The message is not valid.");
      const run = RunViewReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/session`));
      if (!run.success) return UNREADABLE;
      if (run.data.status !== "running") return NOT_RUNNING;
      const target = codeSessionOf({ taskId: run.data.taskId ?? "", ...(run.data.sessionId === undefined ? {} : { sessionId: run.data.sessionId }) });
      if (target === undefined) return NO_SESSION;
      let sent: unknown;
      try {
        sent = await client.json<unknown>(session, `/v1/app/sessions/${target}/messages`, { method: "POST", body: { requestId: request.data.requestId.toLowerCase(), kind: "steer", text: request.data.text } });
      } catch (error) {
        // Code hides a session from a person who holds no level on it ("There is no such session."): fixed words, the same mapping retry and close use.
        const refusal = refusalOf(error);
        if (refusal !== undefined && refusal.status === 404 && refusal.message === CODE_NO_SESSION) return NO_LEVEL;
        throw error;
      }
      const delivery = typeof sent === "object" && sent !== null ? (sent as { delivery?: unknown }).delivery : undefined;
      const answer = RunMessageAnswerSchema.safeParse(typeof delivery === "object" && delivery !== null ? delivery : { state: "queued" });
      if (answer.success) return { status: 200, body: answer.data };
      // Code answered 2xx, so the message was taken: an answer that does not read is an unknown outcome, never a refusal.
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
];

export const ENVIRONMENT_ROUTES: readonly Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/environment$/u,
    async answer({ client, session, params }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const view = EnvironmentViewReaderSchema.safeParse(await client.json<unknown>(session, base(project)));
      return view.success ? { status: 200, body: view.data } : UNREADABLE;
    },
  },
  {
    // The free scan of one repository (SCAN): what its own files and CI support as install lines and checks. A Code that does not serve it answers its 404 or 501, which passes through (the page then hides the action).
    method: "GET", path: /^\/projects\/([^/]+)\/environment\/scan$/u,
    async answer({ client, session, params, query }) {
      const project = params[0]!, repo = query.get("repo") ?? "";
      if (!PROJECT.test(project)) return NOT_FOUND;
      if (!REPO.test(repo)) return failure(400, "CONFIG_INVALID", "Name one repository.");
      const scan = ScanRepoReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/scan?repo=${encodeURIComponent(repo)}`));
      return scan.success ? { status: 200, body: scan.data } : UNREADABLE;
    },
  },
  {
    method: "PUT", path: /^\/projects\/([^/]+)\/environment\/([^/]+)$/u,
    async answer({ client, session, params, body }) {
      const [project, repo] = [params[0]!, params[1]!];
      if (!PROJECT.test(project)) return NOT_FOUND;
      if (!REPO.test(repo)) return failure(404, "NOT_FOUND", "That repository isn't part of this project.");
      const request = SaveShape.safeParse(body);
      if (!request.success) return failure(400, "CONFIG_INVALID", "The environment is not valid.");
      const saved = EnvironmentSavedReaderSchema.safeParse(await client.json<unknown>(session, `${base(project)}/${encodeURIComponent(repo)}`, { method: "PUT", body: request.data }));
      // Code answered 2xx, so the revision was written: a receipt that does not read is an unknown outcome (the page says "Not confirmed" and checks), never a refusal.
      if (saved.success) return { status: 200, body: saved.data };
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
  ...RUN_ROUTES,
];

/** GET READY LOCAL AWS: kept apart from `ENVIRONMENT_ROUTES` so that list keeps its order (the tests and the registry read it by place). */
export const LOCAL_AWS_ROUTES: readonly Route[] = [
  {
    // GET READY LOCAL AWS: Code's own line about Rovara local AWS for this project. Only `localAws` is handed on (the rest of Code's test-environment answer is not the Setup tab's); a Code that has none answers 404 or 501, which passes
    // through, and an answer with no `localAws` is an empty 200 (the page then draws nothing). An answer that does not read is a 502, never a guess.
    method: "GET", path: /^\/projects\/([^/]+)\/environment\/local-aws$/u,
    async answer({ client, session, params }) {
      const project = params[0]!;
      if (!PROJECT.test(project)) return NOT_FOUND;
      const read = LocalAwsAnswerReaderSchema.safeParse(await client.json<unknown>(session, `/v1/app/projects/${encodeURIComponent(project)}/test-environment`));
      return read.success ? { status: 200, body: read.data.localAws === undefined ? {} : { localAws: read.data.localAws } } : UNREADABLE;
    },
  },
];
