import { Link } from "react-router";
import { Anchor, Box, Group, Paper, Stack, Text } from "@mantine/core";
import { paths } from "../../paths.js";
import type { NeedsYou } from "../../api/needs-you.js";
import { otherRowsToDraw } from "../../api/needs-you.js";
import type { ReadHomeCard } from "../../api/home.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { rowDetail, batchId } from "../work/WorkPreviewList.js";
import { cutAtWord } from "../../text/title-words.js";

/**
 * The rest of "Needs you": the tasks that ask for the person but have no card of their own above (a stopped or failed task, a spec to review, a pull request waiting to be reviewed and merged),
 * and the projects' lessons waiting for review. Inbox lists the same items, so the two pages say the same thing.
 */
export function NeedsYouMore({ needs, homeCards }: { needs: NeedsYou; homeCards: readonly ReadHomeCard[] }) {
 const rows = otherRowsToDraw(needs.rows, homeCards), many = new Set(needs.rows.map(row => row.project)).size > 1;
 if (rows.length === 0 && needs.batches.length === 0) return null;
 return <Stack component="ol" gap="sm" m={0} p={0} style={{ listStyle: "none" }} aria-label="Also waiting for you" data-testid="home-more">
  {rows.map(row => <Paper component="li" key={row.id} withBorder p="md" bg="var(--rv-bg-raised)" data-task-id={row.id}>
   <Group justify="space-between" align="center" gap="md" wrap="wrap">
    <Box miw={0} flex="1 1 18rem">
     <Text component="h2" fz="lg" fw={600} lh={1.5} lineClamp={2} title={visibleText(row.title)}><VisibleText text={cutAtWord(row.title)} /></Text>
     <Text size="sm" c="dimmed"><VisibleText text={rowDetail(row, many)} /></Text>
     <Text size="sm" c="dimmed"><RelativeTime at={row.waitingSince} /></Text>
    </Box>
    <Anchor c="var(--rv-accent-text)" underline="always" component={Link} to={paths.session(row.task.sessionId ?? row.id)} aria-label={"Open task: " + visibleText(row.title)}>Open task<span aria-hidden="true"> →</span></Anchor>
   </Group>
  </Paper>)}
  {needs.batches.map(batch => <Paper component="li" key={batchId(batch.project)} withBorder p="md" bg="var(--rv-bg-raised)" data-batch={batch.project}>
   <Group justify="space-between" align="center" gap="md" wrap="wrap">
    <Box miw={0} flex="1 1 18rem">
     <Text component="h2" fz="lg" fw={600} lh={1.5}>Review lessons</Text>
     <Text size="sm" c="dimmed"><VisibleText text={`${String(batch.lessons.length)} ${batch.lessons.length === 1 ? "lesson" : "lessons"} proposed for ${batch.project}`} /></Text>
    </Box>
    <Anchor c="var(--rv-accent-text)" underline="always" component={Link} to={paths.live + "?task=" + encodeURIComponent(batchId(batch.project))}>Open lessons<span aria-hidden="true"> →</span></Anchor>
   </Group>
  </Paper>)}
 </Stack>;
}
