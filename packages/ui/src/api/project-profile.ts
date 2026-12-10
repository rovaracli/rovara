// One-plan 6.2: the project's profile (Code's, read through Cloud's `/v1/app/projects/<p>/profile`), read tolerantly. A Code that does not serve it yet answers 501 NOT_ON_CODE_YET: the Setup tab then says
// "Not checked yet" for every capability, never an error and never a red stop (P7: a missing capability lowers proof, it never blocks).
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ProjectProfileSchema } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export const profilePath = (project: string) => "/v1/app/projects/" + encodeURIComponent(project) + "/profile";
/** The profile is not served here yet (or the project was never checked): a designed absence. */
export const profileAbsent = (error: unknown): boolean => error instanceof ApiError && (error.status === 404 || error.status === 501 || error.code === "NOT_ON_CODE_YET");
export function useProjectProfile(project: string) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useQuery({ queryKey: ["project", project, "profile"], retry: false, staleTime: 60_000, queryFn: () => api.get(profilePath(project), ProjectProfileSchema) });
}
