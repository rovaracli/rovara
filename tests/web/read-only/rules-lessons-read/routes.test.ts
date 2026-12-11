// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { mount } from "./mount.js";
describe("G4 canonical read entries", () => {
 it("mounts How we work as one page: the four parts, then History", async () => {
  mount();
  await screen.findAllByText("Keep changes small.");
  expect(await screen.findByRole("heading", { name: "1. Rules" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "3. Lessons" })).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "History" })).toBeTruthy();
  expect(screen.queryByRole("navigation", { name: "How we work" })).toBeNull();
 });
 it("mounts company rules at its admin-relative route", async () => { mount("/app/admin/how-we-work");expect(await screen.findByText(/A project maintainer can mark a test as already failing/)).toBeTruthy(); });
 it("mounts recipe metadata and command text", async () => { mount("/app/admin/how-we-work/recipes");expect(await screen.findByText("Node service")).toBeTruthy();expect(screen.getByText("npm ci")).toBeTruthy(); });
});
