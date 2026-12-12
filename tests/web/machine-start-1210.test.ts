// @vitest-environment jsdom
// Beta 1210: a new task or setup waits for a fresh machine. Until its first step starts, the task page, the work list card and the Get ready run say one calm line, not "Rovara is working…
// 0 of 4 steps done"; after 10 minutes the line says it is taking longer than usual, with the screen's own Stop beside it.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage, startingMachine } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { MachineStartNote } from "../../packages/ui/src/screens/task-view/MachineStartNote.js";
import { MACHINE_SLOW_WORDS, MACHINE_START_WORDS, machineStartWords } from "../../packages/ui/src/text/machine-start.js";
import { bannedWordsIn } from "../../packages/ui/src/text/banned-words.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(() => { cleanup(); });
const NOW = new Date("2026-12-10T20:00:00.000Z"), ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const view = (name: string): OneTaskView => parseTaskView(VIEWS[name])!;

describe("the machine-start line", () => {
 it("says a machine is starting, then after 10 minutes that it is taking longer than usual", () => {
  expect(MACHINE_START_WORDS).toBe("Starting a machine for this work.");
  expect(MACHINE_SLOW_WORDS).toBe("This is taking longer than usual.");
  expect(machineStartWords(ago(1), NOW.getTime())).toEqual({ words: MACHINE_START_WORDS, slow: false });
  expect(machineStartWords(ago(9), NOW.getTime())).toEqual({ words: MACHINE_START_WORDS, slow: false });
  expect(machineStartWords(ago(10), NOW.getTime())).toEqual({ words: MACHINE_SLOW_WORDS, slow: true });
  expect(machineStartWords(undefined, NOW.getTime()).slow).toBe(false);
  expect(machineStartWords("not a time", NOW.getTime()).slow).toBe(false);
  expect(bannedWordsIn(`${MACHINE_START_WORDS} ${MACHINE_SLOW_WORDS}`)).toEqual([]);
 });
 it("is coloured by the app's muted-text token, which the dark theme sets (an unset token leaves light grey on a dark page)", () => {
  renderUi(h(MantineDesktopArea, null, h(MachineStartNote, { startedAt: ago(2), now: NOW.getTime() })));
  const note = screen.getByTestId("machine-start");
  expect(note.getAttribute("style") ?? "").not.toContain("--rv-muted");
  expect(note.getAttribute("style") ?? "").toContain("--mantine-color-dimmed");
 });

 it("says how long ago the work was asked for, so a long wait shows its progress", () => {
  renderUi(h(MantineDesktopArea, null, h(MachineStartNote, { startedAt: ago(6), now: NOW.getTime() })));
  expect(screen.getByTestId("machine-start-since").textContent).toBe("Asked 6 min ago.");
 });
 it("draws the screen's Stop beside the line only once the wait is longer than usual", () => {
  const stop = h("button", null, "Stop");
  const early = renderUi(h(MantineDesktopArea, null, h(MachineStartNote, { startedAt: ago(2), now: NOW.getTime(), stop })));
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_START_WORDS);
  expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  early.unmount();
  renderUi(h(MantineDesktopArea, null, h(MachineStartNote, { startedAt: ago(12), now: NOW.getTime(), stop })));
  expect(screen.getByTestId("machine-start").getAttribute("data-slow")).toBe("true");
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_SLOW_WORDS);
  expect(screen.getByRole("button", { name: "Stop" })).toBeTruthy();
 });
});

describe("the task page from Code's view", () => {
 const draw = (shown: OneTaskView) => {
  const fake = fakeHost(async () => ({ status: 200, body: {} }));
  renderUi(h(AppHostProvider, { host: fake.host, children: h(QueryClientProvider, { client: createQueryClient() }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: "ses_" + "a".repeat(20), visible: true, behind: false, onRefresh: () => undefined, now: NOW }))) }));
 };
 it("a queued task whose machine is starting says the line under its headline", () => {
  expect(startingMachine(view("starting"))).toBe(true);
  draw(view("starting"));
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_START_WORDS);
 });
 it("after 10 minutes the line says it is taking longer than usual, and the page's Stop stays", () => {
  draw({ ...view("starting"), updatedAt: ago(11) });
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_SLOW_WORDS);
  expect(screen.getAllByRole("button", { name: /Stop/u }).length).toBeGreaterThan(0);
 });
 it("Code's firstStepStarted decides when it says (Code #2061): false shows the line even while working, true hides it even while queued", () => {
  expect(startingMachine({ ...view("working"), firstStepStarted: false } as OneTaskView)).toBe(true);
  expect(startingMachine({ ...view("starting"), firstStepStarted: true } as OneTaskView)).toBe(false);
  expect(startingMachine({ ...view("done-merged"), firstStepStarted: false } as OneTaskView)).toBe(false);
  draw(parseTaskView({ ...VIEWS["working"], updatedAt: ago(1), firstStepStarted: false })!);
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_START_WORDS);
 });
 it("an older Code without firstStepStarted: queued and not in a line still says a machine is starting", () => {
  const older = parseTaskView({ ...VIEWS["starting"], firstStepStarted: undefined })!;
  expect((older as unknown as Record<string, unknown>)["firstStepStarted"]).toBeUndefined();
  expect(startingMachine(older)).toBe(true);
  draw(older);
  expect(screen.getByTestId("machine-start").textContent).toContain(MACHINE_START_WORDS);
 });
 it("a starting task opens on what was asked, never on an earlier plan beside the machine line", () => {
  draw(view("starting"));
  expect(screen.getByRole("tab", { name: "Change" }).getAttribute("aria-selected")).toBe("true");
 });
 it("a task waiting in a line, or already working, does not say a machine is starting", () => {
  expect(startingMachine(view("queued"))).toBe(false);
  draw(view("queued"));
  expect(screen.queryByTestId("machine-start")).toBeNull();
  cleanup();
  draw(view("working"));
  expect(screen.queryByTestId("machine-start")).toBeNull();
 });
});
