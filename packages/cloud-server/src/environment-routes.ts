// ENV-UI PR1: a project's saved Environment, one record per repository (Code API 1.7 `environment.read` and `environment.save`).
//   GET /v1/web/projects/{p}/environment          -> Code GET /v1/dev/projects/{p}/environment
//   PUT /v1/web/projects/{p}/environment/{repo}   -> Code PUT /v1/dev/projects/{p}/environment/{repo}
//   GET /v1/web/projects/{p}/environment/scan?repo=<name> -> Code GET /v1/dev/projects/{p}/environment/scan?repo=<name>   (one repository per call)
// Cloud calls Code as the signed-in person and adds no rule of its own: who may save, the stale check, the line limits and the refusal of secrets are Code's, and Code's refusal (status, code, sentence) passes through
// unchanged, so the person reads Code's words. Cloud only (1) refuses a body that is not the SHAPE of a save (the rules inside it are Code's to judge), and (2) refuses to hand on an answer it cannot read: that is a 502, never a guess. An unknown outcome of the PUT
// (Code did not answer) passes through as Code's client made it, and the PUT is never sent twice.
import { z } from "zod";
import { EnvironmentSavedReaderSchema, ScanRepoReaderSchema, EnvironmentViewReaderSchema } from "@agentx/contracts";
import { codeOutcomeUnknown } from "./code-client.js";
import type { Route, RouteAnswer } from "./routes.js";

/** The shape of a save, not its rules: Code's strict schema judges every line, check and path and answers in its own words. */
const SaveShape = z.object({ expectedRevision: z.number().int().min(0), install: z.array(z.object({ text: z.string() }).strict()), checks: z.array(z.record(z.string(), z.unknown())), noAutomatedTests: z.object({ looked: z.array(z.string()) }).strict().optional() }).strict();
const PROJECT = /^[a-z][a-z0-9-]{0,62}$/u;
const REPO = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/u;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
const NOT_FOUND = failure(404, "PROJECT_NOT_FOUND", "That project doesn't exist, or you can't use it.");
const UNREADABLE = failure(502, "CODE_UNREADABLE", "The environment could not be read.");
const base = (project: string) => `/v1/dev/projects/${encodeURIComponent(project)}/environment`;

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
];
