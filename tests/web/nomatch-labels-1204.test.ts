// @vitest-environment jsdom
// G1204-115: a looking-only search that found nothing (one plain read-only command, exit 1, no output at all) reads grey as "Nothing found", never red. Anything else stays red.
import { expect, it } from "vitest";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { isNotFoundMiss, isNothingFound, NOTHING_FOUND_WORDS } from "../../packages/ui/src/screens/session/stream/critic-text.js";
import { isQuietActivity } from "../../packages/ui/src/screens/session/stream/behind-scenes.js";
import { ToolCallLine } from "../../packages/ui/src/screens/session/stream/ToolCallLine.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { homeCountWords, inboxCountWords } from "../../packages/ui/src/shell/count-words.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

type Tool = Extract<SessionActivityItem, { kind: "tool" }>;
// Code's real text, from Pi's bash tool (node_modules/@earendil-works/pi-coding-agent dist/core/tools/bash.js: appendStatus(outputText, `Command exited with code ${exitCode}`), outputText "(no output)" when empty),
// as Code's own tests carry it (tests/unit/worker-command-recorder.test.ts, tests/integration/worker-verification.test.ts). The structured exit_code is stripped from the timeline event, so this text is all Cloud sees.
const NONE = "(no output)\n\nCommand exited with code 1";
const run = (command: string, result: string, name = "bash") => ({ name, args: JSON.stringify({ command }), result });
const tool = (command: string, result: string, name = "bash"): Tool => ({ kind: "tool", operationId: "op-1", sequence: 1, at: "2026-12-04T10:00:00.000Z", toolCallId: "c1", name, status: "failed", args: JSON.stringify({ command }), result });
const draw = (item: Tool) => renderUi(h(MantineDesktopArea, { children: h(ToolCallLine, { item }) }));
const isRed = (container: HTMLElement) => [...container.querySelectorAll("*")].some(node => /red/u.test((node.getAttribute("style") ?? "") + " " + node.className));

it("a lone looking command that exited 1 with no output is a no-match (grep, rg, find, test, ls)", () => {
 for (const command of ['grep -rn "TODO" src', "rg foo", "find . -name nothing.txt", "test -f missing", "ls docs/none", "grep -c x file"]) {
  const call = run(command, NONE);
  expect(isNothingFound(call.name, call.result, call.args), command).toBe(true);
  expect(isNotFoundMiss(call.name, call.result, call.args), command).toBe(true);
 }
 // An empty result with only the exit line counts too.
 expect(isNothingFound("bash", "Command exited with code 1", JSON.stringify({ command: "grep x f" }))).toBe(true);
});

it("anything else stays a failure: stderr text, another exit code, a command that is not looking, a chain, a pipe, a redirect", () => {
 const nothing = (command: string, result: string) => isNothingFound("bash", result, JSON.stringify({ command }));
 // Any text at all before the exit line (stderr or output) keeps it red.
 expect(nothing("grep x f", "grep: f: Permission denied\n\nCommand exited with code 1")).toBe(false);
 expect(nothing("grep x f", "warning: something odd\n\nCommand exited with code 1")).toBe(false);
 // Another exit code, or none stated.
 expect(nothing("grep x f", "(no output)\n\nCommand exited with code 2")).toBe(false);
 expect(nothing("grep x f", "(no output)\n\nCommand exited with code 127")).toBe(false);
 expect(nothing("grep x f", "(no output)\n\nCommand exited with code 11")).toBe(false);
 expect(nothing("grep x f", "(no output)")).toBe(false);
 expect(nothing("grep x f", "")).toBe(false);
 // Not a looking command, or not one plain command.
 for (const command of ["npm test", "git diff --quiet", "./check.sh", "grep x f && npm test", "grep x f || true", "cat a | grep x", "grep x f > out.txt", "grep x f; rm y", "grep $(rm y) f", "find . -delete", "rg --pre ./run x", "grep x f &"]) expect(nothing(command, NONE), command).toBe(false);
 // Not a shell tool, a missing command, or a call cut short.
 expect(isNothingFound("read", NONE, JSON.stringify({ command: "grep x f" }))).toBe(false);
 expect(isNothingFound("bash", NONE)).toBe(false);
 expect(isNothingFound("bash", NONE, '{"command":"grep x f')).toBe(false);
 expect(isNothingFound("bash", NONE, JSON.stringify({ command: "" }))).toBe(false);
});

it("the step line reads grey 'Nothing found', not red 'Failed'", () => {
 const grey = draw(tool('grep -rn "needle" src', NONE));
 expect(document.body.textContent).toContain(NOTHING_FOUND_WORDS);
 expect(document.body.textContent).not.toContain("Failed");
 expect(document.body.textContent).not.toContain("(no output)");
 expect(isRed(grey.container)).toBe(false);
 grey.unmount();
 const red = draw(tool('grep -rn "needle" src', "grep: src: Permission denied\n\nCommand exited with code 1"));
 expect(document.body.textContent).toContain("Failed");
 expect(document.body.textContent).not.toContain(NOTHING_FOUND_WORDS);
 expect(isRed(red.container)).toBe(true);
 red.unmount();
 const build = draw(tool("npm test", NONE));
 expect(document.body.textContent).toContain("Failed");
 expect(isRed(build.container)).toBe(true);
});

it("a no-match goes behind the scenes with the other quiet lines; a real failure stays in the open", () => {
 const context = { critics: new Set<string>(), retried: new Set<string>(), failedOps: new Set<string>() };
 expect(isQuietActivity(tool("rg foo", NONE), context)).toBe(true);
 expect(isQuietActivity(tool("rg foo", "rg: src: Permission denied\n\nCommand exited with code 1"), context)).toBe(false);
 expect(isQuietActivity(tool("npm test", NONE), context)).toBe(false);
});

it("G1204-114: each count has one set of words, said in the singular and the plural", () => {
 expect(homeCountWords(1)).toBe("1 thing needs you");
 expect(homeCountWords(4)).toBe("4 things need you");
 expect(inboxCountWords(1)).toBe("1 unread update");
 expect(inboxCountWords(6)).toBe("6 unread updates");
});
