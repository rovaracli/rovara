import { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { AppProjectsResponseSchema, ProjectOverviewProjectSchema, ProjectOverviewReaderSchema, ProjectTasksReaderSchema } from "@agentx/contracts/web";
import { useAppHost } from "../host.js";
import { createApiClient } from "./client.js";
/**
 * The project's frame: its name, repositories and what the person may do (U1, the front door). The task list is not part of it (`useProjectTasks`), so the page and its Give work box draw as soon as this arrives.
 * Everything that reads the project through this hook gets the frame; its `running` is empty.
 */
export function useProject(name: string | undefined) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useQuery({ queryKey: ["project", name, "overview"], enabled: name !== undefined, queryFn: () => api.get("/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(name)) + "/overview?tasks=0", ProjectOverviewReaderSchema) });
}

/**
 * The person's tasks in a project, a page at a time (the first page, then `fetchNextPage` for "Show more"), read after the page has drawn. The first page comes without the tasks' cost, which is the slow part of Code's list;
 * `useProjectTaskMoney` brings it in behind the tiles. A later page, which the person asked for, comes with its cost.
 */
export function useProjectTasks(name: string | undefined, enabled = true) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useInfiniteQuery({
  queryKey: ["project", name, "tasks"], enabled: enabled && name !== undefined, initialPageParam: undefined as string | undefined,
  queryFn: ({ pageParam }) => api.get("/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(name)) + "/tasks" + (pageParam === undefined ? "" : "?money=1&cursor=" + encodeURIComponent(pageParam)), ProjectTasksReaderSchema),
  getNextPageParam: (last: { next?: string | undefined }) => last.next,
 });
}
/** The first page's tasks again, with their cost, read once the tiles are on screen. Its tiles add `money` and `costUsd` to the tiles with the same session id (`withTaskMoney`). */
export function useProjectTaskMoney(name: string | undefined, enabled = true) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useQuery({
  queryKey: ["project", name, "tasks-money"], enabled: enabled && name !== undefined, retry: false,
  queryFn: () => api.get("/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(name)) + "/tasks?money=1", ProjectTasksReaderSchema),
 });
}
/** The tiles with the cost the second read found for the same task (a tile it did not find keeps what it had). */
export function withTaskMoney<T extends { sessionId: string; money?: unknown; costUsd?: unknown }>(tiles: readonly T[], priced: readonly T[] | undefined): T[] {
 if (priced === undefined) return [...tiles];
 const byId = new Map(priced.map(tile => [tile.sessionId, tile]));
 return tiles.map(tile => { const found = byId.get(tile.sessionId); return found === undefined || (found.money === undefined && found.costUsd === undefined) ? tile : { ...tile, ...(found.money === undefined ? {} : { money: found.money }), ...(found.costUsd === undefined ? {} : { costUsd: found.costUsd }) }; });
}

export function useProjects(enabled = true) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 return useQuery({ queryKey: ["projects"], enabled, queryFn: () => api.get("/v1/app/projects", AppProjectsResponseSchema) });
}
