// A project's secrets (Batch 1205G, gap 7): Code's `/v1/dev/projects/{p}/secrets` read, save and remove, through Cloud. Code decides who may (`canEdit` on the read); this client only asks. A value is write-only: it is in a
// save's body once and in no answer. A save or remove is never retried by the client: the same request id is what makes a repeat safe, and an unknown outcome is checked by a read.
import { useMemo } from "react";
import { ProjectOverviewProjectSchema, ProjectSecretAnswerSchema, ProjectSecretDeleteBodySchema, ProjectSecretPutBodySchema, ProjectSecretsViewSchema } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export type { ProjectSecretStatus, ProjectSecretsView } from "@agentx/contracts/web";
const base = (project: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(project)) + "/secrets";
const NEVER = { retry: "never" } as const;

export function createProjectSecretsApi(host: AppHost) {
  const api = createApiClient(host);
  return {
    read: (project: string) => api.get(base(project), ProjectSecretsViewSchema),
    /** Add or replace: `expectedRevision` is the revision the person saw (0 for a new name). */
    save: (project: string, name: string, body: { requestId: string; expectedRevision: number; value: string }) => api.sendAnswer("PUT", base(project) + "/" + encodeURIComponent(name), ProjectSecretPutBodySchema.parse(body), ProjectSecretAnswerSchema, NEVER),
    remove: (project: string, name: string, body: { requestId: string; expectedRevision: number }) => api.sendAnswer("DELETE", base(project) + "/" + encodeURIComponent(name), ProjectSecretDeleteBodySchema.parse(body), ProjectSecretAnswerSchema, NEVER),
  };
}
export function useProjectSecretsApi() { const host = useAppHost(); return useMemo(() => createProjectSecretsApi(host), [host]); }
export const projectSecretsKey = (project: string) => ["project-secrets", project] as const;
/** Code (or Cloud) does not serve the screen yet: it says so instead of an empty list. */
export const projectSecretsAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501);
