import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { OFF_TEXT, lessonsOff, useLessonMode, useLessonPages } from "../../api/learned.js";
import { useLearning } from "../../api/learning.js";
import { useLearningSources } from "../../api/learned-areas.js";
import { useLessonRepeats, useWeeklyLessons } from "../../api/lessons-extras.js";
import { servedReadState } from "../../api/served-read.js";
import { skillsOffered, useSkills, waitingForApproval, approvalWords, type SkillRow } from "../../api/skills.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Select } from "../../design/Select.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ByCodeArea, FreshLessons, LessonsList, ModeRow, NO_FRESH, RetireRequests } from "../project/LearnedSection.js";
import { LearningSection } from "../project/LearningSection.js";
import { LearningSources } from "../project/lessons/LearningSources.js";
import { LessonChecks } from "../project/lessons/LessonChecks.js";
import { TeamRules } from "../project/lessons/TeamRules.js";
import { TrialOfferCard } from "../project/lessons/TrialOfferCard.js";
import { TidyLink, TidyPanel, WeekDrafts, WeekFailure, WeekNeedLook } from "../project/lessons/ThisWeek.js";
import { BandStateContext, useWeekRead } from "../project/lessons/band-state.js";

const plural = (count: number, one: string, many = one + "s") => `${String(count)} ${count === 1 ? one : many}`;
/** The most cards a column shows before "Show all N". */
const SHOWN = 3;
function Column({ title, tag, note, children }: { title: string; tag?: ReactNode; note: string; children: ReactNode }) {
 const id = "hww-col-" + title.toLowerCase().replaceAll(" ", "-");
 return <div className="hww-col" role="group" aria-labelledby={id} data-col={title.toLowerCase().replaceAll(" ", "-")}><div className="hww-col-head"><h3 id={id}>{title}{tag}</h3></div><p className="hww-quiet">{note}</p>{children}</div>;
}
const needs = (count: number) => count > 0 ? <span className="hww-tag hww-tag-need">{count} {count === 1 ? "needs" : "need"} you</span> : null;
const count = (n: number, more = false) => n > 0 ? <span className="hww-count">{n}{more ? "+" : ""}</span> : null;
/** One header pattern for every column: the name, the total, then an amber "N need you" only when something waits. */
const heading = (total: number, waiting: number, more = false) => <>{count(total, more)}{needs(waiting)}</>;

/** Noticed: one line. This month's corrections, how many were repeats, and the sources, which open under the band. Repeats become proposals. */
function NoticedColumn({ project, onSources }: { project: string; onSources: () => void }) {
 const repeats = useLessonRepeats(project), sources = useLearningSources(project), sourceCount = sources.data?.sources.length ?? 0, data = repeats.data;
 return <Column title="Noticed" note="Corrections this month. Repeats become proposals.">
  {data === undefined ? null : data.corrections === 0 ? <p className="hww-quiet">No corrections yet this month.</p>
   : <p className="hww-sum" data-testid="lesson-repeats"><b>{plural(data.corrections, "correction")}</b> this month · {!data.enoughData ? "too few to tell how many repeated" : data.repeated === 0 ? "none repeated" : `${String(data.repeated)} repeated`}{data.truncated && " · only part of the month counted"}</p>}
  {sourceCount > 0 && <p className="hww-quiet"><button type="button" className="hww-link" onClick={onSources}>{plural(sourceCount, "source")}</button></p>}
 </Column>;
}
/** Proposed: suggested rules and proposed lessons, one list. A maintainer keeps, edits or dismisses each. Draft tasks are one quiet fold under it. */
function ProposedColumn({ project, onOff }: { project: string; onOff: () => void }) {
 const proposed = useLessonPages(project, "proposed"), learning = useLearning(project);
 const first = servedReadState(proposed).data?.pages[0], lessons = first?.lessons.length ?? 0, open = servedReadState(learning).data?.suggestions.filter(item => item.status === "open").length ?? 0, waiting = (first?.canDecide === true ? lessons : 0) + open;
 return <Column title="Proposed" tag={heading(lessons + open, waiting, proposed.hasNextPage)} note="A maintainer keeps, edits or dismisses.">
  <WeekNeedLook project={project} />
  <LearningSection project={project} column />
  <LessonsList project={project} list="proposed" onOff={onOff} limit={SHOWN} />
  <WeekDrafts project={project} />
 </Column>;
}
/** In use: the approved lessons with a filter by repository, the team rules lessons became, and (for those who decide) "N used least: review" in the header. */
function InUseColumn({ project, onOff, focus }: { project: string; onOff: () => void; focus: string | undefined }) {
 const approved = useLessonPages(project, "approved"), [repo, setRepo] = useState("");
 const total = servedReadState(approved).data?.pages.flatMap(page => page.lessons).length ?? 0, more = approved.hasNextPage;
 const repos = [...new Set((approved.data?.pages ?? []).flatMap(page => page.lessons.flatMap(lesson => lesson.scope.repos)))].sort();
 return <Column title="In use" tag={heading(total, 0, more)} note="Agents get these at the step shown.">
  <TidyLink project={project} />
  <TidyPanel project={project} />
  <RetireRequests project={project} />
  {repos.length > 1 && <Select label="Show lessons for" value={repo} placeholder="All repositories" options={[{ value: "", label: "All repositories" }, ...repos.map(name => ({ value: name, label: name }))]} onValueChange={setRepo} />}
  <LessonsList project={project} list="approved" onOff={onOff} focus={focus} repo={repo === "" ? undefined : repo} limit={SHOWN} />
  <TeamRules project={project} />
  <ByCodeArea project={project} onOff={onOff} />
 </Column>;
}
function SkillCard({ skill, canDecide }: { skill: SkillRow; canDecide: boolean }) {
 const waiting = waitingForApproval(skill), inUse = skill.activeVersion !== undefined, mine = canDecide && waiting && !skill.approvedByYou;
 return <li><article className="hww-lc" data-need={mine ? "true" : undefined} aria-label={skill.name}>
  <h4 className="hww-lc-title" title={skill.name}><VisibleText text={skill.name} /></h4><p className="hww-lc-rule"><VisibleText text={skill.description} /></p>
  <p className="hww-tags">{inUse && <span className="hww-tag hww-tag-project">In use · version {skill.activeVersion}</span>}{waiting && <span className="hww-tag hww-tag-need">{inUse ? `Version ${String(skill.currentVersion)}: ` : ""}{approvalWords(skill)}</span>}</p>
  <p className="hww-act hww-act-start"><Link className="hww-btn-link" to={{ search: "?tab=how-we-work", hash: "#skills" }} state={{ skill: skill.name }} aria-label={(mine ? "Read and approve " : "Open ") + skill.name}>{mine ? "Read and approve" : "Open"}</Link></p>
 </article></li>;
}
/** Skills: step-by-step procedures that two different people approve. Opens the skill's own page, where versions, approval and retiring are. */
function SkillsColumn({ project }: { project: string }) {
 const read = useSkills(project), [all, setAll] = useState(false);
 if (read.isPending) return <Column title="Skills" note="Two people approve each version."><Skeleton label="Loading the skills" /></Column>;
 if (!skillsOffered(read) || read.data === undefined) return null;
 const live = read.data.skills.filter(skill => !skill.retired), retired = read.data.skills.length - live.length, waiting = live.filter(skill => waitingForApproval(skill) && !skill.approvedByYou).length;
 const shown = all ? live : live.slice(0, SHOWN);
 return <Column title="Skills" tag={heading(live.length, read.data.canDecide ? waiting : 0)} note="Step-by-step procedures. Two people approve each version.">
  {live.length === 0 ? <p className="hww-quiet">None yet. A lesson that keeps helping can be turned into a skill.</p> : <ul className="hww-lc-list" aria-label="Skills">{shown.map(skill => <SkillCard key={skill.name} skill={skill} canDecide={read.data.canDecide} />)}</ul>}
  {!all && live.length > SHOWN && <p className="hww-more-row"><button type="button" className="hww-link" onClick={() => { setAll(true); }}>Show all {live.length}</button></p>}
  {(live.length > 0 || retired > 0) && <p className="hww-quiet"><Link to={{ search: "?tab=how-we-work", hash: "#skills" }}>All skills{retired > 0 ? `, ${plural(retired, "retired one")}` : ""}</Link></p>}
 </Column>;
}
/** The banner: only when something waits for this person. Each part jumps to its card. */
function NeedsYou({ project, onPermanent }: { project: string; onPermanent: () => void }) {
 const proposed = useLessonPages(project, "proposed"), learning = useLearning(project), skills = useSkills(project), week = useWeekRead(project), extras = useWeeklyLessons(project, week.canDecide);
 const first = servedReadState(proposed).data?.pages[0], lessons = first?.canDecide === true ? first.lessons.length : 0, suggested = week.canDecide ? servedReadState(learning).data?.suggestions.filter(item => item.status === "open").length ?? 0 : 0;
 const skillsWaiting = skillsOffered(skills) && skills.data?.canDecide === true ? skills.data.skills.filter(skill => !skill.retired && waitingForApproval(skill) && !skill.approvedByYou).length : 0;
 const looks = week.canDecide ? extras.data?.weekly.needLook.length ?? 0 : 0, permanent = week.card !== undefined;
 const jump = (col: string) => { const box = document.querySelector(`[data-col="${col}"]`);(box?.querySelector("[data-need], [data-lesson-id], article") ?? box)?.scrollIntoView?.({ block: "center" }); };
 const parts = [
  lessons + suggested > 0 && <button key="p" type="button" className="hww-link" onClick={() => { jump("proposed"); }}>{plural(lessons + suggested, "proposed lesson")}</button>,
  looks > 0 && <button key="l" type="button" className="hww-link" onClick={() => { jump("proposed"); }}>{plural(looks, "lesson")} to look at</button>,
  permanent && <button key="m" type="button" className="hww-link" onClick={onPermanent}>1 lesson can be made permanent</button>,
  skillsWaiting > 0 && <button key="s" type="button" className="hww-link" onClick={() => { jump("skills"); }}>{plural(skillsWaiting, "skill")} waiting for your approval</button>,
 ].filter(Boolean);
 if (parts.length === 0) return null;
 return <div className="hww-banner" role="region" aria-label="Needs you" data-testid="needs-you"><b>Needs you:</b> {parts.map((part, index) => <span key={index}>{index > 0 && " · "}{part}</span>)}</div>;
}
type Panel = "retired" | "sources" | undefined;
/** The quiet links under the board: retired lessons, where Rovara learns from, lesson health. Each opens in place under the links and is read only then. */
function Foot({ project, panel, setPanel, onOff, onExample }: { project: string; panel: Panel; setPanel: (panel: Panel) => void; onOff: () => void; onExample: (lessonId: string) => void }) {
 const sources = useLearningSources(project).data?.sources.length;
 const toggle = (name: Exclude<Panel, undefined>) => { setPanel(panel === name ? undefined : name); };
 return <footer className="hww-lfoot">
  <div className="hww-lfoot-links">
   <button type="button" className="hww-link" aria-expanded={panel === "retired"} onClick={() => { toggle("retired"); }}>Retired and dropped lessons</button>
   {sources !== undefined && <button type="button" className="hww-link" aria-expanded={panel === "sources"} aria-controls="hww-sources" onClick={() => { toggle("sources"); }}>{`Where Rovara learns from · ${plural(sources, "source")}`}</button>}
   <LessonChecks project={project} />
  </div>
  {panel === "retired" && <div className="hww-lfoot-panel"><LessonsList project={project} list="retired" onOff={onOff} /></div>}
  {panel === "sources" && <div className="hww-lfoot-panel" id="hww-sources"><LearningSources project={project} onExample={onExample} bare /></div>}
 </footer>;
}
/**
 * What Rovara has learned here: one card under the task pipeline, same width and edge. Header: the title, History, and ONE learning control (Off, Suggest, Auto) with the company limit beside it.
 * Then a banner when something waits, and four equal columns read left to right: Noticed, Proposed, In use, Skills (three cards each, then "Show all"). Quiet links close the card.
 * Lessons are Code's, the skills are Code's skills; this only lays them out. Everything a person could do before is still here, and Code still says who may.
 */
export function LearningBand({ project, fresh = NO_FRESH }: { project: string; /** The lessons this week's summary named as new picks: their cards carry a "New" chip. */ fresh?: ReadonlySet<string> }) {
 const mode = useLessonMode(project), [off, setOff] = useState(false), markOff = () => { setOff(true); }, [focus, setFocus] = useState<string>(), [panel, setPanel] = useState<Panel>();
 const [permanentOpen, setPermanentOpen] = useState(false), [tidyOpen, setTidyOpen] = useState(false);
 const isOff = off || (mode.isError && lessonsOff(mode.error));
 const showExample = (lessonId: string) => { setFocus(lessonId); };
 const openPermanent = () => { setPermanentOpen(true);setTimeout(() => { document.getElementById("hww-permanent")?.scrollIntoView?.({ block: "center" }); }, 0); };
 return <BandStateContext.Provider value={{ permanentOpen, setPermanentOpen, tidyOpen, setTidyOpen }}><FreshLessons.Provider value={fresh}><section className="hww-learned" id="learned" aria-labelledby="hww-learned-title" data-testid="learned">
  <header className="hww-lhead">
   <div><h2 id="hww-learned-title">What Rovara has learned here</h2><p className="hww-quiet">Left to right: noticed, proposed, in use, and proved into a skill. Nothing is used until a maintainer keeps it.</p></div>
   <div className="hww-lctl">{!isOff && <ModeRow project={project} />}</div>
  </header>
  {isOff ? <><p className="hww-quiet" data-testid="lessons-off">{OFF_TEXT}</p><div className="hww-board hww-board-one"><SkillsColumn project={project} /></div></> : <>
   <NeedsYou project={project} onPermanent={openPermanent} />
   <WeekFailure project={project} />
   <TrialOfferCard project={project} />
   <div className="hww-board">
    <NoticedColumn project={project} onSources={() => { setPanel("sources");setTimeout(() => { document.getElementById("hww-sources")?.scrollIntoView?.({ block: "center" }); }, 0); }} />
    <ProposedColumn project={project} onOff={markOff} />
    <InUseColumn project={project} onOff={markOff} focus={focus} />
    <SkillsColumn project={project} />
   </div>
   <Foot project={project} panel={panel} setPanel={setPanel} onOff={markOff} onExample={showExample} />
  </>}
 </section></FreshLessons.Provider></BandStateContext.Provider>;
}
