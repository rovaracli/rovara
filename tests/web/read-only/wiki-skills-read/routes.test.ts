// @vitest-environment jsdom
import { expect, it } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { mount } from "./test-support.js";
it("preserves page, view, unrelated query parameters and Back", async () => {
 const f = mount("/app/projects/web?tab=wiki&keep=1");
 await screen.findByRole("link", { name: "Disputed sections" });
 fireEvent.click(screen.getByRole("link", { name: "Disputed sections" }));
 await screen.findByText("Check the retry policy");
 expect(f.router.state.location.search).toContain("keep=1");
 expect(f.router.state.location.search).toContain("view=disputed");
 await act(async () => { await f.router.navigate(-1); });
 await screen.findByRole("link", { name: /^Product overview/ });
 fireEvent.click(screen.getByRole("link", { name: /^Product overview/ }));
 await screen.findByText("Private page text: requests enter the API.");
 expect(f.router.state.location.search).toContain("page=overview"); f.close();
});
it("ignores unsupported views and tabs instead of creating routes", async () => {
 const f = mount("/app/projects/web?tab=wiki&view=approve");
 await screen.findByRole("link", { name: /^Product overview/ });
 expect(screen.queryByRole("button", { name: /approve/i })).toBeNull(); f.close();
 const other = mount("/app/projects/web?tab=settings");
 await screen.findByText("Choose Wiki or Skills in the project."); other.close();
});
it("opens skills locally without inventing a skill query parameter", async () => {
 const f = mount("/app/projects/web?tab=skills");
 fireEvent.click((await screen.findAllByRole("button", { name: "Open safe-retries" }))[0]!);
 await screen.findByText("Private skill text: cap retries at three.");
 expect(f.router.state.location.search).toBe("?tab=skills");
 expect(screen.getByText("Decision history: Can't tell yet.")).toBeTruthy(); f.close();
});

