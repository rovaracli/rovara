// The setup run's journal: a task page's site notice (EvidenceTab) and the Get ready page's blocked addresses read it, and the Get ready page's Allow / Don't allow sends `host-decide` (sent once, never retried; Code decides who may).
// The rest of the run (start, stop, confirm, discard, decide) has no screen any more (the Setup tab was removed, 2026-11-29).
// The gateway puts its own `requestId` in every answer and the contracts are strict, so it is set aside first.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ProjectOverviewProjectSchema, SetupHostDecideReplySchema, SetupJournalReplySchema, type SetupHostDecideReply } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";

function exactAnswer<T>(schema: { parse(value: unknown): T }): { parse(value: unknown): T } {
  return { parse(value: unknown): T { if (typeof value !== "object" || value === null || Array.isArray(value)) return schema.parse(value); const own = { ...value } as Record<string, unknown>; delete own["requestId"]; return schema.parse(own); } };
}

export function createSetupAgentApi(host: AppHost) {
  const api = createApiClient(host);
  const base = (name: string) => "/v1/app/projects/" + encodeURIComponent(ProjectOverviewProjectSchema.shape.name.parse(name)) + "/setup-agent";
  return {
    journal: (name: string, options?: { retry: "never" }) => api.get(base(name) + "/journal", exactAnswer(SetupJournalReplySchema), undefined, options),
    /** Allow or don't allow an address a Get ready run asked for, bound to the ask as the journal offered it. Sent once; an outcome nobody can tell is checked through a read, never sent again blind. */
    hostDecide: (name: string, body: HostDecideRequest): Promise<SetupHostDecideReply> => api.sendAnswer("POST", base(name) + "/host-decide", body, exactAnswer(SetupHostDecideReplySchema), { retry: "never" }),
  };
}
export interface HostDecideRequest { requestId: string; host: string; outcome: "approve" | "reject"; seen: { revision: number; artifactDigest: string } }

export function useSetupAgentApi() {
  const host = useAppHost();
  return useMemo(() => createSetupAgentApi(host), [host]);
}

export const hostAsksKey = (project: string) => ["project", project, "host-asks"] as const;
/** The addresses the project's setup runs asked for, as the journal says them (with this person's `canDecide` and the binding of each open ask). Read again every few seconds while a run goes or an ask is open. A Code that does not serve it, or a person it refuses, leaves no data: the page draws nothing. */
export function useHostAsks(project: string, running: boolean) {
  const api = useSetupAgentApi();
  return useQuery({
    queryKey: hostAsksKey(project), queryFn: () => api.journal(project), refetchOnWindowFocus: true,
    refetchInterval: query => running || query.state.data?.hostAsks.some(ask => ask.status === "open") === true ? 4000 : false,
  });
}
