import { describe, expect, it } from "vitest";
import { STAGE_MODEL_THINKING_LEVELS, StepThinkingLevelSchema } from "@agentx/contracts/web";
import { EFFORT_LABELS, EFFORT_OPTIONS, effortLabel } from "../../packages/ui/src/screens/project/stage-model-text.js";

describe("effort choices come from lane C's thinking levels", () => {
 it("offers the effort choices lane C lists, plus Rovara's default and Model default, and nothing else", () => {
  expect(EFFORT_OPTIONS.map(option => option.value)).toEqual(["inherit", "null", ...STAGE_MODEL_THINKING_LEVELS]);
  expect([...STAGE_MODEL_THINKING_LEVELS]).toEqual([...StepThinkingLevelSchema.options]);
 });
 it("labels exactly the effort levels lane C lists: a level outside its scale (xhigh) has no label of its own", () => {
  expect(Object.keys(EFFORT_LABELS).sort()).toEqual([...STAGE_MODEL_THINKING_LEVELS].sort());
  expect(effortLabel("xhigh")).toBe("Model default");
 });
});
