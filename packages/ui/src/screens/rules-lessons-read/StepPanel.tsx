import { Link } from "react-router";
import { HOW_WE_WORK_NO_CHECKS_WORDS } from "@agentx/contracts/web";
import { AmberNotice } from "../../design/AmberNotice.js";
import { VisibleText } from "../../design/VisibleText.js";
import { RuleText } from "./RuleText.js";
import { checkTotal, type CheckedLine, type CheckGroup, type ModelFact, type RuleEntry, type Step } from "./pipeline-model.js";
import { useRuleViewer } from "./rule-context.js";

const MODELS_HREF = "/app/admin/ai-spending#ai-models", COMPANY_RULES_HREF = "/app/admin/how-we-work";
const toneClass = (tone: RuleEntry["tag"]["tone"]) => "hww-tag hww-tag-" + tone;
export const SourceTag = ({ tag }: { tag: RuleEntry["tag"] }) => <span className={toneClass(tag.tone)} title={tag.title}>{tag.text}</span>;

export const READ_ONLY_HINT = "Change this in the repository.", CANNOT_EDIT_HINT = "Only a project admin or a company owner or admin can change this.", ALL_REPOS = "All repos";
/** The address of a rule's row, so an overlap note can link to the other rule. */
export const ruleAnchor = (key: string) => "hww-rule-" + key;
/**
 * One rule: where it is from (a company rule says it is locked and points owners and admins to where it is set; a project rule on a hosted project says the repository's file or Rovara), then its words (folded to a few
 * lines with "Show all"). A rule of the repository's file is read only here, with the hint; a rule kept in Rovara can be changed by a project admin or a company owner or admin. A rule that overlaps one of the other
 * home says so and links to it. A project with more than one repository says which one a rule is for.
 */
function RuleRow({ rule, admin }: { rule: RuleEntry; admin: boolean }) {
 const viewer = useRuleViewer(), repoLabel = viewer.multiRepo && rule.from !== undefined ? (rule.repo === undefined ? ALL_REPOS : "Repo: " + rule.repo) : undefined;
 return <li className="hww-rule" id={ruleAnchor(rule.key)}><span><SourceTag tag={rule.tag} /></span><div><RuleText text={rule.text} />
  {(repoLabel !== undefined || rule.overlap !== undefined || rule.from === "repo" || (rule.from === "app" && !viewer.canEdit)) && <p className="hww-rule-meta">
   {repoLabel !== undefined && <span className="hww-repo" data-testid="rule-repo"><VisibleText text={repoLabel} /></span>}
   {rule.overlap !== undefined && <span className="hww-overlap" data-testid="rule-overlap">{rule.overlap.text} <a href={"#" + ruleAnchor(rule.overlap.to)} onClick={event => { event.preventDefault();document.getElementById(ruleAnchor(rule.overlap!.to))?.scrollIntoView?.({ block: "center" }); }}>{rule.overlap.link}</a></span>}
   {rule.from === "repo" && <span className="hww-quiet" data-testid="rule-readonly">{READ_ONLY_HINT}</span>}
   {rule.from === "app" && !viewer.canEdit && <span className="hww-quiet" data-testid="rule-cannot-edit">{CANNOT_EDIT_HINT}</span>}
  </p>}</div>
  <span className="hww-rule-act">{rule.source === "company" && (admin ? <Link to={COMPANY_RULES_HREF}>Company rules</Link> : <span className="hww-quiet">Set by your company</span>)}
   {rule.from === "app" && viewer.canEdit && <button type="button" className="hww-edit" onClick={viewer.edit} aria-label={"Edit rules kept in Rovara: " + visibleRuleName(rule)}>Edit</button>}</span></li>;
}
/** A short name of a rule for a button's label: its first words. */
const visibleRuleName = (rule: RuleEntry): string => { const words = rule.text.trim().split(/\s+/u).slice(0, 6).join(" ");return words.length < rule.text.trim().length ? words + "..." : words; };
/** Company and project rules show in full; Rovara's own defaults show the first, and the rest behind one line. */
export function RuleList({ rules, admin, label }: { rules: readonly RuleEntry[]; admin: boolean; label: string }) {
 const defaults = rules.filter(rule => rule.source === "rovara"), shown = rules.filter(rule => rule.source !== "rovara"), first = defaults.slice(0, 1), more = defaults.slice(1);
 return <ul className="hww-rules" aria-label={label}>
  {shown.map((rule, index) => <RuleRow key={"s" + index} rule={rule} admin={admin} />)}
  {first.map((rule, index) => <RuleRow key={"d" + index} rule={rule} admin={admin} />)}
  {more.length > 0 && <li className="hww-more"><details><summary>Show {more.length} more Rovara {more.length === 1 ? "default" : "defaults"}</summary><ul className="hww-rules" aria-label="More Rovara defaults">{more.map((rule, index) => <RuleRow key={index} rule={rule} admin={admin} />)}</ul></details></li>}
 </ul>;
}
export type ModelsState = "ok" | "loading" | "off" | "failed";
function ModelRow({ step, admin, state }: { step: Step; admin: boolean; state: ModelsState }) {
 // While the model read is on its way, or this install does not serve it, the row says nothing: a "can't tell" line would claim something the page does not know.
 if (!step.noModel && state !== "ok" && state !== "failed" && (step.models === undefined || step.models.length === 0)) return null;
 return <div className="hww-row"><h4>AI model</h4><div className="hww-model">
  {step.noModel ? <><b>None.</b><span>This step runs your commands. If a check fails, Build fixes it.</span></>
   : step.models === undefined || step.models.length === 0 ? <span className="hww-quiet">Can’t tell yet which model runs this step.</span>
   : step.models.map((model: ModelFact) => <span key={model.stage} className="hww-model-one">
     {step.models!.length > 1 && <span className="hww-quiet">{model.stage === "security_review" ? "Security review" : "Code review"}</span>}
     <b><VisibleText text={model.label} /></b>{model.thinking !== null && <span className="hww-quiet">Thinking: {model.thinking}</span>}<span className={model.locked ? "hww-tag hww-tag-company" : "hww-tag hww-tag-company-soft"}>{model.by}</span></span>)}
  {!step.noModel && admin && <Link to={MODELS_HREF}>Change in Administration &gt; AI and spending</Link>}
 </div></div>;
}
const projectRules = (rules: readonly RuleEntry[]) => rules.filter(rule => rule.source === "project" || /file|playbook/iu.test(rule.source));
/** The checks the project's rules list, each with the repository it is for when the rule names one (and the project has more than one). */
function CheckedList({ items, multiRepo }: { items: readonly CheckedLine[]; multiRepo: boolean }) {
 return <ul>{items.map(line => <li key={(line.repo ?? "") + "|" + line.text}><VisibleText text={line.text} />{multiRepo && line.repo !== undefined && <> <span className="hww-repo" data-testid="check-repo"><VisibleText text={"Repo: " + line.repo} /></span></>}</li>)}</ul>;
}
function ChecksTable({ groups, step, multiRepo, setUpChecks }: { groups: readonly CheckGroup[] | undefined; step: Step; multiRepo: boolean; setUpChecks: boolean }) {
 const total = groups === undefined ? 0 : checkTotal(groups), repos = groups?.filter(group => group.checks.length > 0).length ?? 0, notReady = (groups?.length ?? 0) - repos;
 return <div className="hww-row"><h4>Checks<small>{groups === undefined ? "" : <>{total} required<br />in {repos} {repos === 1 ? "repo" : "repos"}{notReady > 0 && <><br />{notReady} {notReady === 1 ? "repo" : "repos"} not set up</>}</>}</small></h4><div>
  {groups !== undefined && groups.length > 0 && <table className="hww-checks"><caption className="hww-sr">Required checks, by repo</caption><thead><tr><th scope="col">Repo</th><th scope="col">Required checks</th><th scope="col">Found in</th></tr></thead><tbody>
   {groups.map(group => <tr key={group.repo}><th scope="row"><VisibleText text={group.repo} /></th>
    <td>{group.state === "checks" ? group.checks.map(check => <span key={check.label} className="hww-tag"><VisibleText text={check.label} /></span>)
     : <span className="hww-quiet">{group.state === "not_set_up" ? "Not set up yet." : "No checks saved."} <Link to={{ search: "?tab=environment" }}>Open Environment</Link></span>}</td>
    <td>{group.checks.some(check => check.file !== undefined) ? [...new Set(group.checks.flatMap(check => check.file === undefined ? [] : [check.file]))].map(file => <code key={file}><VisibleText text={file} /></code>) : <span className="hww-quiet">Not recorded</span>}</td></tr>)}
  </tbody></table>}
  {step.checked.length > 0 && <div className="hww-from-rules"><h5>From the project’s rules</h5>{step.checked.some(line => line.repo === undefined) && <p className="hww-quiet">{step.checked.every(line => line.repo === undefined) ? "The rules do not say which repo each of these belongs to." : "Where a line names no repo, the rules do not say which repo it belongs to."}</p>}<CheckedList items={step.checked} multiRepo={multiRepo} /></div>}
  {(groups === undefined || groups.length === 0) && step.checked.length === 0 && <p className="hww-quiet">No checks to show yet. <Link to={{ search: "?tab=environment" }}>Open Environment</Link></p>}
  {groups !== undefined && <p className="hww-quiet hww-hint">These are the checks saved for each repository on Environment. Known-failing checks are marked there.</p>}
  {step.coverage?.runnable === false && <div style={{ marginTop: "var(--rv-space-3)" }}><AmberNotice testId="check-no-checks"><p style={{ margin: 0 }}><b>Not verified automatically.</b> <VisibleText text={HOW_WE_WORK_NO_CHECKS_WORDS} />{setUpChecks && <> <Link to={{ search: "?tab=environment" }} data-testid="check-set-up-checks">Set up checks</Link></>}</p></AmberNotice></div>}
  {step.coverage !== undefined && step.coverage.unread.length > 0 && <div className="hww-from-rules" data-testid="check-unread"><h5>CI steps Rovara could not read</h5><p className="hww-quiet">Rovara does not run these, so no check comes from them.</p><ul>{step.coverage.unread.map(line => <li key={line}><VisibleText text={line} /></li>)}</ul></div>}
 </div></div>;
}
const lines = (label: string, items: readonly string[]) => items.length === 0 ? null : <div className="hww-row"><h4>{label}</h4><ul className="hww-plain">{items.map(item => <li key={item}><VisibleText text={item} /></li>)}</ul></div>;
/** The chosen step: its AI model (read-only; owners and admins get the link to change it), its rules by source, and what is specific to it (checks by repo, evidence, approvals). */
export function StepPanel({ step, groups, admin, modelsState, canSetUpChecks = false }: { step: Step; groups: readonly CheckGroup[] | undefined; admin: boolean; modelsState: ModelsState; /** The person may edit the project, so the Check step offers the way to set checks up. */ canSetUpChecks?: boolean }) {
 const viewer = useRuleViewer(), mine = projectRules(step.rules), others = step.rules.filter(rule => !mine.includes(rule)), id = "hww-step-" + step.id;
 return <section className="hww-panel" aria-labelledby={id + "-title"} id={id}>
  <header><h3 id={id + "-title"} tabIndex={-1}>{step.number} · {step.name}</h3><p>{step.line}</p></header>
  <ModelRow step={step} admin={admin} state={modelsState} />
  {step.id === "check" && <ChecksTable groups={groups} step={step} multiRepo={viewer.multiRepo} setUpChecks={canSetUpChecks} />}
  <div className="hww-row"><h4>Rules<small>{others.length === 0 ? "none" : `${others.length} in force`}</small></h4><div>
   {others.length === 0 ? <p className="hww-quiet">No company or Rovara rules for this step.</p> : <RuleList rules={others} admin={admin} label={`Rules for ${step.name}`} />}
   {step.reachNote && <p className="hww-quiet hww-reach">Project-wide rules don’t reach this step. Only a rule written for this step applies.</p>}
  </div></div>
  <div className="hww-row"><h4>Project rules<small>{mine.length === 0 ? "none yet" : `${mine.length} in force`}</small></h4><div>
   {mine.length === 0 ? <p className="hww-quiet">No project rules yet.</p> : <RuleList rules={mine} admin={admin} label={`Project rules for ${step.name}`} />}
   {step.overlapNote !== undefined && mine.length > 0 && <p className="hww-quiet hww-overlap-note" data-testid="overlap-note"><VisibleText text={step.overlapNote} /></p>}
  </div></div>
  {step.id !== "check" && step.checked.length > 0 && <div className="hww-row"><h4>Checked</h4><CheckedList items={step.checked} multiRepo={viewer.multiRepo} /></div>}
  {lines(step.id === "pull_request" ? "Evidence kept" : "Evidence", step.evidence)}
  {lines("Who approves", step.approves)}
 </section>;
}
