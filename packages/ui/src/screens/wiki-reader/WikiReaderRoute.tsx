import { useParams } from "react-router";
import { Stack } from "@mantine/core";
import { ProjectOverviewProjectSchema } from "@agentx/contracts/web";
import { useProject } from "../../api/projects.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { Skeleton } from "../../design/Skeleton.js";
import { paths } from "../../paths.js";
import { NotFound } from "../../shell/NotFound.js";
import { Crumbs } from "../rules-lessons-read/Crumbs.js";
import { WikiSkillsReadEntry } from "../wiki-skills-read/ReadEntry.js";

/** /app/projects/<p>/wiki: the project's wiki reader, on its own page (opened from the Wiki link in the project's header). */
export function WikiReaderRoute() {
  const { name } = useParams(), parsed = ProjectOverviewProjectSchema.shape.name.safeParse(name), project = parsed.success ? parsed.data : undefined, read = useProject(project);
  if (project === undefined) return <NotFound />;
  if (read.isPending) return <Skeleton label="Loading the wiki" />;
  if (read.isError || read.data === undefined) return <NotFound />;
  return <MantineDesktopArea><Stack gap="sm" miw={0}><Crumbs items={[{ label: project, to: paths.project(project) }, { label: "Wiki" }]} /><WikiSkillsReadEntry key={project} project={project} area="wiki" /></Stack></MantineDesktopArea>;
}
