import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { OFF_TEXT, lessonsOff, useLessonMode, useLessonPages } from "../../api/learned.js";
import { useLearning } from "../../api/learning.js";
import { useLearningSources } from "../../api/learned-areas.js";
import { useLessonRepeats, useWeeklySummary } from "../../api/lessons-extras.js";
import { servedReadState } from "../../api/served-read.js";
import { approvalWords, skillsOffered, useSkills, waitingForApproval, type SkillRow } from "../../api/skills.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Select } from "../../design/Select.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ByCodeArea, FreshLessons, LessonsList, ModeRow, NO_FRESH, RetireRequests } from "../project/LearnedSection.js";
import { LearningSection } from "../project/LearningSection.js";
import { LearningSources } from "../project/lessons/LearningSources.js";
import { LessonChecks } from "../project/lessons/LessonChecks.js";
import { TeamRules } from "../project/lessons/TeamRules.js";
import { ThisWeek } from "../project/lessons/ThisWeek.js";
import { TrialOfferCard } from "../project/lessons/TrialOfferCard.js";
import { WeeklySummaryRow } from "../project/lessons/WeeklySummaryRow.js";

const plural = (count: number, one: string, many = one + "s") => `${String(count)} ${count === 1 ? one : many}`;
function Column({ title, tag, note, children }: { title: string; tag?: ReactNode; note: string; children: ReactNode }) {
 const id = "hww-col-" + title.toLowerCase().replaceAll(" ", "-");
 return <div className="hww-col" role="group" aria-labelledby={id}><h3 id={id}>{title}{tag}</h3><p className="hww-quiet">{note}</p>{children}</div>;
}
const needs = (count: number) => count > 0 ? <span className="hww-tag hww-tag-need">{count} {count === 1 ? "needs" : "need"} you</span> : null;

/** Noticed: this month's corrections and how many were repeats. Repeats become proposals. */
function NoticedColumn({ project, onSources }: { project: string; onSources: () => void }) {
 const repeats = useLessonRepeats(project), sources = useLearningSources(project), count = sources.data?.sources.length ?? 0;
 const data = repeats.data;
 return <Column title="Noticed" note="Corrections this month">
  {data === undefined ? null : data.corrections === 0 ? <p className="hww-quiet">No corrections yet this month.</p>
   : <div data-testid="lesson-repeats"><p className="hww-big">{data.corrections}</p>
    <p className="hww-quiet">{!data.enoughData ? "Too few to tell how many came back." : data.repeated === 0 ? "None came back." : `${data.repeated} ${data.repeated === 1 ? "was a repeat" : "were repeats"}. Repeats become proposals.`}{data.truncated && " Only part of the month was counted."}</p></div>}
  {count > 0 && <p className="hww-quiet"><button type="button" className="hww-link" onClick={onSources}>{plural(count, "source")}</button></p>}
 </Column>;
}
/** Proposed: suggested rules and proposed lessons, one list. A maintainer keeps, edits or dismisses each. */
function ProposedColumn({ project, onOff }: { project: string; onOff: () => void }) {
 const proposed = useLessonPages(project, "proposed"), learning = useLearning(project);
 const first = servedReadState(proposed).data?.pages[0], waiting = (first?.canDecide === true ? first.lessons.length : 0) + (servedReadState(learning).data?.suggestions.filter(item => item.status === "open").length ?? 0);
 return <Column title="Proposed" tag={needs(waiting)} note="A maintainer keeps, edits or dismisses.">
  <LearningSection project={project} column />
  <LessonsList project={project} list="proposed" onOff={onOff} />
 </Column>;
}
/** In use: the approved lessons and the team rules lessons became, with a filter by repository. */
function InUseColumn({ project, onOff, focus }: { project: string; onOff: () => void; focus: string | undefined }) {
 const approved = useLessonPages(project, "approved"), [repo, setRepo] = useState("");
 const repos = [...new Set((approved.data?.pages ?? []).flatMap(page => page.lessons.flatMap(lesson => lesson.scope.repos)))].sort();
 return <Column title="In use" note="Agents get these at the step shown.">
  {repos.length > 1 && <Select label="Show lessons for" value={repo} placeholder="All repositories" options={[{ value: "", label: "All repositories" }, ...repos.map(name => ({ value: name, label: name }))]} onValueChange={setRepo} />}
  <LessonsList project={project} list="approved" onOff={onOff} focus={focus} repo={repo === "" ? undefined : repo} />
  <TeamRules project={project} />
  <ByCodeArea project={project} onOff={onOff} />
 </Column>;
}
function SkillCard({ skill, canDecide }: { skill: SkillRow; canDecide: boolean }) {
 const waiting = waitingForApproval(skill), inUse = skill.activeVersion !== undefined, mine = canDecide && waiting && !skill.approvedByYou;
 return <li className="hww-card" data-need={mine ? "true" : undefined}>
  <h4><VisibleText text={skill.name} /></h4><p className="hww-quiet"><VisibleText text={skill.description} /></p>
  <p className="hww-tags">{inUse && <span className="hww-tag hww-tag-project">In use · version {skill.activeVersion}</span>}{waiting && <span className="hww-tag hww-tag-need">{inUse ? `Version ${String(skill.currentVersion)}: ` : ""}{approvalWords(skill)}</span>}</p>
  <p className="hww-act"><Link to={{ search: "?tab=how-we-work", hash: "#skills" }} state={{ skill: skill.name }} aria-label={(mine ? "Read and approve " : "Open ") + skill.name}>{mine ? "Read and approve" : "Open"}</Link></p>
 </li>;
}
/** Skills: step-by-step procedures that two different people approve. Opens the skill's own page, where versions, approval and retiring are. */
function SkillsColumn({ project }: { project: string }) {
 const read = useSkills(project);
 if (read.isPending) return <Column title="Skills" note="Step-by-step procedures. Two people approve each version."><Skeleton label="Loading the skills" /></Column>;
 if (!skillsOffered(read) || read.data === undefined) return null;
 const live = read.data.skills.filter(skill => !skill.retired), retired = read.data.skills.length - live.length, waiting = live.filter(skill => waitingForApproval(skill) && !skill.approvedByYou).length;
 return <Column title="Skills" tag={read.data.canDecide ? needs(waiting) : null} note="Step-by-step procedures. Two people approve each version.">
  {live.length === 0 ? <p className="hww-quiet">None yet. A lesson that keeps helping can be turned into a skill.</p> : <ul className="hww-cards" aria-label="Skills">{live.map(skill => <SkillCard key={skill.name} skill={skill} canDecide={read.data.canDecide} />)}</ul>}
  {(live.length > 0 || retired > 0) && <p className="hww-quiet"><Link to={{ search: "?tab=how-we-work", hash: "#skills" }}>All skills{retired > 0 ? `, ${plural(retired, "retired one")}` : ""}</Link></p>}
 </Column>;
}
/** A quiet fold: its content is not read or drawn until it is opened. `open` and `onOpenChange` let a link elsewhere open it. */
function Fold({ summary, children, id, open, onOpenChange }: { summary: string; children: ReactNode; id?: string; open?: boolean; onOpenChange?: (open: boolean) => void }) {
 const [own, setOwn] = useState(false), shown = open ?? own;
 return <details className="hww-fold" {...(id === undefined ? {} : { id })} open={shown} onToggle={event => { setOwn(event.currentTarget.open);onOpenChange?.(event.currentTarget.open); }}><summary>{summary}</summary>{shown && children}</details>;
}
/** The quiet links under the columns: retired lessons, where Rovara learns from, lesson health and the weekly summary. Each one opens in place. */
function Folds({ project, mode, sources, setSources, onOff, onExample }: { project: string; mode: Parameters<typeof WeeklySummaryRow>[0]["mode"]; sources: boolean; setSources: (open: boolean) => void; onOff: () => void; onExample: (lessonId: string) => void }) {
 const count = useLearningSources(project).data?.sources.length, summary = useWeeklySummary(project);
 return <div className="hww-folds">
  <Fold summary="Retired and dropped lessons"><LessonsList project={project} list="retired" onOff={onOff} /></Fold>
  {count !== undefined && <Fold id="hww-sources" summary={`Where Rovara learns from · ${plural(count, "source")}`} open={sources} onOpenChange={setSources}><LearningSources project={project} onExample={onExample} bare /></Fold>}
  <LessonChecks project={project} />
  {summary.isSuccess && <Fold summary="Weekly summary in chat"><WeeklySummaryRow project={project} mode={mode} /></Fold>}
 </div>;
}
/**
 * What Rovara has learned here: one band under the task pipeline, read left to right. Noticed, Proposed, In use, Skills, with the learning control (Off, Suggest, Auto) beside the heading.
 * Lessons are Code's, the skills are Code's skills; this only lays them out. Everything a person could do before is still here, and Code still says who may.
 */
export function LearningBand({ project, fresh = NO_FRESH }: { project: string; /** The lessons this week's summary named as new picks: their cards carry a "New" chip. */ fresh?: ReadonlySet<string> }) {
 const mode = useLessonMode(project), [off, setOff] = useState(false), markOff = () => { setOff(true); }, [focus, setFocus] = useState<string>(), [sources, setSources] = useState(false);
 const isOff = off || (mode.isError && lessonsOff(mode.error));
 const showExample = (lessonId: string) => { setFocus(lessonId); };
 return <FreshLessons.Provider value={fresh}><section className="hww-learned" id="learned" aria-labelledby="hww-learned-title" data-testid="learned">
  <div className="hww-intro"><div><h2 id="hww-learned-title">What Rovara has learned here</h2><p className="hww-quiet">Left to right: noticed, proposed, in use, and proved into a skill. Nothing is used until a maintainer keeps it.</p></div>{!isOff && <ModeRow project={project} />}</div>
  {isOff ? <><p className="hww-quiet" data-testid="lessons-off">{OFF_TEXT}</p><div className="hww-life hww-life-one"><SkillsColumn project={project} /></div></> : <>
   <TrialOfferCard project={project} />
   <ThisWeek project={project} />
   <RetireRequests project={project} />
   <div className="hww-life">
    <NoticedColumn project={project} onSources={() => { setSources(true);document.getElementById("hww-sources")?.scrollIntoView?.({ block: "center" }); }} />
    <ProposedColumn project={project} onOff={markOff} />
    <InUseColumn project={project} onOff={markOff} focus={focus} />
    <SkillsColumn project={project} />
   </div>
   <Folds project={project} mode={mode.data?.effective ?? "off"} sources={sources} setSources={setSources} onOff={markOff} onExample={showExample} />
  </>}
 </section></FreshLessons.Provider>;
}
