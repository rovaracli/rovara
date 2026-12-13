/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument -- the tests break a plain JSON answer at a path, which a typed answer would not allow */
// WIKI-CLOUD: Cloud's rebuild of Code's view contract (the tree, history, settings, the person's earlier questions, and the freshness, marks and diagrams on the index and page). The fixtures are shaped like Code's wiki-view.ts
// (WIKI-VIEW-CONTRACT-1213); each rebuild keeps an answer that reads, unchanged, and refuses the whole answer when a field is off.
import { describe, expect, it } from "vitest";
import { answerListObject, freshnessAnswer, historyAnswer, indexAnswer, pageAnswer, settingsAnswer, treeAnswer } from "../../packages/cloud-server/src/index.js";
import { WikiIndexResponseSchema, WikiPageResponseSchema } from "../../packages/contracts/src/app-wiki.js";
import { WikiHistoryResponseSchema, WikiSettingsResponseSchema, WikiTreeResponseSchema } from "../../packages/contracts/src/app-wiki-view.js";
import { AnswerListResponseSchema } from "../../packages/contracts/src/app-answers.js";
import { wikiAnswers, wikiFreshness, wikiHistory, wikiIndex, wikiPage, wikiSettings, wikiTree } from "../web/support/wiki-fixture.js";

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const refuses = (run: () => unknown) => expect(run).toThrow();

describe("the tree", () => {
  it("keeps Code's tree that reads, unchanged, and it reads in the app's schema", () => {
    const tree = wikiTree("payments");
    expect(treeAnswer(clone(tree), "payments")).toEqual(tree);
    expect(WikiTreeResponseSchema.parse(treeAnswer(clone(tree), "payments"))).toEqual(tree);
    expect(treeAnswer(clone(wikiTree("payments", { state: "none" })), "payments")).toEqual({ project: "payments", state: "empty", groups: [], pageCount: 0 });
  });
  it("refuses another project, a page listed twice, a count that does not match, a group twice, a bad attention word and a tree nested too deep", () => {
    const tree = wikiTree("payments");
    refuses(() => treeAnswer(clone(tree), "billing"));
    const twice = clone(tree); twice.groups[0]!.nodes.push(clone(twice.groups[0]!.nodes[0]!)); refuses(() => treeAnswer(twice, "payments"));
    refuses(() => treeAnswer({ ...clone(tree), pageCount: 99 }, "payments"));
    const dupGroup = clone(tree); dupGroup.groups.push({ ...clone(dupGroup.groups[0]!), nodes: [] }); refuses(() => treeAnswer(dupGroup, "payments"));
    const bad = clone(tree) as any; bad.groups[0].nodes[0].attention = "burning"; refuses(() => treeAnswer(bad, "payments"));
    let deep: any = { pageId: "leaf", kind: "module", title: "x", summary: "", order: 0, attention: "none", children: [] };
    for (let i = 0; i < 8; i += 1) deep = { pageId: "n" + String(i), kind: "module", title: "x", summary: "", order: 0, attention: "none", children: [deep] };
    refuses(() => treeAnswer({ project: "payments", state: "ready", groups: [{ group: "repositories", title: "Repositories", nodes: [deep] }], pageCount: 10 }, "payments"));
  });
  it("drops fields Code did not promise", () => {
    const extra = clone(wikiTree("payments")) as any; extra.groups[0].nodes[0].secret = "x"; extra.token = "y";
    expect(JSON.stringify(treeAnswer(extra, "payments"))).not.toMatch(/secret|token/u);
  });
});

describe("history and settings", () => {
  it("keep Code's answers that read, unchanged", () => {
    const history = wikiHistory("payments");
    expect(historyAnswer(clone(history), "payments")).toEqual(history);
    expect(WikiHistoryResponseSchema.parse(history)).toEqual(history);
    const settings = wikiSettings("payments");
    expect(settingsAnswer(clone(settings), "payments")).toEqual(settings);
    expect(WikiSettingsResponseSchema.parse(settings)).toEqual(settings);
    const none = wikiSettings("payments", { state: "none" });
    expect(settingsAnswer(clone(none), "payments")).toEqual(none);
  });
  it("refuse another project, a person's id as the starter, more than 30 builds, a repeated build and a changed readers line", () => {
    const history = wikiHistory("payments");
    refuses(() => historyAnswer(clone(history), "billing"));
    refuses(() => historyAnswer({ ...clone(history), builds: [{ ...clone(history.builds[0]!), startedBy: "d-abc123" }] }, "payments"));
    refuses(() => historyAnswer({ ...clone(history), builds: Array.from({ length: 31 }, (_, i) => ({ ...clone(history.builds[0]!), buildId: "build-" + String(1000 + i) })) }, "payments"));
    refuses(() => historyAnswer({ ...clone(history), builds: [history.builds[0], history.builds[0]] }, "payments"));
    refuses(() => settingsAnswer({ ...clone(wikiSettings("payments")), readers: "Anyone." }, "payments"));
    refuses(() => settingsAnswer(clone(wikiSettings("payments")), "billing"));
    const noLine = clone(wikiSettings("payments")) as any; delete noLine.estimate.line; refuses(() => settingsAnswer(noLine, "payments"));
  });
});

describe("freshness, marks, contents and diagrams on the index and the page", () => {
  it("the index with Code's freshness reads unchanged; one with no freshness (an older Code) reads without it", () => {
    const index = wikiIndex("payments");
    expect(indexAnswer(clone(index), "payments")).toEqual(index);
    expect(WikiIndexResponseSchema.parse(index).freshness?.line).toContain("Up to date as of");
    const legacy = wikiIndex("payments", { legacy: true });
    expect("freshness" in indexAnswer(clone(legacy), "payments")).toBe(false);
    expect(freshnessAnswer(clone(wikiFreshness({ behind: true }))).state).toBe("behind");
  });
  it("refuses a freshness line with a control character, a negative count and an unknown state", () => {
    const f = clone(wikiFreshness()) as any;
    refuses(() => freshnessAnswer({ ...f, line: "bad\u0007line" }));
    refuses(() => freshnessAnswer({ ...f, pagesChanged: -1 }));
    refuses(() => freshnessAnswer({ ...f, state: "stale" }));
  });
  it("every fixture page reads unchanged with its marks, contents, block marks, diagrams, stale blocks and freshness; an older Code's page reads without them", () => {
    for (const id of ["overview", "connections", "repo-beacon-api", "beacon-api--billing", "repo-beacon-agents"]) {
      const page = wikiPage("payments", id)!;
      expect(pageAnswer(clone(page), "payments", id)).toEqual(page);
      expect(WikiPageResponseSchema.parse(page).marks?.length).toBeGreaterThan(0);
      const old = wikiPage("payments", id, { legacy: true })!;
      expect(Object.keys(pageAnswer(clone(old), "payments", id))).not.toContain("marks");
    }
  });
  it("refuses a mark for a claim the page lacks, a mark at another commit, a repeated number, a block mark naming no block, a diagram on a paragraph, and a stale block that is not there", () => {
    const base = wikiPage("payments", "overview")!;
    const bad = (change: (page: any) => void) => { const page = clone(base) as any; change(page); refuses(() => pageAnswer(page, "payments", "overview")); };
    bad((p) => { p.marks[0].claimId = "c-nope1"; });
    bad((p) => { p.marks[0].commit = "e".repeat(40); });
    bad((p) => { p.marks[1].n = p.marks[0].n; });
    bad((p) => { p.blockMarks["no-such-block"] = [1]; });
    bad((p) => { p.blockMarks[Object.keys(p.blockMarks)[0]!] = [9999]; });
    bad((p) => { p.diagrams[0].blockId = "p-glance-1"; });
    bad((p) => { p.diagrams[0].edges[0].mark = 9999; });
    bad((p) => { p.staleBlockIds = ["ghost-block"]; });
    bad((p) => { p.contents[0].blockId = "p-glance-1"; });
    bad((p) => { p.freshness.line = "x\u0000y"; });
  });
});

describe("the person's earlier questions", () => {
  it("keeps Code's list that reads, unchanged, and it reads in the app's schema", () => {
    const list = wikiAnswers();
    expect(answerListObject(clone(list))).toEqual(list);
    expect(AnswerListResponseSchema.parse(list)).toEqual(list);
  });
  it("refuses a repeated answer, an unknown outcome, a source marker that names no source, and more than 200 entries", () => {
    const list = wikiAnswers();
    refuses(() => answerListObject({ ...clone(list), entries: [list.entries[0], list.entries[0]] }));
    refuses(() => answerListObject({ ...clone(list), entries: [{ ...clone(list.entries[0]!), outcome: "not_set_up" }] }));
    refuses(() => answerListObject({ ...clone(list), entries: [{ ...clone(list.entries[0]!), answer: "See [4]." }] }));
    refuses(() => answerListObject({ ...clone(list), entries: Array.from({ length: 201 }, (_, i) => ({ ...clone(list.entries[0]!), answerId: "answer-" + String(1000 + i) })) }));
  });
});
