import { HOW_WE_WORK_REVIEWER_NOTE } from "@agentx/contracts/web";
import { Link, useSearchParams } from "react-router";
import { servedReadState } from "../../api/served-read.js";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { ReadState } from "./ReadState.js";
import { readNotOffered } from "./not-offered.js";
import { Fact, Row, Rows, when } from "./parts.js";
import { VisibleText } from "../../design/VisibleText.js";
import { NewerRovaraCodeNotice } from "../project/NewerRovaraCodeNotice.js";
import { PipelineRail } from "./PipelineRail.js";
import { RuleList, StepPanel } from "./StepPanel.js";
import { buildSteps, checkGroups, DEFAULT_STEP, isStepId, sourceTag, type RuleEntry } from "./pipeline-model.js";
// These are reported playbook values, not inferred company defaults or task receipts.
const designModes: Record<string, string> = { always: "On for new tasks", auto: "When the task needs design decisions", never: "Off for new tasks" };
/** The Design review row of the project-wide rules: the current playbook value. Hidden when this install does not report it, or reports nothing to show; a failed read draws the read's own error. */
function DesignReviewRow({ project }: { project: string }) {
 const { api } = useReadContext(), read = useAreaRead([project, "playbook"], () => api.playbook(project)), data = servedReadState(read).data;
 const setting = data === undefined ? undefined : data.designReviewAllowed === false ? "Not enabled for this company." : data.playbook.designReview === undefined ? undefined : designModes[data.playbook.designReview.mode];
 if (readNotOffered(read) || (read.isSuccess && read.failureCount === 0 && setting === undefined)) return null;
 return <Row label="Design review" summary="Applies to new tasks">
  <ReadState read={read} refName="PLAYBOOK" unavailable={null}>{() => <Fact>{setting}</Fact>}</ReadState>
  {setting !== undefined && <p className="g4-quiet">Already-started tasks keep the choices they started with.</p>}
 </Row>;
}
type How = ReturnType<typeof useHow>["data"] & object;
function useHow(project: string) { const { api } = useReadContext();return useAreaRead([project, "how"], () => api.how(project)); }
const isAdmin = (role: string) => role === "owner" || role === "admin";

/** The version line: which version of the project's rules runs, and when and by whom it last changed, when the install says. */
function VersionLine({ data }: { data: How }) {
 const { api } = useReadContext(), [params] = useSearchParams(), history = useAreaRead(["history", data.process.agentId], () => api.history(data.process.agentId));
 const current = history.data?.versions.find(version => version.current === true) ?? (history.data === undefined ? undefined : [...history.data.versions].sort((a, b) => b.version - a.version)[0]);
 const shown = data.process.kind === "builtin" || data.process.version === undefined ? "Rovara defaults · no project changes yet" : `Version ${data.process.version}`;
 const changed = data.process.kind === "builtin" || current?.publishedAt === undefined ? "" : ` · changed ${when(current.publishedAt)}${current.publishedBy === undefined ? "" : " by " + current.publishedBy}`;
 return <span className="hww-ver"><VisibleText text={shown + changed} />{!readNotOffered(history) && <> · <Link to={{ search: "?" + params.toString(), hash: "#history" }}>History</Link></>}</span>;
}
/** Project-wide rules and the design-review setting: what applies to the project as a whole. */
function WholeProject({ data, project, admin }: { data: How; project: string; admin: boolean }) {
 const rules: RuleEntry[] = data.rules.map(rule => ({ text: rule.value, tag: sourceTag(rule), source: rule.source }));
 return <section className="hww-whole" aria-labelledby="hww-whole-title"><h3 id="hww-whole-title">Rules for the whole project</h3>
  {rules.length === 0 ? <p className="hww-quiet">No project rules yet.</p> : <><p className="hww-quiet">{HOW_WE_WORK_REVIEWER_NOTE}</p><RuleList rules={rules} admin={admin} label="Project-wide rules" /></>}
  <Rows><DesignReviewRow project={project} /></Rows>
 </section>;
}
function Pipeline({ data, project, canSetUpChecks }: { data: How; project: string; canSetUpChecks: boolean }) {
 const { api, role } = useReadContext(), admin = isAdmin(role), [params] = useSearchParams();
 const models = useAreaRead([project, "models"], () => api.models(project)), environment = useAreaRead([project, "environment"], () => api.environment(project));
 const company = useAreaRead(["company-models"], () => api.companyModels()), steps = buildSteps(data, models.data, company.data), groups = environment.data === undefined ? undefined : checkGroups(environment.data);
 const asked = params.get("step"), current = isStepId(asked) ? asked : DEFAULT_STEP, step = steps.find(one => one.id === current)!;
 const reviews = steps.find(one => one.id === "review")?.models?.length ?? 0;
 const approving = steps.filter(one => one.approves.length > 0).map(one => one.name);
 return <section className="hww-pipeline" id="how-a-task-runs" aria-labelledby="hww-pipeline-title">
  <div className="hww-intro"><div><h2 id="hww-pipeline-title">How a task runs here</h2><p className="hww-quiet">Every task goes through these seven steps. Pick a step to see its AI model, its rules and its checks.</p></div><VersionLine data={data} /></div>
  {data.process.update !== undefined && <div className="g4-newer"><NewerRovaraCodeNotice update={data.process.update} agentId={undefined} canEdit={false} disabled onMoved={async () => undefined} /></div>}
  <WholeProject data={data} project={project} admin={admin} />
  <PipelineRail steps={steps} current={current} groups={groups} reviews={reviews} />
  {approving.length > 0 && <p className="hww-person">A person approves at: {approving.join(", ")}.</p>}
  <StepPanel step={step} groups={groups} admin={admin} canSetUpChecks={canSetUpChecks} modelsState={models.data !== undefined ? "ok" : models.isPending ? "loading" : readNotOffered(models) ? "off" : "failed"} />
  {admin && <p className="hww-foot"><span>Set for the whole company:</span> <Link to="/app/admin/ai-spending#ai-models">AI models for each step</Link> <Link to="/app/admin/how-we-work">Company rules</Link></p>}
 </section>;
}
/** The task pipeline: the project's process as seven steps with the model, rules and checks of the chosen one. */
export function ProjectHowWeWorkReadScreen({ project, canEditSettings = false }: { project: string; repository?: { fullName: string; defaultBranch: string } | undefined; /** The person may edit the project (offers "Set up checks" on the Check step). */ canEditSettings?: boolean }) {
 const read = useHow(project);
 return <ReadState read={read} scope="page" refName="PROJECT-HOW">{data => <Pipeline data={data} project={project} canSetUpChecks={canEditSettings} />}</ReadState>;
}
