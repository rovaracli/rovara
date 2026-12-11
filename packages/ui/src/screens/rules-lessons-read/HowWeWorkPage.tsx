// How we work, one connected page (mocks 12-11 frame 06): a strip of four numbered parts (Rules, Checks, Lessons, Skills) with their counts, then one card for each.
// Rules are grouped by where they come from; checks by the repo they run in; the lessons card sums up the Lessons page and the skills card lists the skills. Every number is read, never made up.
import { HOW_WE_WORK_NO_CHECKS_WORDS, type HowWeWorkViewRead } from "@agentx/contracts/web";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useLessonMode, useLessonPages, useGraduation, lessonsOff, notServed } from "../../api/learned.js";
import { servedReadState } from "../../api/served-read.js";
import { skillsOffered, useSkills, waitingForApproval, approvalWords, type SkillRow } from "../../api/skills.js";
import { useProjectRulesApi } from "../../api/project-rules.js";
import { AmberNotice } from "../../design/AmberNotice.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { StaleSlot } from "./stale.js";
import { NewerRovaraCodeNotice } from "../project/NewerRovaraCodeNotice.js";
import { VisibleText } from "../../design/VisibleText.js";
import { paths } from "../../paths.js";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { ReadState } from "./ReadState.js";
import { readNotOffered } from "./not-offered.js";
import { Crumbs } from "./Crumbs.js";
import { Fact, Row, Rows } from "./parts.js";
import { checkGroups, checkTotal, type CheckGroup } from "./pipeline-model.js";
import { HistorySection } from "./HistorySection.js";
import { KEPT_RULES_QUERY, KeptRulesEditor } from "./KeptRulesEditor.js";
import { RuleText } from "./RuleText.js";
import { defaultsNotUsed, firstLine, languagesFound, ruleGroups, ruleTotal, skillUse, skillUseWords, type RuleGroup } from "./how-we-work-v2.js";

const plural = (n: number, one: string, many = one + "s") => `${String(n)} ${n === 1 ? one : many}`;
const PARTS = [["rules", "1. Rules", "what Rovara must follow"], ["checks", "2. Checks", "how the work is proven"], ["lessons", "3. Lessons", "what Rovara learned here"], ["skills", "4. Skills", "saved how-tos Rovara can use"]] as const;
type PartId = (typeof PARTS)[number][0];

function Strip({ counts, waiting, current, onPick }: { counts: Record<PartId, string | undefined>; waiting: number; current: PartId; onPick: (id: PartId) => void }) {
 return <nav className="hw2-strip" aria-label="The four parts"><ul>{PARTS.map(([id, label, line]) => <li key={id}>
  <a href={"#hw2-" + id} aria-current={current === id ? "true" : undefined} onClick={event => { event.preventDefault();onPick(id); }}>
   <span className="hw2-strip-name">{label}</span>
   <span className="hw2-strip-count"><b>{counts[id] ?? "–"}</b>{id === "lessons" && waiting > 0 && <span className="hw2-pill">{waiting} waiting for you</span>}</span>
   <span className="hw2-strip-line">{line}</span></a></li>)}</ul>
  <p className="hw2-note">A lesson a maintainer approves is used on the next task. A lesson that keeps helping can be made a rule. A rule can point at a skill.</p></nav>;
}

function RuleGroupRow({ group }: { group: RuleGroup }) {
 const [all, setAll] = useState(false), shown = group.rules.slice(0, 2), more = group.rules.length > shown.length || shown.some(rule => firstLine(rule.text) !== rule.text.trim());
 return <tr data-origin={group.origin}>
  <th scope="row"><b>{group.title}</b>{group.where !== undefined && <small><VisibleText text={group.where} /></small>}{group.hint !== undefined && <small>{group.hint}</small>}</th>
  <td><span>{plural(group.rules.length, "rule")}.</span>{!all && shown.map((rule, index) => <span key={index}> <q><VisibleText text={firstLine(rule.text)} /></q></span>)}
   {group.madeFrom !== undefined && <span className="hw2-tag"> from a lesson, {group.madeFrom}</span>}
   {more && !all && <> <button type="button" className="hw2-link" onClick={() => { setAll(true); }}>See all {group.rules.length}</button></>}
   {all && <ul className="hw2-rules" aria-label={group.title}>{group.rules.map((rule, index) => <li key={index}><RuleText text={rule.text} /></li>)}</ul>}
   {all && <> <button type="button" className="hw2-link" onClick={() => { setAll(false); }}>Show fewer</button></>}</td>
  <td className="hw2-who">{group.who}</td></tr>;
}

function RulesCard({ how, repoCount, groups, children }: { how: HowWeWorkViewRead; repoCount: number; groups: readonly RuleGroup[]; children?: ReactNode }) {
 const languages = languagesFound(how), unused = defaultsNotUsed(how);
 return <section className="hw2-card" id="hw2-rules" aria-labelledby="hw2-rules-title">
  <header><h2 id="hw2-rules-title">1. Rules</h2>{languages.length > 0 && <p className="hw2-found" data-testid="rules-found">Rovara found: {languages.join(", ")}{repoCount > 0 && <> · {plural(repoCount, "repo")}</>}</p>}</header>
  {groups.length === 0 ? <p className="hw2-quiet">No rules yet. Rovara follows its own defaults until someone adds one.</p>
   : <table className="hw2-table"><thead><tr><th scope="col">Where it comes from</th><th scope="col">Rules</th><th scope="col">Who can change it</th></tr></thead><tbody>{groups.map(group => <RuleGroupRow key={group.origin} group={group} />)}</tbody></table>}
  {unused.length > 0 && <p className="hw2-quiet" data-testid="defaults-unused">{unused.map(language => `Rovara's ${language} defaults are not used here: no ${language} was found in these repos.`).join(" ")}</p>}
  {children}
 </section>;
}

function ChecksCard({ groups, coverage, canSetUp }: { groups: readonly CheckGroup[] | undefined; coverage: { runnable: boolean | undefined; unread: string[] } | undefined; canSetUp: boolean }) {
 return <section className="hw2-card" id="hw2-checks" aria-labelledby="hw2-checks-title">
  <header><h2 id="hw2-checks-title">2. Checks</h2><p className="hw2-found">Each check is listed once, under the repo it runs in</p></header>
  {groups === undefined || groups.length === 0 ? <p className="hw2-quiet">No checks to show yet. <Link to={{ search: "?tab=setup" }}>Open Setup</Link></p>
   : <div className="hw2-checks">{groups.map(group => <div key={group.repo} className="hw2-repo"><h3><VisibleText text={group.repo} /></h3>
    {group.state === "checks" ? <ul>{group.checks.map(check => <li key={check.label}><span><b><VisibleText text={check.label} /></b>{check.command !== undefined && <> <small><VisibleText text={check.command} /></small></>}</span>{check.when !== undefined && <span className="hw2-when"><VisibleText text={check.when} /></span>}</li>)}</ul>
     : <p className="hw2-quiet">{group.state === "not_set_up" ? "Not set up yet." : "No checks saved."} <Link to={{ search: "?tab=setup" }}>Open Setup</Link></p>}</div>)}</div>}
  {coverage?.runnable === false && <div className="hw2-amber"><AmberNotice testId="check-no-checks"><p style={{ margin: 0 }}><b>Not verified automatically.</b> <VisibleText text={HOW_WE_WORK_NO_CHECKS_WORDS} />{canSetUp && <> <Link to={{ search: "?tab=setup" }} data-testid="check-set-up-checks">Set up checks</Link></>}</p></AmberNotice></div>}
  {coverage !== undefined && coverage.unread.length > 0 && <div className="hw2-quiet" data-testid="check-unread"><p><b>CI steps Rovara could not read.</b> Rovara does not run these, so no check comes from them.</p><ul>{coverage.unread.map(line => <li key={line}><VisibleText text={line} /></li>)}</ul></div>}
 </section>;
}

function LessonsCard({ project, onWaiting }: { project: string; onWaiting: (waiting: number, total: string | undefined) => void }) {
 const mode = useLessonMode(project), proposed = useLessonPages(project, "proposed"), approved = useLessonPages(project, "approved");
 const first = servedReadState(proposed).data?.pages[0], waiting = first?.canDecide === true ? first.lessons.length : 0, canDecide = servedReadState(approved).data?.pages[0]?.canDecide === true;
 const inUse = servedReadState(approved).data?.pages.flatMap(page => page.lessons).length, total = inUse === undefined ? undefined : String(inUse) + (approved.hasNextPage ? "+" : "");
 const rules = useGraduation(project, canDecide), made = servedReadState(rules).data?.rules.length;
 useEffect(() => { onWaiting(waiting, total); }, [waiting, total, onWaiting]);
 const off = (mode.isError && lessonsOff(mode.error)) || (proposed.isError && lessonsOff(proposed.error)), unavailable = mode.isError && notServed(mode.error);
 const effective = mode.data?.effective, on = effective !== undefined && effective !== "off";
 return <section className="hw2-card" id="hw2-lessons" aria-labelledby="hw2-lessons-title">
  <header><h2 id="hw2-lessons-title">3. Lessons</h2><Link className="hw2-link" to={paths.projectLessons(project)}>Open lessons</Link></header>
  {unavailable ? <p className="hw2-quiet" data-testid="lessons-not-served">Lessons are not on Rovara Code yet.</p>
   : off ? <p className="hw2-quiet" data-testid="lessons-off">Lessons are off. Rovara isn&apos;t learning from corrections here, and no lessons are given to tasks.</p>
   : <dl className="hw2-facts">
    <div><dt>Learning from this project</dt><dd data-testid="learning-state"><span className="hw2-dot" data-on={on ? "true" : "false"} />{mode.data === undefined ? "..." : on ? "On" : "Off"}{mode.data?.lockedByCompany === true && <span className="hw2-tag">set by your company</span>}</dd></div>
    <div><dt>Waiting for you</dt><dd><b>{waiting}</b>{waiting > 0 && <Link className="hw2-btn" to={paths.projectLessons(project) + "?tab=waiting"}>Review them</Link>}</dd></div>
    <div><dt>In use</dt><dd>{total ?? "–"}</dd></div>
    {made !== undefined && <div><dt>Made into rules</dt><dd>{made}</dd></div>}
   </dl>}
 </section>;
}

function SkillsCard({ project, onCount }: { project: string; onCount: (count: string | undefined) => void }) {
 const read = useSkills(project), [all, setAll] = useState(false), offered = skillsOffered(read) && read.data !== undefined, live = offered ? read.data.skills.filter((skill: SkillRow) => !skill.retired) : [];
 useEffect(() => { onCount(offered ? String(live.length) : undefined); }, [offered, live.length, onCount]);
 if (!offered) return null;
 const shown = all ? live : live.slice(0, 4);
 return <section className="hw2-card" id="hw2-skills" aria-labelledby="hw2-skills-title">
  <header><h2 id="hw2-skills-title">4. Skills</h2><Link className="hw2-link" to={{ hash: "#skills" }}>Open skills</Link></header>
  {live.length === 0 ? <p className="hw2-quiet">None yet. A lesson that keeps helping can be turned into a skill.</p>
   : <ul className="hw2-skills" aria-label="Skills">{shown.map(skill => <li key={skill.name}><span><VisibleText text={skill.name} /></span>
    <small>{skillUseWords(skillUse(skill)) ?? (waitingForApproval(skill) ? approvalWords(skill) : `In use · version ${String(skill.activeVersion ?? skill.currentVersion)}`)}</small></li>)}</ul>}
  {!all && live.length > shown.length && <button type="button" className="hw2-link" onClick={() => { setAll(true); }}>Show all {live.length}</button>}
 </section>;
}

const designModes: Record<string, string> = { always: "On for new tasks", auto: "When the task needs design decisions", never: "Off for new tasks" };
/** The Design review setting of the project: the current playbook value. Hidden when this install does not report it. */
function DesignReviewRow({ project }: { project: string }) {
 const { api } = useReadContext(), read = useAreaRead([project, "playbook"], () => api.playbook(project)), data = servedReadState(read).data;
 const setting = data === undefined ? undefined : data.designReviewAllowed === false ? "Not enabled for this company." : data.playbook.designReview === undefined ? undefined : designModes[data.playbook.designReview.mode];
 if (readNotOffered(read) || (read.isSuccess && read.failureCount === 0 && setting === undefined)) return null;
 return <Rows><Row label="Design review" summary="Applies to new tasks"><ReadState read={read} refName="PLAYBOOK" unavailable={null}>{() => <Fact>{setting}</Fact>}</ReadState>
  {setting !== undefined && <p className="g4-quiet">Already-started tasks keep the choices they started with.</p>}</Row></Rows>;
}

function Body({ how, project, canEdit, repoCount, skills }: { how: HowWeWorkViewRead; project: string; canEdit: boolean; repoCount: number; skills?: ReactNode }) {
 const { api } = useReadContext(), location = useLocation(), [editing, setEditing] = useState(false), [part, setPart] = useState<PartId>("rules"), [waiting, setWaiting] = useState(0), [lessonCount, setLessonCount] = useState<string>(), [skillCount, setSkillCount] = useState<string>();
 const rulesApi = useProjectRulesApi(), kept = useQuery({ queryKey: KEPT_RULES_QUERY(project), queryFn: () => rulesApi.read(project), retry: false, refetchOnMount: "always", staleTime: 0, enabled: canEdit });
 const environment = useAreaRead([project, "environment"], () => api.environment(project)), groups = environment.data === undefined ? undefined : checkGroups(environment.data);
 const rules = ruleGroups(how), coverage = how.stages.find(stage => stage.kind === "check")?.checkCoverage, editor = useRef<HTMLDivElement>(null);
 useEffect(() => { if (editing) editor.current?.scrollIntoView?.({ block: "start" }); }, [editing]);
 useEffect(() => { if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView?.({ block: "start" }); }, [location.hash]);
 const pick = (id: PartId) => { setPart(id);document.getElementById("hw2-" + id)?.scrollIntoView?.({ block: "start" }); };
 const canEditRules = canEdit && kept.isSuccess, openSkills = skills !== undefined && location.hash === "#skills";
 return <>
  <Crumbs items={[{ label: project, to: paths.project(project) }, { label: "How we work" }]} />
  <PageHeader title="How we work" description="What Rovara follows on this project, where each part comes from, and what it has learned here." {...(canEditRules ? { actions: <Button onClick={() => { setEditing(true); }}>Edit rules</Button> } : {})} />
  <StaleSlot />
  {how.process.update !== undefined && <div className="hw2-notice"><NewerRovaraCodeNotice update={how.process.update} agentId={undefined} canEdit={false} disabled onMoved={async () => undefined} /></div>}
  <Strip counts={{ rules: String(ruleTotal(rules)), checks: groups === undefined ? undefined : String(checkTotal(groups)), lessons: lessonCount, skills: skillCount }} waiting={waiting} current={part} onPick={pick} />
  <RulesCard how={how} repoCount={groups?.length ?? repoCount} groups={rules}>
   {editing && <div ref={editor}><KeptRulesEditor project={project} repos={groups?.map(group => group.repo) ?? []} onClose={() => { setEditing(false); }} /></div>}
   <DesignReviewRow project={project} />
  </RulesCard>
  <ReadState read={environment} refName="ENVIRONMENT" unavailable={null}>{() => <ChecksCard groups={groups} coverage={coverage === undefined ? undefined : { runnable: coverage.runnable, unread: coverage.unread }} canSetUp={canEdit} />}</ReadState>
  <div className="hw2-pair"><LessonsCard project={project} onWaiting={(count, total) => { setWaiting(count);setLessonCount(total); }} /><SkillsCard project={project} onCount={setSkillCount} /></div>
  {openSkills && <section className="hw2-card" id="skills" aria-label="Skills"><p className="hw2-back"><Link to={{ hash: "" }}>Back to How we work</Link></p>{skills}</section>}
  <HistorySection project={project} />
 </>;
}

/** The project's How we work page: the four parts of how a task is done here. `canEdit`: the person may change the rules kept in Rovara. `skills`: the Skills page, given by the host only when this install serves skills. */
export function HowWeWorkPage({ project, canEdit = false, repoCount = 1, skills }: { project: string; canEdit?: boolean; repoCount?: number; skills?: ReactNode }) {
 const { api } = useReadContext(), read = useAreaRead([project, "how"], () => api.how(project));
 return <div className="g4-page hw2-page"><ReadState read={read} scope="page" refName="PROJECT-HOW">{how => <Body how={how} project={project} canEdit={canEdit} repoCount={repoCount} {...(skills === undefined ? {} : { skills })} />}</ReadState></div>;
}
