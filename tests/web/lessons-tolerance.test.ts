// @vitest-environment jsdom
// L4-CLS: the Sources tab and the lessons the agent loaded keep drawing when Code sends a kind, a value or a field Cloud does not know: a source of an unknown kind is "Other source",
// an unknown reason, citation state or step is a calm fixed word, an unknown retention is never offered, and the rest of the screen is still there (nothing blanks).
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { adminRow } from "./support/sources-fixture.js";
import { openSources } from "./support/sources-render.js";

afterEach(() => { cleanup(); });
type Raw = Record<string, unknown>;
const SOURCE_KINDS = ["send_back", "plan_comment", "design_comment", "other", "made_up_future_kind"];
const memberRow = (over: Raw = {}) => ({ kind: "github", scope: "github:acme/payments", enabled: true, retention: "D", health: "ok", audience: "project", updatedAt: "2026-10-30T10:00:00.000Z", paused: false, ...over });

describe("the read-only Sources tab", () => {
  it("draws a source of a kind, health, audience and retention Cloud does not know as plain fixed words, keeps the known row, and ignores fields it does not have", async () => {
    openSources({ canEdit: false, readable: { sources: [memberRow({ kind: "plan_comment", scope: "future:1", health: "degraded", audience: "team", retention: "E", sourceKinds: SOURCE_KINDS, extra: { a: 1 } }), memberRow()], otherPaused: 0, more: true } });
    const list = await screen.findByRole("list", { name: "Sources" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByRole("heading").textContent).toContain("Other source");
    expect(rows[0]!.textContent).toContain("Not checked yet");
    expect(rows[0]!.textContent).toContain("Rovara keeps: Unknown");
    expect(rows[0]!.textContent).toContain("Who sees it: Other");
    expect(rows[0]!.textContent).not.toContain("plan_comment");
    expect(rows[0]!.textContent).not.toContain("degraded");
    expect(within(rows[1]!).getByRole("heading").textContent).toContain("GitHub");
    expect(rows[1]!.textContent).toContain("Who sees it: Everyone on this project");
    expect(screen.queryByText("Couldn't load the sources. Try again.")).toBeNull();
  });
  it("still refuses a row that is not a row: the tab says it could not load instead of drawing a half row", async () => {
    openSources({ canEdit: false, readable: { sources: [memberRow({ enabled: "yes" })], otherPaused: 0 } });
    expect(await screen.findByText("Couldn't load the sources. Try again.")).toBeTruthy();
  });
});

describe("the editors' Sources tab", () => {
  it("never offers a retention it does not know, shows a row of an unknown kind as Other source, and keeps the known retentions", async () => {
    openSources({ view: { sources: [{ ...adminRow({ kind: "zendesk", scope: "zendesk:1", retention: "E" }) }, adminRow()], otherPaused: 0, canEdit: true, offered: { github: ["A", "E", "C", "D"], zendesk: ["A", "F"], slack: ["A", "B"] }, repositories: [], newer: { x: 1 } } });
    await screen.findByRole("heading", { name: "Add a source" });
    const zendesk = screen.getByRole("region", { name: /Other source zendesk:1/u });
    expect(zendesk).toBeTruthy();
    const github = screen.getByRole("region", { name: /GitHub github:repo\/9/u });
    const options = [...within(github).getByLabelText<HTMLSelectElement>("How long Rovara keeps it").options].map(option => option.value).filter(value => value !== "");
    expect(options).toEqual(["A", "C", "D"]);
    const other = [...within(zendesk).getByLabelText<HTMLSelectElement>("How long Rovara keeps it").options].map(option => option.value).filter(value => value !== "");
    expect(other).toEqual(["A"]);
  });
});
