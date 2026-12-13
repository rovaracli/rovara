// WIKI-CLOUD: the reader's pure parts: the page tree, where numbered marks go in a paragraph, the diagram reader and its layout, and the freshness line.
import { describe, expect, it } from "vitest";
import { ancestorsOf, buildTree, firstPage, inTreeOrder, needsLook } from "../../packages/ui/src/screens/wiki-reader/page-tree.js";
import { placeMarks } from "../../packages/ui/src/screens/wiki-reader/marks.js";
import { describeFlow, directionOf, flowFromEdges, labelWidth, layoutFlow, parseFlow, shortEdgeLabel, wrapLabel } from "../../packages/ui/src/screens/wiki-reader/flow-diagram.js";
import { freshnessOf } from "../../packages/ui/src/screens/wiki-reader/freshness.js";
import { pageViewOf } from "../../packages/ui/src/screens/wiki-reader/page-view.js";
import { wikiIndex, wikiPage } from "./support/wiki-fixture.js";
import type { WikiIndexEntry, WikiShownClaim } from "../../packages/ui/src/api/wiki.js";

const entry = (pageId: string, extra: Partial<WikiIndexEntry> = {}): WikiIndexEntry => ({ pageId, kind: "module", title: pageId, summary: "", order: 0, repos: [], writtenAt: "2026-11-17T12:00:00.000Z", claims: { found: 1, changed: 0 }, flagged: false, ...extra });

describe("page tree", () => {
  it("nests by parent and sorts by order, then title", () => {
    const tree = buildTree([entry("b", { order: 2 }), entry("a", { order: 1 }), entry("a2", { parentId: "a", order: 1 }), entry("a1", { parentId: "a", order: 0 })]);
    expect(tree.map((node) => node.page.pageId)).toEqual(["a", "b"]);
    expect(tree[0]!.children.map((node) => node.page.pageId)).toEqual(["a1", "a2"]);
    expect(inTreeOrder(tree).map((page) => page.pageId)).toEqual(["a", "a1", "a2", "b"]);
    expect(ancestorsOf(tree, "a2")).toEqual(["a"]);
    expect(ancestorsOf(tree, "b")).toEqual([]);
  });
  it("a parent that is not in the list, a page that is its own parent and a loop of parents never hide a page", () => {
    const tree = buildTree([entry("x", { parentId: "ghost" }), entry("self", { parentId: "self" }), entry("p", { parentId: "q" }), entry("q", { parentId: "p" })]);
    expect(inTreeOrder(tree).map((page) => page.pageId).sort()).toEqual(["p", "q", "self", "x"]);
  });
  it("opens the overview first, else the first page; flags pages that need a look", () => {
    expect(firstPage(buildTree([entry("a"), entry("o", { kind: "overview", order: 5 })]))).toBe("o");
    expect(firstPage(buildTree([entry("b", { order: 2 }), entry("a", { order: 1 })]))).toBe("a");
    expect(firstPage([])).toBeUndefined();
    expect(needsLook(entry("x", { flagged: true }))).toBe("disputed");
    expect(needsLook(entry("x", { claims: { found: 1, changed: 2 } }))).toBe("changed");
    expect(needsLook(entry("x"))).toBeUndefined();
  });
});

describe("numbered marks in a paragraph", () => {
  const claim = (claimId: string, text: string): WikiShownClaim => ({ claimId, text, source: "found", flagged: false, citations: [] });
  const claims = new Map([claim("c-a", "Charges go through chargeCustomer."), claim("c-b", "Refunds come back by webhook.")].map((one) => [one.claimId, one]));
  it("puts a mark right after the sentence it supports", () => {
    expect(placeMarks("Charges go through chargeCustomer. Refunds come back by webhook. More.", ["c-a", "c-b"], claims)).toEqual([
      { kind: "text", text: "Charges go through chargeCustomer." }, { kind: "marks", claimId: "c-a" }, { kind: "text", text: " Refunds come back by webhook." }, { kind: "marks", claimId: "c-b" }, { kind: "text", text: " More." },
    ]);
  });
  it("puts every mark at the end when a sentence cannot be found in order", () => {
    expect(placeMarks("Refunds come back by webhook. Charges go through chargeCustomer.", ["c-a", "c-b"], claims)).toEqual([
      { kind: "text", text: "Refunds come back by webhook. Charges go through chargeCustomer." }, { kind: "marks", claimId: "c-a" }, { kind: "marks", claimId: "c-b" },
    ]);
    expect(placeMarks("Plain.", [], claims)).toEqual([{ kind: "text", text: "Plain." }]);
    expect(placeMarks("Plain.", ["unknown"], claims)).toEqual([{ kind: "text", text: "Plain." }]);
  });
  it("counts marks from the claims when Code sends none: one per claim, in reading order, and reads Code's own marks when it does", () => {
    const legacy = pageViewOf(wikiPage("p", "beacon-api--billing", { legacy: true })!), modern = pageViewOf(wikiPage("p", "beacon-api--billing")!);
    expect(legacy.marks.map((mark) => mark.n)).toEqual(legacy.marks.map((_, index) => index + 1));
    expect(legacy.marks.map((mark) => mark.claimId)).toEqual(modern.marks.map((mark) => mark.claimId));
    expect(legacy.contents).toEqual(modern.contents);
    expect([...legacy.stale].sort()).toEqual([...modern.stale].sort());
    expect(modern.stale.size).toBeGreaterThan(0);
  });
  it("names the block that first shows each number, so the Sources list can jump to it (a number shown nowhere has no target)", () => {
    const view = pageViewOf(wikiPage("p", "beacon-api--billing")!);
    expect(view.anchors.size).toBeGreaterThan(0);
    for (const [n, blockId] of view.anchors) { expect(view.marks.some((mark) => mark.n === n)).toBe(true); expect(blockId).toMatch(/\S/u); }
    const overview = pageViewOf(wikiPage("p", "overview")!);
    // A number only a diagram shows is anchored to the diagram's block.
    const diagramBlock = wikiPage("p", "overview")!.page.blocks.find((block) => block.kind === "diagram");
    if (diagramBlock !== undefined) for (const mark of overview.marksOfBlock(diagramBlock.blockId)) expect(overview.anchors.has(mark.n)).toBe(true);
  });
});

describe("diagram reader", () => {
  const source = 'graph LR\n  web["web"] -->|calls /v2| api["api"]\n  api -->|sends match jobs| agents["agents"]';
  it("reads a flowchart with labelled arrows and quoted names", () => {
    const flow = parseFlow(source)!;
    expect(flow.direction).toBe("LR");
    expect(flow.nodes.map((node) => node.label)).toEqual(["web", "api", "agents"]);
    expect(flow.edges).toEqual([{ from: "web", to: "api", label: "calls /v2", style: "solid" }, { from: "api", to: "agents", label: "sends match jobs", style: "solid" }]);
    expect(describeFlow(flow)).toEqual(["web goes to api (calls /v2)", "api goes to agents (sends match jobs)"]);
  });
  it("reads chains, other arrow forms, shapes, and ignores style lines", () => {
    const flow = parseFlow("flowchart TD\n a[Start] --> b{Pick} -.-> c((End))\n b ==> d\n style a fill:#fff\n %% a note")!;
    expect(flow.direction).toBe("TB");
    expect(flow.nodes.map((node) => [node.id, node.shape])).toEqual([["a", "box"], ["b", "diamond"], ["c", "round"], ["d", "box"]]);
    expect(flow.edges.map((edge) => edge.style)).toEqual(["solid", "dotted", "thick"]);
  });
  it("refuses text it does not understand, so the page shows the text instead of a wrong picture", () => {
    expect(parseFlow("sequenceDiagram\n A->>B: hi")).toBeUndefined();
    expect(parseFlow("")).toBeUndefined();
    expect(parseFlow("graph LR\n A --> ")).toBeUndefined();
    expect(parseFlow("graph LR\n A & B --> C")).toBeUndefined();
    expect(parseFlow("graph LR\n A[unclosed --> B")).toBeUndefined();
    expect(parseFlow("graph LR\n" + Array.from({ length: 70 }, (_, i) => `n${String(i)} --> n${String(i + 1)}`).join("\n"))).toBeUndefined();
    expect(parseFlow("graph LR\n A --> B\n" + "x".repeat(4_100))).toBeUndefined();
  });
  it("runs no markup: tags in a label are cut out and the label is bounded", () => {
    const flow = parseFlow('graph LR\n a["<img src=x onerror=alert(1)>hello<br/>there"] --> b')!;
    expect(flow.nodes[0]!.label).toBe("hello there");
    expect(wrapLabel("x".repeat(200)).join("").length).toBeLessThan(80);
    expect(wrapLabel("one two three four five six seven eight nine ten eleven twelve").length).toBeLessThanOrEqual(3);
  });
  it("builds a flow from Code's arrows, each label carrying its source mark", () => {
    const flow = flowFromEdges([{ from: "web", to: "api", label: "calls /v2", mark: 3 }, { from: "api", to: "agents", label: "sends", mark: 4 }])!;
    expect(flow.edges.map((edge) => edge.label)).toEqual(["calls /v2 [3]", "sends [4]"]);
    expect(flowFromEdges([])).toBeUndefined();
    expect(directionOf("graph TD\n a --> b")).toBe("TB");
    expect(directionOf("flowchart RL\n a --> b")).toBe("RL");
    expect(directionOf("anything")).toBe("LR");
  });
  it("lays boxes out in layers along the flow, inside the picture, without overlap, and survives a loop", () => {
    const flow = parseFlow("graph LR\n a --> b\n b --> c\n c --> a\n a --> d")!, layout = layoutFlow(flow);
    expect(layout.nodes).toHaveLength(4);
    for (const box of layout.nodes) { expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0); expect(box.x + box.w).toBeLessThanOrEqual(layout.width); expect(box.y + box.h).toBeLessThanOrEqual(layout.height); }
    for (const one of layout.nodes) for (const two of layout.nodes) if (one !== two) expect(one.x < two.x + two.w && two.x < one.x + one.w && one.y < two.y + two.h && two.y < one.y + one.h).toBe(false);
    const at = (id: string) => layout.nodes.find((box) => box.node.id === id)!;
    expect(at("a").x).toBeLessThan(at("b").x);
    expect(at("b").x).toBeLessThan(at("c").x);
    expect(layout.edges).toHaveLength(4);
    expect(layout.edges.every((edge) => /^M[-\d. ]+C/u.test(edge.path))).toBe(true);
    const down = layoutFlow(parseFlow("graph TD\n a --> b")!);
    expect(down.nodes.find((box) => box.node.id === "a")!.y).toBeLessThan(down.nodes.find((box) => box.node.id === "b")!.y);
    const back = layoutFlow(parseFlow("graph RL\n a --> b")!);
    expect(back.nodes.find((box) => box.node.id === "a")!.x).toBeGreaterThan(back.nodes.find((box) => box.node.id === "b")!.x);
  });
});

describe("arrow labels", () => {
  it("leave room between the boxes: a long label never sits on a box, and a very long one is cut but keeps its source number", () => {
    const flow = flowFromEdges([{ from: "web", to: "api", label: "calls the public API over REST", mark: 6 }, { from: "api", to: "agents", label: "sends matching jobs", mark: 7 }], "LR")!, layout = layoutFlow(flow);
    for (const placed of layout.edges) {
      const at = placed.labelAt!, half = labelWidth(placed.edge.label!) / 2;
      for (const box of layout.nodes) expect(at.x + half <= box.x || at.x - half >= box.x + box.w || at.y + 10 <= box.y || at.y - 10 >= box.y + box.h).toBe(true);
    }
    expect(shortEdgeLabel("short [2]")).toBe("short [2]");
    const long = shortEdgeLabel("x".repeat(70) + " [12]");
    expect(long.length).toBeLessThan(40);
    expect(long.endsWith(" [12]")).toBe(true);
    expect(long).toContain("…");
  });
});

describe("freshness line", () => {
  it("is Code's sentence, with the pages being updated while a build runs and why upkeep did not run", () => {
    const index = wikiIndex("p");
    const line = freshnessOf(index, undefined);
    expect(line.line).toBe(index.freshness!.line);
    expect(line.updating).toBeUndefined();
    expect(line.reason).toBeUndefined();
    const idle = freshnessOf(wikiIndex("p", { behind: true }), undefined);
    expect(idle.reason).toBe("Nightly upkeep is off");
    const running = freshnessOf(index, { status: "running", limits: { pages: 300 }, canManage: true, aiKey: "connected", agents: { on: false }, wiki: { pages: 7, refreshPages: 0 }, summary: { pagesPlanned: 5, pagesWritten: 4, pagesKeptFromEarlier: 0, claimsKept: 1, claimsDropped: 0 } });
    expect(running.updating).toBe("1 page updating");
    expect(freshnessOf(index, { ...{ status: "running" as const, limits: { pages: 300 }, canManage: true, aiKey: "connected" as const, agents: { on: false }, wiki: { pages: 7, refreshPages: 0 } } }).updating).toBe("Updating pages");
  });
  it("counts the line from the index when Code sends none", () => {
    const legacy = freshnessOf(wikiIndex("p", { legacy: true }), undefined);
    expect(legacy.line).toMatch(/^Written at [0-9a-f]{7}.* \d+ pages? may be out of date\.$/u);
    expect(legacy.attention).toBeGreaterThan(0);
    expect(freshnessOf(wikiIndex("p", { state: "none", legacy: true }), undefined).line).toBe("No wiki pages yet.");
  });
});
