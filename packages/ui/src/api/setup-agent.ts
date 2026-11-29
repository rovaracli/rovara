// The setup run's journal, read-only: a task page's site notice (EvidenceTab) reads it. The run itself (start, stop, confirm, discard, decide, host-decide) has no screen any more (the Setup tab was removed, 2026-11-29).
// The gateway puts its own `requestId` in every answer and the contracts are strict, so it is set aside first.
import { useMemo } from "react";
import { ProjectOverviewProjectSchema, SetupJournalReplySchema } from "@agentx/contracts/web";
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
  };
}

export function useSetupAgentApi() {
  const host = useAppHost();
  return useMemo(() => createSetupAgentApi(host), [host]);
}
