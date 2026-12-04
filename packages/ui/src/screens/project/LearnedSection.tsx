// The lesson pieces of the How we work page: the learning mode, a lesson card and its lists, the code-area browser and the open retire requests. rules-lessons-read/LearningBand.tsx lays them out as the "What Rovara has learned here" band.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, Stack, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import type { LessonRetireReason } from "@agentx/contracts/code-contract-v0";
import { ApiError } from "../../api/errors.js";
import { servedReadState } from "../../api/served-read.js";
import {
 INBOX_KEY, MODES, REJECT_REASONS, RETIRED_STATUS, RETIRE_REASONS, citationWords, expiryWords, fromWords, learnedKey, lessonsOff, modeLabel, notServed, reasonWords, stageWords, usageWords,
 relationWords, useLearnedApi, useLessonMode, useLessonPages, useRetireRequests, type LessonItem, type LessonList, type LessonMode,
} from "../../api/learned.js";
import { becameWords, type GraduationCard } from "../../api/graduation.js";
import { paths } from "../../paths.js";
import { useAnnounce } from "../../design/Announcer.js";
import { Button } from "../../design/Button.js";
import { BothPlaces } from "./lessons/BothPlaces.js";
import { GraduationCardView } from "./lessons/GraduationCardView.js";
import { useBandState, useWeekRead } from "./lessons/band-state.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { Select } from "../../design/Select.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { areasAbsent, useLessonAreas, type AreaPick, type LessonAreaNode, type LessonAreaRepo } from "../../api/learned-areas.js";
import { WriteRegion, useIdentityFrozen } from "./write-freeze.js";
import "../work/lessons.css";
import "./lessons/areas.css";

/** Lessons this week's summary named as new picks: their rows carry a "New" chip (the G4 Learned view supplies them from its own weekly read). */
export const NO_FRESH: ReadonlySet<string> = new Set();
export const FreshLessons = createContext<ReadonlySet<string>>(new Set());
const failureWords = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

/** The learning mode: off, suggest or auto, set by those Code says may; "Company locked" when the company's setting is the one in force. */
export function ModeRow({ project }: { project: string }) {
 const read = useLessonMode(project), api = useLearnedApi(), query = useQueryClient(), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), frozen = useIdentityFrozen();
 if (read.isPending) return <Skeleton label="Loading the learning mode" />;
 if (read.isError) return lessonsOff(read.error) || notServed(read.error) ? null : <Text role="alert" size="sm" c="red"><VisibleText text={failureWords(read.error, "Couldn't load the learning mode.")} /></Text>;
 const mode = read.data;
 async function change(next: LessonMode) {
  if (busy || next === mode.mode) return;
  setBusy(true);setError(undefined);
  try { query.setQueryData([...learnedKey(project), "mode"], await api.setMode(project, next)); }
  catch (failure) { setError(failureWords(failure, "Couldn't change the mode. Reload to check where it stands.")); }
  finally { setBusy(false); }
 }
 const hint = MODES.find(entry => entry.value === (mode.canChange ? mode.mode : mode.effective))?.hint;
 const locked = mode.lockedByCompany && <p className="hww-quiet hww-limit" data-testid="company-locked">Company limit: the company's setting keeps this project at {modeLabel(mode.effective)}. <Link to="/app/admin/ai-spending">Admin</Link></p>;
 if (!mode.canChange) return <div className="hww-mode" data-testid="learning-mode"><p><b>Learning: {modeLabel(mode.effective)}.</b> <span className="hww-quiet">{hint}</span></p>{locked}<p className="hww-quiet">Only an admin of this project, or an owner or admin of the company, can change it.</p></div>;
 return <fieldset className="hww-mode" data-testid="learning-mode" disabled={busy || frozen}>
  <legend className="hww-sr">Learning</legend>
  <div className="hww-mode-row"><span aria-hidden="true">Learning</span><div className="hww-seg">{MODES.map(entry => <label key={entry.value}><input type="radio" name={"learning-mode-" + project} value={entry.value} checked={mode.mode === entry.value} onChange={() => { void change(entry.value); }} /><span>{entry.label}</span></label>)}</div></div>
  <p className="hww-quiet hww-hint-line" aria-live="polite">{hint}</p>
  {locked}
  {error !== undefined && <p role="alert" className="hww-quiet hww-bad"><VisibleText text={error} /></p>}
 </fieldset>;
}

type Action = { kind: "idle" } | { kind: "retiring"; reason: string } | { kind: "dropping"; reason: string } | { kind: "busy" } | { kind: "done"; text: string } | { kind: "error"; text: string };
/** A rule longer than this is cut on the card, so Details repeats it whole. */
const LONG_RULE = 110;
/** The first sentence of a longer note: the card shows it as one small line; the whole note is under Details. */
const shortExpiry = (text: string) => text.replace(/ if nobody decides$/u, "");
const firstSentence = (text: string) => text.split(/(?<=\.) /u)[0] ?? text;

/**
 * One lesson as a compact card: its title, the rule in a sentence or two, one row of chips (the step and the repositories), one line of facts, and what this person may do with it.
 * Everything else (the full lesson, where it came from in the code, why it needs a look) is under one "Details" fold. Code still says who may keep, drop or retire.
 */
export function LearnedLesson({ project, lesson, list }: { project: string; lesson: LessonItem; list: LessonList }) {
 const api = useLearnedApi(), query = useQueryClient(), announce = useAnnounce(), [action, setAction] = useState<Action>({ kind: "idle" }), [more, setMore] = useState(false), [now] = useState(() => Date.now());
 const fresh = useContext(FreshLessons).has(lesson.id), from = fromWords(lesson), expiry = list === "proposed" ? expiryWords(lesson.expiresAt, now) : undefined;
 const week = useWeekRead(project), band = useBandState(), permanent = list === "approved" && week.card?.lessonId === lesson.id ? week.card : undefined;
 /** Sends one write once; what it came to is said in words (`write` answers them). */
 async function run(write: () => Promise<string>) {
  setAction({ kind: "busy" });
  // The lesson leaves its list when the lists are read again, so what happened is also announced.
  try { const text = await write();setAction({ kind: "done", text });announce(`${lesson.title}: ${text}`);void query.invalidateQueries({ queryKey: learnedKey(project) });void query.invalidateQueries({ queryKey: INBOX_KEY }); }
  catch (failure) { setAction({ kind: "error", text: failureWords(failure, "That didn't go through. Reload to check where it stands.") }); }
 }
 const busy = action.kind === "busy", relations = list === "proposed" ? relationWords(lesson, () => undefined) : [];
 const needsMore = lesson.needs !== undefined && lesson.needs.required === 2 && list === "proposed" ? (lesson.needs.have === 1 ? "One person kept it; needs one more" : "Needs two people to keep it") : undefined;
 const warnings = [...relations.map(firstSentence), ...(needsMore === undefined ? [] : [needsMore]), ...(expiry?.soon === true ? [shortExpiry(expiry.text)] : [])];
 const facts = list === "retired" ? (lesson.became !== undefined ? [becameWords(lesson.became.kind)] : [`${RETIRED_STATUS[lesson.status] ?? "No longer used"}${reasonWords(lesson.rejectedReason) === undefined ? "" : `: ${reasonWords(lesson.rejectedReason)!.toLowerCase()}`}`])
  : list === "proposed" ? [...(from === undefined ? [] : [from]), ...(lesson.supportTasks > 0 ? [`Learned from ${lesson.supportTasks === 1 ? "1 task" : `${String(lesson.supportTasks)} tasks`}`] : []), ...(lesson.trial === "trial" ? ["On trial"] : []), ...(expiry !== undefined && !expiry.soon ? [shortExpiry(expiry.text)] : [])]
  : [usageWords(lesson), ...(lesson.trial === "trial" ? ["On trial"] : [])];
 /** A long rule is cut at three lines on the card; the whole sentence is under Details. */
 const longRule = lesson.description.length > LONG_RULE;
 const corrected = list === "proposed" && lesson.supportTasks > 0 ? `Rovara was corrected on this ${lesson.supportTasks === 1 ? "once" : `${lesson.supportTasks} times`}.` : undefined;
 const hasDetails = list === "proposed" || longRule || (lesson.body !== "" && lesson.body !== lesson.description) || corrected !== undefined || relations.length > 0 || lesson.citations.length > 0 || (lesson.canApprove && lesson.contradicts !== undefined);
 const form = action.kind === "done" ? <p role="status" className="hww-quiet">{action.text}</p>
  : action.kind === "retiring" ? <div className="hww-form">
   <Select label={`Why retire "${lesson.title}"`} value={action.reason} placeholder="Choose a reason" options={RETIRE_REASONS} onValueChange={reason => setAction({ kind: "retiring", reason })} />
   <div className="hww-act"><Button variant="quiet" onClick={() => setAction({ kind: "idle" })}>Cancel</Button>
   <Button variant="danger" disabled={action.reason === ""} onClick={() => { const reason = RETIRE_REASONS.find(entry => entry.value === action.reason)?.value as LessonRetireReason;void run(async () => { await api.retire(project, lesson.id, reason);return "Retired. Rovara no longer gives it to tasks."; }); }}>Retire lesson</Button></div></div>
  : action.kind === "dropping" ? <div className="hww-form">
   <Select label={`Why drop "${lesson.title}"`} value={action.reason} placeholder="Choose a reason" options={REJECT_REASONS} onValueChange={reason => setAction({ kind: "dropping", reason })} />
   <div className="hww-act"><Button variant="quiet" onClick={() => setAction({ kind: "idle" })}>Cancel</Button>
   <Button variant="danger" disabled={action.reason === ""} onClick={() => { const reason = REJECT_REASONS.find(entry => entry.value === action.reason)!.value;void run(async () => { await api.drop(project, lesson.id, lesson.version, reason);return "Dropped."; }); }}>Drop lesson</Button></div></div>
  : undefined;
 const buttons = form !== undefined ? undefined : <div className="hww-act">
   {permanent !== undefined && <Button variant="secondary" aria-expanded={band.permanentOpen} aria-controls="hww-permanent" onClick={() => { band.setPermanentOpen(!band.permanentOpen); }}>Make permanent</Button>}
   {list === "approved" && lesson.canRetire && <Button variant="quiet" disabled={busy} aria-label={`Retire: ${lesson.title}`} onClick={() => setAction({ kind: "retiring", reason: "" })}>Retire</Button>}
   {list === "approved" && !lesson.canRetire && <Button variant="quiet" busy={busy} aria-label={`Ask to retire: ${lesson.title}`} onClick={() => { void run(async () => { await api.askRetire(project, lesson.id);return "Asked. The people who decide lessons will see your request."; }); }}>Ask to retire</Button>}
   {list === "proposed" && lesson.canReject && <Button variant="secondary" disabled={busy} aria-label={`Drop: ${lesson.title}`} onClick={() => setAction({ kind: "dropping", reason: "" })}>Drop</Button>}
   {list === "proposed" && lesson.canApprove && <Button variant="primary" busy={busy} aria-label={`Keep: ${lesson.title}`} onClick={() => { void run(async () => (await api.keep(project, lesson.id, lesson.version)).status === "pending" ? "Kept. It waits for one more person before Rovara uses it." : "Kept. Rovara uses it in tasks from now on."); }}>Keep</Button>}
  </div>;
 return <li><article className="hww-lc" aria-labelledby={"learned-" + lesson.id} data-lesson-id={lesson.id}>
  <h4 id={"learned-" + lesson.id} className="hww-lc-title" title={lesson.title}><VisibleText text={lesson.title} /></h4>
  {lesson.description !== "" && <p className="hww-lc-rule"><VisibleText text={lesson.description} /></p>}
  {(lesson.stages.length > 0 || lesson.scope.repos.length > 0 || fresh) && <p className="hww-tags" aria-label="Where it applies">{fresh && <span className="hww-tag hww-tag-project">New</span>}{lesson.stages.map(stage => <span key={stage} className="hww-tag">{stageWords(stage)}</span>)}{lesson.scope.repos.map(name => <span key={name} className="hww-tag hww-tag-line"><VisibleText text={name} /></span>)}</p>}
  <p className="hww-quiet hww-meta">{facts.map((fact, index) => <span key={index} {...(list === "retired" && lesson.became !== undefined && index === 0 ? { "data-testid": "lesson-became" } : {})}>{index > 0 && " · "}<VisibleText text={fact} /></span>)}{list === "retired" && lesson.became !== undefined && lesson.became.at > 0 && Number.isFinite(new Date(lesson.became.at).getTime()) && <> · <RelativeTime at={new Date(lesson.became.at).toISOString()} /></>}</p>
  {warnings.length > 0 && <p className="hww-warn">{warnings.map((warning, index) => <span key={index}>{index > 0 && " · "}<VisibleText text={warning} /></span>)}</p>}
  {form !== undefined && <WriteRegion>{form}</WriteRegion>}
  {action.kind === "error" && <p role="alert" className="hww-quiet hww-bad"><VisibleText text={action.text} /></p>}
  {(hasDetails || buttons !== undefined) && <div className="hww-foot-row">
   {hasDetails ? <button type="button" className="hww-link hww-details-toggle" aria-expanded={more} aria-controls={"details-" + lesson.id} onClick={() => { setMore(!more); }}>Details</button> : <span />}
   {buttons !== undefined && <WriteRegion>{buttons}</WriteRegion>}
  </div>}
  {hasDetails && <div id={"details-" + lesson.id} className="hww-details" hidden={!more}><div>
   {longRule && <p><VisibleText text={lesson.description} /></p>}
   {lesson.body !== "" && lesson.body !== lesson.description && <p><VisibleText text={lesson.body} /></p>}
   {corrected !== undefined && <p>{corrected}</p>}
   {list === "proposed" && lesson.counters.loaded === 0 && <p>Not loaded by a task yet.</p>}
   {expiry !== undefined && <p>{expiry.text}</p>}
   {relations.map(words => <p key={words}><VisibleText text={words} /></p>)}
   {lesson.citations.slice(0, 3).map((one, index) => { const words = citationWords(one); return <p key={index}>{words.href === undefined ? <span className="mono"><VisibleText text={words.text} /></span> : <a href={words.href} target="_blank" rel="noreferrer">{words.text}</a>}</p>; })}
   {list === "proposed" && lesson.canApprove && lesson.contradicts !== undefined && action.kind === "idle" && <WriteRegion><BothPlaces project={project} lesson={lesson} /></WriteRegion>}
  </div></div>}
  {permanent !== undefined && band.permanentOpen && <div id="hww-permanent" className="hww-slot" data-testid="this-week"><WriteRegion><GraduationCardView key={permanent.lessonId + ":" + String(permanent.version) + ":" + permanent.target + ":" + String(permanent.needs.have)} project={project} card={permanent} /></WriteRegion></div>}
 </article></li>;
}

/** The "Make permanent?" prompt for a lesson that is not in the approved list now (it was kept elsewhere): a bare card with the same button and the same card. */
function PermanentStub({ project, card }: { project: string; card: GraduationCard }) {
 const band = useBandState();
 return <ul className="hww-lc-list"><li><article className="hww-lc" aria-label={card.title}>
  <h4 className="hww-lc-title" title={card.title}><VisibleText text={card.title} /></h4>
  <div className="hww-foot-row"><span /><WriteRegion><div className="hww-act"><Button variant="secondary" aria-expanded={band.permanentOpen} aria-controls="hww-permanent" onClick={() => { band.setPermanentOpen(!band.permanentOpen); }}>Make permanent</Button></div></WriteRegion></div>
  {band.permanentOpen && <div id="hww-permanent" className="hww-slot" data-testid="this-week"><WriteRegion><GraduationCardView project={project} card={card} /></WriteRegion></div>}
 </article></li></ul>;
}

const EMPTY: Record<LessonList, string> = {
 approved: "No approved lessons yet. When people keep a proposed lesson, it shows here and guides future tasks.",
 proposed: "Nothing waits for a decision.",
 retired: "No lessons have been retired, dropped or lapsed.",
};

/** Scrolls to the lesson a "Last suggestion" link named, loading more pages until it is found or the list ends. */
function useFocusLesson(focus: string | undefined, found: boolean, hasNext: boolean, fetching: boolean, fetchNext: () => void) {
 useEffect(() => {
  if (focus === undefined) return;
  if (found) { document.getElementById("learned-" + focus)?.scrollIntoView?.({ block: "center" });return; }
  if (hasNext && !fetching) fetchNext();
 }, [focus, found, hasNext, fetching, fetchNext]);
}

export function LessonsList({ project, list, onOff, focus, repo, limit }: { project: string; list: LessonList; onOff: () => void; focus?: string | undefined; /** Only the lessons that apply to this repository (a lesson that names no repository applies to all). */ repo?: string | undefined; /** Show this many, then "Show all N". The lesson that waits on "Make permanent?" is always among them, first. */ limit?: number | undefined }) {
 const read = useLessonPages(project, list), off = read.isError && lessonsOff(read.error), week = useWeekRead(project), [all, setAll] = useState(false);
 useEffect(() => { if (off) onOff(); }, [off, onOff]);
 const named = list === "approved" ? week.card?.lessonId : undefined;
 const loaded = (read.data?.pages.flatMap(one => one.lessons).filter(lesson => repo === undefined || lesson.scope.repos.length === 0 || lesson.scope.repos.includes(repo)) ?? []).sort((a, b) => Number(b.id === named) - Number(a.id === named)), focusFound = focus !== undefined && loaded.some(lesson => lesson.id === focus);
 const fetchNext = useCallback(() => { void read.fetchNextPage(); }, [read]);
 useFocusLesson(focus, focusFound, read.hasNextPage, read.isFetchingNextPage, fetchNext);
 if (read.isPending) return <Skeleton label="Loading lessons" />;
 if (read.isError) {
  if (off) return null;
  if (notServed(read.error)) return <Text size="sm" c="dimmed" data-testid="lessons-not-served"><VisibleText text={read.error instanceof ApiError ? read.error.message : "Lessons aren't on Rovara Code yet."} /></Text>;
  return <Alert color="red" role="alert"><Stack gap="xs" align="flex-start"><Text size="sm"><VisibleText text={failureWords(read.error, "Couldn't load the lessons. Try again.")} /></Text><Button onClick={() => { void read.refetch(); }}>Try again</Button></Stack></Alert>;
 }
 const pages = read.data.pages, lessons = loaded, last = pages[pages.length - 1];
 return <>
  {list === "proposed" && lessons.length > 0 && pages[0]?.canDecide && <p className="hww-quiet">Decide them all at once from <Link to={paths.live + "?task=" + encodeURIComponent("lessons:" + project)}>your Work inbox</Link>.</p>}
  {lessons.length === 0 ? <p className="hww-quiet">{list === "proposed" && pages[0]?.canDecide === false ? "Only a maintainer of this project, or an admin, decides proposed lessons." : EMPTY[list]}</p>
   : <ul className="hww-lc-list" aria-label={list === "approved" ? "Approved lessons" : list === "proposed" ? "Proposed lessons" : "Retired lessons"}>{(limit === undefined || all || focus !== undefined ? lessons : lessons.slice(0, limit)).map(lesson => <LearnedLesson key={lesson.id} project={project} lesson={lesson} list={list} />)}</ul>}
  {limit !== undefined && !all && lessons.length > limit && <p className="hww-more-row"><button type="button" className="hww-link" onClick={() => { setAll(true); }}>Show all {lessons.length}{read.hasNextPage ? "+" : ""}</button></p>}
  {named !== undefined && week.card !== undefined && !lessons.some(lesson => lesson.id === named) && !read.hasNextPage && repo === undefined && <PermanentStub project={project} card={week.card} />}
  {focus !== undefined && !focusFound && !read.hasNextPage && <Text role="status" size="sm" c="dimmed" data-testid="focus-missing">That lesson isn't in the approved list now. It may be waiting for a decision, or retired or dropped.</Text>}
  {last?.partial && <Text size="sm" c="dimmed">Some lessons took too long to read. Load more to see the rest.</Text>}
  {read.hasNextPage && (limit === undefined || all || lessons.length <= limit) && <Button busy={read.isFetchingNextPage} onClick={() => { void read.fetchNextPage(); }}>Load more</Button>}
 </>;
}

/** One folder of the tree: its name and count, and the folders below it (open down to the second level, and along the picked path). The fold is its own button beside the one that picks the folder. */
function AreaFolder({ node, repo, pick, onPick, depth }: { node: LessonAreaNode; repo: string | null; pick: AreaPick | undefined; onPick: (next: AreaPick) => void; depth: number }) {
 const picked = pick?.kind === "folder" && pick.repo === repo && pick.folder === node.path.slice(0, -1);
 const onPath = pick?.kind === "folder" && pick.repo === repo && (pick.folder + "/").startsWith(node.path);
 const [open, setOpen] = useState(depth < 2 || onPath), shown = open || onPath;
 const folds = node.children.length > 0;
 return <li><div className="rv-area-row">
  {folds ? <button type="button" className="rv-area-fold" aria-expanded={shown} aria-label={(shown ? "Hide" : "Show") + " the folders in " + node.name} onClick={() => setOpen(!shown)}>{shown ? "\u25BE" : "\u25B8"}</button> : <span className="rv-area-fold" aria-hidden="true" />}
  <button type="button" aria-current={picked ? "true" : undefined} onClick={() => onPick({ kind: "folder", repo, folder: node.path.slice(0, -1) })}><span><VisibleText text={node.name + "/"} /></span><span className="rv-area-count">{node.lessons}</span></button>
 </div>
  {folds && shown && <ul>{node.children.map(child => <AreaFolder key={child.path} node={child} repo={repo} pick={pick} onPick={onPick} depth={depth + 1} />)}</ul>}
  {folds && shown && node.moreChildren !== undefined && <p className="rv-muted rv-learned-note">{node.moreChildren} more folders</p>}</li>;
}

function AreaRepo({ one, pick, onPick }: { one: LessonAreaRepo; pick: AreaPick | undefined; onPick: (next: AreaPick) => void }) {
 const picked = pick?.kind === "folder" && pick.repo === one.repo && pick.folder === "";
 return <li className="rv-area-repo"><button type="button" aria-current={picked ? "true" : undefined} onClick={() => onPick({ kind: "folder", repo: one.repo, folder: "" })}><span><VisibleText text={one.repo ?? "Any repository"} /></span><span className="rv-area-count">{one.lessons}</span></button>
  {one.children.length > 0 && <ul>{one.children.map(child => <AreaFolder key={child.path} node={child} repo={one.repo} pick={pick} onPick={onPick} depth={1} />)}</ul>}
  {one.moreChildren !== undefined && <p className="rv-muted rv-learned-note">{one.moreChildren} more folders</p>}</li>;
}

export const areaTitle = (pick: AreaPick) => (pick.kind === "whole" ? "Whole project" : `${pick.repo ?? "Any repository"}${pick.folder === "" ? "" : "/" + pick.folder + "/"}`);

/** The approved lessons by code area: a tree of repositories and folders (the customer's own layout), and the lessons of the one picked. "Whole project" holds those that name no area. */
function AreaBrowser({ project, tree }: { project: string; tree: ReturnType<typeof useLessonAreas> }) {
 const [pick, setPick] = useState<AreaPick>(), chosen = useLessonAreas(project, pick, pick !== undefined);
 if (tree.isPending) return <Skeleton label="Loading lessons by code area" />;
 if (tree.isError) return <div role="alert" className="rv-section-error"><p><VisibleText text={failureWords(tree.error, "Couldn't load the lessons by code area. Try again.")} /></p><Button onClick={() => { void tree.refetch(); }}>Try again</Button></div>;
 const data = tree.data, selection = chosen.data?.selection;
 if (data.total === 0) return <p className="rv-muted">{EMPTY.approved}</p>;
 return <div className="rv-areas" data-testid="areas">
  <nav className="rv-areas-nav" aria-label="Code areas">
   <ul>
    {data.repos.map(one => <AreaRepo key={one.repo ?? "*"} one={one} pick={pick} onPick={setPick} />)}
    {data.wholeProject > 0 && <li className="rv-area-repo"><button type="button" aria-current={pick?.kind === "whole" ? "true" : undefined} onClick={() => setPick({ kind: "whole" })}><span>Whole project</span><span className="rv-area-count">{data.wholeProject}</span></button></li>}
   </ul>
  </nav>
  <div className="rv-areas-main" aria-live="polite">
   {pick === undefined ? <p className="rv-areas-pick">Pick a repository or folder to see what Rovara was taught about it. {data.total} approved {data.total === 1 ? "lesson" : "lessons"} in all.</p>
    : chosen.isPending ? <Skeleton label="Loading lessons" />
    : chosen.isError ? <Text role="alert" size="sm" c="red"><VisibleText text={failureWords(chosen.error, "Couldn't load that area.")} /></Text>
    : <>
     <h3 className="rv-areas-pick" data-testid="area-title"><VisibleText text={areaTitle(pick)} /> <span className="rv-muted">({selection?.lessons.length ?? 0}{selection?.moreLessons === undefined ? "" : " of " + String((selection?.lessons.length ?? 0) + selection.moreLessons)})</span></h3>
     {selection === undefined || selection.lessons.length === 0 ? <p className="rv-muted">No approved lessons here.</p>
      : <ul className="rv-learned-list" aria-label={"Lessons for " + areaTitle(pick)}>{selection.lessons.map(lesson => <LearnedLesson key={lesson.id} project={project} lesson={lesson} list="approved" />)}</ul>}
     {selection?.moreLessons !== undefined && <p className="rv-muted rv-learned-note">{selection.moreLessons} more are not listed here. Use the full list.</p>}
    </>}
   {data.partial === true && <p className="rv-muted rv-learned-note">This project has more lessons than are counted here. Use the full list for all of them.</p>}
  </div>
 </div>;
}

/** "Browse by code area": the approved lessons as a tree of repositories and folders, folded under the list. An install with no area read, or with lessons off, shows nothing here. */
export function ByCodeArea({ project, onOff }: { project: string; onOff: () => void }) {
 const tree = useLessonAreas(project, undefined), off = tree.isError && lessonsOff(tree.error);
 useEffect(() => { if (off) onOff(); }, [off, onOff]);
 if (off || (tree.isError && areasAbsent(tree.error))) return null;
 return <details className="hww-fold"><summary>Browse by code area</summary><AreaBrowser project={project} tree={tree} /></details>;
}

/** The open retire requests, for the people who decide: each with who asked and a Retire with a reason. */
export function RetireRequests({ project }: { project: string }) {
 const approved = useLessonPages(project, "approved"), served = servedReadState(approved), canDecide = served.data?.pages[0]?.canDecide === true;
 const identityFrozen = useIdentityFrozen(), read = useRetireRequests(project, canDecide), requests = servedReadState(read), api = useLearnedApi(), query = useQueryClient(), announce = useAnnounce();
 const [reasons, setReasons] = useState<Record<string, string>>({}), [busy, setBusy] = useState<string>(), [error, setError] = useState<string>();
 // Kept facts never grant a write (DEC 324): while either read is showing its last answer after a failed re-read, the list stays but Retire is hidden and refused.
 const stale = served.staleSince !== undefined || requests.staleSince !== undefined || identityFrozen;
 if (!canDecide || requests.data === undefined || requests.data.requests.length === 0) return null;
 async function retire(lessonId: string) {
  const reason = RETIRE_REASONS.find(entry => entry.value === reasons[lessonId])?.value;
  if (reason === undefined || stale) return;
  setBusy(lessonId);setError(undefined);
  try { await api.retire(project, lessonId, reason);announce(`${requests.data?.requests.find(entry => entry.lessonId === lessonId)?.title ?? "The lesson"}: retired. Rovara no longer gives it to tasks.`);void query.invalidateQueries({ queryKey: learnedKey(project) }); }
  catch (failure) { setError(failureWords(failure, "Couldn't retire it. Reload to check where it stands.")); }
  finally { setBusy(undefined); }
 }
 return <section className="rv-learned-requests" aria-label="Asked to retire" data-testid="retire-requests"><h3>Asked to retire</h3>
  {stale && <p className="rv-muted rv-learned-note" role="status">Reconnecting. You can retire these when the list is up to date.</p>}
  <ul className="rv-learned-list">{requests.data.requests.map(request => <li key={request.lessonId}><p className="rv-learned-note"><b><VisibleText text={request.title} /></b> <span className="rv-muted">asked by <VisibleText text={request.by} />, <RelativeTime at={new Date(request.at).toISOString()} /></span></p>
   {!stale && <div className="rv-retire-form"><Select label={`Why retire "${request.title}"`} value={reasons[request.lessonId] ?? ""} placeholder="Choose a reason" options={RETIRE_REASONS} onValueChange={reason => setReasons(old => ({ ...old, [request.lessonId]: reason }))} /><Button variant="danger" busy={busy === request.lessonId} disabled={reasons[request.lessonId] === undefined} onClick={() => { void retire(request.lessonId); }}>Retire lesson</Button></div>}</li>)}</ul>
  {requests.data.more && <p className="rv-muted rv-learned-note">More requests wait than are shown here.</p>}
  {error !== undefined && <Text role="alert" size="sm" c="red"><VisibleText text={error} /></Text>}
 </section>;
}
