// Projects that need an admin (owner 12-13: moved here from the Inbox page, which is deleted). Code keeps two notices about a project for the people who administer it: "Setup needs repair" (the project's
// setup stopped working) and "Nightly upkeep paused" (its monthly limit). Each row says which project, what is wrong in Code's own sentence, when, and opens the project's page, where it is fixed.
// Code answers a notice only while the reader still administers the project, so the read is made only for a person the nav marks as an admin, and a reader who may not act sees no section at all.
// A failed read is never an all-clear: the section says the notices could not be loaded and offers Try again.
import { useState } from "react";
import { Link } from "react-router";
import { Anchor, Box, Button as MButton, Group, Text, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { PROJECT_NOTICE_KIND_WORDS } from "@agentx/contracts/web";
import type { ProjectNoticeRow } from "../../api/today-attention.js";
import { Button } from "../../design/Button.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText } from "../../design/VisibleText.js";
import { paths } from "../../paths.js";

export const PROJECT_NOTICES_WORDS = Object.freeze({
 title: "Projects that need an admin",
 failed: "Rovara couldn't load project notices.",
 open: "Open project",
});

/** A kind a newer Code added reads as plain "Update". */
const kindWords = (kind: string): string => Object.hasOwn(PROJECT_NOTICE_KIND_WORDS, kind) ? PROJECT_NOTICE_KIND_WORDS[kind as keyof typeof PROJECT_NOTICE_KIND_WORDS] : "Update";
const LIST = { listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid var(--rv-border)" } as const;

/** Rows shown before "Show N more". */
export const PROJECT_NOTICES_CAP = 3;

/** The read lives with Today's other reads (`useTodayAttention`: the sidebar's badge counts the same notices), so this draws what it is given. Nothing is drawn for a person who administers nothing: the caller passes nothing then. */
export function ProjectNotices({ items, failed, retry }: { items: readonly ProjectNoticeRow[]; failed: boolean; retry: () => void }) {
 const narrow = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false }), [all, setAll] = useState(false);
 // A failed latest read hides what was read before it: a stale list must not stand for the current one.
 if (failed) return <Box role="alert" data-testid="project-notices-error" mb="md">
  <Text mb="xs">{PROJECT_NOTICES_WORDS.failed} Projects that need an admin may be missing from this page.</Text>
  <Button onClick={retry}>Check project notices again</Button>
 </Box>;
 if (items.length === 0) return null;
 const shown = all ? items : items.slice(0, PROJECT_NOTICES_CAP);
 return <Box component="section" aria-labelledby="today-project-notices" data-testid="project-notices">
  <Text component="h2" id="today-project-notices" tabIndex={-1} m={0} mb="xs" fz="md" fw={600}>{PROJECT_NOTICES_WORDS.title} <Text span c="dimmed" fw={400} style={{ fontVariantNumeric: "tabular-nums" }}>{items.length}</Text></Text>
  <ol style={LIST} aria-label={PROJECT_NOTICES_WORDS.title}>{shown.map(item => <Box component="li" key={item.id} data-testid="project-notice-row" data-kind={item.kind}
   style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) auto", columnGap: 16, rowGap: 8, alignItems: "start", padding: narrow ? "16px 0" : "16px 4px", borderBottom: "1px solid var(--rv-border)" }}>
   <Box miw={0}>
    <Group gap={8} align="baseline" wrap="wrap" miw={0}>
     <Anchor component={Link} to={paths.project(item.project)} c="var(--rv-text)" fw={500} underline="hover" style={{ overflowWrap: "anywhere" }} data-testid="project-notice-project"><VisibleText text={item.project} /></Anchor>
     <Text span size="sm" c="dimmed"><RelativeTime at={item.at} /></Text>
    </Group>
    <Text fw={600} m={0} mt={2} data-testid="project-notice-kind">{kindWords(item.kind)}</Text>
    <Text size="sm" c="dimmed" m={0} mt={2} maw="64ch" style={{ overflowWrap: "anywhere" }} data-testid="project-notice-status"><VisibleText text={item.status} /></Text>
   </Box>
   <MButton component={Link} to={paths.project(item.project)} size="sm" aria-label={`${PROJECT_NOTICES_WORDS.open}: ${item.project}`} style={narrow ? { width: "100%" } : undefined} data-testid="project-notice-open">{PROJECT_NOTICES_WORDS.open}</MButton>
  </Box>)}</ol>
  {items.length > PROJECT_NOTICES_CAP && !all && <UnstyledButton fz="sm" c="var(--rv-accent-text)" py="sm" ta="center" w="100%" td="underline" data-testid="project-notices-more" onClick={() => { setAll(true); }}>Show {String(items.length - PROJECT_NOTICES_CAP)} more</UnstyledButton>}
 </Box>;
}
