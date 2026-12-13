import { useId, type ReactNode } from "react";
import { Box, Text } from "@mantine/core";
import { describeFlow, directionOf, flowFromEdges, labelWidth, layoutFlow, parseFlow, shortEdgeLabel, type DiagramEdgeLike } from "./flow-diagram.js";

const STROKE = "var(--rv-border-strong, var(--rv-border-medium))";
const FONT = "var(--rv-font-ui)";

/**
 * A diagram block: the Mermaid flowchart the wiki wrote, drawn as boxes and arrows (see flow-diagram.ts for why it is not the Mermaid library).
 * The picture has a text twin for screen readers, and the diagram's own text stays one press away. Text this reader cannot place is shown as text, never as a wrong picture.
 */
export function FlowDiagram({ source, edges, label, marks }: { source: string; /** The arrows Code gave, each with its source mark; the diagram is drawn from them when there are any. */ edges?: readonly DiagramEdgeLike[] | undefined; label: string; /** The numbered source marks of the diagram's claims, drawn under it. */ marks?: ReactNode }) {
  const flow = (edges !== undefined && edges.length > 0 ? flowFromEdges(edges, directionOf(source)) : undefined) ?? parseFlow(source), layout = flow === undefined ? undefined : layoutFlow(flow);
  const id = useId(), arrow = "wiki-arrow-" + id.replace(/[^A-Za-z0-9_-]/gu, "");
  return <Box component="figure" m={0} data-testid="wiki-diagram" style={{ display: "flex", flexDirection: "column", gap: "var(--rv-space-3)", minWidth: 0 }}>
    {flow !== undefined && layout !== undefined ? <>
      <Box tabIndex={0} role="group" aria-label={label + ", scrollable picture"} style={{ overflow: "auto", maxWidth: "100%", border: "1px solid var(--rv-border)", borderRadius: "var(--rv-radius-md)", background: "var(--rv-bg)", padding: "var(--rv-space-3)" }}>
        <svg viewBox={`0 0 ${String(layout.width)} ${String(layout.height)}`} width={layout.width} height={layout.height} role="img" aria-label={label + ". " + describeFlow(flow).join(". ") + "."} focusable="false" style={{ display: "block", maxWidth: "none" }}>
          <defs><marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 1 L9 5 L0 9 z" fill="var(--rv-text-muted)" /></marker></defs>
          {layout.edges.map(({ edge, path, labelAt }, index) => <g key={index} data-edge={edge.style}>
            <path d={path} fill="none" stroke="var(--rv-text-muted)" strokeWidth={edge.style === "thick" ? 2.4 : 1.4} {...(edge.style === "dotted" ? { strokeDasharray: "4 3" } : {})} markerEnd={`url(#${arrow})`} />
            {labelAt !== undefined && edge.label !== undefined && <g><title>{edge.label}</title><rect x={labelAt.x - labelWidth(edge.label) / 2} y={labelAt.y - 10} width={labelWidth(edge.label)} height={20} rx={4} fill="var(--rv-bg)" stroke="var(--rv-border)" /><text x={labelAt.x} y={labelAt.y + 4} textAnchor="middle" fill="var(--rv-text-muted)" fontSize={12} fontFamily={FONT}>{shortEdgeLabel(edge.label)}</text></g>}
          </g>)}
          {layout.nodes.map(({ node, x, y, w, h }) => <g key={node.id} data-node={node.shape}>
            <title>{node.label}</title>
            {node.shape === "diamond" ? <polygon points={`${String(x + w / 2)},${String(y)} ${String(x + w)},${String(y + h / 2)} ${String(x + w / 2)},${String(y + h)} ${String(x)},${String(y + h / 2)}`} fill="var(--rv-bg-raised)" stroke={STROKE} strokeWidth={1.2} />
              : <rect x={x} y={y} width={w} height={h} rx={node.shape === "round" ? h / 2 : 6} fill="var(--rv-bg-raised)" stroke={STROKE} strokeWidth={1.2} />}
            <text textAnchor="middle" fill="var(--rv-text)" fontSize={12} fontWeight={500} fontFamily={FONT}>{node.lines.map((line, row) => <tspan key={row} x={x + w / 2} y={y + 10 + 16 * (row + 1) - 4}>{line}</tspan>)}</text>
          </g>)}
        </svg>
      </Box>
      {marks}
      <Box component="details"><Text component="summary" size="sm" c="dimmed" style={{ cursor: "pointer" }}>Diagram as text</Text><Box component="pre" m="xs 0 0" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "var(--rv-font-mono)", fontSize: "var(--rv-font-sm)" }}>{source}</Box></Box>
    </> : <>
      <Text size="sm" c="dimmed" role="status">Rovara could not draw this diagram. Its text is shown instead.</Text>
      <Box component="pre" aria-label={label} m={0} style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "var(--rv-font-mono)", fontSize: "var(--rv-font-sm)" }}>{source}</Box>
      {marks}
    </>}
  </Box>;
}
