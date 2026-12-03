// Guided onboarding PR 9: the project checklist's one read and its "Set up later" change (Code #841 through Cloud). Code decides every row from real state
// and who may set a row aside; this client only asks. Refusals are shown in the app's fixed words (fixedSetupWords), never other text.
import { useMemo } from "react";
import { ProjectOverviewProjectSchema, ProjectSetupChecklistSchema, ProjectSetupSkipBodySchema, ProjectSetupSkipResponseSchema, SETUP_CHECKLIST_SENTENCES, type ProjectSetupChecklist, type SetupSkippableRow } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export function createSetupChecklistApi(host: AppHost) {
 const api = createApiClient(host);
 const base = (name: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(name)) + "/setup-status";
 return {
  status: (name: string) => api.get(base(name), ProjectSetupChecklistSchema),
  skip: (name: string, row: SetupSkippableRow, skipped: boolean) => api.sendAnswer("PUT", base(name) + "/skips", ProjectSetupSkipBodySchema.parse({ row, skipped }), ProjectSetupSkipResponseSchema, { retry: "never" }),
 };
}
export function useSetupChecklistApi() { const host = useAppHost(); return useMemo(() => createSetupChecklistApi(host), [host]); }
export const setupChecklistKey = (project: string) => ["setup-checklist", project] as const;

/** A refusal's words when they are one of Cloud's fixed checklist sentences, else the fallback (never the server's other text). */
export function fixedSetupWords(error: unknown, fallback: string): string {
 return error instanceof ApiError && SETUP_CHECKLIST_SENTENCES.has(error.message) ? error.message : fallback;
}
/** Cloud says the checklist is not on this Rovara's Code yet (or the project is gone): the page shows no checklist at all. */
export const checklistAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 404);

/**
 * Where the checklist stands over the rows the app still shows (Code's own percent also counts the setup run, the AI evals, Slack and Linear, which have no row here since the Setup tab went away: 2026-11-29).
 * Invite teammates is optional, so it is never the next thing to do.
 */
export type ChecklistRow = "repos" | "aiAndSpend" | "invites" | "firstTask";
const SHOWN_ROWS: readonly ChecklistRow[] = ["repos", "aiAndSpend", "invites", "firstTask"];
/** The percent counts the rows the page shows (done and skipped ones); `next` is the first required row still open, and is undefined when only the optional Invite row is left. */
export function checklistProgress(data: ProjectSetupChecklist): { done: number; total: number; percent: number; next: ChecklistRow | undefined } {
  const finished = (row: ChecklistRow) => data[row].state === "done" || data[row].state === "skipped";
 // The AI row is drawn only while it needs something, so a finished one is not counted either: "2 of 4" over three rows read as a mistake.
 const rows = data.aiAndSpend.state === "done" ? SHOWN_ROWS.filter(row => row !== "aiAndSpend") : SHOWN_ROWS;
 const done = rows.filter(finished).length;
 return { done, total: rows.length, percent: Math.round(done * 100 / rows.length), next: rows.find(row => !finished(row) && row !== "invites") };
}
