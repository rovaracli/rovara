import { useState } from "react";
import { Link } from "react-router";
import { Anchor, Box, Group, Text, UnstyledButton } from "@mantine/core";
import type { WikiIndexEntry } from "../../api/wiki.js";
import { VisibleText } from "../../design/VisibleText.js";
import { VisuallyHidden } from "../../design/VisuallyHidden.js";
import { needsLook, type TreeNode } from "./page-tree.js";

const LOOK_WORDS = { disputed: "Disputed", changed: "May be out of date" } as const;
const plainList = { listStyle: "none", margin: 0, padding: 0 } as const;

function Branch({ nodes, selected, href, closed, toggle, depth }: { nodes: readonly TreeNode[]; selected: string | undefined; href: (page: WikiIndexEntry) => string; closed: ReadonlySet<string>; toggle: (pageId: string) => void; depth: number }) {
  return <Box component="ul" style={{ ...plainList, ...(depth === 0 ? {} : { paddingInlineStart: "var(--rv-space-4)" }) }} {...(depth === 0 ? {} : { role: "group" })}>{nodes.map(({ page, children }) => {
    const look = needsLook(page), open = !closed.has(page.pageId), current = page.pageId === selected, kids = `wiki-kids-${page.pageId}`;
    return <li key={page.pageId}>
      <Group gap={4} wrap="nowrap" align="center" mih={32} style={{ borderRadius: "var(--rv-radius-sm)", background: current ? "var(--rv-bg-sunken)" : undefined }}>
        {children.length > 0
          ? <UnstyledButton aria-expanded={open} aria-controls={kids} aria-label={(open ? "Collapse " : "Expand ") + page.title} onClick={() => { toggle(page.pageId); }} style={{ display: "inline-grid", placeItems: "center", width: 24, height: 24, flex: "0 0 auto", color: "var(--rv-text-muted)", borderRadius: "var(--rv-radius-sm)" }}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={open ? "m4 6 4 4 4-4" : "m6 4 4 4-4 4"} /></svg>
          </UnstyledButton>
          : <Box aria-hidden="true" w={24} style={{ flex: "0 0 24px" }} />}
        <Anchor component={Link} to={href(page)} underline="hover" c="var(--rv-text)" fw={current ? 600 : 400} {...(current ? { "aria-current": "page" as const } : {})} style={{ flex: "1 1 auto", minWidth: 0, overflowWrap: "anywhere", padding: "4px 8px" }}>
          <VisibleText text={page.title} />
          {look !== undefined && <><Text span aria-hidden="true" fw={700} ml={8} c={look === "disputed" ? "var(--rv-status-failed)" : "var(--rv-status-needs-you)"}>!</Text><VisuallyHidden> ({LOOK_WORDS[look]})</VisuallyHidden></>}
        </Anchor>
      </Group>
      {children.length > 0 && open && <div id={kids}><Branch nodes={children} selected={selected} href={href} closed={closed} toggle={toggle} depth={depth + 1} /></div>}
    </li>;
  })}</Box>;
}

/** One group of the left column's tree (the column's own `nav` holds all the groups): every page, nested as the store's parent and order say. The page being read is marked; a page that needs a look carries a "!". */
export function PageTree({ nodes, selected, href }: { nodes: readonly TreeNode[]; selected: string | undefined; href: (page: WikiIndexEntry) => string }) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (pageId: string) => { setClosed((now) => { const next = new Set(now); if (next.has(pageId)) next.delete(pageId); else next.add(pageId); return next; }); };
  return <div data-testid="wiki-tree"><Branch nodes={nodes} selected={selected} href={href} closed={closed} toggle={toggle} depth={0} /></div>;
}
