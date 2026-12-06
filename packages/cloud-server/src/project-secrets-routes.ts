// A project's secrets screen (Batch 1205G, gap 7), passed to Rovara Code's project secrets control as the signed-in person:
//
//   GET    /v1/web/projects/{p}/secrets            -> Code GET    /v1/dev/projects/{p}/secrets           { secrets: [status per name], canEdit }: names, state, revision, when. NEVER a value.
//   PUT    /v1/web/projects/{p}/secrets/{name}     -> Code PUT    /v1/dev/projects/{p}/secrets/{name}    { requestId, expectedRevision, value } -> the name's status
//   DELETE /v1/web/projects/{p}/secrets/{name}     -> Code DELETE /v1/dev/projects/{p}/secrets/{name}    { requestId, expectedRevision } -> the name's status (Code keeps the value 7 days)
//
// Rules:
//   - Code decides who may read and who may change, on every call, from the person's live company and project role; it says so in `canEdit`, and Cloud adds no rule that could widen it.
//   - A value is write-only. The PUT body holds it once and goes to Code unchanged; Cloud never logs a body, never echoes one, and every answer is rebuilt from the status fields (name, state, revision, setAt):
//     who set it (`setBy`) and anything else Code adds is left off.
//   - A save or a remove is never sent twice by Cloud. A 2xx whose answer does not read is an unknown outcome (the page checks), never a refusal.
//   - Code's refusals (400, 403, 409, 503) reach the page in Code's own fixed sentences (engine-text.ts); its 404 is the one "project not found". Until Code serves the routes, the page gets 501 NOT_ON_CODE_YET.
import { ProjectSecretAnswerSchema, ProjectSecretDeleteBodySchema, ProjectSecretNameSchema, ProjectSecretPutBodySchema } from "@agentx/contracts";
import { CodeError, codeOutcomeUnknown, isCodeOutcomeUnknown } from "./code-client.js";
import { engineRefusal } from "./engine-text.js";
import { codeNotYet } from "./how-we-work-routes.js";
import type { Route, RouteAnswer } from "./routes.js";

/** Code's project name pattern on this route. */
const PROJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/u;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
export const PROJECT_SECRETS_ANSWERS = Object.freeze({
  notFound: failure(404, "NOT_FOUND", "project not found"),
  notYet: failure(501, "NOT_ON_CODE_YET", "Project secrets aren't available on this Rovara yet."),
  unreadable: failure(502, "RUNTIME_UNAVAILABLE", "The project's secrets could not be read just now. Try again."),
  unavailable: failure(503, "RUNTIME_UNAVAILABLE", "The project's secrets could not be read or saved just now. Nothing was changed. Try again."),
  invalid: failure(400, "CONFIG_INVALID", "A secret's name is capital letters, digits and underscores. Its value is one line of 8 to 4096 characters."),
  notAllowed: failure(403, "FORBIDDEN", "Only a company owner or admin, or this project's administrator, can change the project's secrets."),
});
const A = PROJECT_SECRETS_ANSWERS;
const path = (project: string, name?: string) => `/v1/dev/projects/${encodeURIComponent(project)}/secrets${name === undefined ? "" : `/${encodeURIComponent(name)}`}`;
const isPlain = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const logged = (action: string, project: string): void => { console.log(JSON.stringify({ event: "cloud.project_secrets", action, project })); };

/** One name's status line from Code's, kept to its own four fields; undefined when it does not read. */
export function secretStatus(raw: unknown): Record<string, unknown> | undefined {
  if (!isPlain(raw)) return undefined;
  const read = ProjectSecretAnswerSchema.safeParse({ name: raw["name"], state: raw["state"], revision: raw["revision"], ...(typeof raw["setAt"] === "string" ? { setAt: raw["setAt"] } : {}) });
  return read.success ? read.data : undefined;
}

/** Code's list for THIS project: the status lines, and Code's own `canEdit` (absent or not a boolean reads as "may not"). Undefined when the list does not read. */
export function secretsView(raw: unknown, project: string): Record<string, unknown> | undefined {
  if (!isPlain(raw) || !Array.isArray(raw["secrets"])) return undefined;
  const secrets: Array<Record<string, unknown>> = [];
  for (const one of raw["secrets"] as unknown[]) { const status = secretStatus(one); if (status === undefined) return undefined; secrets.push(status); }
  return { project, canEdit: raw["canEdit"] === true, secrets };
}

/** Code's refusal in words the page can show. */
export function secretsRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (codeNotYet(error)) return A.notYet;
  if (error.status === 404) return A.notFound;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return A.notAllowed;
  if (error.status === 400) return A.invalid;
  return A.unavailable;
}

async function viaCode(project: string, name: string | undefined, init: { method?: string; body?: unknown }, call: (path: string, init: { method?: string; body?: unknown }) => Promise<unknown>): Promise<{ raw: unknown } | { refusal: RouteAnswer }> {
  try { return { raw: await call(path(project, name), init) }; } catch (error) { if (error instanceof CodeError) return { refusal: secretsRefusal(error) }; throw error; }
}

export const PROJECT_SECRETS_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/secrets$/u,
    answer: async ({ client, session, params, query }) => {
      const project = params[0]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      if ([...query.keys()].length > 0) return A.invalid;
      const out = await viaCode(project, undefined, {}, (to, init) => client.json<unknown>(session, to, init));
      if ("refusal" in out) return out.refusal;
      const view = secretsView(out.raw, project);
      return view === undefined ? A.unreadable : { status: 200, body: view };
    },
  },
  {
    method: "PUT", path: /^\/projects\/([^/]+)\/secrets\/([^/]+)$/u,
    answer: async ({ client, session, params, body, query }) => {
      const project = params[0]!, name = params[1]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      if (!ProjectSecretNameSchema.safeParse(name).success || [...query.keys()].length > 0) return A.invalid;
      const sent = ProjectSecretPutBodySchema.safeParse(body);
      if (!sent.success) return A.invalid;
      const out = await viaCode(project, name, { method: "PUT", body: sent.data }, (to, init) => client.json<unknown>(session, to, init));
      if ("refusal" in out) return out.refusal;
      const status = secretStatus(out.raw);
      // Code answered 2xx, so the value was written: an answer that does not read is an unknown outcome (the page checks), never a refusal.
      if (status === undefined) { const unknown = codeOutcomeUnknown(); return { status: unknown.status, body: unknown.body }; }
      logged("secret_saved", project);
      return { status: 200, body: status };
    },
  },
  {
    method: "DELETE", path: /^\/projects\/([^/]+)\/secrets\/([^/]+)$/u,
    answer: async ({ client, session, params, body, query }) => {
      const project = params[0]!, name = params[1]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      if (!ProjectSecretNameSchema.safeParse(name).success || [...query.keys()].length > 0) return A.invalid;
      const sent = ProjectSecretDeleteBodySchema.safeParse(body);
      if (!sent.success) return A.invalid;
      const out = await viaCode(project, name, { method: "DELETE", body: sent.data }, (to, init) => client.json<unknown>(session, to, init));
      if ("refusal" in out) return out.refusal;
      const status = secretStatus(out.raw);
      if (status === undefined) { const unknown = codeOutcomeUnknown(); return { status: unknown.status, body: unknown.body }; }
      logged("secret_removed", project);
      return { status: 200, body: status };
    },
  },
];
