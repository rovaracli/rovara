import { servedReadState } from "../../api/served-read.js";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { ReadState } from "./ReadState.js";
import { readNotOffered } from "./not-offered.js";
import { RuleText, ruleLines } from "./RuleText.js";
import { RuleHistoryRail } from "./RuleHistoryReadPanel.js";
import { Block, Fact, Held, Row, Rows } from "./parts.js";
import { VisibleText } from "../../design/VisibleText.js";
import { Link } from "react-router";
import { stageDomId } from "../project/stage-dom-id.js";
import { LearningSection } from "../project/LearningSection.js";
import { NewerRovaraCodeNotice } from "../project/NewerRovaraCodeNotice.js";
// These are reported playbook values, not inferred company defaults or task receipts.
const designModes: Record<string, string> = { always: "On for new tasks", auto: "When the task needs design decisions", never: "Off for new tasks" };
/** The Design review row of the rules: the current playbook value. Hidden when this install does not report it, or reports nothing to show; a failed read draws the read's own error. */
function DesignReviewRow({ project }: { project: string }) {
 const { api } = useReadContext(), read = useAreaRead([project, "playbook"], () => api.playbook(project)), data = servedReadState(read).data;
 const setting = data === undefined ? undefined : data.designReviewAllowed === false ? "Not enabled for this company." : data.playbook.designReview === undefined ? undefined : designModes[data.playbook.designReview.mode];
 if (readNotOffered(read) || (read.isSuccess && read.failureCount === 0 && setting === undefined)) return null;
 return <Row label="Design review" summary="Applies to new tasks">
  <ReadState read={read} refName="PLAYBOOK" unavailable={null}>{() => <Fact>{setting}</Fact>}</ReadState>
  {setting !== undefined && <p className="g4-quiet">Already-started tasks keep the choices they started with.</p>}
 </Row>;
}
const sources: Record<string, string> = { rovara: "Rovara default", company: "Company", project: "Project" };
const source = (key: string) => sources[key] ?? "Source: can’t tell yet";
const NO_RULES = "No project rules yet. Add them in .rovara/playbook.yaml.";
const NO_STEP_RULES = "No extra rules for this step.";
const gist = (text: string) => ruleLines(text)[0]?.text ?? text;
type How = ReturnType<typeof useHow>["data"] & object;
function useHow(project: string) { const { api } = useReadContext();return useAreaRead([project, "how"], () => api.how(project)); }
/** The stage rows. A step with nothing to show (no rules, checks, evidence or new note) is left out instead of saying so. */
function stageRows(data: How) {
 const notes = new Set<string>(), first = data.stages.findIndex(one => one.knows.instructions.length + one.checked.items.length + one.evidence.items.length > 0);
 return data.stages.flatMap((stage, index) => {
  const note = stage.knows.note !== undefined && !notes.has(stage.knows.note) ? stage.knows.note : undefined;
  if (note !== undefined) notes.add(note);
  const has = stage.knows.instructions.length + stage.checked.items.length + stage.evidence.items.length > 0;
  if (!has && note === undefined) return [];
  const summary = stage.knows.instructions[0] !== undefined ? gist(stage.knows.instructions[0].value) : stage.checked.items[0] !== undefined ? "Check: " + stage.checked.items[0].value : stage.evidence.items[0] !== undefined ? "Evidence: " + stage.evidence.items[0].value : NO_STEP_RULES;
  return [<Row key={stage.id} headingId={stageDomId(stage.id) + "-title"} label={stage.name} {...(index === first ? { open: true } : {})} summary={summary}>
   {stage.knows.instructions.length === 0 ? (stage.checked.items.length + stage.evidence.items.length === 0 && <Held>{NO_STEP_RULES}</Held>) : stage.knows.instructions.map((entry, i) => <Fact key={i} block from={source(entry.source)}><RuleText text={entry.value} /></Fact>)}
   {note !== undefined && <p className="g4-quiet"><VisibleText text={note} /></p>}
   {stage.checked.items.map((item, i) => <Fact key={"check" + i}>Check: <VisibleText text={item.value} /></Fact>)}
   {stage.evidence.items.map((item, i) => <Fact key={"evidence" + i}>Evidence: <VisibleText text={item.value} /></Fact>)}
  </Row>];
 });
}
/** Rules: the project's process as rows, with the served rule versions beside them (below them on a phone). */
export function ProjectHowWeWorkReadScreen({ project, repository }: { project: string; repository?: { fullName: string; defaultBranch: string } | undefined }) {
 const read = useHow(project);
 return <ReadState read={read} scope="page" refName="PROJECT-HOW">{data => <RulesPage data={data} project={project} repository={repository} />}</ReadState>;
}
function RulesPage({ data, project, repository }: { data: How; project: string; repository?: { fullName: string; defaultBranch: string } | undefined }) {
 const { api } = useReadContext(), history = useAreaRead(["history", data.process.agentId], () => api.history(data.process.agentId)), railOff = readNotOffered(history);
 return <div className={railOff ? "g4-split g4-solo" : "g4-split"}>
  <Block id="g4-rules" title="Rules for every task in this project" meta={<>{data.process.kind === "builtin" ? "Rovara Code defaults" : data.process.kind === "project_process" ? "Project process" : "Process: can’t tell yet"}{data.process.version !== undefined && <> · Version {data.process.version}</>}</>}>
   {data.process.update !== undefined && <div className="g4-newer"><NewerRovaraCodeNotice update={data.process.update} agentId={undefined} canEdit={false} disabled onMoved={async () => undefined} /></div>}
   <Rows>
    <Row label="Project rules" summary={data.rules[0] === undefined ? NO_RULES : gist(data.rules[0].value)}>{data.rules.length === 0 ? <Held>{NO_RULES}</Held> : data.rules.map((rule, i) => <Fact key={i} block from={source(rule.source)}><RuleText text={rule.value} /></Fact>)}</Row>
    {stageRows(data)}
    <DesignReviewRow project={project} />
   </Rows>
   <p className="g4-links"><Link to="/app/admin/ai-spending#ai-models">AI models for each step</Link> are managed for the company. {repository === undefined ? "To change these rules, edit .rovara/playbook.yaml in your repo." : <>To change these rules, <a href={`https://github.com/${repository.fullName}/blob/${encodeURIComponent(repository.defaultBranch)}/.rovara/playbook.yaml`} target="_blank" rel="noopener noreferrer">edit .rovara/playbook.yaml in your repo</a>.</>} Company rules apply on top of these and can&#8217;t be loosened here.</p>
  </Block>
  <div className="g4-suggested"><LearningSection project={project} /></div>
  {!railOff && <RuleHistoryRail agentId={data.process.agentId} />}
 </div>;
}
