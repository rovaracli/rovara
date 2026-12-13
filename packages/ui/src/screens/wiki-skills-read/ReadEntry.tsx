import { Stack } from "@mantine/core";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { servedReadState } from "../../api/served-read.js";
import { useParams, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { Scope, useDenial, useIdentity } from "./read-model.js";
import { ReadState, ReadSurfaceContext } from "./ReadState.js";
import { HoldContext, createHold, useRefreshScope } from "./hold.js";
import { WikiRefreshAlso } from "../../api/wiki.js";
import { AccessEnded, Notice } from "./parts.js";
import { WikiReader } from "../wiki-reader/WikiReader.js";
import { SkillsReadScreen } from "./SkillsReadScreen.js";
import "./wiki-skills-read.css";
/** After a write on any page the pages of this scope are read again, with the page held open meanwhile. */
function RefreshProvider({ scopeKey, children }: { scopeKey: readonly (string | number)[]; children: ReactNode }) {
 const refresh = useRefreshScope(scopeKey);
 return <WikiRefreshAlso.Provider value={refresh}>{children}</WikiRefreshAlso.Provider>;
}
function ScopedEntry({ scopeKey, project, area }: { scopeKey: readonly (string | number)[]; project: string; area: "wiki" | "skills" | undefined }) {
 const denial = useDenial(scopeKey), client = useQueryClient(), [hold] = useState(createHold);
 // Load again forgets the refusal; the reads then run again and a restored grant shows the page.
 if (denial.data !== null) return <AccessEnded onRetry={() => { client.setQueryData([...scopeKey, "denied"], null); }} />;
 return <HoldContext.Provider value={hold}><Scope.Provider value={{ key: scopeKey, project }}><RefreshProvider scopeKey={scopeKey}>
 {area === "wiki" ? <WikiReader /> : area === "skills" ? <SkillsReadScreen /> : <Notice>Choose Wiki or Skills in the project.</Notice>}
 </RefreshProvider></Scope.Provider></HoldContext.Provider>;
}
/**
 * The Wiki and Skills content, mounted by the project page inside its one frame (the host draws the name, tabs and pills). `area` says which; without it the address decides (`area="wiki"` from the reader's page, or `?tab=skills` / `view=skills`).
 * The wiki reader is mounted by its own page (`/app/projects/<p>/wiki`).
 */
export function WikiSkillsReadEntry({ project: supplied, area: given }: { project?: string; area?: "wiki" | "skills" }) {
 const params = useParams(), [query] = useSearchParams(), project = supplied ?? params["name"] ?? "", identity = useIdentity();
 const area = given ?? (query.get("tab") === "skills" || query.get("view") === "skills" ? "skills" : undefined);
 const client = useQueryClient(), cache = client.getQueryCache();
 const me = servedReadState(identity.read).data;
 const scopeKey = me === undefined ? undefined : ["g3", identity.token, me.org.orgId, me.developer.id, project];
 // Resource failures own the timestamp; only an identity-only failure uses identity's last success.
 const staleSince = useSyncExternalStore(notify => cache.subscribe(notify), () => {
  const times = scopeKey === undefined ? [] : cache.findAll({ queryKey: scopeKey, type: "active" }).flatMap(query => {
   if (query.queryKey.at(-1) === "denied") return [];
   const state = query.state;
   const shown = servedReadState({ data: state.data, dataUpdatedAt: state.dataUpdatedAt, isError: state.status === "error", error: state.error, failureCount: state.fetchFailureCount, failureReason: state.fetchFailureReason });
   return shown.staleSince === undefined ? [] : [shown.staleSince];
  });
  return times.length > 0 ? Math.min(...times) : servedReadState(identity.read).staleSince;
 }, () => undefined);
 const valid = ProjectOverviewProjectSchema.shape.name.safeParse(project);
 if (!valid.success) return <div className="rv-wiki-skills-read"><p role="alert">Project unavailable.</p></div>;
 return <MantineAppearance><Stack className="rv-wiki-skills-read" gap="lg" miw={0}><ReadSurfaceContext.Provider value={{ staleSince }}><ReadState read={identity.read} code="WIKI-IDENTITY-READ-FAILED">{me !== undefined && <ScopedEntry key={me.org.orgId + ":" + me.developer.id + ":" + project} scopeKey={["g3", identity.token, me.org.orgId, me.developer.id, project]} project={project} area={area} />}</ReadState></ReadSurfaceContext.Provider></Stack></MantineAppearance>;
}
