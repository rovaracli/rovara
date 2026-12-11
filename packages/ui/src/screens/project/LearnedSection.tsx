// The people who decide lessons see the open retire requests (a person asked for a lesson to be taken out): each with who asked and a Remove with a reason. Shown in the In use tab of the Lessons page.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../api/errors.js";
import { servedReadState } from "../../api/served-read.js";
import { areasAbsent, useLessonAreas, type AreaPick, type LessonAreaNode, type LessonAreaRepo } from "../../api/learned-areas.js";
import { Text } from "@mantine/core";
import { Skeleton } from "../../design/Skeleton.js";
import { helpedWords } from "./lessons/lessons-v2.js";
import { RETIRE_REASONS, learnedKey, lessonsOff, useLearnedApi, useLessonPages, useRetireRequests } from "../../api/learned.js";
import { useAnnounce } from "../../design/Announcer.js";
import { Button } from "../../design/Button.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { Select } from "../../design/Select.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useIdentityFrozen } from "./write-freeze.js";
import "../work/lessons.css";
import "./lessons/areas.css";

const failureWords = (error: unknown, fallback: string) => (error instanceof ApiError ? error.message : fallback);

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
 const [pick, setPick] = useState<AreaPick>(), [now] = useState(() => Date.now()), chosen = useLessonAreas(project, pick, pick !== undefined);
 if (tree.isPending) return <Skeleton label="Loading lessons by code area" />;
 if (tree.isError) return <div role="alert" className="rv-section-error"><p><VisibleText text={failureWords(tree.error, "Couldn't load the lessons by code area. Try again.")} /></p><Button onClick={() => { void tree.refetch(); }}>Try again</Button></div>;
 const data = tree.data, selection = chosen.data?.selection;
 if (data.total === 0) return <Text size="sm" c="dimmed">No lessons are in use yet.</Text>;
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
      : <ul className="rv-learned-list" aria-label={"Lessons for " + areaTitle(pick)}>{selection.lessons.map(lesson => <li key={lesson.id} data-lesson-id={lesson.id}><b><VisibleText text={lesson.title} /></b><span className="rv-muted"><VisibleText text={helpedWords(lesson, now)} /></span></li>)}</ul>}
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

