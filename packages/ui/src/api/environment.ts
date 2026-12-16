// ENV-UI PR1: a project's saved Environment, one record per repository. Reads and saves go through Cloud to Code (Code API 1.7); Code decides who may save and says why a save is refused.
// A save is sent once, never retried: when its outcome is not known the screen re-reads (`check`) and compares, it never sends again.
import { useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LocalAwsAnswerReaderSchema, EnvironmentSavedReaderSchema, EnvironmentViewReaderSchema, RunJournalReaderSchema, RunMessageAnswerSchema, RunSkippedReaderSchema, RunStartedReaderSchema, RunViewReaderSchema, ScanRepoReaderSchema, ProjectOverviewProjectSchema, type EnvironmentSaveRequest, type EnvironmentView, type RunJournal } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { ApiError } from "./errors.js";
import { createApiClient } from "./client.js";

const NEVER = { retry: "never" } as const;
/** What a Continue sends beyond the request id: the run it continues, the person's note, and (Try again for one repository) the repositories to run alone. */
export interface StartMore { continueOf: string; note?: string | undefined; repos?: readonly string[] | undefined }
const base = (project: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(project)) + "/environment";

export function createEnvironmentApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: (project: string): Promise<EnvironmentView> => api.get(base(project), EnvironmentViewReaderSchema),
  /** GET READY LOCAL AWS: Code's line about Rovara local AWS for this project (state, engine, services, one line). An older Code answers 404 or 501 and the page draws nothing of it. */
  localAws: (project: string) => api.get(base(project) + "/local-aws", LocalAwsAnswerReaderSchema),
  scan: (project: string, repo: string) => api.get(base(project) + "/scan?repo=" + encodeURIComponent(repo), ScanRepoReaderSchema),
  /** The Get ready run (Code API 1.10): the current or last run, start (a fresh request id per press), stop, and the commands it ran. */
  run: (project: string) => api.get(base(project) + "/session", RunViewReaderSchema),
  /** `continueOf` and `note` only on a Continue (an older Code refuses them, and the page never offers them to it). `repos` with `only`: Try again for those repositories alone (Code API 1.14 (package-key-wiring)). */
  start: (project: string, requestId: string, more?: StartMore) => api.sendAnswer("POST", base(project) + "/session", { requestId, ...(more === undefined ? {} : { continueOf: more.continueOf, ...(more.note === undefined ? {} : { note: more.note }), ...(more.repos === undefined ? {} : { repos: more.repos, only: true }) }) }, RunStartedReaderSchema, NEVER),
  /** The person's "Skip for now" (or taking it back) for a repository that waits for a package token. Code keeps it, so a reload shows it. */
  skip: (project: string, repo: string, skipped: boolean) => api.sendAnswer("POST", base(project) + "/session/skip", { repo, skipped }, RunSkippedReaderSchema, NEVER),
  /** A message to the run that is going: sent once, never retried; the answer is Code's delivery (where it stands and why). */
  message: (project: string, requestId: string, text: string) => api.sendAnswer("POST", base(project) + "/session/message", { requestId, text }, RunMessageAnswerSchema, NEVER),
  stop: (project: string, requestId: string) => api.sendAnswer("POST", base(project) + "/session/stop", { requestId }, RunViewReaderSchema, NEVER),
  journal: (project: string, after: number, options?: { retry: "never" }) => api.get(base(project) + "/session/journal?after=" + String(after), RunJournalReaderSchema, undefined, options),
  save: (project: string, repo: string, body: EnvironmentSaveRequest) => api.sendAnswer("PUT", base(project) + "/" + encodeURIComponent(repo), body, EnvironmentSavedReaderSchema, NEVER),
 };
}
export function useEnvironmentApi() { const host = useAppHost();return useMemo(() => createEnvironmentApi(host), [host]); }
export const environmentKey = (project: string) => ["environment", project] as const;
/** How often the read is asked again while Code says the project's Get ready start is still to be made (a create left it for the one-minute pass), so the line says "waiting" only while it is true. */
export const GET_READY_WAITING_REFRESH_MS = 15_000;
export function useEnvironment(project: string) { const api = useEnvironmentApi();return useQuery({ queryKey: environmentKey(project), queryFn: () => api.read(project), refetchOnWindowFocus: true, refetchInterval: query => query.state.data?.getReady?.state === "waiting" ? GET_READY_WAITING_REFRESH_MS : false }); }

/** Rovara local AWS for the project (Code's `localAws`), read once per visit; never retried (a Code without it answers 404 or 501), and its absence is not an error the page shows. */
export function useLocalAws(project: string) { const api = useEnvironmentApi();return useQuery({ queryKey: [...environmentKey(project), "local-aws"], queryFn: () => api.localAws(project), retry: false, refetchOnWindowFocus: false }); }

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
 // While a run goes: every 3 s, and after a failed read slower and slower (up to 30 s), so a broken connection is not hammered.
 // `staleTime: 0` and the background poll: a run seen from another window, or from a tab that was behind another one, is read again at once on return and keeps being read while it goes.
 return useQuery({ queryKey: runKey(project), queryFn: () => api.run(project), staleTime: 0, refetchIntervalInBackground: true, refetchInterval: query => query.state.data?.status !== "running" ? false : query.state.status === "error" ? Math.min(30_000, 3000 * 2 ** query.state.fetchFailureCount) : 3000 });
}
/** The commands the run ran. Each read asks only for what came after the last one it has (`after=<n>`), and one more read is made when the run ends so its last commands appear. */
export function useRunJournal(project: string, enabled: boolean, running: boolean) {
 const api = useEnvironmentApi(), seen = useRef<{ entries: RunJournal["entries"]; hosts: RunJournal["hosts"] }>({ entries: [], hosts: [] });
 const read = useQuery({
  queryKey: [...runKey(project), "journal"], enabled, refetchInterval: running ? 3000 : false,
  queryFn: async () => {
   const last = seen.current.entries.at(-1)?.n ?? 0, next = await api.journal(project, last);
   seen.current = { entries: [...seen.current.entries, ...next.entries.filter(entry => entry.n > last)], hosts: next.hosts };
   return seen.current;
  },
 });
 const wasRunning = useRef(running);
 useEffect(() => { if (wasRunning.current && !running && enabled) void read.refetch(); wasRunning.current = running; }, [running, enabled, read]);
 return read;
}
/** Start or stop the run. Each press sends its own request id once; the run is read again afterwards. */
export function useRunControls(project: string) {
 const api = useEnvironmentApi(), query = useQueryClient();
 const after = () => query.invalidateQueries({ queryKey: runKey(project) });
 return {
  start: useMutation({ mutationFn: (more?: StartMore) => api.start(project, crypto.randomUUID(), more), onSettled: after }),
  skip: useMutation({ mutationFn: (input: { repo: string; skipped: boolean }) => api.skip(project, input.repo, input.skipped), onSettled: () => Promise.all([after(), query.invalidateQueries({ queryKey: environmentKey(project) })]) }),
  /** `requestId` is the caller's, so a re-send of the same words after an unknown outcome carries the same id and Code takes the message once. */
  tell: useMutation({ mutationFn: (input: { text: string; requestId: string }) => api.message(project, input.requestId, input.text) }),
  stop: useMutation({ mutationFn: () => api.stop(project, crypto.randomUUID()), onSettled: after }),
 };
}
