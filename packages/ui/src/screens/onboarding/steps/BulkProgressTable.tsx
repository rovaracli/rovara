import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { setupChecklistKey, useSetupChecklistApi } from "../../../api/setup-checklist.js";
import { environmentKey, GET_READY_WAITING_REFRESH_MS, useEnvironmentApi } from "../../../api/environment.js";
import { getReadyPendingLine } from "../../project/environment/environment-text.js";
import { Button } from "../../../design/Button.js";
import { DataTable, type Column } from "../../../design/DataTable.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { checklistHref, refusalWords, retryable } from "./repo-choice.js";
export type BulkRow = { repository: string; outcome: string; project?: string; reason?: string; [other: string]: unknown };
/** The Setup cell of a created project: the run's real state in plain words. Until the read answers, and when it cannot be read, the cell says so and never claims the project waits on a person. */
export function SetupCell({ project }: { project: string }) {
 const api = useSetupChecklistApi(), environmentApi = useEnvironmentApi();
 // Batch C, C5: a bulk create leaves each project's Get ready to the one-minute start pass. Code says so on the project's environment read (`getReady`), and this cell says it too instead of "No setup needed yet". A failed read says nothing of it.
 const environment = useQuery({ queryKey: environmentKey(project), queryFn: () => environmentApi.read(project), retry: false, staleTime: 15_000, refetchInterval: query => query.state.data?.getReady?.state === "waiting" ? GET_READY_WAITING_REFRESH_MS : false });
 const waiting = environment.data?.getReady?.state === "waiting";
 const status = useQuery({ queryKey: setupChecklistKey(project), queryFn: () => api.status(project), retry: false, staleTime: 15_000, refetchInterval: waiting ? GET_READY_WAITING_REFRESH_MS : false });
 const run = status.data?.setupRun.status, pending = run === "running" || run === "ready" || run === "failed" ? undefined : getReadyPendingLine(environment.data?.getReady);
 const words = pending ?? (status.isPending ? "Checking setup" : run === "running" ? "Getting ready now" : run === "ready" ? "Ready" : run === "failed" ? "Setup needs a look" : status.isError ? "Rovara sets this project up by itself" : "No setup needed yet");
 return <span data-testid="bulk-setup-state" data-run={run} {...(pending === undefined ? {} : { "data-get-ready": environment.data?.getReady?.state })}>{pending === undefined ? words : <VisibleText text={words} />}</span>;
}
/**
 * The bulk progress table (guided onboarding PR 10): one row per repository, the project it made (or why it made none), its setup state and the next step.
 * Code starts Get ready itself when a project is created, so the Setup cell says where that run stands (read from the project's setup status, Code's own result), never "Waiting for setup" for a run nobody has to start.
 */
export function BulkProgressTable({rows,busy,error,onRetry,onPickAgain,onSetUp}:{rows:readonly BulkRow[];busy:boolean;error?:string|undefined;onRetry:()=>void;onPickAgain:(repository:string)=>void;onSetUp:(project:string)=>void}){
 const made=(row:BulkRow)=>row.outcome==="created"&&typeof row.project==="string"?row.project:undefined,why=(row:BulkRow)=>typeof row.reason==="string"?row.reason:"";
 const created=rows.flatMap(row=>made(row)===undefined?[]:[made(row)!]),again=rows.some(row=>made(row)===undefined&&retryable(why(row)));
 const columns:Column<BulkRow>[]=[
  {key:"project",title:"Project",render:row=>made(row)!==undefined?<><strong><VisibleText text={made(row)!}/></strong> <span className="rv-muted">from <VisibleText text={row.repository}/></span></>:<><VisibleText text={row.repository}/> <span className="rv-muted">(not created)</span></>},
  {key:"setup",title:"Setup",render:row=>made(row)!==undefined?<SetupCell project={made(row)!}/>:<span role="status"><VisibleText text={refusalWords(why(row))}/></span>},
  {key:"next",title:"Next step",render:row=>made(row)!==undefined?<Link to={checklistHref(made(row)!)}>Open <VisibleText text={made(row)!}/></Link>:why(row)==="name_taken"?<Button onClick={()=>onPickAgain(row.repository)}>Create it on its own with another name</Button>:retryable(why(row))?"Try again below":"Check the GitHub connection, then choose it again"},
 ];
 return <section aria-label="Projects created" data-testid="bulk-progress"><h3>{created.length===rows.length?"Your projects are created":`${String(created.length)} of ${String(rows.length)} projects created`}</h3><DataTable caption="Projects from your repositories" columns={columns} rows={rows} rowKey={row=>row.repository}/><p>{created.length>0?"Rovara gets each project ready by itself. Open one to see how it is going.":"Nothing was created."}</p>{created[0]!==undefined&&<Button variant="primary" onClick={()=>onSetUp(created[0]!)}>Open the first project</Button>}{again&&<Button busy={busy} onClick={onRetry}>Try the rest again</Button>}{error&&<p role="alert"><VisibleText text={error}/></p>}</section>;
}
