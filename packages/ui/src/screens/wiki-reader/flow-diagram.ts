// Reads the one kind of Mermaid text the wiki writes (a flowchart: `graph LR`, `A[Web] -->|calls| B[Api]`) and lays it out in boxes and arrows.
// Why not the Mermaid library: it builds its picture from text with innerHTML and inline styles, and this app's page policy forbids both (trusted types
// are required and style attributes are blocked). The text is data: nothing here runs it, and anything this reader does not understand returns
// `undefined`, so the page shows the text itself instead of a wrong picture.

export type Direction = "LR" | "RL" | "TB" | "BT";
export interface FlowNode { id: string; label: string; lines: string[]; shape: "box" | "round" | "diamond" }
export type DiagramEdgeLike = { from: string; to: string; label: string; mark: number };
export interface FlowEdge { from: string; to: string; label: string | undefined; style: "solid" | "dotted" | "thick" }
export interface Flow { direction: Direction; nodes: FlowNode[]; edges: FlowEdge[] }

export const FLOW_LIMITS = { nodes: 60, edges: 120, source: 4_000, label: 80, lineChars: 22, lines: 3 } as const;
const ID = /^[A-Za-z0-9_][A-Za-z0-9_-]{0,63}/u;
const IGNORED = /^(?:%%|classDef\b|class\b|style\b|linkStyle\b|click\b|subgraph\b|end\b|direction\b)/u;
const EDGE = /^(?:(--|==|-\.)\s+([^<>|"[\](){}]{1,80}?)\s+(-->|==>|\.->)|(-->|---|==>|===|-\.->|-\.-|--x|--o))(?:\s*\|([^|]{1,80})\|)?/u;
const SHAPES: ReadonlyArray<readonly [string, string, FlowNode["shape"]]> = [["((", "))", "round"], ["([", "])", "round"], ["[(", ")]", "round"], ["{{", "}}", "diamond"], ["[[", "]]", "box"], ["[", "]", "box"], ["(", ")", "round"], ["{", "}", "diamond"], [">", "]", "box"]];

function clean(label: string): string {
  const quoted = /^"(.*)"$/su.exec(label.trim());
  return (quoted?.[1] ?? label).replace(/<br\s*\/?>/giu, " ").replace(/<[^>]*>/gu, "").replace(/\s+/gu, " ").trim().slice(0, FLOW_LIMITS.label);
}
export function wrapLabel(label: string): string[] {
  const words = label.split(" "), lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line === "" ? word : line + " " + word;
    if (next.length > FLOW_LIMITS.lineChars && line !== "") { lines.push(line); line = word; } else line = next;
  }
  if (line !== "") lines.push(line);
  const shown = lines.slice(0, FLOW_LIMITS.lines);
  if (lines.length > shown.length) shown[shown.length - 1] = (shown[shown.length - 1] ?? "").slice(0, FLOW_LIMITS.lineChars - 1) + "…";
  return shown.length === 0 ? [""] : shown.map((one) => (one.length > FLOW_LIMITS.lineChars + 6 ? one.slice(0, FLOW_LIMITS.lineChars + 5) + "…" : one));
}

/** One node reference at the start of `text`: `id` or `id[label]` (and the other bracket forms). */
function readNode(text: string): { id: string; label: string | undefined; shape: FlowNode["shape"]; rest: string } | undefined {
  const named = ID.exec(text);
  if (named === null) return undefined;
  const id = named[0], after = text.slice(id.length);
  const form = SHAPES.find(([open]) => after.startsWith(open));
  if (form === undefined) return { id, label: undefined, shape: "box", rest: after };
  const [open, close, shape] = form, inner = after.slice(open.length);
  const quoteEnd = inner.startsWith('"') ? inner.indexOf('"', 1) : -1;
  const end = inner.indexOf(close, quoteEnd > 0 ? quoteEnd : 0);
  if (end < 0) return undefined;
  return { id, label: clean(inner.slice(0, end)), shape, rest: inner.slice(end + close.length) };
}

export function parseFlow(source: string): Flow | undefined {
  if (source.length === 0 || source.length > FLOW_LIMITS.source) return undefined;
  const rows = source.split(/\r?\n|;/u).map((row) => row.trim()).filter((row) => row !== "");
  const head = /^(?:graph|flowchart)(?:\s+(LR|RL|TD|TB|BT))?$/u.exec(rows[0] ?? "");
  if (head === null) return undefined;
  const direction: Direction = head[1] === "LR" || head[1] === "RL" || head[1] === "BT" ? head[1] : "TB";
  const nodes = new Map<string, FlowNode>(), edges: FlowEdge[] = [];
  const touch = (read: { id: string; label: string | undefined; shape: FlowNode["shape"] }) => {
    const known = nodes.get(read.id);
    if (known !== undefined && read.label === undefined) return;
    const label = read.label ?? read.id;
    nodes.set(read.id, { id: read.id, label, lines: wrapLabel(label), shape: read.shape });
  };
  for (const row of rows.slice(1)) {
    if (IGNORED.test(row)) continue;
    let rest = row, previous: string | undefined, pending: { style: FlowEdge["style"]; label: string | undefined } | undefined;
    for (let guard = 0; rest !== "" && guard < 200; guard += 1) {
      rest = rest.trimStart();
      const edge = previous === undefined ? null : EDGE.exec(rest);
      if (edge !== null && pending === undefined) {
        const arrow = edge[3] ?? edge[4] ?? "-->";
        pending = { style: arrow.startsWith("=") ? "thick" : arrow.includes(".") ? "dotted" : "solid", label: clean(edge[2] ?? edge[5] ?? "") || undefined };
        rest = rest.slice(edge[0].length);
        continue;
      }
      // `&` joins several nodes on one side; this reader keeps only the chain it can place and refuses the rest.
      const node = readNode(rest);
      if (node === undefined || /^\s*&/u.test(node.rest)) return undefined;
      touch(node);
      if (previous !== undefined) {
        if (pending === undefined) return undefined;
        edges.push({ from: previous, to: node.id, label: pending.label, style: pending.style });
      }
      previous = node.id; pending = undefined; rest = node.rest;
      if (nodes.size > FLOW_LIMITS.nodes || edges.length > FLOW_LIMITS.edges) return undefined;
    }
    if (rest.trim() !== "" || pending !== undefined) return undefined;
  }
  return nodes.size === 0 ? undefined : { direction, nodes: [...nodes.values()], edges };
}

/** The flow of a diagram from the arrows Code gives (each one has a source mark, shown in its label as "label [3]"). Names are plain text; the order of first appearance is kept. */
export function flowFromEdges(edges: readonly DiagramEdgeLike[], direction: Direction = "LR"): Flow | undefined {
  if (edges.length === 0 || edges.length > FLOW_LIMITS.edges) return undefined;
  const nodes = new Map<string, FlowNode>();
  const node = (name: string): string => {
    const label = clean(name) || "?";
    if (!nodes.has(label)) nodes.set(label, { id: "n" + String(nodes.size), label, lines: wrapLabel(label), shape: "box" });
    return nodes.get(label)!.id;
  };
  const flowEdges = edges.map((edge): FlowEdge => ({ from: node(edge.from), to: node(edge.to), label: `${clean(edge.label)} [${String(edge.mark)}]`.trim(), style: "solid" }));
  return nodes.size > FLOW_LIMITS.nodes ? undefined : { direction, nodes: [...nodes.values()], edges: flowEdges };
}
/** The direction a diagram's own text asks for (`graph TD`); left to right when it does not say. */
export function directionOf(source: string): Direction {
  const head = /^\s*(?:graph|flowchart)\s+(LR|RL|TD|TB|BT)\b/u.exec(source);
  return head?.[1] === "RL" || head?.[1] === "BT" || head?.[1] === "TB" ? head[1] : head?.[1] === "TD" ? "TB" : "LR";
}

// ---- layout -------------------------------------------------------------------------------------------------------------------------------------------------------------------------

export interface Placed { node: FlowNode; x: number; y: number; w: number; h: number }
export interface PlacedEdge { edge: FlowEdge; path: string; labelAt: { x: number; y: number } | undefined }
export interface Layout { width: number; height: number; nodes: Placed[]; edges: PlacedEdge[] }

/** The label as drawn on an arrow: long ones are cut (the whole label stays in the arrow's tooltip and in the diagram's text), a trailing source number "[3]" is always kept. */
export function shortEdgeLabel(label: string): string {
  const tail = /\s\[\d+\]$/u.exec(label)?.[0] ?? "", body = tail === "" ? label : label.slice(0, label.length - tail.length);
  return body.length > 30 ? body.slice(0, 29).trimEnd() + "…" + tail : label;
}
const LABEL_CHAR = 6.8, LABEL_PAD = 10;
/** The width the label's box takes on the picture. */
export const labelWidth = (label: string) => shortEdgeLabel(label).length * LABEL_CHAR + LABEL_PAD;

const CHAR = 7, PAD_X = 14, LINE = 16, PAD_Y = 10, GAP_MAIN = 72, GAP_CROSS = 26, MARGIN = 12;
const sizeOf = (node: FlowNode) => ({ w: Math.max(72, Math.max(...node.lines.map((line) => line.length)) * CHAR + PAD_X * 2), h: node.lines.length * LINE + PAD_Y * 2 });

/** Layers by the longest path from a start; an arrow that would close a loop is ignored for the layering only. */
function layersOf(flow: Flow): Map<string, number> {
  const out = new Map<string, string[]>();
  for (const edge of flow.edges) (out.get(edge.from) ?? out.set(edge.from, []).get(edge.from)!).push(edge.to);
  const state = new Map<string, 1 | 2>(), forward: FlowEdge[] = [];
  const visit = (id: string) => {
    state.set(id, 1);
    for (const to of out.get(id) ?? []) {
      if (state.get(to) === 1) continue;
      forward.push({ from: id, to, label: undefined, style: "solid" });
      if (state.get(to) === undefined) visit(to);
    }
    state.set(id, 2);
  };
  const hasIncoming = new Set(flow.edges.map((edge) => edge.to));
  for (const node of flow.nodes) if (!hasIncoming.has(node.id) && state.get(node.id) === undefined) visit(node.id);
  for (const node of flow.nodes) if (state.get(node.id) === undefined) visit(node.id);
  const layer = new Map<string, number>(flow.nodes.map((node) => [node.id, 0]));
  for (let pass = 0; pass < flow.nodes.length; pass += 1) {
    let moved = false;
    for (const edge of forward) if ((layer.get(edge.to) ?? 0) < (layer.get(edge.from) ?? 0) + 1) { layer.set(edge.to, (layer.get(edge.from) ?? 0) + 1); moved = true; }
    if (!moved) break;
  }
  return layer;
}

export function layoutFlow(flow: Flow): Layout {
  const layer = layersOf(flow), horizontal = flow.direction === "LR" || flow.direction === "RL";
  const columns: FlowNode[][] = [];
  for (const node of flow.nodes) (columns[layer.get(node.id) ?? 0] ??= []).push(node);
  const rows = columns.filter((column) => column !== undefined);
  const sizes = new Map(flow.nodes.map((node) => [node.id, sizeOf(node)]));
  // Along the flow each layer is as deep as its biggest box; across it the boxes sit one after another and each layer is centred on the widest one.
  const main = rows.map((column) => Math.max(...column.map((node) => (horizontal ? sizes.get(node.id)!.w : sizes.get(node.id)!.h))));
  const cross = rows.map((column) => column.reduce((total, node) => total + (horizontal ? sizes.get(node.id)!.h : sizes.get(node.id)!.w), 0) + GAP_CROSS * (column.length - 1));
  const widest = Math.max(...cross);
  // The room between two layers: at least GAP_MAIN, and wide enough for the longest arrow label that crosses it when the flow runs sideways (the label sits mid-way, between the boxes, never on them).
  const gaps = rows.map((_, index) => {
    if (!horizontal) return GAP_MAIN;
    let widest = 0;
    for (const edge of flow.edges) {
      const from = layer.get(edge.from) ?? 0, to = layer.get(edge.to) ?? 0;
      if (edge.label !== undefined && from !== to && Math.min(from, to) === index) widest = Math.max(widest, labelWidth(edge.label));
    }
    return Math.max(GAP_MAIN, widest + 48);
  });
  const placed = new Map<string, Placed>();
  let along = MARGIN;
  rows.forEach((column, index) => {
    let across = MARGIN + (widest - cross[index]!) / 2;
    for (const node of column) {
      const size = sizes.get(node.id)!;
      const x = horizontal ? along + (main[index]! - size.w) / 2 : across, y = horizontal ? across : along + (main[index]! - size.h) / 2;
      placed.set(node.id, { node, x, y, w: size.w, h: size.h });
      across += (horizontal ? size.h : size.w) + GAP_CROSS;
    }
    along += main[index]! + gaps[index]!;
  });
  const total = along - (gaps[rows.length - 1] ?? GAP_MAIN) + MARGIN, span = widest + MARGIN * 2;
  let width = horizontal ? total : span, height = horizontal ? span : total;
  // RL and BT run the other way: mirror the finished picture.
  const mirror = flow.direction === "RL" || flow.direction === "BT";
  if (mirror) for (const box of placed.values()) { if (horizontal) box.x = width - box.x - box.w; else box.y = height - box.y - box.h; }
  const edges = flow.edges.flatMap((edge): PlacedEdge[] => {
    const a = placed.get(edge.from), b = placed.get(edge.to);
    if (a === undefined || b === undefined) return [];
    const fx = a.x + a.w / 2, fy = a.y + a.h / 2, tx = b.x + b.w / 2, ty = b.y + b.h / 2;
    if (a === b) {
      const x = a.x + a.w, y = a.y + a.h / 2;
      return [{ edge, path: `M${String(x)} ${String(y - 6)} C${String(x + 34)} ${String(y - 24)} ${String(x + 34)} ${String(y + 24)} ${String(x)} ${String(y + 6)}`, labelAt: { x: x + 30, y } }];
    }
    let sx: number, sy: number, ex: number, ey: number, c1x: number, c1y: number, c2x: number, c2y: number;
    if (horizontal) {
      const forward = (tx >= fx) !== mirror;
      sx = forward ? a.x + a.w : a.x; sy = fy; ex = forward ? b.x : b.x + b.w; ey = ty;
      const bend = Math.max(24, Math.abs(ex - sx) / 2) * (forward ? 1 : -1);
      c1x = sx + bend; c1y = sy; c2x = ex - bend; c2y = ey;
    } else {
      const forward = (ty >= fy) !== mirror;
      sx = fx; sy = forward ? a.y + a.h : a.y; ex = tx; ey = forward ? b.y : b.y + b.h;
      const bend = Math.max(24, Math.abs(ey - sy) / 2) * (forward ? 1 : -1);
      c1x = sx; c1y = sy + bend; c2x = ex; c2y = ey - bend;
    }
    const n = (value: number) => String(Math.round(value * 10) / 10);
    return [{ edge, path: `M${n(sx)} ${n(sy)} C${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(ex)} ${n(ey)}`, labelAt: edge.label === undefined ? undefined : { x: (sx + ex) / 2, y: (sy + ey) / 2 } }];
  });
  width = Math.max(width, 1); height = Math.max(height, 1);
  return { width, height, nodes: [...placed.values()], edges };
}

/** The arrows as sentences, for people who cannot see the picture: "Web goes to Api (calls)". */
export function describeFlow(flow: Flow): string[] {
  const name = new Map(flow.nodes.map((node) => [node.id, node.label]));
  return flow.edges.map((edge) => `${name.get(edge.from) ?? edge.from} goes to ${name.get(edge.to) ?? edge.to}${edge.label === undefined ? "" : ` (${edge.label})`}`);
}
