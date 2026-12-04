import { useMemo } from "react";
import { ProjectOverviewProjectSchema, ProjectRulesReaderSchema, type ProjectRulesSaveRequest, type ProjectRulesView } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";

const path = (project: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(project)) + "/rules";
/**
 * The rules a project keeps in Rovara (read by anyone who may read the project; saved by the project's administrator or a company owner or admin, which Code decides). They are IN ADDITION to the rules
 * of the repository's own file, which this page never writes.
 */
export function createProjectRulesApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: (project: string): Promise<ProjectRulesView> => api.get(path(project), ProjectRulesReaderSchema),
  /** The whole list, under the version the person opened. A save is sent once; Code's refusal (stale, not allowed, a repo that is not the project's) reaches the person in Code's words. */
  async save(project: string, body: ProjectRulesSaveRequest): Promise<ProjectRulesView> {
   const result = await api.send("PUT", path(project), body, ProjectRulesReaderSchema, { retry: "never" });
   if (result.kind !== "done") throw new Error("Saving the rules needs confirmation");
   return result.value;
  },
 };
}
export function useProjectRulesApi() { const host = useAppHost();return useMemo(() => createProjectRulesApi(host), [host]); }
