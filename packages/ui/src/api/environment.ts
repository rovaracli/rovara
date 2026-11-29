// ENV-UI PR1: a project's saved Environment, one record per repository. Reads and saves go through Cloud to Code (Code API 1.7); Code decides who may save and says why a save is refused.
// A save is sent once, never retried: when its outcome is not known the screen re-reads (`check`) and compares, it never sends again.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EnvironmentSavedReaderSchema, EnvironmentViewReaderSchema, RunJournalReaderSchema, RunStartedReaderSchema, RunViewReaderSchema, ScanRepoReaderSchema, ProjectOverviewProjectSchema, type EnvironmentSaveRequest, type EnvironmentView } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { ApiError } from "./errors.js";
import { createApiClient } from "./client.js";

const NEVER = { retry: "never" } as const;
const base = (project: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(project)) + "/environment";

export function createEnvironmentApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: (project: string): Promise<EnvironmentView> => api.get(base(project), EnvironmentViewReaderSchema),
  scan: (project: string, repo: string) => api.get(base(project) + "/scan?repo=" + encodeURIComponent(repo), ScanRepoReaderSchema),
  /** The Get ready run (Code API 1.10): the current or last run, start (a fresh request id per press), stop, and the commands it ran. */
  run: (project: string) => api.get(base(project) + "/session", RunViewReaderSchema),
  start: (project: string, requestId: string) => api.sendAnswer("POST", base(project) + "/session", { requestId }, RunStartedReaderSchema, NEVER),
  stop: (project: string, requestId: string) => api.sendAnswer("POST", base(project) + "/session/stop", { requestId }, RunViewReaderSchema, NEVER),
  journal: (project: string) => api.get(base(project) + "/session/journal?after=0", RunJournalReaderSchema),
  save: (project: string, repo: string, body: EnvironmentSaveRequest) => api.sendAnswer("PUT", base(project) + "/" + encodeURIComponent(repo), body, EnvironmentSavedReaderSchema, NEVER),
 };
}
export function useEnvironmentApi() { const host = useAppHost();return useMemo(() => createEnvironmentApi(host), [host]); }
export const environmentKey = (project: string) => ["environment", project] as const;
export function useEnvironment(project: string) { const api = useEnvironmentApi();return useQuery({ queryKey: environmentKey(project), queryFn: () => api.read(project), refetchOnWindowFocus: true }); }

/** The save of one repository's install lines. On success the project's read is fetched again. */
export function useSaveEnvironment(project: string) {
 const api = useEnvironmentApi(), query = useQueryClient();
 return useMutation({ mutationFn: (input: { repo: string; body: EnvironmentSaveRequest }) => api.save(project, input.repo, input.body), onSuccess: () => query.invalidateQueries({ queryKey: environmentKey(project) }) });
}
/** A save whose answer never came (the network broke, or Code did not answer in time): it may or may not have been applied. Only a Cloud or network failure counts; Code's own refusals are known. */
export function saveOutcomeUnknown(error: unknown): boolean {
 return error instanceof ApiError && (error.status === 0 || (error.status === 503 && error.code === "RUNTIME_UNAVAILABLE") || error.status === 504);
}
/** Code does not serve the scan (an older Code, or a repository that is not the project's): the action is not offered. */
export function scanAbsent(error: unknown): boolean { return error instanceof ApiError && (error.status === 404 || error.status === 501 || error.code === "NOT_ON_CODE_YET"); }

export const runKey = (project: string) => ["environment", project, "run"] as const;
/** The run, read again every few seconds while it goes (Code raises no event for it yet). A Code without the run answers 404 or 501: `scanAbsent` says so and the page draws nothing of it. */
export function useEnvironmentRun(project: string) {
 const api = useEnvironmentApi();
 return useQuery({ queryKey: runKey(project), queryFn: () => api.run(project), refetchInterval: query => query.state.data?.status === "running" ? 3000 : false });
}
export function useRunJournal(project: string, enabled: boolean, running: boolean) {
 const api = useEnvironmentApi();
 return useQuery({ queryKey: [...runKey(project), "journal"], enabled, queryFn: () => api.journal(project), refetchInterval: running ? 3000 : false });
}
/** Start or stop the run. Each press sends its own request id once; the run is read again afterwards. */
export function useRunControls(project: string) {
 const api = useEnvironmentApi(), query = useQueryClient();
 const after = () => query.invalidateQueries({ queryKey: runKey(project) });
 return {
  start: useMutation({ mutationFn: () => api.start(project, crypto.randomUUID()), onSuccess: after }),
  stop: useMutation({ mutationFn: () => api.stop(project, crypto.randomUUID()), onSuccess: after }),
 };
}
