// "Also set up" on the project's Settings tab (owner 2026-11-29: the old Setup tab is gone, tasks run without any setup). Four optional things moved here from it, for the people who may change the project: the eval check
// from your CI, the AI eval line, browser testing and the wiki build. Every row says one line of where it stands. The browser testing row never hides: a read that fails says why, and it always states what the
// feature can test. Mantine only.
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { browserTestingAbsent, browserTestingKey, useBrowserTestingApi, type BrowserTestingView } from "../../api/browser-testing.js";
import { evalCheckAbsent, evalCheckKey, useEvalCheckApi } from "../../api/eval-check.js";
import { ApiError } from "../../api/errors.js";
import { isAccessEnded, servedReadState } from "../../api/served-read.js";
import { useWikiSetupApi, wikiSetupAbsent, wikiSetupKey } from "../../api/wiki-setup.js";
import { VisibleText } from "../../design/VisibleText.js";
import { EVAL_CHECK_ROW_WORDS, EvalCheckRow } from "../setup/EvalCheckRow.js";
import { WikiChecklistRow } from "../setup/wiki/WikiChecklistRow.js";
import { BT } from "../setup/browser-testing/browser-testing-text.js";
import { faulty, whenOf } from "../setup/browser-testing/model.js";

const WORDS = {
  heading: "Also set up", optional: "Optional. Tasks run without any of these.", open: "Open",
  wiki: { title: "Project wiki", none: "Not built.", building: (written: number, planned: number) => planned > 0 ? `Building, ${String(written)} of ${String(planned)} pages.` : "Building.", pages: (n: number) => `${String(n)} ${n === 1 ? "page" : "pages"}.`, unknown: "Couldn't read it just now." },
  evalCheck: { title: "Eval check from your CI" },
  aiEvals: { title: "Rovara runs your AI eval", line: "Not available yet." },
  browser: { title: "Browser testing" },
} as const;

function ExtraRow({ id, title, line, action, panel, note }: { id: string; title: string; line: ReactNode; action?: ReactNode; panel?: ReactNode; note?: ReactNode }) {
  return <li data-testid={`also-${id}`}>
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

/** One short line of where browser testing stands: "Not set up.", "On since 12 Nov.", "Waiting for approval." Never a paragraph; the page it opens explains. */
export function browserLine(view: BrowserTestingView): string {
  if (faulty(view)) return `${BT.chipFault}.`;
  if (view.state === "on") { const when = view.approved === null ? "" : whenOf(view.approved.approvedAt); return when === "" ? `${BT.chipOn}.` : `On since ${when}.`; }
  const chip = view.state === "not-set-up" ? BT.chipNone : view.state === "draft" ? BT.chipDraft : view.state === "checking" ? BT.chipChecking : view.state === "check-failed" ? BT.chipFailed : view.state === "waiting" ? BT.chipWaiting : BT.chipPaused;
  return `${chip}.`;
}

/** Why the browser testing read gave nothing, in the page's own sentence for each cause: not on this Rovara yet, no access, or a failure to read. */
export function browserReadWords(error: unknown): string {
  if (browserTestingAbsent(error) || (error instanceof ApiError && error.status === 501)) return BT.notYet;
  if (isAccessEnded(error)) return BT.accessLostTitle;
  return `${BT.readFailedTitle} ${BT.readFailedText}`;
}

function BrowserExtra({ project }: { project: string }) {
  const api = useBrowserTestingApi();
  const read = useQuery({ queryKey: browserTestingKey(project), queryFn: () => api.read(project), retry: false });
  const view = servedReadState(read).data, to = `/app/projects/${encodeURIComponent(project)}/browser-testing`;
  const line = read.isPending ? BT.reading : view !== undefined ? browserLine(view) : browserReadWords(read.error);
  const retry = read.isError && view === undefined && !browserTestingAbsent(read.error) && !isAccessEnded(read.error);
  return <ExtraRow id="browser" title={WORDS.browser.title} line={<VisibleText text={line} />} note={BT.limits}
    action={<Group gap="xs" wrap="nowrap">{retry && <Button variant="default" data-testid="also-browser-retry" onClick={() => { void read.refetch(); }}>{BT.tryAgain}</Button>}
      <Button component={Link} variant="default" data-testid="also-browser-open" to={to}>{WORDS.open}</Button></Group>} />;
}

function EvalCheckExtra({ project }: { project: string }) {
  const api = useEvalCheckApi(), [open, setOpen] = useState(false);
  const read = useQuery({ queryKey: evalCheckKey(project), queryFn: () => api.read(project), retry: false });
  if (read.isError && evalCheckAbsent(read.error)) return null;
  const view = read.data, W = EVAL_CHECK_ROW_WORDS;
  const line = read.isPending ? W.loading : view === undefined ? W.readError : view.confirmed !== null ? `Chosen: ${view.confirmed.name}` : view.proposals?.verdict === "proposals" ? W.proposed : view.proposals?.verdict === "none_found" ? (view.proposals.reason === "no_workflows" ? W.noWorkflows : W.noneFound) : view.proposals?.verdict === "unknown" ? W.unknown : W.noneChosen;
  return <ExtraRow id="evalcheck" title={WORDS.evalCheck.title} line={<VisibleText text={line} />} action={<OpenButton id="evalcheck" open={open} onClick={() => { setOpen(!open); }} />} panel={open ? <EvalCheckRow project={project} bare /> : undefined} />;
}

/** The admin-only section. `companyAdmin`: a company owner or admin (the wiki build's own rule); the section itself is for whoever may change the project. */
export function AlsoSetUp({ project, companyAdmin }: { project: string; companyAdmin: boolean }) {
  return <Paper withBorder component="section" p="lg" aria-labelledby="rv-also-set-up-heading" data-testid="settings-also">
    <Stack gap="sm">
      <Title order={2} id="rv-also-set-up-heading">{WORDS.heading}</Title>
      <Text c="dimmed">{WORDS.optional}</Text>
      <Stack component="ul" gap="md" m={0} p={0} style={{ listStyle: "none" }} aria-label={WORDS.heading}>
        <EvalCheckExtra project={project} />
        <ExtraRow id="aievals" title={WORDS.aiEvals.title} line={WORDS.aiEvals.line} />
        <BrowserExtra project={project} />
        <WikiExtra project={project} companyAdmin={companyAdmin} />
      </Stack>
    </Stack>
  </Paper>;
}
