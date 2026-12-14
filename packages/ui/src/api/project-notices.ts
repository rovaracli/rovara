// The notices about a project that Rovara Code keeps for the people who administer it ("Setup needs repair", "Nightly upkeep paused"). They were drawn only by the Inbox page; Today draws them now (owner 12-13).
// Code decides who may see one: it answers a notice only while the reader still administers the project (a project admin, or a company owner or admin), so a person who may not act reads an empty list.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { INBOX_POLL_MS, ProjectNoticesReaderSchema } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createReadClient } from "./read-client.js";

export function createProjectNoticesApi(host: AppHost) {
 const api = createReadClient(host);
 return { projectNotices: () => api.get("/v1/app/inbox/project-notices", ProjectNoticesReaderSchema) };
}

/** Asked only when `enabled` (the reader administers something); `poll` (Today only) reads again every 30 seconds while the page is in view, the sidebar's badge reads once. */
export function useProjectNotices(enabled: boolean, poll = true) {
 const host = useAppHost(), api = useMemo(() => createProjectNoticesApi(host), [host]);
 return useQuery({ enabled, queryKey: ["inbox", "project-notices"], retry: false, queryFn: () => api.projectNotices(), refetchInterval: poll ? INBOX_POLL_MS : false });
}
