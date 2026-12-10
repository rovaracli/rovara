// "Also set up" on the project's Settings tab (owner 2026-11-29: the old Setup tab is gone, tasks run without any setup). Optional things moved here from it, for the people who may change the project: the eval check
// from your CI, the AI eval line and the wiki build (browser testing left with the setup agent: its page, routes and approval are gone; tests still pause and renew their accounts by themselves), and the browser evidence recipe (the before and after pictures of the app's pages). Every row says one line of where it stands. Mantine only.
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { evalCheckAbsent, evalCheckKey, useEvalCheckApi } from "../../api/eval-check.js";
import { ApiError } from "../../api/errors.js";
import { servedReadState } from "../../api/served-read.js";
import { useWikiSetupApi, wikiSetupAbsent, wikiSetupKey } from "../../api/wiki-setup.js";
import { VisibleText } from "../../design/VisibleText.js";
import { EVAL_CHECK_ROW_WORDS, EvalCheckRow } from "../setup/EvalCheckRow.js";
import { WikiChecklistRow } from "../setup/wiki/WikiChecklistRow.js";
import { browserEvidenceAbsent } from "../../api/browser-evidence.js";
import { BROWSER_EVIDENCE_WORDS, BrowserEvidenceForm, repositoryName, useBrowserEvidence } from "./BrowserEvidenceForm.js";

const WORDS = {
  heading: "Also set up", optional: "Optional. Tasks run without any of these.", open: "Open",
  wiki: { title: "Project wiki", none: "Not built.", building: (written: number, planned: number) => planned > 0 ? `Building, ${String(written)} of ${String(planned)} pages.` : "Building.", pages: (n: number) => `${String(n)} ${n === 1 ? "page" : "pages"}.`, unknown: "Couldn't read it just now." },
  evalCheck: { title: "Eval check from your CI" },
} as const;

function ExtraRow({ id, title, line, action, panel, note }: { id: string; title: string; line: ReactNode; action?: ReactNode; panel?: ReactNode; note?: ReactNode }) {
  return <li id={`also-${id}`} data-testid={`also-${id}`}>
    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
      <Stack gap={2} miw={0}>
        <Text fw={600}>{title}</Text>
        <Text size="sm" c="dimmed" data-testid={`also-${id}-line`}>{line}</Text>
        {note !== undefined && <Text size="sm" c="dimmed" data-testid={`also-${id}-limits`}>{note}</Text>}
      </Stack>
      {action}
    </Group>
    {panel}
  </li>;
}
function OpenButton({ id, open, onClick }: { id: string; open: boolean; onClick: () => void }) {
  return <Button variant="default" aria-expanded={open} data-testid={`also-${id}-open`} onClick={onClick}>{WORDS.open}</Button>;
}

function WikiExtra({ project, companyAdmin }: { project: string; companyAdmin: boolean }) {
  const api = useWikiSetupApi(), [open, setOpen] = useState(false);
  const read = useQuery({ queryKey: wikiSetupKey(project, "build"), queryFn: () => api.build(project), retry: false, refetchInterval: current => (current.state.data?.status === "running" ? 4_000 : false) });
  if (read.isError && wikiSetupAbsent(read.error)) return null;
  const view = servedReadState(read).data, W = WORDS.wiki;
  const line = read.isPending ? "Reading." : view === undefined ? W.unknown : view.status === "running" ? W.building(view.summary?.pagesWritten ?? 0, view.summary?.pagesPlanned ?? 0) : view.wiki.pages > 0 ? W.pages(view.wiki.pages) : W.none;
  return <ExtraRow id="wiki" title={W.title} line={line} action={<OpenButton id="wiki" open={open} onClick={() => { setOpen(!open); }} />} panel={open ? <WikiChecklistRow project={project} companyAdmin={companyAdmin} bare startOpen /> : undefined} />;
}

function EvalCheckExtra({ project }: { project: string }) {
  const api = useEvalCheckApi(), [open, setOpen] = useState(false);
  const read = useQuery({ queryKey: evalCheckKey(project), queryFn: () => api.read(project), retry: false });
  if (read.isError && evalCheckAbsent(read.error)) return null;
  const view = read.data, W = EVAL_CHECK_ROW_WORDS;
  const line = read.isPending ? W.loading : view === undefined ? W.readError : view.confirmed !== null ? `Chosen: ${view.confirmed.name}` : view.proposals?.verdict === "proposals" ? W.proposed : view.proposals?.verdict === "none_found" ? (view.proposals.reason === "no_workflows" ? W.noWorkflows : W.noneFound) : view.proposals?.verdict === "unknown" ? W.unknown : W.noneChosen;
  return <ExtraRow id="evalcheck" title={WORDS.evalCheck.title} line={<VisibleText text={line} />} action={<OpenButton id="evalcheck" open={open} onClick={() => { setOpen(!open); }} />} panel={open ? <EvalCheckRow project={project} bare /> : undefined} />;
}

/** TE-H1 browser evidence: the project's recipe for the before and after pictures of its pages. Only a company owner or admin reads or saves it (Code decides again); anyone else is told so and nothing is asked. */
function BrowserEvidenceExtra({ project, companyAdmin, repositories }: { project: string; companyAdmin: boolean; repositories: ReadonlyArray<{ name?: string | undefined; fullName: string }> }) {
  const [open, setOpen] = useState(false), W = BROWSER_EVIDENCE_WORDS;
  const read = useBrowserEvidence(project, companyAdmin);
  if (read.isError && browserEvidenceAbsent(read.error)) return null;
  const view = read.data;
  const line = !companyAdmin ? W.notAllowed : read.isPending ? W.reading : view === undefined ? (read.error instanceof ApiError && read.error.status === 403 ? W.notAllowed : W.readError) : view.version === 0 || view.recipe === undefined ? W.off : W.on(view.recipe.routes.length);
  return <ExtraRow id="browser-evidence" title={W.title} line={line}
    action={companyAdmin && view !== undefined ? <OpenButton id="browser-evidence" open={open} onClick={() => { setOpen(!open); }} /> : companyAdmin && read.isError ? <Button variant="default" data-testid="also-browser-evidence-retry" onClick={() => { void read.refetch(); }}>{W.retry}</Button> : undefined}
    panel={open && view !== undefined ? <BrowserEvidenceForm key={String(view.version)} project={project} repositories={repositories.map(repositoryName)} view={view} /> : undefined} />;
}

/** The admin-only section. `companyAdmin`: a company owner or admin (the wiki build's own rule); the section itself is for whoever may change the project. */
export function AlsoSetUp({ project, companyAdmin, repositories = [] }: { project: string; companyAdmin: boolean; /** The project's repositories: the app's repository is asked for only when there are several. */ repositories?: ReadonlyArray<{ name?: string | undefined; fullName: string }> }) {
  return <Paper withBorder component="section" p="lg" aria-labelledby="rv-also-set-up-heading" data-testid="settings-also">
    <Stack gap="sm">
      <Title order={2} id="rv-also-set-up-heading">{WORDS.heading}</Title>
      <Text c="dimmed">{WORDS.optional}</Text>
      <Stack component="ul" gap="md" m={0} p={0} style={{ listStyle: "none" }} aria-label={WORDS.heading}>
        <EvalCheckExtra project={project} />
        <WikiExtra project={project} companyAdmin={companyAdmin} />
        <BrowserEvidenceExtra project={project} companyAdmin={companyAdmin} repositories={repositories} />
      </Stack>
    </Stack>
  </Paper>;
}
