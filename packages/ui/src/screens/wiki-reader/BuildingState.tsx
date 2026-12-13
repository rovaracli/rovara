import { Box, Group, Text } from "@mantine/core";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { Card } from "../wiki-skills-read/parts.js";
import type { WikiSetupBuild } from "./types.js";

/** The wiki has no page yet. While a build runs it says so, with progress; otherwise it says what a wiki is and, for people who may build, opens the settings where the build starts. */
export function EmptyWiki({ build, canBuild, onOpenSettings, ended }: { build: WikiSetupBuild | undefined; canBuild: boolean; onOpenSettings: () => void; /** How the last build ended, in Code's words, when it ended without any page. */ ended?: string | undefined }) {
  if (build?.status === "running") {
    const planned = build.summary?.pagesPlanned ?? 0, written = build.summary?.pagesWritten ?? 0;
    return <Card title="Building your wiki…" level={2}>
      <Box role="status" data-testid="wiki-building">
        {planned > 0 ? <Group gap="xs" wrap="nowrap"><progress max={planned} value={Math.min(written, planned)} aria-label="Wiki build progress" /> <span data-testid="wiki-building-progress">{String(written)} of {String(planned)} pages</span></Group> : <p>Mapping the code and planning the pages.</p>}
        <Text size="sm" c="dimmed" mt="xs">Pages show here as soon as they are written. You can leave this page.</Text>
      </Box>
    </Card>;
  }
  return <Card title="No wiki yet" level={2}>
    <Text m={0}>Rovara can write a map of this project&apos;s code: its main parts, how they connect and a page for each repository. Every sentence links to the file it came from.</Text>
    {ended !== undefined && <Text size="sm" c="dimmed" role="status" m={0}><VisibleText text={ended} /></Text>}
    {canBuild ? <Group gap="xs"><Button variant="primary" data-testid="wiki-set-up" onClick={onOpenSettings}>Set up the wiki</Button></Group> : <Text size="sm" c="dimmed" m={0}>A project admin builds the wiki. Tasks do not read it until it exists.</Text>}
  </Card>;
}
