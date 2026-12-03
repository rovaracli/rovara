import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useAreaRead, useReadContext } from "./ReadEntry.js";
import { ReadState } from "./ReadState.js";
import { ProjectHowWeWorkReadScreen } from "./ProjectHowWeWorkReadScreen.js";
import { RuleHistoryView } from "./RuleHistoryReadPanel.js";
import { LearnedView } from "./ProjectLessonsReadScreen.js";
import { LearningSection } from "../project/LearningSection.js";
import { StaleSlot } from "./stale.js";
import { readNotOffered } from "./not-offered.js";
function HistoryScreen({ project }: { project: string }) {
 const { api } = useReadContext(), read = useAreaRead([project, "how"], () => api.how(project)), history = useAreaRead(["history", read.data?.process.agentId ?? ""], () => api.history(read.data?.process.agentId ?? ""), read.data !== undefined);
 // A version list this install does not offer leaves no section, so there is no heading over nothing.
 if (readNotOffered(history)) return null;
 return <section className="hww-section" id="history" aria-labelledby="hww-history-title"><h2 id="hww-history-title">History of these rules</h2>
  <ReadState read={read} scope="page" refName="PROJECT-HISTORY">{data => <RuleHistoryView agentId={data.process.agentId} />}</ReadState></section>;
}
/** An address with `#learned`, `#skills`, `#history` or `#how-a-task-runs` (the old Learned, Skills, History and Models views are sections of this one page) scrolls to it. */
function useScrollToHash() {
 const { hash } = useLocation();
 useEffect(() => { if (hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView?.({ block: "start" }); }, [hash]);
}
/**
 * The How we work tab: one page. The task pipeline is on top; the lessons, skills and history of the rules follow as sections (`#learned`, `#skills`, `#history`; the old `?view=` addresses are rewritten to these by the project page).
 * The project's title and tab strip are the host's (ProjectScreen). `skills`: the Skills page, given by the host only when this install serves skills.
 */
export function ProjectViews({ project, repository, skills }: { project: string; repository?: { fullName: string; defaultBranch: string } | undefined; skills?: ReactNode }) {
 useScrollToHash();
 return <div className="g4-page g4-project"><StaleSlot />
  <ProjectHowWeWorkReadScreen project={project} repository={repository} />
  <section className="hww-learned" id="learned" aria-labelledby="hww-learned-title"><h2 id="hww-learned-title">What Rovara has learned here</h2>
   <div className="g4-suggested"><LearningSection project={project} /></div>
   <LearnedView project={project} />
  </section>
  {skills !== undefined && <section className="hww-section" id="skills" aria-label="Skills">{skills}</section>}
  <HistoryScreen project={project} />
 </div>;
}
