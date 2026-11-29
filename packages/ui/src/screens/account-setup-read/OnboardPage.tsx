// /app/onboard on the real router (G5 ship, option b): the rebuilt setup frames with the LIVE wizard steps inside them, one implementation, no copy.
//  - company wizard (no project):   Company setup progress frame + the live company steps (Connect GitHub, Add to Slack, AI and spending, Pick repos)
//  - ?project=<p>&step=agents:      Workflows for setup frame + the live Agents step
//  - ?project=<p> (the checklist) and ?project=<p>&step=invite|first: the live page unchanged (the setup run read views went with the Setup tab)
// The live parts are siblings of the read frames, never children: a read that fails, or a re-read of who you are, never removes a live step.
// The project checklist's own rebuilt view waits for the project page round (DEFERRED in the lane's DONE.md).
import { useSearchParams } from "react-router";
import { ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { OnboardScreen } from "../onboarding/OnboardScreen.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { ReadEntry } from "./ReadEntry.js";
import { CompanySetupProgressRead } from "./CompanySetupProgressRead.js";
import { SetupWorkflowsReadScreen } from "./SetupWorkflowsReadScreen.js";
import "./account-setup-read.css";

export function OnboardPage() {
 return <MantineDesktopArea><OnboardContent /></MantineDesktopArea>;
}

function OnboardContent() {
 const [params] = useSearchParams();
 const parsed = ProjectOverviewProjectSchema.shape.name.safeParse(params.get("project"));
 if (params.get("project") === null || !parsed.success) return <>
  <ReadEntry title="Company setup progress" code="COMPANY-SETUP-READ-FAILED"><CompanySetupProgressRead actions /></ReadEntry>
  <div className="g5-onboard-live"><OnboardScreen embedded /></div>
 </>;
 const project = parsed.data, step = params.get("step");
 if (step === "agents") return <>
  <ReadEntry title="Workflows for setup" code="SETUP-AGENTS-READ-FAILED"><SetupWorkflowsReadScreen project={project} withStep /></ReadEntry>
  <div className="g5-onboard-live"><OnboardScreen embedded /></div>
 </>;
 return <div className="g5-onboard-live" data-plain><OnboardScreen /></div>;
}
