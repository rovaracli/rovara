import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useOnboardingApi } from "../../api/onboarding.js";
import { ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Button } from "../../design/Button.js";
import { ConnectGithubStep } from "./steps/ConnectGithubStep.js";
import { useEnvironment } from "../../environment.js";
import { GithubConnectResult, trialUsedWords } from "./steps/GithubConnectResult.js";
import { AddToSlackStep, SlackConnectResult } from "../connect/SlackConnect.js";
import { AiSpendStep } from "../setup/AiSpendStep.js";
import { LinearConnectResult } from "../connect/LinearConnect.js";
import { paths } from "../../paths.js";
import { PublicRepository } from "./PublicRepository.js";
import { RepositoriesStep } from "./steps/RepositoriesStep.js";
import { AgentsStep } from "./steps/AgentsStep.js";
import { ProjectChecklist } from "../setup/ProjectChecklist.js";
import { InviteStep } from "./steps/InviteStep.js";
import { FirstSessionStep } from "./steps/FirstSessionStep.js";
import "./onboarding.css";
// AUTH-P1 (item 19, design C9): the company part, once, in TWO steps: Connect GitHub, Pick repos. Add to Slack (optional) and the AI choice are not steps any more: Rovara's own AI
// is the company's default with a small monthly cap (so a first task never waits on a choice), Slack is an optional row on the project's checklist, and a company with no AI that can be
// called is told so there (the "AI for your agents" row). "Add a project" always opens the repo picker (G1205-227), never a step that is already done.
// Picking repos lands on the new project's checklist (its page), which holds the per-project rows (invites, first task, and the optional Slack row). The Agents step is dropped from the guided path (DEC 254l item 6). The older single-project steps stay reachable by address
// (`?project=<p>&step=agents|invite|first`). The old `step=setup` (hand-typed setup commands) is gone with the Setup tab: its address shows the project's checklist.
const steps=["Connect GitHub","Pick repos"];
const keys=["github","repositories"];
/** The steps that are not on the guided path any more but still open by address (an old link, or Connections, and the AI settings link): `?step=slack` and `?step=ai`. */
const ADDRESS_ONLY=["slack","ai"];
const PROJECT_STEPS=["agents","invite","first"];
/** `embedded`: the page's own heading (the h1) is drawn by a G5 frame around this screen (screens/account-setup-read/OnboardPage.tsx), so this screen draws its company title as a section heading and, for a project step, no title and no Back link (the frame names the project and has its own Back link). Nothing else differs. */
export function OnboardScreen({embedded=false}:{embedded?:boolean}={}){
 const navigate=useNavigate();
 const api=useOnboardingApi(),{publicEntry}=useEnvironment(),[params,setParams]=useSearchParams(),me=useQuery({queryKey:["me"],queryFn:api.me}),canAdd=me.data?.developer.orgRole==="owner"||me.data?.developer.orgRole==="admin";
 const installations=useQuery({queryKey:["github","installations"],enabled:canAdd,queryFn:api.installations}),active=installations.data?.installations.filter(item=>item.status==="active")??[];
 // Guided onboarding PR 2: the company's connected GitHub accounts (Code's read): the step is Done from real state, not a saved position.
 const connections=useQuery({queryKey:["github","connections"],enabled:canAdd,queryFn:api.githubConnections,retry:false}),githubDone=(connections.data?.installations.length??0)>0||active.length>0,githubOutcome=params.get("github")??"";
 const rawProject=params.get("project"),valid=ProjectOverviewProjectSchema.shape.name.safeParse(rawProject),projectName=valid.success?valid.data:undefined;
 const projectStep=projectName===undefined?-1:PROJECT_STEPS.indexOf(params.get("step")??"");
 const project=useQuery({queryKey:["onboard","project",projectName],enabled:canAdd&&projectName!==undefined&&projectStep>=0,queryFn:()=>api.project(projectName!)});
 const requested=keys.indexOf(params.get("step")??"");
 // The first company step that isn't done, from real state; a step asked for by address is shown once GitHub is connected (nothing works without code).
 // GitHub counts as ready once an installation is active (its repos can be listed); a connection alone marks the step Done.
 // A step asked for by address (`?step=github|repositories`) is shown; Pick repos only once GitHub is ready (nothing works without code). `?step=slack` and `?step=ai` still open their own step (not on the guided path). Anything else opens the first step that is not done.
 const githubReady=active.length>0,firstOpen=githubReady?1:0;
 // Back from Slack (`slack=<word>`): its outcome shows above the step (the results line).
 const asked=params.get("step")??"",extra=githubReady&&ADDRESS_ONLY.includes(asked)?asked:undefined;
 const step=!githubReady&&requested!==0?0:requested>=0?requested:firstOpen;
 function go(index:number){const next=new URLSearchParams();next.set("step",keys[index]!);setParams(next);}
 function goProject(index:number,name=projectName){const next=new URLSearchParams();if(name)next.set("project",name);next.set("step",PROJECT_STEPS[index]!);setParams(next);}
 if(me.isPending)return <Skeleton label="Loading onboarding"/>;
 if(me.isError)return <section><PageHeader title="Couldn't load your account"/><Button onClick={()=>{void me.refetch();}}>Try again</Button></section>;
 // A person who is not an owner or admin: the company member list is admin-only on Code (a plain member is answered 404 by design), so it is never asked for here and no admin is named.
 if(!canAdd)return <section><PageHeader title="Onboard a project" focusOnMount/><p>Only owners and admins can add projects. Ask your organization owner or an admin to add one.</p></section>;
 const results=<>{githubOutcome!==""&&githubDone&&<p><Link to={paths.admin.connections}>Back to Connections</Link></p>}{githubOutcome==="trial_used"&&<aside className="rv-trial-banner"><p>{trialUsedWords(publicEntry)}</p></aside>}<GithubConnectResult outcome={githubOutcome}/><SlackConnectResult outcome={params.get("slack")??""}/><LinearConnectResult outcome={params.get("linear")??""}/></>;
 // A project: its checklist, or one of the older single-project steps asked for by address.
 if(projectName!==undefined){
  const back=<p><Link to={"/app/projects/"+encodeURIComponent(projectName)}>Back to the project's checklist</Link></p>;
  if(projectStep<0)return <section className="rv-onboarding"><PageHeader title={"Set up "+projectName} focusOnMount/>{results}<ProjectChecklist project={projectName} place="onboard"/><p><Link to={"/app/projects/"+encodeURIComponent(projectName)}>Open the project</Link></p></section>;
  return <section className="rv-onboarding">{embedded?null:back}{embedded?null:<PageHeader title={"Set up "+projectName} focusOnMount/>}{results}<div className="rv-onboarding-workspace" key={projectName}>{project.isPending?<Skeleton label="Loading your project"/>:project.isError?<><p role="alert">Couldn't load this project.</p><Button onClick={()=>{void project.refetch();}}>Try again</Button></>:projectStep===0?<AgentsStep project={projectName} onNext={()=>goProject(1)}/>:projectStep===1?<InviteStep onNext={()=>goProject(2)}/>:<FirstSessionStep project={projectName} ready={project.data?.setup.status==="ready"}/>}</div></section>;
 }
 const done=[githubDone,false];
 return <section className="rv-onboarding">{embedded?<><h2 tabIndex={-1}>Set up your company</h2><p className="rv-muted">Connect your code, then pick the repos to work on.</p></>:<PageHeader title="Set up your company" description="Connect your code, then pick the repos to work on." focusOnMount/>}{results}<nav aria-label="Onboarding progress"><p className="rv-onboarding-count">Step {step+1} of {steps.length}</p><ol>{steps.map((label,index)=><li key={label} aria-current={index===step?"step":undefined} data-testid={`onboard-step-${keys[index]!}`}><span>{index+1}</span>{label}{done[index]&&<em className="rv-step-done"> Done</em>}</li>)}</ol></nav><div className="rv-onboarding-workspace">{installations.isPending?<Skeleton label="Checking your GitHub connection"/>:installations.isError?<><p role="alert">Couldn't check your GitHub connection.</p><Button onClick={()=>{void installations.refetch();}}>Try again</Button></>:step===0?<ConnectGithubStep requested={githubOutcome==="requested"} done={githubDone} refresh={()=>{void installations.refetch();void connections.refetch();}}/>:extra==="slack"?<><AddToSlackStep/><Button variant="primary" data-testid="onboard-continue-repos-slack" onClick={()=>go(1)}>Continue to repos</Button></>:extra==="ai"?<AiSpendStep key={`${me.data.org.orgId}:${me.data.developer.id}:${me.data.developer.orgRole}`} orgId={me.data.org.orgId} company={me.data.org.name} role={me.data.developer.orgRole==="owner"?"owner":"admin"} developerId={me.data.developer.id} onSaved={()=>go(1)} onContinue={()=>go(1)}/>:/^org_(?:plg1|inv1)[0-9a-z]{16}$/u.test(me.data.org.orgId)?<PublicRepository onCreated={name=>{void navigate("/app/projects/"+encodeURIComponent(name));}}/>:<RepositoriesStep installations={active} onCreated={name=>{void navigate("/app/projects/"+encodeURIComponent(name));}}/>}</div></section>;
}
