// A project's own rules, kept in Rovara (Code API 1.21 `project.rules.read` and `project.rules.save`), for the How we work page.
//
//   GET /v1/web/projects/{p}/rules  ->  Code GET /v1/app/projects/{p}/rules   (the rules saved in Rovara and their version; anyone who may read the project)
//   PUT /v1/web/projects/{p}/rules  ->  Code PUT /v1/app/projects/{p}/rules   (the whole list, with the version the person opened; the project's administrator or a company owner or admin)
//
// These are the rules kept in Rovara, IN ADDITION to the rules of the repository's own `.rovara/playbook.yaml`. Cloud never reads or writes the repository: the file's rules reach the page through the
// How we work view (`from: "repo"`), read only. Code decides who may save, the stale check, the limits and the repository names; its refusal (status, code, sentence) passes through unchanged. Cloud only
// (1) refuses a body that is not the shape of a save, (2) refuses a project name Code would never take, and (3) refuses to hand on an answer it cannot read. A save is never sent twice; a 2xx whose
// answer does not read is an unknown outcome, never a refusal.
import { ProjectRulesReaderSchema, ProjectRulesSaveRequestSchema } from "@agentx/contracts";
import { CodeError, codeOutcomeUnknown } from "./code-client.js";
import { codeNotYet } from "./how-we-work-routes.js";
import type { Route, RouteAnswer } from "./routes.js";

/** Code's project name pattern on this route. */
const PROJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/u;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
export const PROJECT_RULES_ANSWERS = Object.freeze({
  notFound: failure(404, "NOT_FOUND", "project not found"),
  notYet: failure(501, "NOT_ON_CODE_YET", "Project rules kept in Rovara aren't available on this Rovara yet."),
  unreadable: failure(502, "RUNTIME_UNAVAILABLE", "The project's rules could not be read just now. Try again."),
  invalid: failure(400, "CONFIG_INVALID", "The rules are not valid."),
});
const A = PROJECT_RULES_ANSWERS;
const path = (project: string) => `/v1/app/projects/${encodeURIComponent(project)}/rules`;

/** Code's view kept to its own fields (the trace id and anything else is left off), or undefined when it does not read. */
export function projectRulesView(raw: unknown): Record<string, unknown> | undefined {
  const read = ProjectRulesReaderSchema.safeParse(raw);
  if (!read.success) return undefined;
  const { version, rules, updatedAt, updatedBy } = read.data;
  return { version, rules: rules.map((rule) => ({ id: rule.id, text: rule.text, ...(rule.stage === undefined ? {} : { stage: rule.stage }), ...(rule.repo === undefined ? {} : { repo: rule.repo }) })), ...(updatedAt === undefined ? {} : { updatedAt }), ...(updatedBy === undefined ? {} : { updatedBy }) };
}

export const PROJECT_RULES_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/rules$/u,
    answer: async ({ client, session, params }) => {
      const project = params[0]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      let raw: unknown;
      try { raw = await client.json<unknown>(session, path(project)); }
      catch (error) { if (error instanceof CodeError && codeNotYet(error)) return A.notYet; throw error; }
      const view = projectRulesView(raw);
      return view === undefined ? A.unreadable : { status: 200, body: view };
    },
  },
  {
    method: "PUT", path: /^\/projects\/([^/]+)\/rules$/u,
    answer: async ({ client, session, params, body }) => {
      const project = params[0]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      const request = ProjectRulesSaveRequestSchema.safeParse(body);
      if (!request.success) return A.invalid;
      let raw: unknown;
      try { raw = await client.json<unknown>(session, path(project), { method: "PUT", body: request.data }); }
      catch (error) { if (error instanceof CodeError && codeNotYet(error)) return A.notYet; throw error; }
      const view = projectRulesView(raw);
      if (view !== undefined) return { status: 200, body: view };
      // Code answered 2xx, so the rules were written: an answer that does not read is an unknown outcome (the page checks), never "could not be read".
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
];
