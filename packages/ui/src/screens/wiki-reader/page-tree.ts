// The wiki's page tree, from the `parentId` and `order` every index row carries. Pure: nothing here reads or draws.
// A parent that is not in the list, or a loop of parents, never hides a page: that page becomes a top-level entry.
import type { WikiIndexEntry } from "../../api/wiki.js";

export interface TreeNode { page: WikiIndexEntry; children: TreeNode[] }

const byOrder = (a: WikiIndexEntry, b: WikiIndexEntry) => a.order - b.order || a.title.localeCompare(b.title) || a.pageId.localeCompare(b.pageId);

export function buildTree(pages: readonly WikiIndexEntry[]): TreeNode[] {
  const ids = new Set(pages.map((page) => page.pageId));
  const parentOf = new Map<string, string>();
  for (const page of pages) if (page.parentId !== undefined && page.parentId !== page.pageId && ids.has(page.parentId)) parentOf.set(page.pageId, page.parentId);
  // A page whose chain of parents comes back to itself has no top: it is lifted to the top level.
  for (const page of pages) {
    const seen = new Set<string>([page.pageId]);
    for (let at = parentOf.get(page.pageId); at !== undefined; at = parentOf.get(at)) {
      if (seen.has(at)) { parentOf.delete(page.pageId); break; }
      seen.add(at);
    }
  }
  const nodes = new Map<string, TreeNode>(pages.map((page) => [page.pageId, { page, children: [] }]));
  const roots: TreeNode[] = [];
  for (const page of [...pages].sort(byOrder)) {
    const node = nodes.get(page.pageId)!, parent = parentOf.get(page.pageId);
    (parent === undefined ? roots : nodes.get(parent)!.children).push(node);
  }
  return roots;
}

/** The pages in the order the tree shows them (a page, then everything below it). */
export function inTreeOrder(nodes: readonly TreeNode[]): WikiIndexEntry[] {
  return nodes.flatMap((node) => [node.page, ...inTreeOrder(node.children)]);
}

/** The page ids above `pageId`, top first (empty for a top-level page or an unknown id). */
export function ancestorsOf(nodes: readonly TreeNode[], pageId: string): string[] {
  const walk = (list: readonly TreeNode[], trail: string[]): string[] | undefined => {
    for (const node of list) {
      if (node.page.pageId === pageId) return trail;
      const found = walk(node.children, [...trail, node.page.pageId]);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return walk(nodes, []) ?? [];
}

/** The page the reader opens when the address names none: the overview if there is one, else the first page of the tree. */
export function firstPage(nodes: readonly TreeNode[]): string | undefined {
  const all = inTreeOrder(nodes);
  return (all.find((page) => page.kind === "overview") ?? all[0])?.pageId;
}

/** A page needs a look when part of it may be out of date or someone marked it wrong. */
export function needsLook(page: Pick<WikiIndexEntry, "flagged" | "claims">): "disputed" | "changed" | undefined {
  return page.flagged ? "disputed" : page.claims.changed > 0 ? "changed" : undefined;
}
