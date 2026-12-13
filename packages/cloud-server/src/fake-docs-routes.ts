// The documentation page a project names for an outside service Rovara has no built-in source for, so Rovara can draft a FAKE of that service (JOURNEY-CLOUD 1213; Code FAKES-PROD `fixture-docs-routes.ts`):
//
//   GET /v1/web/projects/{p}/fake-docs  ->  Code GET /v1/app/projects/{p}/fake-docs   { canEdit, services: [{ host, name }], docs: [{ host, url, at }] }   (anyone with a role on the project)
//   PUT /v1/web/projects/{p}/fake-docs  ->  Code PUT /v1/app/projects/{p}/fake-docs   { host, url }                                                  (a company owner or admin, or the project's administrator)
//
// Code decides who may name a page, which hosts and addresses it takes, and what it drafts; its refusal (status, code, sentence) passes through unchanged. Cloud only (1) refuses a project name Code would never take, (2) refuses a body that is not
// `{ host, url }`, and (3) hands on only the members it reads from Code's answer (a bound list of strings, never anything else). A save is sent once; a 2xx whose answer does not read is an unknown outcome, never a refusal.
import { z } from "zod";
import { CodeError, codeOutcomeUnknown } from "./code-client.js";
import { codeNotYet } from "./how-we-work-routes.js";
import type { Route, RouteAnswer } from "./routes.js";

const PROJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/u;
const failure = (status: number, code: string, message: string): RouteAnswer => ({ status, body: { error: { code, message } } });
export const FAKE_DOCS_ANSWERS = Object.freeze({
  notFound: failure(404, "NOT_FOUND", "project not found"),
  notYet: failure(501, "NOT_ON_CODE_YET", "Fakes drafted from documentation aren't available on this Rovara yet."),
  unreadable: failure(502, "RUNTIME_UNAVAILABLE", "The fake documentation settings could not be read just now. Try again."),
  invalid: failure(400, "CONFIG_INVALID", "Send { host, url }: the service's API host and one https documentation page."),
});
const A = FAKE_DOCS_ANSWERS;
const path = (project: string) => `/v1/app/projects/${encodeURIComponent(project)}/fake-docs`;

const SaveSchema = z.object({ host: z.string().min(3).max(200), url: z.string().min(12).max(300) }).strict();
const ViewSchema = z.looseObject({
  canEdit: z.boolean(),
  services: z.array(z.looseObject({ host: z.string().min(1).max(200), name: z.string().min(1).max(200) })).max(200),
  docs: z.array(z.looseObject({ host: z.string().min(1).max(200), url: z.string().min(1).max(300), at: z.string().max(64).optional() })).max(200),
});

/** Code's view kept to its own members (the request id and anything else is left off), or undefined when it does not read. */
export function fakeDocsView(raw: unknown): Record<string, unknown> | undefined {
  const read = ViewSchema.safeParse(raw);
  if (!read.success) return undefined;
  const { canEdit, services, docs } = read.data;
  return { canEdit, services: services.map(entry => ({ host: entry.host, name: entry.name })), docs: docs.map(entry => ({ host: entry.host, url: entry.url, ...(entry.at === undefined ? {} : { at: entry.at }) })) };
}

export const FAKE_DOCS_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/projects\/([^/]+)\/fake-docs$/u,
    answer: async ({ client, session, params }) => {
      const project = params[0]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      let raw: unknown;
      try { raw = await client.json<unknown>(session, path(project)); }
      catch (error) { if (error instanceof CodeError && codeNotYet(error)) return A.notYet; throw error; }
      const view = fakeDocsView(raw);
      return view === undefined ? A.unreadable : { status: 200, body: view };
    },
  },
  {
    method: "PUT", path: /^\/projects\/([^/]+)\/fake-docs$/u,
    answer: async ({ client, session, params, body }) => {
      const project = params[0]!;
      if (!PROJECT_NAME.test(project)) return A.notFound;
      const request = SaveSchema.safeParse(body);
      if (!request.success) return A.invalid;
      let raw: unknown;
      try { raw = await client.json<unknown>(session, path(project), { method: "PUT", body: request.data }); }
      catch (error) { if (error instanceof CodeError && codeNotYet(error)) return A.notYet; throw error; }
      const view = fakeDocsView(raw);
      if (view !== undefined) return { status: 200, body: view };
      const unknown = codeOutcomeUnknown();
      return { status: unknown.status, body: unknown.body };
    },
  },
];
