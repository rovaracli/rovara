// @vitest-environment jsdom
// Batch 1204AF (website): the Design panel shows the design a design document carries (approach, changes, trade-offs, risks, the requirements it covers) and not the requirements again (G1204-186).
// A design written before that renders as it did, with a quiet note; the paths are repository-relative; the chips of "Covers requirements" open the requirement in the Requirements panel.
import { expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { readPlan } from "../../packages/ui/src/api/work.js";
import { readDesign, repositoryRelative } from "../../packages/ui/src/api/plan-design.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { RailDocument } from "../../packages/ui/src/screens/session/stream/RailPanels.js";
import { useRailPanel } from "../../packages/ui/src/screens/session/stream/SessionRail.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

const TASK = "11111111-1111-4111-8111-111111111111";
const REQUIREMENTS = [
 { id: "1", title: "Payments that time out are retried.", criteria: [{ id: "1.1", when: "", then: "The retry waits longer each time.", taskIds: [] }] },
 { id: "2", title: "A payment is never charged twice.", criteria: [{ id: "2", when: "", then: "A payment is never charged twice.", taskIds: [] }] },
];
const DESIGN_MEMBER = {
 approach: "A retry loop wraps the charge call and waits longer after each failure. A stored key makes a repeated charge a no-op.",
 changes: [{ area: "repo/shop/src/retry.ts", change: "Adds the retry loop.", why: "The loop is the requested behaviour." }, { area: "The sign-in screen", change: "Shows the retry count.", why: "People see why a charge is slow." }],
 interfaces: [{ what: "charge() options", change: "Takes an optional retry limit." }],
 alternatives: [{ option: "Retry in the queue worker", whyNot: "It would retry charges the caller already gave up on." }],
 risks: [{ risk: "A slow gateway holds a retry open.", mitigation: "Each try has its own timeout." }],
 covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }],
};
const base = { taskId: TASK, document: "design", version: 1, approved: false, current: true, summary: { headline: "Retry failed payments", checks: [] }, requirements: REQUIREMENTS, notChanging: [], files: ["repo/shop/src/retry.ts"], risks: ["A slow gateway could hold a retry open."], cited: [] };
const NEW_DESIGN = { ...base, design: DESIGN_MEMBER };
const served = (design: unknown) => fakeHost(async r => r.path.endsWith("/documents/design") ? { status: 200, body: design } : r.path.endsWith("/documents/requirements") ? { status: 200, body: { ...base, document: "requirements" } } : { status: 404, body: {} });

function Panel({ name, items }: { name: "design" | "requirements"; items?: SessionActivityItem[] }) {
 const [open] = useRailPanel();
 return h("div", { "data-open": open ?? "" }, h(RailDocument, { taskId: TASK, name, ...(items === undefined ? {} : { items }) }));
}
function draw(body: unknown, name: "design" | "requirements" = "design", items?: SessionActivityItem[], at = "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa") {
 const f = served(body), query = createQueryClient();
 const router = createMemoryRouter([{ path: "*", element: h(Panel, { name, ...(items === undefined ? {} : { items }) }) }], { initialEntries: [at] });
 const view = renderUi(h(AppHostProvider, { host: f.host, children: h(QueryClientProvider, { client: query, children: h(MantineDesktopArea, { children: h(RouterProvider, { router }) }) }) }));
 return { router, done: () => { view.unmount(); query.clear(); router.dispose(); } };
}

it("a design with a design member shows its sections in order and does not list the requirements again", async () => {
 const { done } = draw(NEW_DESIGN);
 await screen.findByTestId("design-sections");
 const headings = within(screen.getByTestId("design-sections")).getAllByRole("heading", { level: 3 }).map(heading => heading.textContent);
 expect(headings).toEqual(["Approach", "What changes", "Interfaces", "Considered and not chosen", "Risks", "Covers requirements"]);
 expect(screen.getByTestId("design-approach").textContent).toContain("A retry loop wraps the charge call");
 const rows = within(screen.getByRole("list", { name: "What changes" })).getAllByRole("listitem");
 expect(rows[0]!.querySelector("strong")!.textContent).toBe("src/retry.ts");
 expect(rows[0]!.textContent).toContain("Adds the retry loop.");
 expect(rows[0]!.textContent).toContain("The loop is the requested behaviour.");
 expect(screen.getByTestId("design-interfaces").textContent).toContain("Takes an optional retry limit.");
 expect(screen.getByTestId("design-alternatives").textContent).toContain("Retry in the queue worker");
 expect(screen.getByTestId("design-alternatives").textContent).toContain("It would retry charges the caller already gave up on.");
 expect(screen.getByTestId("design-risks").textContent).toContain("Each try has its own timeout.");
 // The requirement list is not repeated: no list heading, no requirement row, no old file or risk list, no note. Its words appear only on the Covers chips that name each requirement (W1211-35).
 expect(screen.queryByTestId("plan-list-heading")).toBeNull();
 expect(document.querySelector("[data-requirement]")).toBeNull();
 const outsideChips = [...screen.getByTestId("design-sections").children].filter(part => part.getAttribute("data-testid") !== "design-covers").map(part => part.textContent).join(" ");
 expect(outsideChips).not.toContain("Payments that time out are retried.");
 expect(document.body.textContent).not.toContain("How it will work");
 expect(screen.queryByTestId("plan-files")).toBeNull();
 expect(screen.queryByTestId("plan-risks")).toBeNull();
 expect(screen.queryByTestId("design-old-note")).toBeNull();
 done();
});

it("Interfaces is left out when the design names none", async () => {
 const { done } = draw({ ...base, design: { ...DESIGN_MEMBER, interfaces: undefined, alternatives: undefined } });
 await screen.findByTestId("design-sections");
 expect(screen.queryByText("Interfaces")).toBeNull();
 expect(screen.queryByText("Considered and not chosen")).toBeNull();
 done();
});

it("an old design (no design member) renders as before, with the quiet note", async () => {
 const { done } = draw(base);
 await screen.findByTestId("design-old-note");
 expect(screen.getByTestId("design-old-note").textContent).toBe("This design was written before Rovara wrote full designs.");
 expect(screen.getByTestId("plan-list-heading").textContent).toBe("How it will work");
 expect(screen.getByText("Payments that time out are retried.")).toBeTruthy();
 expect(screen.getByText("The retry waits longer each time.")).toBeTruthy();
 expect(screen.getByTestId("plan-files").textContent).toContain("src/retry.ts");
 expect(screen.getByTestId("plan-risks").textContent).toContain("A slow gateway could hold a retry open.");
 expect(screen.queryByTestId("design-sections")).toBeNull();
 expect(screen.queryByTestId("design-kept-old")).toBeNull();
 done();
});

it("an empty design member is no design: the old rendering and the note", async () => {
 const { done } = draw({ ...base, design: {} });
 await screen.findByTestId("design-old-note");
 expect(screen.queryByTestId("design-sections")).toBeNull();
 done();
});

it("the requirements document never carries the design note", async () => {
 const { done } = draw(base, "requirements");
 await screen.findByTestId("plan-body-requirements");
 expect(screen.queryByTestId("design-old-note")).toBeNull();
 done();
});

it("when the feed says the design was kept in the older form, the Design panel says so plainly", async () => {
 const line = "The design still has no design section. It is kept in the older form (the requirements with how they work), and the agent is not asked again.";
 const items = [{ kind: "note", operationId: "op-1", sequence: 1, text: line, at: "2026-12-04T10:00:00.000Z" }] as unknown as SessionActivityItem[];
 const { done } = draw(base, "design", items);
 await screen.findByTestId("design-kept-old");
 expect(screen.getByTestId("design-kept-old").textContent).toBe(line);
 expect(screen.getByTestId("design-old-note")).toBeTruthy();
 done();
});

it("the feed's line is not shown over a design that has its design member", async () => {
 const items = [{ kind: "note", operationId: "op-1", sequence: 1, text: "The design still has no design section. It is kept in the older form.", at: "2026-12-04T10:00:00.000Z" }] as unknown as SessionActivityItem[];
 const { done } = draw(NEW_DESIGN, "design", items);
 await screen.findByTestId("design-sections");
 expect(screen.queryByTestId("design-kept-old")).toBeNull();
 done();
});

it("each requirement chip links to that requirement in the Requirements panel", async () => {
 const { done, router } = draw(NEW_DESIGN, "design", undefined, "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa#design");
 const group = await screen.findByRole("group", { name: "Covers requirements" });
 const chips = within(group).getAllByRole("link");
 // W1211-35: a chip names the requirement in its own words, never "Requirement 1" alone.
 expect(chips.map(chip => chip.textContent)).toEqual(["1 Payments that time out are retried.", "2 A payment is never charged twice."]);
 expect(chips.map(chip => chip.getAttribute("href"))).toEqual(["/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa#requirements/1", "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa#requirements/2"]);
 expect(chips[1]!.getAttribute("title")).toContain("A payment is never charged twice.");
 fireEvent.click(chips[1]!);
 await waitFor(() => expect(router.state.location.hash).toBe("#requirements/2"));
 done();
});

it("an address naming a requirement opens the Requirements panel and brings that requirement into view", async () => {
 const { done } = draw(base, "requirements", undefined, "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa#requirements/2");
 await waitFor(() => expect(document.getElementById("requirements-requirement-2")?.getAttribute("data-linked")).toBe("true"));
 expect(document.getElementById("requirements-requirement-1")?.getAttribute("data-linked")).toBeNull();
 expect(screen.getByText("A payment is never charged twice.", { selector: "*" })).toBeTruthy();
 done();
});

it("the Requirements panel is the open panel for #requirements/2 as for #requirements", async () => {
 const open = async (hash: string) => { const { done } = draw(base, "requirements", undefined, "/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa" + hash); const value = (await waitFor(() => { const element = document.querySelector("[data-open]"); expect(element).not.toBeNull(); return element!.getAttribute("data-open"); })); done(); return value; };
 expect(await open("#requirements")).toBe("requirements");
 expect(await open("#requirements/2")).toBe("requirements");
});

it("a path under repo/<name>/ is shown repository-relative; anything else is kept as written", () => {
 expect(repositoryRelative("repo/shop/src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("/mnt/workspace/repo/shop/src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("repo/shop/src/retry.ts:10-24")).toBe("src/retry.ts:10-24");
 expect(repositoryRelative("src/retry.ts")).toBe("src/retry.ts");
 expect(repositoryRelative("The sign-in screen")).toBe("The sign-in screen");
 expect(repositoryRelative("repo/shop")).toBe("repo/shop");
});

it("the old design's files and cited code lose the repo/<name>/ prefix too", async () => {
 const { done } = draw({ ...base, cited: ["repo/shop/src/charge.ts:10-24"] });
 await screen.findByTestId("plan-files");
 expect(screen.getByTestId("plan-files").textContent).toBe("Files that changesrc/retry.ts");
 expect(screen.getByTestId("plan-cited").textContent).toBe("Files it touchessrc/charge.ts:10-24");
 done();
});

it("the page's reader accepts a design with and without the design member, and never throws on a malformed one", () => {
 expect(readPlan(NEW_DESIGN).design).toMatchObject({ approach: DESIGN_MEMBER.approach, covers: [{ requirementId: "1", how: "The loop retries." }, { requirementId: "2", how: "The key stops a second charge." }] });
 expect(readPlan(NEW_DESIGN).design?.changes).toHaveLength(2);
 expect(readPlan(base).design).toBeUndefined();
 for (const bad of [null, "x", 5, [], {}, { approach: 3, changes: "no" }, { approach: "", changes: [{ area: 1 }] }]) expect(() => readPlan({ ...base, design: bad })).not.toThrow();
 for (const bad of [null, "x", 5, [], {}, { approach: 3, changes: "no" }]) expect(readPlan({ ...base, design: bad }).design).toBeUndefined();
 // Parts that are not the shape are dropped, the rest is kept; a bare requirement id is a cover too.
 expect(readDesign({ approach: "A.", changes: [{ area: "a.ts", change: "x", why: "y" }, { area: 2 }, "z"], interfaces: "no", alternatives: [{ option: "o" }], risks: [{ risk: "r", mitigation: 3 }], covers: ["1", { requirementId: "2" }, 3, {}] }))
  .toEqual({ approach: "A.", changes: [{ area: "a.ts", change: "x", why: "y" }], covers: [{ requirementId: "1", how: undefined }, { requirementId: "2", how: undefined }], interfaces: undefined, alternatives: [{ option: "o", whyNot: undefined }], risks: [{ risk: "r", mitigation: undefined }] });
});
