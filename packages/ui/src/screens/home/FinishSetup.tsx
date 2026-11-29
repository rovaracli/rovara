// Guided onboarding PR 9 (design section 1 and section 4 "empty states"): on Home, a "Finish setting up" card for each of the person's first projects whose
// checklist isn't done yet (read from Code's real state, never a saved position), and the empty state that points to the next step when there is no project:
// "Pick repos" for a company owner or admin, "Ask your company's admins to add you" for anyone else (no admin is named: the member list is admin-only).
import { Anchor, Box } from "@mantine/core";
import { Link } from "react-router";
import { useQueries } from "@tanstack/react-query";
import { useNav } from "../account/use-nav.js";
import { checklistProgress, setupChecklistKey, useSetupChecklistApi } from "../../api/setup-checklist.js";
import { useDesktopControls } from "../../design/desktop-controls.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { VisibleText } from "../../design/VisibleText.js";

/** How many projects Home asks about (each is one read). */
const FINISH_SETUP_PROJECTS = 3;

/** A person who can't add projects is told to ask the admins without naming them: the company member list is admin-only on Code (a plain member is answered 404 by design), so it is never asked for. */
function AskAdmins() {
 return <>Ask your company's admins to add you to a project.</>;
}

export function FinishSetup({ compact = false }: { compact?: boolean }) {
 const { Article } = useDesktopControls();
 const nav = useNav(), api = useSetupChecklistApi();
 const projects = (nav?.projects ?? []).slice(0, FINISH_SETUP_PROJECTS).map(project => project.name);
 const reads = useQueries({ queries: projects.map(project => ({ queryKey: setupChecklistKey(project), queryFn: () => api.status(project), retry: false })) });
 if (nav === undefined) return null;
 if (nav.projects.length === 0) {
  const admin = nav.me.orgRole === "owner" || nav.me.orgRole === "admin";
  return <section className="rv-empty" data-testid="home-no-projects"><h2>No projects yet</h2>{admin ? <><p className="rv-muted">Pick the repos Rovara should work on. Each project gets a short checklist.</p><Link className="rv-button rv-button-primary" to="/app/onboard?step=repositories">Pick repos</Link></> : <p className="rv-muted"><AskAdmins /></p>}</section>;
 }
 const unfinished = reads.flatMap((read, index) => read.data !== undefined && checklistProgress(read.data).percent < 100 && checklistProgress(read.data).next !== undefined ? [{ project: projects[index]!, progress: checklistProgress(read.data) }] : []);
 if (unfinished.length === 0) return null;
 return <MantineAppearance><Box component="aside" w={compact ? "clamp(250px, 32%, 360px)" : "100%"} flex="0 0 auto" className="rv-home-setup" aria-label="Project setup"><ol className="rv-attention-list" aria-label="Finish setting up">{unfinished.map(({ project, progress }) => <li key={project} className="rv-attention-row" data-testid="home-finish-setup"><Article><div className="rv-attention-content">
  <h2>Finish setting up <VisibleText text={project} /></h2>
  <p className="rv-attention-reason">{progress.percent}% done.{progress.next === undefined ? "" : " Next: " + NEXT_WORDS[progress.next] + "."}</p>
 </div><div className="rv-attention-actions"><Anchor component={Link} size="sm" fw={600} c="var(--mantine-color-indigo-light-color)" underline="always" to={"/app/projects/" + encodeURIComponent(project)}>Open checklist</Anchor></div></Article></li>)}</ol></Box></MantineAppearance>;
}
const NEXT_WORDS: Readonly<Record<string, string>> = Object.freeze({ repos: "add a repo", aiAndSpend: "connect an AI key or choose Rovara's AI", firstTask: "start your first task" });
