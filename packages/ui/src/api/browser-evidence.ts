// TE-H1: a project's browser-evidence recipe (Code's `/v1/app/projects/{p}/browser-evidence` read, save and remove, through Cloud). How Rovara opens the project's pages before and after a change and keeps the pictures.
// Code decides who may (a company owner or admin) and what is a valid recipe; this client only asks. Every answer is read with a strict-enough schema; the recipe holds no secret.
import { useMemo } from "react";
import { z } from "zod";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

/** The pages: a path on the app and the repository files (globs) that make it. */
const RouteSchema = z.object({ path: z.string(), files: z.array(z.string()) }).passthrough();
/** A recipe. The members the card edits are named; any other member Code keeps (masks, a sign-in, a framework, video) is carried through unchanged, so saving never drops it. */
export const BrowserEvidenceRecipeReaderSchema = z.object({
  startCommand: z.string(), port: z.number().int(), readyPath: z.string().optional(), repository: z.string().optional(), routes: z.array(RouteSchema),
}).passthrough();
export type BrowserEvidenceRecipe = z.infer<typeof BrowserEvidenceRecipeReaderSchema>;
/** `version` 0: nothing is saved (and then there is no recipe). */
export const BrowserEvidenceViewSchema = z.object({ version: z.number().int().min(0), recipe: BrowserEvidenceRecipeReaderSchema.optional(), updatedAt: z.string().optional() }).passthrough();
export type BrowserEvidenceView = z.infer<typeof BrowserEvidenceViewSchema>;

const base = (project: string) => "/v1/app/projects/" + encodeURIComponent(project) + "/browser-evidence";

export function createBrowserEvidenceApi(host: AppHost) {
  const api = createApiClient(host);
  return {
    read: (project: string) => api.get(base(project), BrowserEvidenceViewSchema),
    /** `expectedVersion`: the version the person opened (0 when nothing was saved). Never retried by the client: the same request id is what makes a repeat safe. */
    save: (project: string, requestId: string, expectedVersion: number, recipe: BrowserEvidenceRecipe) => api.sendAnswer("PUT", base(project), { requestId, expectedVersion, recipe }, BrowserEvidenceViewSchema, { retry: "never" }),
    remove: (project: string, requestId: string, expectedVersion: number) => api.sendAnswer("DELETE", base(project), { requestId, expectedVersion }, BrowserEvidenceViewSchema, { retry: "never" }),
  };
}
export function useBrowserEvidenceApi() { const host = useAppHost(); return useMemo(() => createBrowserEvidenceApi(host), [host]); }
export const browserEvidenceKey = (project: string) => ["browser-evidence", project] as const;
/** Code (or Cloud) does not serve the recipe yet: the card is absent. */
export const browserEvidenceAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501);
