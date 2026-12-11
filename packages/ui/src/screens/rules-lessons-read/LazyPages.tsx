import { Suspense, lazy } from "react";
import { useParams } from "react-router";
import { ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { useProject } from "../../api/projects.js";
import { Skeleton } from "../../design/Skeleton.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { NotFound } from "../../shell/NotFound.js";
import { ReadEntry } from "./ReadEntry.js";
import { CompanyRulesReadScreen } from "./CompanyRulesReadScreen.js";
import { SetupRecipesReadScreen } from "./SetupRecipesReadScreen.js";
import { HowWeWorkPage } from "./HowWeWorkPage.js";
import { LessonsPage } from "../project/lessons/LessonsPage.js";

/** /app/admin/how-we-work: the company's Rules page (owners and admins). */
export function CompanyRulesPage() {
 return <ReadEntry admin header={{ crumbs: ["Company"], title: "Rules" }}><CompanyRulesReadScreen /></ReadEntry>;
}
/** /app/admin/how-we-work/recipes: the company's Setup recipes (owners and admins). */
export function SetupRecipesPage() {
 return <ReadEntry admin header={{ crumbs: ["Company"], title: "Setup recipes" }}><SetupRecipesReadScreen /></ReadEntry>;
}
// The project's Skills page (its own chunk), opened below How we work from `#skills`.
const WikiSkillsPages = lazy(async () => ({ default: (await import("../wiki-skills-read/ReadEntry.js")).WikiSkillsReadEntry }));
/** The project the address names, with what the person may do in it; `undefined` while it reads, `null` when it is not theirs to see. */
function useRouteProject() {
 const { name } = useParams(), parsed = ProjectOverviewProjectSchema.shape.name.safeParse(name), project = parsed.success ? parsed.data : undefined, read = useProject(project);
 return { project, read };
}
/** /app/projects/<p>/how-we-work: the project's How we work page (the four parts of how a task is done here). */
export function ProjectHowWeWorkRoute() {
 const { project, read } = useRouteProject();
 if (project === undefined) return <NotFound />;
 if (read.isPending) return <Skeleton label="Loading how this project works" />;
 if (read.isError || read.data === undefined) return <NotFound />;
 return <MantineDesktopArea><ReadEntry key={project} refName="PROJECT"><HowWeWorkPage project={project} canEdit={read.data.you.canEditSettings} repoCount={read.data.project.repositories.length}
  skills={<Suspense fallback={<Skeleton label="Loading the skills" />}><WikiSkillsPages project={project} area="skills" /></Suspense>} /></ReadEntry></MantineDesktopArea>;
}
/** /app/projects/<p>/how-we-work/lessons: the project's Lessons page. */
export function ProjectLessonsRoute() {
 const { project, read } = useRouteProject();
 if (project === undefined) return <NotFound />;
 if (read.isPending) return <Skeleton label="Loading the lessons" />;
 if (read.isError || read.data === undefined) return <NotFound />;
 return <MantineDesktopArea><ReadEntry key={project} refName="LESSONS"><LessonsPage project={project} /></ReadEntry></MantineDesktopArea>;
}
