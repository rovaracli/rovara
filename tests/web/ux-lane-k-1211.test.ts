// @vitest-environment jsdom
// UX lane K (12-11): small confirmed gaps, each with the words a person reads. The Proof, People, Request changes, Recommended and repository rows have their tests beside the screens they change.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { recommendedWords } from "../../packages/ui/src/design/DecisionCard.js";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup();vi.useRealTimers(); });

it("recommendedWords turns the open action into advice and leaves the others", () => {
  expect(recommendedWords("open")).toBe("Look before you approve");
  expect(recommendedWords("approve")).toBe("approve");
});
