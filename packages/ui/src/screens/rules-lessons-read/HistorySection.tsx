import { useState } from "react";
import { useLocation } from "react-router";
import { useLessonPages } from "../../api/learned.js";
import { servedReadState } from "../../api/served-read.js";
import { skillsOffered, useSkills } from "../../api/skills.js";
import { VisibleText } from "../../design/VisibleText.js";
import { Button } from "../../design/Button.js";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { readNotOffered } from "./not-offered.js";
import { KIND_WORDS, dayWords, keptEntries, retiredEntries, ruleEntries, skillEntries, sortHistory, type HistoryEntry } from "./history-model.js";

/** Entries shown before "Show all". */
const FIRST = 10;
function Entry({ entry }: { entry: HistoryEntry }) {
 const meta = [entry.detail, entry.by === undefined ? undefined : "by " + entry.by];
 return <li className="hww-hist-row"><span className="hww-tag hww-tag-line">{KIND_WORDS[entry.kind]}</span>
  <div><p><VisibleText text={entry.text} />{entry.live === true && <> <span className="hww-tag hww-tag-project">Live</span></>}</p>
   {(meta.some(part => part !== undefined) || entry.at !== undefined) && <p className="hww-quiet">{meta.filter(part => part !== undefined).map((part, index) => <span key={index}>{index > 0 && " · "}<VisibleText text={part} /></span>)}{entry.at !== undefined && <>{meta.some(part => part !== undefined) && " · "}<time>{dayWords(entry.at)}</time></>}</p>}</div>
 </li>;
}
/**
 * History: what changed in How we work, newest first: rule versions, lessons kept or retired, and where each skill stands. It opens from the version line (`#history`) and stays folded otherwise.
 * It only draws what Code serves; AI model changes are not recorded there, so the page says so instead of listing any.
 */
export function HistorySection({ project }: { project: string }) {
 const { api } = useReadContext(), { hash, key } = useLocation(), [picked, pick] = useState<{ key: string; open: boolean }>(), [all, setAll] = useState(false);
 // The address opens it (the version line's link, `#history`); a choice made here holds until the address changes again.
 const open = picked?.key === key ? picked.open : hash === "#history", setOpen = (next: boolean) => { pick({ key, open: next }); };
 const how = useAreaRead([project, "how"], () => api.how(project)), agentId = how.data?.process.agentId ?? "";
 const versions = useAreaRead(["history", agentId], () => api.history(agentId), how.data !== undefined && open);
 const kept = useLessonPages(project, "approved", open), gone = useLessonPages(project, "retired", open), skills = useSkills(project, open);
 const rules = servedReadState(versions).data?.versions, keptRows = servedReadState(kept).data?.pages.flatMap(page => page.lessons), goneRows = servedReadState(gone).data?.pages.flatMap(page => page.lessons), skillRows = skillsOffered(skills) ? skills.data?.skills : undefined;
 const entries = sortHistory([...ruleEntries(rules ?? []), ...keptEntries(keptRows ?? []), ...retiredEntries(goneRows ?? []), ...skillEntries(skillRows ?? [])]);
 const loading = open && (versions.isPending && !readNotOffered(versions) || kept.isPending || gone.isPending), shown = all ? entries : entries.slice(0, FIRST);
 return <section className="hww-section hww-framed" id="history" aria-labelledby="hww-history-title" data-testid="history">
  <div className="hww-intro"><div><h2 id="hww-history-title">History</h2><p className="hww-quiet">What changed in how we work here: rules, lessons kept or retired, and skills. <button type="button" className="hww-link" aria-expanded={open} aria-controls="hww-history-body" onClick={() => { setOpen(!open); }}>{open ? "Hide history" : "Show history"}</button></p></div></div>
  {open && <div id="hww-history-body">
   {loading && entries.length === 0 ? <p className="hww-quiet" role="status">Reading the history…</p> : entries.length === 0 ? <p className="hww-quiet">Nothing has changed here yet.</p>
    : <ol className="hww-hist" aria-label="What changed">{shown.map(entry => <Entry key={entry.key} entry={entry} />)}</ol>}
   {!all && entries.length > FIRST && <Button variant="quiet" onClick={() => setAll(true)}>Show all {entries.length}</Button>}
   <p className="hww-quiet">A task keeps the version of the rules it started with. Changes to AI models are not listed here yet.</p>
  </div>}
 </section>;
}
