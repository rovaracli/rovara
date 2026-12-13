import { Anchor, Code, Popover, Stack, Text, UnstyledButton } from "@mantine/core";
import { MARK_ANCHOR, type ViewMark } from "./page-view.js";
import { VisibleText } from "../../design/VisibleText.js";
import { T } from "../project/wiki/wiki-text.js";

export const citeLines = (cite: Pick<ViewMark, "line" | "lineEnd">) => (cite.lineEnd === undefined || cite.lineEnd === cite.line ? "line " + String(cite.line) : "lines " + String(cite.line) + "⁠–⁠" + String(cite.lineEnd));
export const citeFile = (cite: Pick<ViewMark, "repo" | "path">) => cite.repo + "/" + cite.path;
const STATE_WORDS = { found: "Source found", changed: "Source changed, may be out of date", not_found: "Source not found" } as const;
const BORDER = { found: "var(--rv-border-medium)", changed: "var(--rv-status-needs-you)", not_found: "var(--rv-border-medium)" } as const;

/**
 * A small number after the sentence it supports. Pressing it opens the exact place: repository, file, the lines and the commit they were read at, with a link to the code host
 * (built only from the project's own repository, never from wiki text). The same numbers list under Sources in the right column.
 */
export function SourceMark({ cite, href, anchor = false }: { cite: ViewMark; href: string | undefined; /** The first drawing of this number in the page: the Sources list jumps here. */ anchor?: boolean }) {
  return <Popover width="min(320px, 90vw)" position="bottom" withArrow shadow="md" withinPortal keepMounted={false} transitionProps={{ duration: 0 }}>
    <Popover.Target>
      <UnstyledButton {...(anchor ? { [MARK_ANCHOR]: String(cite.n) } : {})} data-source={cite.source} aria-label={`Source ${String(cite.n)}: ${citeFile(cite)}, ${citeLines(cite)}`}
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "1.7em", height: "1.5em", marginInline: ".15em .2em", padding: "0 .25em", border: `1px ${cite.source === "not_found" ? "dashed" : "solid"} ${BORDER[cite.source]}`, borderRadius: "var(--rv-radius-sm)", background: "var(--rv-bg-raised)", color: "var(--rv-text)", font: "600 var(--rv-font-xs)/1 var(--rv-font-ui)", verticalAlign: ".1em" }}>[{cite.n}]</UnstyledButton>
    </Popover.Target>
    <Popover.Dropdown role="dialog" aria-label={`Source ${String(cite.n)}`}>
      <Stack gap={6}>
        <Code style={{ overflowWrap: "anywhere" }}><VisibleText text={citeFile(cite)} /></Code>
        <Text size="sm" c="dimmed">{citeLines(cite)} at <abbr title={cite.commit}>{cite.commit.slice(0, 7)}</abbr> · {STATE_WORDS[cite.source]}</Text>
        {href !== undefined ? <Anchor href={href} target="_blank" rel="noopener noreferrer" c="var(--rv-text)">{T.SOURCE_OPEN}<span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>: {citeFile(cite)}</span></Anchor> : <Text size="sm" c="dimmed">This repository is not linked to a code host here.</Text>}
      </Stack>
    </Popover.Dropdown>
  </Popover>;
}
