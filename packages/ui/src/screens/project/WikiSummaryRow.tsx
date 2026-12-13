import { Link } from "react-router";
import { Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import type { WikiIndexResponse } from "../../api/wiki.js";
import { paths } from "../../paths.js";
import { VisibleText } from "../../design/VisibleText.js";

/** Setup keeps one row for the wiki: how many pages, how current, and a link to the reader (the reader is its own page). */
export function WikiSummaryRow({ project, index }: { project: string; index: WikiIndexResponse | undefined }) {
  const pages = index?.pages.length ?? 0;
  const line = index === undefined ? "Reading the wiki." : pages === 0 ? (index.lastBuild?.state === "running" ? "Building." : "Not built.") : (pages === 1 ? "1 page" : String(pages) + " pages") + ". " + (index.freshness?.line ?? "");
  return <Paper withBorder component="section" p="lg" aria-labelledby="project-wiki" data-testid="setup-wiki-row">
    <Group justify="space-between" align="center" wrap="nowrap" gap="md">
      <Stack gap={2} miw={0}>
        <Title order={2} id="project-wiki" size="h4">Wiki</Title>
        <Text size="sm" c="dimmed" data-testid="setup-wiki-line"><VisibleText text={line.trim()} /></Text>
      </Stack>
      <Button component={Link} to={paths.projectWiki(project)} variant="default" data-testid="setup-wiki-open">Open the wiki</Button>
    </Group>
  </Paper>;
}
