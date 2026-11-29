import { useSearchParams } from "react-router";
import { AgentIdSchema, ProjectOverviewProjectSchema, ROVARA_CODE_AGENT_ID } from "@agentx/contracts/web";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { StartComposer } from "./StartComposer.js";

/** /app/sessions/new: the start box on its own page, opened for a project and workflow when the address names them. */
export function NewSessionScreen() {
 const [params] = useSearchParams();
 const project = ProjectOverviewProjectSchema.shape.name.safeParse(params.get("project")).data ?? null;
 const agent = AgentIdSchema.safeParse(params.get("agent")).data ?? ROVARA_CODE_AGENT_ID;
 return <MantineDesktopArea><StartComposer key={params.toString()} variant="page" initialProject={project} initialAgent={agent} /></MantineDesktopArea>;
}
