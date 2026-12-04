import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { servedReadState } from "../../api/served-read.js";
import { skillAsked } from "../wiki-skills-read/skill-asked.js";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { StaleSlot } from "./stale.js";
import { ProjectHowWeWorkReadScreen } from "./ProjectHowWeWorkReadScreen.js";
import { LearningBand } from "./LearningBand.js";
import { HistorySection } from "./HistorySection.js";
/** An address with `#learned`, `#skills`, `#history` or `#how-a-task-runs` (the old Learned, Skills, History and Models views are sections of this one page) scrolls to it. */
function useScrollToHash() {
 const { hash } = useLocation();
 useEffect(() => { if (hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView?.({ block: "start" }); }, [hash]);
}
/**
 * The How we work tab: one page. The task pipeline is on top; below it one band of what Rovara has learned (noticed, proposed, in use, skills), then the history of what changed.
 * A skill's own page (its steps, versions and approvals) opens below the band from `#skills`, or from a skill card in the band. The old `?view=` addresses are rewritten to these sections by the project page.
 * The project's title and tab strip are the host's (ProjectScreen). `skills`: the Skills page, given by the host only when this install serves skills.
 */
export function ProjectViews({ project, repository, skills, canEdit = false, repoCount = 1 }: { project: string; repository?: { fullName: string; defaultBranch: string } | undefined; skills?: ReactNode; canEdit?: boolean; repoCount?: number }) {
 useScrollToHash();
 const location = useLocation(), state: unknown = location.state, openSkills = skills !== undefined && (location.hash === "#skills" || skillAsked(state) !== undefined);
 // The "New" chip of a lesson this week's summary picked (read for every member, kept while a re-read fails).
 const { api } = useReadContext(), weekly = useAreaRead([project, "weekly"], () => api.weekly(project)), fresh = new Set((servedReadState(weekly).data?.weekly.picks ?? []).map(pick => String(pick["lessonId"])));
 return <div className="g4-page g4-project"><StaleSlot />
  <ProjectHowWeWorkReadScreen project={project} repository={repository} canEdit={canEdit} repoCount={repoCount} />
  <LearningBand project={project} fresh={fresh} />
  {openSkills && <section className="hww-section" id="skills" aria-label="Skills">
   <p className="hww-back"><Link to={{ search: "?tab=how-we-work", hash: "#learned" }}>Back to what Rovara has learned</Link></p>{skills}</section>}
  <HistorySection project={project} />
 </div>;
}
