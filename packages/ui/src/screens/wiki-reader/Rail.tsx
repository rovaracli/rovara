import { Anchor, Box, Code, Group, Stack, Text } from "@mantine/core";
import { hostLink } from "../project/wiki/wiki-model.js";
import { T } from "../project/wiki/wiki-text.js";
import { VisibleText } from "../../design/VisibleText.js";
import { VisuallyHidden } from "../../design/VisuallyHidden.js";
import { Money } from "../../design/Money.js";
import { RailCard, Chip, day } from "../wiki-skills-read/parts.js";
import { citeFile, citeLines } from "./SourceMark.js";
import { sectionAnchor, type Repositories } from "./PageBody.js";
import type { PageView } from "./page-view.js";
import type { WikiHistoryEntry } from "./types.js";

const plainList = { listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "var(--rv-space-3)" } as const;

/** "On this page": the page's headings, each a link to its section. */
export function Contents({ view }: { view: PageView }) {
  if (view.contents.length === 0) return null;
  return <RailCard title="On this page"><nav aria-label="On this page"><Box component="ul" style={{ ...plainList, gap: "var(--rv-space-2)" }}>{view.contents.map((entry) => <li key={entry.blockId} data-level={entry.level} style={entry.level === 3 ? { paddingInlineStart: "var(--rv-space-4)" } : undefined}><Anchor href={"#" + sectionAnchor(entry.blockId)} c="var(--rv-text)"><VisibleText text={entry.text} /></Anchor></li>)}</Box></nav></RailCard>;
}

const STATE_CHIP = { found: undefined, changed: <Chip icon="clock">May be out of date</Chip>, not_found: <Chip icon="dash" dashed>Not found</Chip> } as const;
/** "Sources": the numbered marks of the page, each with its file, lines and the commit they were read at, and a link to the code host. */
export function Sources({ view, repositories }: { view: PageView; repositories: Repositories }) {
  if (view.marks.length === 0) return <RailCard title="Sources"><p>No sources on this page.</p></RailCard>;
  return <RailCard title={"Sources (" + String(view.marks.length) + ")"}><Box component="ol" style={plainList}>{view.marks.map((mark) => { const href = hostLink(repositories, mark); return <li key={mark.n} id={"wiki-source-" + String(mark.n)}>
    <Group gap="xs" align="flex-start" wrap="nowrap">
      <Text span aria-hidden="true" fw={600} style={{ flex: "0 0 auto", fontSize: "var(--rv-font-xs)", border: "1px solid var(--rv-border-medium)", borderRadius: "var(--rv-radius-sm)", padding: "2px 4px" }}>[{mark.n}]</Text>
      <Stack gap={2} miw={0}>
        <Code style={{ overflowWrap: "anywhere", background: "transparent", padding: 0 }}>{href === undefined ? <VisibleText text={citeFile(mark)} /> : <Anchor href={href} target="_blank" rel="noopener noreferrer" c="var(--rv-text)"><VisibleText text={citeFile(mark)} /><VisuallyHidden> ({T.SOURCE_OPEN})</VisuallyHidden></Anchor>}</Code>
        <Text size="sm" c="dimmed" m={0}><VisuallyHidden>Source {mark.n}: </VisuallyHidden>{citeLines(mark)} at <abbr title={mark.commit}>{mark.commit.slice(0, 7)}</abbr></Text>{STATE_CHIP[mark.source]}
      </Stack>
    </Group>
  </li>; })}</Box></RailCard>;
}

const KIND_WORDS: Readonly<Record<string, string>> = { first: "Built", refresh: "Refreshed", nightly: "Nightly refresh", auto: "Built automatically" };
const END_WORDS: Readonly<Record<string, string>> = { running: "running", stopped: "stopped", failed: "failed" };
/** "History": the wiki's builds, newest first (what each wrote, and what it cost when Code states it). */
export function History({ builds }: { builds: readonly WikiHistoryEntry[] }) {
  return <RailCard title="History">{builds.length === 0 ? <p>No builds recorded yet.</p> : <Box component="ul" style={plainList}>{builds.map((build) => <li key={build.buildId}>
    <Stack gap={2}>
      <span><strong>{KIND_WORDS[build.kind] ?? "Built"}</strong> <time dateTime={build.startedAt}>{day(build.startedAt)}</time></span>
      <Text size="sm" c="dimmed" m={0}>{String(build.pagesWritten) + (build.pagesWritten === 1 ? " page" : " pages")}{build.state === "done" ? "" : " · " + (END_WORDS[build.state] ?? build.state)}{build.spentCents === undefined ? null : <>{" · "}<Money usd={build.spentCents / 100} /></>}{" · " + build.startedBy}</Text>
    </Stack>
  </li>)}</Box>}</RailCard>;
}
