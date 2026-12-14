// Guided onboarding PR 9 (design section 1 "Project setup checklist"; DEC 254j, 254k, 254l): one project's checklist, shown on the project's page until it is
// finished. Every row is read from Code's real state (Code #841, through Cloud), never from a saved wizard position, so it is right after a reload, on another
// device and for a second admin. One required thing at a time: the next required row is open, the others are collapsed with their state. Invite teammates is
// optional ("Set up later" marks it "Skipped (optional)", which still counts toward 100%). A person who can't change the project (not a company owner or admin,
// not the project's admin) sees it read-only with "Ask your company's admins to finish setup". The setup run, the AI evals, the Slack channel and the Linear team
// are not here any more (owner 2026-11-29: tasks run without setup; Slack, Linear and the optional extras live on the project's Settings tab).
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SessionIdSchema, type ProjectSetupChecklist, type SetupRowState, type SetupSkippableRow } from "@agentx/contracts/web";
import { useEnvironment, useEnvironmentRun } from "../../api/environment.js";
import { checklistAbsent, checklistProgress, fixedSetupWords, setupChecklistKey, useSetupChecklistApi, type ChecklistRow } from "../../api/setup-checklist.js";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";
import { StatusPill } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { CompanySetupLine } from "./CompanySetupLine.js";
import { ChooseAiRow } from "./ChooseAiRow.js";
import { lastRunFailure, lastRunLine } from "./setup-run-words.js";
import { useSlackRowBody } from "../connect/SlackConnect.js";
import "./checklist.css";

/** The checklist's own address on the project page (`/app/projects/<p>#setup-checklist`). */
export const CHECKLIST_ID = "setup-checklist";
/** The words and tone each row state shows (design: Done, Needs you, Running, Optional, Failed; plus "Skipped (optional)"). */
export const ROW_STATE_WORDS: Readonly<Record<SetupRowState, { label: string; tone: "ok" | "wait" | "run" | "idle" | "bad" }>> = Object.freeze({
 done: { label: "Done", tone: "ok" }, needs_you: { label: "Needs you", tone: "wait" }, running: { label: "Running", tone: "run" },
 optional: { label: "Optional", tone: "idle" }, skipped: { label: "Skipped (optional)", tone: "idle" }, failed: { label: "Failed", tone: "bad" },
});
type ShownRow = ChecklistRow;
const ROW_TITLES: Readonly<Record<ShownRow, string>> = Object.freeze({ repos: "Repos", aiAndSpend: "AI for your agents", invites: "Invite teammates", firstTask: "Start your first task" });
/** What the AI row says while no AI can be called (setup review G6). */
export const AI_NEEDS_YOU = "Needs you: connect an AI key or choose Rovara's AI";

function Row({ name, state, open, children }: { name: ShownRow | "slack"; state: SetupRowState; open: boolean; children: ReactNode }) {
 const words = ROW_STATE_WORDS[state];
 return <li className="rv-checklist-row" data-testid={`checklist-row-${name}`} data-state={state}>
  <details open={open}>
   <summary><span className="rv-checklist-title">{name === "slack" ? "Add Rovara to Slack" : ROW_TITLES[name]}</span> <StatusPill tone={words.tone} label={words.label} /></summary>
   <div className="rv-checklist-body">{children}</div>
  </details>
 </li>;
}

/** AUTH-P1 (item 19): the optional Slack row. Nothing at all while a workspace is connected or its state can't be read (Company, Connections always has it). */
export function SlackRow() {
 const body = useSlackRowBody();
 return body === null ? null : <Row name="slack" state="optional" open={false}>{body}</Row>;
}

/**
 * While the project's Get ready run is going, a link to its live view: the run's session page (`/app/sessions/<id>`) when Code names a session id that is one, else the task's own address (`/t/<taskId>`, which finds the
 * task's session). A task id is never put where a session id goes: that address opens nothing. Mounted only while the checklist says the run is running, so a finished project reads nothing extra. Nothing is drawn
 * until the run names an id, or when Code does not serve the run.
 */
function WatchSetup({ project }: { project: string }) {
 const run = useEnvironmentRun(project), going = run.data?.status === "running" ? run.data : undefined;
 const session = going?.sessionId !== undefined && SessionIdSchema.safeParse(going.sessionId).success ? going.sessionId : undefined;
 const to = session !== undefined ? `/app/sessions/${encodeURIComponent(session)}` : going?.taskId === undefined ? undefined : `/t/${encodeURIComponent(going.taskId)}`;
 return to === undefined ? null : <p><Link data-testid="checklist-watch-setup" to={to}>Watch it</Link></p>;
}

/** Shown to a person who can't change the project: no admin is named, because the company member list is admin-only on Code (a plain member is answered 404 by design) and is never asked for. */
function AdminNames() {
 return <p data-testid="checklist-ask-admins">Ask your company's admins to finish setup.</p>;
}

/** The project's setup checklist. `place` "project": shown on the project page, and nothing once every row is done or skipped. */
export function ProjectChecklist({ project, place = "project", canStartWork, hasOpenTask }: { project: string; place?: "project" | "onboard"; /** The page's own say-so that this reader may start work (the project overview's `you.canStartWork`). With it, a first task is never held back by a step that is only optional. */ canStartWork?: boolean; /** The project page sees a task of this person's that is queued or running. Code's checklist counts only tasks it has started, so a task waiting in line would leave "Start your first task" asking for a task that already exists: any task marks the step Done. */ hasOpenTask?: boolean }) {
 const api = useSetupChecklistApi(), query = useQueryClient(), environment = useEnvironment(project), navigate = useNavigate();
 const status = useQuery({ queryKey: setupChecklistKey(project), queryFn: () => api.status(project), retry: false });
 const [busy, setBusy] = useState<SetupSkippableRow>(), [error, setError] = useState<string>();
 if (status.isError && checklistAbsent(status.error)) return null;
 if (status.isPending) return <Skeleton label="Loading the setup checklist" />;
 if (status.isError) return <section className="rv-checklist" aria-label="Finish setting up"><p role="status" data-testid="checklist-read-error"><VisibleText text={fixedSetupWords(status.error, "The project's setup couldn't be read just now. Try again.")} /></p><Button onClick={() => { void status.refetch(); }}>Try again</Button></section>;
 const data: ProjectSetupChecklist = hasOpenTask === true && status.data.firstTask.state !== "done" ? { ...status.data, firstTask: { ...status.data.firstTask, state: "done", hasTask: true } } : status.data;
 const canChange = data.viewer.canSkip, admin = data.viewer.companyRole === "owner" || data.viewer.companyRole === "admin";
 const progress = checklistProgress(data);
 // A finished checklist leaves the project page, and so does one with only the optional Invite row left (nothing is owed).
 if ((progress.percent >= 100 || progress.next === undefined) && place === "project") return null;
 const refresh = () => { void query.invalidateQueries({ queryKey: setupChecklistKey(project) }); };
 async function skip(row: SetupSkippableRow, skipped: boolean) {
  setBusy(row); setError(undefined);
  try { await api.skip(project, row, skipped); refresh(); }
  catch (caught) { setError(fixedSetupWords(caught, "That couldn't be saved just now. Try again.")); }
  finally { setBusy(undefined); }
 }
 const next = progress.next, saved = environment.data?.repos.filter(repo => repo.state === "set_up").length, repoCount = environment.data?.repos.length;
 // Repos is Done once they are connected; whether their install setup is saved is the Environment tab's story, said here in its words and never a step that blocks the first task (tasks run without it).
 const environmentLine = saved === undefined || repoCount === undefined || repoCount === 0 ? undefined : saved === repoCount ? "Install setup: saved." : saved === 0 ? `Install setup: not saved yet. ${lastRunLine(data.setupRun)} Tasks still run.` : `Install setup: saved for ${String(saved)} of ${String(repoCount)} repos.`;
 // Code starts Get ready when a project is created, so until a setup is saved the page says what that run did (its real result), never "Everything needed is done" beside an Environment that says "Not saved".
 const needsSetup = saved !== undefined && repoCount !== undefined && repoCount > 0 && saved === 0;
 const startable = data.firstTask.canStart || (canStartWork === true && next === "firstTask");
 const open = (row: ShownRow) => row === next || (row === "invites" && data.invites.state === "optional" && canChange);
 return <section className="rv-checklist" id={CHECKLIST_ID} aria-labelledby="rv-checklist-heading" data-testid="project-checklist">
  <header className="rv-checklist-head">
   <h2 id="rv-checklist-heading">{progress.percent >= 100 ? "Setup finished" : "Finish setting up"}</h2>
   <p className="rv-checklist-progress" data-testid="checklist-progress"><progress max={100} value={progress.percent} aria-label="Setup progress" /> {progress.percent}% done ({progress.done} of {progress.total})</p>
  </header>
  {admin && <CompanySetupLine />}
  {!canChange && <AdminNames />}
  {error !== undefined && <p role="alert" data-testid="checklist-error"><VisibleText text={error} /></p>}
  <ol className="rv-checklist-rows">
   <Row name="repos" state={data.repos.state} open={open("repos")}>
    {data.repos.items.length === 0 ? <p>No repos in this project yet.</p> : <ul className="rv-checklist-chips" aria-label="Repos in this project">{data.repos.items.map(repo => <li key={repo.name}><VisibleText text={repo.fullName ?? repo.name} /></li>)}</ul>}
    {environmentLine !== undefined && <p data-testid="checklist-environment">{environmentLine} <Link to={`/app/projects/${encodeURIComponent(project)}?tab=setup`}>Open Setup</Link></p>}
   </Row>
   {/* L4-T2 (D10): the project's "AI and spend limit" row is gone. This row shows only when no AI can be called (Code's or Cloud's `needs_you`), and says what to do about it. */}
   {data.aiAndSpend.state !== "done" && <Row name="aiAndSpend" state={data.aiAndSpend.state} open={open("aiAndSpend")}>
    <p data-testid="checklist-ai-needs-you"><strong>{AI_NEEDS_YOU}</strong></p>
    {admin ? <p><Link className="rv-button rv-button-primary" to="/app/admin/agent-ai">Connect an AI</Link></p> : <p className="rv-muted">Ask your company's admins to connect an AI key or choose Rovara's AI.</p>}
   </Row>}
   {/* AI-ALLOWANCE 1214: choosing the AI is a visible step for an owner or admin, never one that counts toward progress or holds a start. */}
   {admin && <ChooseAiRow />}
   {/* AUTH-P1 (item 19): Slack is an optional row here, for an owner or admin, until a workspace is connected. It is not one of the rows that count. */}
   {admin && <SlackRow />}
   <Row name="invites" state={data.invites.state} open={open("invites")}>
    {data.invites.state === "skipped" ? <><p>Skipped. You can invite teammates any time.</p>{canChange && <Button busy={busy === "invites"} onClick={() => { void skip("invites", false); }}>Invite now</Button>}</>
     : <><p>Bring teammates in with an invite link.</p><div className="rv-connect-actions">{admin && <Link className="rv-button" to="/app/admin/invites">Invite teammates</Link>}{canChange && data.invites.state === "optional" && <Button busy={busy === "invites"} data-testid="checklist-skip-invites" onClick={() => { void skip("invites", true); }}>Set up later</Button>}</div></>}
   </Row>
   <Row name="firstTask" state={data.firstTask.state} open={open("firstTask")}>
    {data.firstTask.hasTask ? <p>Work has started here.</p> : startable ? <>{needsSetup ? <><p data-testid="checklist-next-setup">Next: set up the project. {lastRunLine(data.setupRun)}{lastRunFailure(data.setupRun) === undefined ? null : <> <VisibleText text={lastRunFailure(data.setupRun)!} /></>} Setup installs the repos' dependencies so tasks can run checks.</p><div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}><Button variant="primary" data-testid="checklist-set-up" onClick={() => { void navigate(`/app/projects/${encodeURIComponent(project)}?tab=setup`); }}>Set up the project</Button><Button data-testid="checklist-start-task" onClick={() => { void navigate(`/app/projects/${encodeURIComponent(project)}#start-work`); }}>Start a task without setup</Button></div>{data.setupRun.status === "running" && <WatchSetup project={project} />}</> : <><p>Everything needed is done.</p><Link className="rv-button rv-button-primary" data-testid="checklist-start-task" to={`/app/projects/${encodeURIComponent(project)}#start-work`}>Start your first task</Link></>}</> : <p>Finish the steps above first.</p>}
   </Row>
  </ol>
 </section>;
}
