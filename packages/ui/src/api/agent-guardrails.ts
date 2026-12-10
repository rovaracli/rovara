// "What Rovara may do": the company's maximum autonomy (Code `GET`/`PUT /v1/app/org/agent-guardrails` through Cloud, packages/cloud-server/src/agent-guardrails-routes.ts). Code decides who may change it
// and writes the audit entry; this client only asks. The reader is total over untrusted data: a body that is not the shape throws ("couldn't be read"), never half drawn.
import { useMemo } from "react";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export const AGENT_GUARDRAILS_PATH = "/v1/app/org/agent-guardrails";
/** Code's `AutonomySchema`, weakest first. */
export const AUTONOMY_LEVELS = ["suggest", "prepare", "run"] as const;
export type AutonomyLevel = (typeof AUTONOMY_LEVELS)[number];

export interface MayDoRead {
 /** The level now: what Rovara may do on its own, at most. The default (`prepare`) shows while the company has never saved one. */
 maxAutonomy: AutonomyLevel;
 /** The revision a change names; 0 while the company has never saved. */
 revision: number;
 /** Whether this person may change it (a company owner or admin). */
 canChange: boolean;
}

const isLevel = (value: unknown): value is AutonomyLevel => typeof value === "string" && (AUTONOMY_LEVELS as readonly string[]).includes(value);
export function readMayDo(body: unknown): MayDoRead {
 const bad = () => new Error("not what Rovara may do");
 if (typeof body !== "object" || body === null || Array.isArray(body)) throw bad();
 const { maxAutonomy, revision, canChange } = body as Record<string, unknown>;
 if (!isLevel(maxAutonomy) || typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0 || typeof canChange !== "boolean") throw bad();
 return { maxAutonomy, revision, canChange };
}

/** Each level in plain words, from what Rovara Code does at it today. `run` is accepted and kept, but nothing in pull requests tells it from `prepare` yet, and the words say so. */
export const MAY_DO_LEVELS: readonly { value: AutonomyLevel; label: string; words: string; more: string }[] = [
 { value: "suggest", label: "Suggest only", words: "Rovara opens pull requests as drafts and marks them ready once their checks pass. Where a repository has no checks of its own, a person marks the pull request ready.",
  more: "It also asks a person first before it fixes failing checks, brings a branch up to date, or checks newer code again, until someone says go." },
 { value: "prepare", label: "Prepare", words: "Rovara marks its pull request ready for review when its checks pass.",
  more: "It also fixes failing checks and keeps its branch up to date on its own, within its limits. A person still decides when to merge. This is what a company has until it chooses." },
 { value: "run", label: "Run", words: "For now, the same as Prepare: Rovara does nothing more at this level yet.",
  more: "Choosing it today changes nothing about what Rovara does. A person still decides when to merge." },
];

export function createAgentGuardrailsApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: () => api.get(AGENT_GUARDRAILS_PATH, { parse: readMayDo }),
  change: (body: { requestId: string; expectedRevision: number; maxAutonomy: AutonomyLevel }) => api.sendAnswer("PUT", AGENT_GUARDRAILS_PATH, body, { parse: readMayDo }, { retry: "never" }),
 };
}
export function useAgentGuardrailsApi() { const host = useAppHost(); return useMemo(() => createAgentGuardrailsApi(host), [host]); }

/** Cloud says this Rovara's Code does not serve the route yet (501), or Code's own unknown-route 404. */
export const mayDoAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501 || error.status === 404);
/** The sentences the card says, by the refusal's code: Cloud's own fixed words (the same as the server's), never the text a response carries. */
export const MAY_DO_UNAVAILABLE = "What Rovara may do couldn't be read or saved just now. Nothing was changed. Try again in a moment.";
const MAY_DO_BY_CODE: Record<string, string> = {
 FORBIDDEN: "Only a company owner or admin can change what Rovara may do.",
 CONFIG_INVALID: "Choose Suggest only, Prepare or Run.",
 CHANGE_STALE: "This changed since you opened it. Reload it and try again.",
 NOT_ON_CODE_YET: "What Rovara may do isn't available on this Rovara yet.",
};
export function mayDoWords(error: unknown): string {
 if (!(error instanceof ApiError)) return MAY_DO_UNAVAILABLE;
 if (error.code === "NETWORK_ERROR") return error.message;
 return Object.hasOwn(MAY_DO_BY_CODE, error.code) ? MAY_DO_BY_CODE[error.code]! : MAY_DO_UNAVAILABLE;
}
export const mayDoKey = (scope: readonly string[]) => ["admin", "lane-c", "may-do", ...scope] as const;
