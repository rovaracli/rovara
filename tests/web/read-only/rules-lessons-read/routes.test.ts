// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { mount } from "./mount.js";
describe("G4 canonical read entries", () => {
 it("mounts How we work as one page: the pipeline, then learned, skills slot and history", async () => {
  mount();
  await screen.findAllByText("Keep changes small.");
  expect(await screen.findByRole("heading", { name: "How a task runs here" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "History" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "What Rovara has learned here" })).toBeTruthy();
  expect((await screen.findAllByText(/Version 2/)).length).toBeGreaterThan(0);
  expect(screen.queryByRole("navigation", { name: "How we work" })).toBeNull();
  expect(screen.getByRole("link", { name: "Plan" }).getAttribute("aria-current")).toBe("step");
  expect(screen.getByRole("link", { name: "History" }).getAttribute("href")).toContain("#history");
 });
 it("opens the step the address names, and falls back to Plan for one it does not know", async () => {
  const build = mount("/app/projects/payments?tab=how-we-work&step=build");expect(await screen.findByRole("heading", { name: "4 · Build" })).toBeTruthy();expect(screen.getByRole("link", { name: "Build" }).getAttribute("aria-current")).toBe("step");build.unmount();
  mount("/app/projects/payments?tab=how-we-work&step=bogus");expect(await screen.findByRole("heading", { name: "2 · Plan" })).toBeTruthy();
 });
 it("preserves the lessons query alias: the legacy lessons tab shows Learned on the page", async () => { mount("/app/projects/payments?tab=lessons");expect(await screen.findByRole("heading", { name: "What Rovara has learned here" })).toBeTruthy();expect((await screen.findAllByText("Retry only idempotent calls")).length).toBeGreaterThan(0); });
 it("does not claim the Settings slot: the host owns tab=settings, so this entry shows the pipeline", async () => { mount("/app/projects/payments?tab=settings");expect(await screen.findByRole("heading", { name: "How a task runs here" })).toBeTruthy(); });
 it("mounts company rules at its admin-relative route", async () => { mount("/app/admin/how-we-work");expect(await screen.findByText(/A project maintainer can mark a test as already failing/)).toBeTruthy(); });
 it("mounts recipe metadata and command text", async () => { mount("/app/admin/how-we-work/recipes");expect(await screen.findByText("Node service")).toBeTruthy();expect(screen.getByText("npm ci")).toBeTruthy(); });
});
