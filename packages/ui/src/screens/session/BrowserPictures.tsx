import { Anchor, Box, Image, Stack, Text } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import type { ReadTask } from "./workspace-types.js";
import { artifactUrl } from "./artifact-url.js";

type Evidence = NonNullable<ReadTask["evidence"]>;
export type BrowserEvidence = Evidence["browser"];
export type ArtifactPicture = BrowserEvidence[number]["strip"]["before"][number];

/** An artifact's route as a link of this origin, or nothing: only a Rovara route that stays on this origin is ever followed. Shared by the Evidence tab and the session page's Proof panel. */
export function useArtifactUrl() {
 const host = useAppHost();
 return (link: ArtifactPicture): string | undefined => link.state === "available" && typeof link.href === "string" ? artifactUrl(link.href, host.origin) : undefined;
}

/**
 * The before and after pictures of the changed pages, one row per page path with the two sides next to each other. Only pictures whose link is available are drawn; a page with none, or a task with no browser
 * evidence, draws nothing (no heading either).
 */
export function BrowserPictures({ browser }: { browser: BrowserEvidence | undefined }) {
 const url = useArtifactUrl();
 const pages = (browser ?? []).map(entry => ({ path: entry.scenarioId, before: entry.strip.before.flatMap(link => url(link) ?? []), after: entry.strip.after.flatMap(link => url(link) ?? []) })).filter(page => page.before.length + page.after.length > 0);
 if (pages.length === 0) return null;
 return <Stack component="section" gap={12} miw={0} aria-label="Screenshots of the changed pages">
  <Text component="h3" size="sm">Screenshots of the changed pages</Text>
  {pages.map(page => <Stack component="figure" key={page.path} gap={8} m={0} miw={0} aria-label={"Screenshots of " + page.path}>
   <Text inherit component="figcaption" fw={600} style={{ overflowWrap: "anywhere" }}><VisibleText text={page.path} /></Text>
   <Box style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
    {(["before", "after"] as const).map(side => <Stack key={side} gap={4} miw={0} data-side={side}>
     <Text span size="xs" c="dimmed">{side === "before" ? "Before" : "After"}</Text>
     {page[side].map((src, index) => <Anchor key={index} href={src} target="_blank" rel="noreferrer"><Image src={src} alt={(side === "before" ? "Before: " : "After: ") + page.path} loading="lazy" bd="1px solid var(--rv-border, #ddd)" radius={4} /></Anchor>)}
    </Stack>)}
   </Box>
  </Stack>)}
 </Stack>;
}
