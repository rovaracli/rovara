// The project's Lessons page, second version (mocks 12-11 frame 07): the same page frame and width as How we work, the learning switch in the header, four equal steps used as tabs
// (Noticed, Waiting for you, In use, Removed), a lesson in exactly one of them. Waiting lessons are cards with one button set; in-use lessons are one table. Detail is one click in.
import { useState, type ReactNode } from "react";
import { VisuallyHidden } from "@mantine/core";
import { Link, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { RETIRED_STATUS, RETIRE_REASONS, lessonsOff, learnedKey, notServed, reasonWords, useLearnedApi, useLessonMode, useLessonPages, type LessonItem, type LessonList } from "../../../api/learned.js";
import { becameWords } from "../../../api/graduation.js";
import { useLessonRepeats } from "../../../api/lessons-extras.js";
import { servedReadState } from "../../../api/served-read.js";
import { useAnnounce } from "../../../design/Announcer.js";
import { Button } from "../../../design/Button.js";
import { PageHeader } from "../../../design/PageHeader.js";
import { Select } from "../../../design/Select.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { Switch } from "../../../design/Switch.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { paths } from "../../../paths.js";
import { StaleSlot } from "../../rules-lessons-read/stale.js";
import { Crumbs } from "../../rules-lessons-read/Crumbs.js";
import { LearningSection } from "../LearningSection.js";
import { ByCodeArea, RetireRequests } from "../LearnedSection.js";
import { WriteRegion, useIdentityFrozen } from "../write-freeze.js";
import { GraduationCardView } from "./GraduationCardView.js";
import { LearningSources } from "./LearningSources.js";
import { LessonCard } from "./LessonCard.js";
import { LessonChecks } from "./LessonChecks.js";
import { TeamRules } from "./TeamRules.js";
import { BandStateContext, useWeekRead } from "./band-state.js";
import { TidyLink, TidyPanel, WeekDrafts, WeekFailure, WeekNeedLook } from "./ThisWeek.js";
import { TrialOfferCard } from "./TrialOfferCard.js";
import { failureWords, refreshLessons } from "./graduation-shared.js";
import { LESSON_TABS, helpedWords, isLessonTab, type LessonTab } from "./lessons-v2.js";

const plural = (n: number, one: string, many = one + "s") => `${String(n)} ${n === 1 ? one : many}`;
const TAB_LINES: Readonly<Record<LessonTab, string>> = { noticed: "seen once or twice, not yet proposed", waiting: "needs a maintainer's OK", "in-use": "Rovara follows these now", removed: "rejected or taken out" };
/** The most in-use lessons the table shows before "See all". */
const TOP = 3;

/** The learning switch of the header: on or off for this project; "set by your company" when the company's setting is the one in force. */
function LearningSwitch({ project }: { project: string }) {
 const read = useLessonMode(project), api = useLearnedApi(), query = useQueryClient(), frozen = useIdentityFrozen(), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 if (read.isPending || read.isError) return read.isError && !lessonsOff(read.error) && !notServed(read.error) ? <p role="alert" className="les2-bad"><VisibleText text={failureWords(read.error, "Couldn't load the learning setting.")} /></p> : null;
 const mode = read.data, on = mode.effective !== "off";
 async function change(next: boolean) {
  if (busy) return;
  setBusy(true);setError(undefined);
  try { query.setQueryData([...learnedKey(project), "mode"], await api.setMode(project, next ? "suggest" : "off"));void query.invalidateQueries({ queryKey: learnedKey(project) }); }
  catch (failure) { setError(failureWords(failure, "Couldn't change it. Reload to check where it stands.")); }
  finally { setBusy(false); }
 }
 return <div className="les2-switch" data-testid="learning-switch">
  <Switch label={on ? "Learning is on" : "Learning is off"} checked={on} disabled={busy || frozen || !mode.canChange || mode.lockedByCompany} onCheckedChange={next => { void change(next); }} />
  {mode.lockedByCompany && <span className="les2-tag">set by your company</span>}
  {!mode.canChange && !mode.lockedByCompany && <span className="les2-tag">a maintainer changes this</span>}
  {mode.mode === "auto" && on && <span className="les2-tag">Auto</span>}
  {error !== undefined && <p role="alert" className="les2-bad"><VisibleText text={error} /></p>}
 </div>;
}

/** Every page of one list, with Load more; the lessons as the list sent them. */
function useList(project: string, list: LessonList) {
 const read = useLessonPages(project, list), served = servedReadState(read), lessons = served.data?.pages.flatMap(page => page.lessons) ?? [];
 return { read, lessons, canDecide: served.data?.pages[0]?.canDecide === true, partial: served.data?.pages.some(page => page.partial) === true, off: read.isError && lessonsOff(read.error), unavailable: read.isError && notServed(read.error) };
}
function ListState({ list, children }: { list: ReturnType<typeof useList>; children: ReactNode }) {
 const { read } = list;
 if (read.isPending) return <Skeleton label="Loading lessons" />;
 if (list.off || list.unavailable) return null;
 if (read.isError && list.lessons.length === 0) return <div role="alert" className="les2-bad"><p><VisibleText text={failureWords(read.error, "Couldn't load the lessons. Try again.")} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></div>;
 return <>{children}{list.partial && <p className="les2-quiet">Some lessons took too long to read. Load more to see the rest.</p>}{read.hasNextPage && <Button busy={read.isFetchingNextPage} onClick={() => { void read.fetchNextPage(); }}>Load more</Button>}</>;
}

/** One in-use lesson: how often it helped, how often it was marked wrong, and Make it a rule (when Code offers it for this lesson) and Remove. */
function InUseRow({ project, lesson, now, card }: { project: string; lesson: LessonItem; now: number; card: ReturnType<typeof useWeekRead>["card"] }) {
 const api = useLearnedApi(), query = useQueryClient(), announce = useAnnounce(), [step, setStep] = useState<"idle" | "removing" | "rule" | "look" | "busy" | "done">("idle"), [reason, setReason] = useState(""), [message, setMessage] = useState<string>();
 const harmful = lesson.counters.harmful, graduate = card !== undefined && card.lessonId === lesson.id;
 async function remove() {
  setStep("busy");
  try {
   if (lesson.canRetire) { const chosen = RETIRE_REASONS.find(entry => entry.value === reason);if (chosen === undefined) { setStep("removing");return; } await api.retire(project, lesson.id, chosen.value);setMessage("Removed. Rovara no longer gives it to tasks."); }
   else { await api.askRetire(project, lesson.id);setMessage("Asked. The people who decide lessons will see your request."); }
   setStep("done");announce(`${lesson.title}: ${message ?? "removed"}`);refreshLessons(query, project);
  } catch (failure) { setMessage(failureWords(failure, "That didn't go through. Reload to check where it stands."));setStep("idle"); }
 }
 return <>
  <tr data-lesson-id={lesson.id}>
   <th scope="row"><VisibleText text={lesson.title} /></th>
   <td><VisibleText text={helpedWords(lesson, now)} /></td>
   <td>{harmful > 0 ? <span className="les2-pill" data-testid="marked-wrong">{plural(harmful, "time")}</span> : "0"}</td>
   <td className="les2-row-actions"><WriteRegion>
    {step === "done" ? <span role="status">{message}</span> : <>
     {harmful > 0 ? <Button disabled={step === "busy"} onClick={() => { setStep(step === "look" ? "idle" : "look"); }}>Look again</Button>
      : graduate ? <Button aria-expanded={step === "rule"} disabled={step === "busy"} onClick={() => { setStep(step === "rule" ? "idle" : "rule"); }}>Make it a rule</Button> : null}
     <button type="button" className="les2-link" disabled={step === "busy"} aria-label={`${lesson.canRetire ? "Remove" : "Ask to remove"}: ${lesson.title}`} onClick={() => { if (lesson.canRetire) setStep("removing");else void remove(); }}>{lesson.canRetire ? "Remove" : "Ask to remove"}</button></>}
   </WriteRegion></td></tr>
  {(step === "removing" || step === "rule" || step === "look" || message !== undefined && step === "idle") && <tr className="les2-subrow"><td colSpan={4}>
   {step === "removing" && <WriteRegion><div className="les2-form"><Select label={`Why remove "${lesson.title}"`} value={reason} placeholder="Choose a reason" options={RETIRE_REASONS} onValueChange={setReason} />
    <div className="les2-actions"><Button variant="danger" disabled={reason === ""} onClick={() => { void remove(); }}>Remove lesson</Button><Button variant="quiet" onClick={() => { setStep("idle"); }}>Cancel</Button></div></div></WriteRegion>}
   {step === "rule" && graduate && <WriteRegion><GraduationCardView project={project} card={card} /></WriteRegion>}
   {step === "look" && <div className="les2-look"><p><VisibleText text={lesson.description !== "" ? lesson.description : lesson.body} /></p><p className="les2-quiet">Marked wrong {plural(harmful, "time")}. Read it again, then remove it if it no longer fits.</p></div>}
   {message !== undefined && step === "idle" && <p role="alert" className="les2-bad"><VisibleText text={message} /></p>}
  </td></tr>}
 </>;
}

function InUse({ project, list, onOff }: { project: string; list: ReturnType<typeof useList>; onOff: () => void }) {
 const week = useWeekRead(project), [all, setAll] = useState(false), [now] = useState(() => Date.now());
 const ranked = [...list.lessons].sort((a, b) => b.counters.helpful - a.counters.helpful || (b.usedInTasks ?? 0) - (a.usedInTasks ?? 0) || b.counters.loaded - a.counters.loaded), shown = all ? ranked : ranked.filter((lesson, index) => index < TOP || lesson.id === week.card?.lessonId);
 return <ListState list={list}>
  <div className="les2-head"><h2>In use <span className="les2-count">{list.lessons.length}{list.read.hasNextPage ? "+" : ""}</span><span className="les2-quiet"> {all ? "" : `top ${String(Math.min(TOP, ranked.length))} by how often they helped`}</span></h2>
   <span className="les2-head-links"><TidyLink project={project} />{!all && ranked.length > TOP && <button type="button" className="les2-link" onClick={() => { setAll(true); }}>See all {ranked.length}</button>}</span></div>
  <TidyPanel project={project} />
  {ranked.length === 0 ? <p className="les2-quiet">No lessons are in use yet. When a maintainer approves one, it shows here and guides future tasks.</p>
   : <div className="les2-card les2-table-card"><table className="les2-table" aria-label="Lessons in use"><thead><tr><th scope="col">Lesson</th><th scope="col">Helped</th><th scope="col">Marked wrong</th><th scope="col"><span className="les2-sr">What you can do</span></th></tr></thead>
    <tbody>{shown.map(lesson => <InUseRow key={lesson.id} project={project} lesson={lesson} now={now} card={week.card} />)}</tbody></table></div>}
  <RetireRequests project={project} />
  <TeamRules project={project} />
  <ByCodeArea project={project} onOff={onOff} />
  <LessonChecks project={project} />
  <WeekDrafts project={project} />
 </ListState>;
}

function Removed({ list }: { list: ReturnType<typeof useList> }) {
 return <ListState list={list}>{list.lessons.length === 0 ? <p className="les2-quiet">No lessons have been rejected, taken out or lapsed.</p>
  : <ul className="les2-removed" aria-label="Removed lessons">{list.lessons.map(lesson => <li key={lesson.id}><b><VisibleText text={lesson.title} /></b>
   <span className="les2-quiet" {...(lesson.became === undefined ? {} : { "data-testid": "lesson-became" })}>{lesson.became !== undefined ? becameWords(lesson.became.kind) : `${RETIRED_STATUS[lesson.status] ?? "No longer used"}${reasonWords(lesson.rejectedReason) === undefined ? "" : `: ${reasonWords(lesson.rejectedReason)!.toLowerCase()}`}`}</span></li>)}</ul>}</ListState>;
}

function Waiting({ project, list }: { project: string; list: ReturnType<typeof useList> }) {
 return <>
  <VisuallyHidden component="h2">Waiting for you</VisuallyHidden>
  <WeekFailure project={project} />
  <TrialOfferCard project={project} />
  <WeekNeedLook project={project} />
  <ListState list={list}>
   {list.lessons.length === 0 ? <p className="les2-quiet">{list.canDecide ? "Nothing waits for a decision." : "Only a maintainer of this project, or an admin, decides proposed lessons. Nothing waits for you."}</p>
    : <ul className="les2-cards" aria-label="Lessons waiting for you">{list.lessons.map(lesson => <LessonCard key={lesson.id} project={project} lesson={lesson} />)}</ul>}
  </ListState>
  <LearningSection project={project} column />
 </>;
}

function Noticed({ project, corrections, onExample }: { project: string; corrections: ReturnType<typeof useLessonRepeats>; onExample: (lessonId: string) => void }) {
 const data = corrections.data;
 return <>
  {data === undefined ? null : data.corrections === 0 ? <p className="les2-quiet">No corrections yet this month.</p>
   : <p data-testid="lesson-repeats"><b>{plural(data.corrections, "correction")}</b> this month · {!data.enoughData ? "too few to tell how many repeated" : data.repeated === 0 ? "none repeated" : `${String(data.repeated)} repeated`}{data.truncated && " · only part of the month counted"}. A correction that repeats becomes a proposed lesson.</p>}
  <details className="les2-fold"><summary>Where Rovara learns from</summary><LearningSources project={project} onExample={onExample} bare /></details>
 </>;
}

/** /app/projects/<p>/how-we-work/lessons */
export function LessonsPage({ project }: { project: string }) {
 const [tidyOpen, setTidyOpen] = useState(false);
 const [params, setParams] = useSearchParams(), asked = params.get("tab"), tab: LessonTab = isLessonTab(asked) ? asked : "waiting";
 const proposed = useList(project, "proposed"), approved = useList(project, "approved"), retired = useList(project, "retired"), repeats = useLessonRepeats(project);
 const waiting = proposed.lessons.length, inUse = approved.lessons.length + (approved.read.hasNextPage ? "+" : "");
 const noticed = repeats.data === undefined || !repeats.data.enoughData ? undefined : Math.max(0, repeats.data.corrections - repeats.data.repeated);
 const counts: Record<LessonTab, string | undefined> = { noticed: noticed === undefined ? undefined : String(noticed), waiting: proposed.read.isSuccess ? String(waiting) : undefined, "in-use": approved.read.isSuccess ? inUse : undefined, removed: retired.read.isSuccess ? String(retired.lessons.length) + (retired.read.hasNextPage ? "+" : "") : undefined };
 const off = proposed.off || approved.off;
 return <BandStateContext.Provider value={{ permanentOpen: false, setPermanentOpen: () => undefined, tidyOpen, setTidyOpen }}><div className="g4-page hw2-page les2-page" data-testid="lessons-page">
  <Crumbs items={[{ label: project, to: paths.project(project) }, { label: "How we work", to: paths.projectHowWeWork(project) }, { label: "Lessons" }]} />
  <PageHeader title="Lessons" description="Things Rovara picked up from tasks, reviews and send-backs on this project. A maintainer approves a lesson before Rovara uses it." actions={<LearningSwitch project={project} />} />
  <StaleSlot />
  {off ? <p className="les2-quiet" data-testid="lessons-off">Lessons are off. Rovara isn&apos;t learning from corrections here, and no lessons are given to tasks.</p> : <>
   <div className="les2-steps" role="tablist" aria-label="Lesson steps">{LESSON_TABS.map(([id, label]) => <button key={id} type="button" role="tab" id={"les2-tab-" + id} aria-selected={tab === id} aria-controls="les2-panel" onClick={() => { const next = new URLSearchParams(params);next.set("tab", id);setParams(next, { replace: true }); }}>
    <span>{label}</span><b>{counts[id] ?? "–"}</b><small>{TAB_LINES[id]}</small></button>)}</div>
   <p className="les2-quiet les2-steps-note">Four equal steps, left to right. Each lesson lives in exactly one of them.</p>
   <div role="tabpanel" id="les2-panel" aria-labelledby={"les2-tab-" + tab}>
    {tab === "noticed" && <Noticed project={project} corrections={repeats} onExample={() => { const next = new URLSearchParams(params);next.set("tab", "in-use");setParams(next, { replace: true }); }} />}
    {tab === "waiting" && <Waiting project={project} list={proposed} />}
    {tab === "in-use" && <InUse project={project} list={approved} onOff={() => undefined} />}
    {tab === "removed" && <Removed list={retired} />}
   </div>
   <p className="les2-quiet les2-foot">The weekly lessons summary is set in <Link to={paths.project(project) + "?tab=settings"}>Project settings, Notifications</Link>. It is no longer on this page.</p>
  </>}
 </div></BandStateContext.Provider>;
}
