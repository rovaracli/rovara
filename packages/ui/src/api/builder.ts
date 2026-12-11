import { useMemo } from "react";
import { AgentDraftResponseReaderSchema, AgentIdSchema } from "@agentx/contracts/web";
import { useAppHost,type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
// The agent builder screens are gone; the project's "newer Rovara Code" notice still reads an agent's draft revision.
export function createBuilderApi(host:AppHost){const api=createApiClient(host),path=(id:string)=>"/v1/app/agents/"+encodeURIComponent(AgentIdSchema.parse(id));return{
 draft:(id:string)=>api.get(path(id)+"/draft",AgentDraftResponseReaderSchema),
};}
export function useBuilderApi(){const host=useAppHost();return useMemo(()=>createBuilderApi(host),[host]);}
