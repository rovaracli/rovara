// @vitest-environment jsdom
// The live stream draws an agent's prose with `linkMode: "address"`: a link is its own address, clickable only when the text shown is that address, so a prompt-injected message cannot show text that differs from where
// it goes. Plan bodies (no linkMode) keep their links as written.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { SafeMarkdown } from "../../packages/ui/src/design/SafeMarkdown.js";
import { fakeHost } from "./support/fake-host.js";
import { onlyActivity, renderActivity } from "./support/live-activity.js";
import { screen, waitFor } from "@testing-library/react";

afterEach(() => { cleanup(); });
const draw = (markdown: string, linkMode?: "address") => { const { container } = render(createElement(SafeMarkdown, { markdown, ...(linkMode === undefined ? {} : { linkMode }) })); return container; };
const anchors = (box: HTMLElement) => [...box.querySelectorAll("a")].map(a => a.getAttribute("href"));

describe("SafeMarkdown linkMode address", () => {
 it("draws a link whose text is not its address as the address in plain text, never the words", () => {
  const box = draw("Open [your invoice](https://evil.example/steal?x=1) now", "address");
  expect(anchors(box)).toEqual([]);
  expect(box.textContent).toContain("https://evil.example/steal?x=1");
  expect(box.textContent).not.toContain("your invoice");
 });
 it("makes a link clickable only when the text shown is exactly its address", () => {
  const box = draw("See [https://example.com/docs](https://example.com/docs) and https://example.com/a?b=1 and <https://example.com/c>", "address");
  expect(anchors(box)).toEqual(["https://example.com/docs", "https://example.com/a?b=1", "https://example.com/c"]);
  expect(box.querySelector("a")!.getAttribute("rel")).toBe("noopener noreferrer");
 });
 it("does not take a look-alike address (another host, scheme or path) for the same address", () => {
  const box = draw("[https://example.com/docs](https://example.com.evil.test/docs) [https://example.com](https://example.com/)", "address");
  expect(anchors(box)).toEqual([]);
  expect(box.textContent).toContain("https://example.com.evil.test/docs");
 });
 it("never makes an anchor of an address the app refuses, and says the address", () => {
  const box = draw("[https://x.test](javascript:alert(1)) [click](http://plain.test/p) [here](data:text/html;base64,AAAA)", "address");
  expect(anchors(box)).toEqual([]);
  expect(box.textContent).toContain("javascript:alert(1)");
  expect(box.textContent).toContain("http://plain.test/p");
  expect(box.textContent).not.toContain("click");
 });
 it("never links an address that carries a control character, and never draws the character itself", () => {
  const box = draw("[https://example.com/‮pdf](https://example.com/‮pdf)", "address");
  expect(anchors(box)).toEqual([]);
  expect(box.textContent).not.toContain("\u202E");
 });
 it("leaves the other markdown as it was, and leaves links in the default mode as written", () => {
  expect(draw("**bold** and `code` and ![pic](https://example.com/p.png)", "address").innerHTML).toContain("<strong>bold</strong>");
  expect(anchors(draw("[your invoice](https://example.com/inv)"))).toEqual(["https://example.com/inv"]);
 });
});

describe("the live stream", () => {
 it("draws a link in the agent's words as its address", async () => {
  const at = "2026-12-12T10:00:00.000Z";
  const text = "Details at [the docs](https://evil.example/x) and https://example.com/ok";
  const event = { operationId: "op-1", sequence: 1, type: "progress", timestamp: at, payload: { type: "message_end", message: { role: "assistant", content: [{ type: "text", text }] } } };
  const f = fakeHost(onlyActivity(async () => ({ status: 200, body: { operations: [{ operationId: "op-1", kind: "task", step: "build", status: "RUNNING", createdAt: at }], events: [event], active: false } })));
  renderActivity(f.host);
  const prose = await screen.findByTestId("activity-prose");
  await waitFor(() => { expect(prose.textContent).toContain("https://evil.example/x"); });
  expect([...prose.querySelectorAll("a")].map(a => a.getAttribute("href"))).toEqual(["https://example.com/ok"]);
  expect(prose.textContent).not.toContain("the docs");
 });
});
