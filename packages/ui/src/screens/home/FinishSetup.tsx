// Finish setting up (C1 of the 12-13 Today design): for each of the person's projects whose setup checklist is not complete, one line with the next step, read from Code's real state (never a saved position):
// "orders-api · 2 of 3 steps done · Next: connect an AI key", with Continue setup. It is drawn only while something is incomplete (nothing stays behind when the checklist is whole), only for a person who can
// do a setup step (a company owner or admin, or a project's maintainer: the same test the admin section uses), and "Not now" hides one line for 7 days in this browser (a nudge, not work, so it needs no server).
// A person with no project at all keeps the empty state that points to the next step: "Pick repos" for a company owner or admin, "Ask your company's admins to add you" for anyone else (no admin is named: the member
// list is admin-only). For a brand-new person with no tasks yet this section is the page and leads it under "Start here".
import { Box, Button as MButton, Group, Menu, Text, ActionIcon } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Ellipsis } from "lucide-react";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { useNav } from "../account/use-nav.js";
import { administersAnything } from "../today/administers.js";
import { checklistProgress, setupChecklistKey, useSetupChecklistApi } from "../../api/setup-checklist.js";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";

/** How many projects Today asks about (each is one read). */
const FINISH_SETUP_PROJECTS = 3;
export const FINISH_SETUP_WORDS = Object.freeze({
 title: "Finish setting up",
 start: "Start here",
 continue: "Continue setup",
 notNow: "Not now",
 noProjects: "No projects yet",
 pickRepos: "Pick repos",
 pickIntro: "Pick the repos Rovara should work on. Each project gets a short checklist.",
 askAdmins: "Ask your company's admins to add you to a project.",
});
const NEXT_WORDS: Readonly<Record<string, string>> = Object.freeze({ repos: "add a repo", aiAndSpend: "connect an AI key or choose Rovara's AI", firstTask: "start your first task" });
const NOT_NOW_KEY = "rovara.finish-setup-not-now", NOT_NOW_MS = 7 * 864e5;
/** A project whose checklist was read whole stays unread for this long in this browser (beta 12-14: the page asked about projects that had nothing left to do on every visit, 6 to 11 s each on a busy Code). */
const COMPLETE_KEY = (project: string) => "rovara.finish-setup-complete." + project, COMPLETE_MS = 6 * 36e5;
const completeRecently = (host: ReturnType<typeof useAppHost>, project: string, now: number): boolean => {
 try { const at = Number(host.storage.get(COMPLETE_KEY(project)));return Number.isFinite(at) && at > 0 && now - at < COMPLETE_MS && at <= now; } catch { return false; }
};

export interface SetupLine { project: string; done: number; total: number; next: string | undefined }
export interface FinishSetupState {
 /** The person has no project at all: the empty state, by role. */
 noProjects: boolean;
 admin: boolean;
 /** Incomplete projects this person can act on, not hidden by "Not now". */
 lines: SetupLine[];
 notNow: (project: string) => void;
}
const readNotNow = (host: ReturnType<typeof useAppHost>, now: number): Record<string, number> => {
 try { const raw = JSON.parse(host.storage.get(NOT_NOW_KEY) ?? "{}") as unknown;return typeof raw === "object" && raw !== null ? Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] > now)) : {}; }
 catch { return {}; }
};

/**
 * The checklists of the person's first projects. `undefined` until the nav has answered.
 * `after` (Today passes "the task list has answered"): the reads wait for it, so they never share Code with the list that paints the page. A project read whole and complete is not read again in this browser for six hours.
 */
export function useFinishSetup(after = true): FinishSetupState | undefined {
 const nav = useNav(), api = useSetupChecklistApi(), host = useAppHost();
 const [hidden, setHidden] = useState(() => readNotNow(host, Date.now())), [openedAt] = useState(() => Date.now());
 const projects = (nav?.projects ?? []).slice(0, FINISH_SETUP_PROJECTS).map(project => project.name), may = administersAnything(nav);
 const reads = useQueries({ queries: projects.map(project => ({ queryKey: setupChecklistKey(project), queryFn: () => api.status(project), retry: false, staleTime: 60_000, enabled: may && after && !completeRecently(host, project, openedAt) })) });
 // A checklist with nothing left to do is remembered, so the next visit asks nothing about that project.
 useEffect(() => {
  reads.forEach((read, index) => {
   if (read.data === undefined || checklistProgress(read.data).next !== undefined) return;
   try { host.storage.set(COMPLETE_KEY(projects[index]!), String(Date.now())); } catch { /* A blocked store only means it is asked again. */ }
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [reads.map(read => read.dataUpdatedAt).join(",")]);
 if (nav === undefined) return undefined;
 const admin = nav.me.orgRole === "owner" || nav.me.orgRole === "admin";
 const lines = may ? reads.flatMap((read, index) => {
  if (read.data === undefined) return [];
  const progress = checklistProgress(read.data), project = projects[index]!;
  return progress.percent < 100 && progress.next !== undefined && hidden[project] === undefined ? [{ project, done: progress.done, total: progress.total, next: progress.next }] : [];
 }) : [];
 const notNow = (project: string) => { const next = { ...readNotNow(host, Date.now()), [project]: Date.now() + NOT_NOW_MS };try { host.storage.set(NOT_NOW_KEY, JSON.stringify(next)); } catch { /* A blocked store only keeps the line for this visit. */ }setHidden(next); };
 return { noProjects: nav.projects.length === 0, admin, lines, notNow };
}

/** The empty state of a person with no project. */
export function NoProjects({ admin }: { admin: boolean }) {
 return <MantineAppearance><Box component="section" aria-labelledby="today-no-projects" data-testid="home-no-projects" py="md">
  <Text component="h2" id="today-no-projects" m={0} mb={4} fz="md" fw={600}>{FINISH_SETUP_WORDS.noProjects}</Text>
  {admin
   ? <><Text size="sm" c="dimmed" mb="xs">{FINISH_SETUP_WORDS.pickIntro}</Text><MButton component={Link} to="/app/onboard?step=repositories" size="sm">{FINISH_SETUP_WORDS.pickRepos}</MButton></>
   : <Text size="sm" c="dimmed">{FINISH_SETUP_WORDS.askAdmins}</Text>}
 </Box></MantineAppearance>;
}

/** The section: one line per incomplete project. `lead` is the brand-new person's "Start here". */
export function FinishSetupSection({ state, lead = false }: { state: FinishSetupState; lead?: boolean }) {
 const phone = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false });
 if (state.noProjects) return <NoProjects admin={state.admin} />;
 if (state.lines.length === 0) return null;
 const title = lead ? FINISH_SETUP_WORDS.start : FINISH_SETUP_WORDS.title;
 return <MantineAppearance><Box component="section" aria-labelledby="today-finish-setup" data-testid="today-finish-setup" data-lead={lead || undefined}>
  <Text component="h2" id="today-finish-setup" m={0} mb="xs" fz="md" fw={600} tabIndex={-1}>{title} <Text span c="dimmed" fw={400} style={{ fontVariantNumeric: "tabular-nums" }}>{state.lines.length}</Text></Text>
  <Box component="ul" aria-label={FINISH_SETUP_WORDS.title} m={0} p={0} style={{ listStyle: "none", borderTop: "1px solid var(--rv-border)" }}>{state.lines.map(line => <Box component="li" key={line.project} data-testid="home-finish-setup" style={{ borderBottom: "1px solid var(--rv-border)" }} py="sm" px={4}>
   <Group justify="space-between" align="center" gap="sm" wrap={phone ? "wrap" : "nowrap"}>
    <Text miw={0} flex="1 1 14rem" style={{ overflowWrap: "anywhere" }}><Text span fw={500}><VisibleText text={line.project} /></Text>
     <Text span c="dimmed"> · {String(line.done)} of {String(line.total)} steps done{line.next === undefined ? "" : " · Next: " + (NEXT_WORDS[line.next] ?? "continue")}</Text></Text>
    <Group gap={4} wrap="nowrap">
     <MButton component={Link} to={paths.project(line.project)} size="sm" aria-label={`${FINISH_SETUP_WORDS.continue}: ${line.project}`} data-testid="home-finish-setup-open">{FINISH_SETUP_WORDS.continue}</MButton>
     <Menu position="bottom-end" withinPortal>
      <Menu.Target><ActionIcon variant="subtle" color="gray" size={phone ? 44 : 32} aria-label={`More for: ${line.project}`}><Ellipsis size={18} aria-hidden="true" /></ActionIcon></Menu.Target>
      <Menu.Dropdown><Menu.Item onClick={() => { state.notNow(line.project); }}>{FINISH_SETUP_WORDS.notNow}</Menu.Item></Menu.Dropdown>
     </Menu>
    </Group>
   </Group>
  </Box>)}</Box>
 </Box></MantineAppearance>;
}

/** The section on its own (reads its own state). */
export function FinishSetup({ lead = false }: { compact?: boolean; lead?: boolean }) {
 const state = useFinishSetup();
 return state === undefined ? null : <FinishSetupSection state={state} lead={lead} />;
}
