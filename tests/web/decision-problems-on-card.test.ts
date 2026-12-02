// @vitest-environment jsdom
// DECISION-PROBLEMS-1202: a decision card lists what is wrong on the card itself (three lines at most, then "and N more"), not only behind its details. The groups are the ones Code serves:
// "Why this needs a look" (the risk reasons, e.g. "3 problems were found by Rovara's own checks and left standing.") and "Open blockers".
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { DecisionCardsViewReaderSchema } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { Announcer } from "../../packages/ui/src/design/Announcer.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readDecisions, type ReadDecision } from "../../packages/ui/src/api/decisions.js";
import { DecisionList } from "../../packages/ui/src/screens/home/NeedsYou.js";
import { problemGroup } from "../../packages/ui/src/design/DecisionProblems.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";
import { fakeHost } from "./support/fake-host.js";

const FIXTURE = JSON.parse(readFileSync("tests/fixtures/code-decision-cards.json", "utf8")) as { views: Record<string, { cards: Array<{ id: string }>; details: Record<string, unknown[]> } & Record<string, unknown>> };
/** The plan card with its details replaced by the given groups. */
function plan(groups: Array<{ title: string; lines: string[] }>): ReadDecision[] {
 const view = structuredClone(FIXTURE.views["approve_plan"]!), id = view.cards[0]!.id;
 view.details[id] = groups;
 return readDecisions(DecisionCardsViewReaderSchema.parse(view));
}
function show(decisions: ReadDecision[]) {
 const f = fakeHost(async () => ({ status: 200, body: {} }));
 return renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: createQueryClient(), children: h(MemoryRouter, { children: h(Announcer, { children: h(DecisionList, { decisions, label: "Decisions" }) }) }) }) }));
}

it("DECISION-PROBLEMS-1202 lists up to three problems on the card, then says how many more", () => {
 show(plan([{ title: "Open blockers", lines: ["Hero: contrast too low", "Footer: link has no label", "Form: error is colour only", "Nav: no focus ring", "Cards: text clipped"] }]));
 const box = screen.getByTestId("decision-problems");
 expect(within(box).getAllByRole("listitem").map(item => item.textContent)).toEqual(["Hero: contrast too low", "Footer: link has no label", "Form: error is colour only"]);
 expect(box.textContent).toContain("Open blockers");
 expect(box.textContent).toContain("and 2 more");
});

it("DECISION-PROBLEMS-1202 shows a plan card's standing-problems reason as Code words it (beta text), above the evidence panel", () => {
 show(plan([{ title: "Files that change", lines: ["src/retry.ts"] }, { title: "Why this needs a look", lines: ["3 problems were found by Rovara's own checks and left standing."] }]));
 const box = screen.getByTestId("decision-problems");
 expect(box.textContent).toContain("Why this needs a look");
 expect(within(box).getAllByRole("listitem").map(item => item.textContent)).toEqual(["3 problems were found by Rovara's own checks and left standing."]);
 expect(box.textContent).not.toContain("src/retry.ts");
});

it("DECISION-PROBLEMS-1202 says no 'more' line for three or fewer, lists a 'Why this needs a look' reason, and draws nothing for Code's filler line", () => {
 const one = show(plan([{ title: "Why this needs a look", lines: ["Changes the main branch"] }]));
 const box = screen.getByTestId("decision-problems");
 expect(within(box).getAllByRole("listitem")).toHaveLength(1);
 expect(box.textContent).not.toContain("more");
 one.unmount();
 show(plan([{ title: "Files that change", lines: ["src/retry.ts"] }, { title: "Why this needs a look", lines: ["It is a kind of decision that always gets a look first."] }]));
 expect(screen.queryByTestId("decision-problems")).toBeNull();
});

it("DECISION-PROBLEMS-1202 leaves the risk reasons out where the card already draws them", () => {
 const groups = [{ title: "Why this needs a look", lines: ["Changes the main branch"] }, { title: "Open blockers", lines: ["Hero: contrast too low"] }, { title: "Problems", lines: ["a guessed title is not a Code group"] }];
 expect(problemGroup(groups, undefined, false)!.title).toBe("Why this needs a look");
 expect(problemGroup(groups, undefined, true)!.title).toBe("Open blockers");
});
