import type { ReactNode } from "react";
import { ReadEntry } from "./ReadEntry.js";
import { CompanyRulesReadScreen } from "./CompanyRulesReadScreen.js";
import { SetupRecipesReadScreen } from "./SetupRecipesReadScreen.js";
import { ProjectViews } from "./ProjectViews.js";

/** /app/admin/how-we-work: the company's Rules page (owners and admins). */
export function CompanyRulesPage() {
 return <ReadEntry admin header={{ crumbs: ["Company"], title: "Rules" }}><CompanyRulesReadScreen /></ReadEntry>;
}
/** /app/admin/how-we-work/recipes: the company's Setup recipes (owners and admins). */
export function SetupRecipesPage() {
 return <ReadEntry admin header={{ crumbs: ["Company"], title: "Setup recipes" }}><SetupRecipesReadScreen /></ReadEntry>;
}
/**
 * The project's How we work tab: one page (the task pipeline, then what Rovara has learned, the skills and the history). The old `?view=` addresses are rewritten by the project page (project-address.ts).
 * The project's title and tab strip are the host's (ProjectScreen); the project name it passes has already passed the host's own name check.
 */
export default function ProjectHowWeWorkPage({ project, repository, skills, canEdit, repoCount }: { project: string; repository?: { fullName: string; defaultBranch: string } | undefined; skills?: ReactNode; canEdit?: boolean; repoCount?: number }) {
 return <ReadEntry key={project} refName="PROJECT"><ProjectViews project={project} repository={repository} {...(skills === undefined ? {} : { skills })} {...(canEdit === undefined ? {} : { canEdit })} {...(repoCount === undefined ? {} : { repoCount })} /></ReadEntry>;
}
