// @vitest-environment jsdom
// UI gaps 1207 (8): an error line in a task's Activity reads in plain words. A request the AI provider refused says so and that Rovara is fixing it; the code in front of a served failure is dropped;
// nothing of the provider's or the customer's text is shown. The same words in every place Activity is drawn.
import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { createElement as h } from "react";
import { renderUi } from "./support/render.js";
import { activityErrorWords, plainFailure, PROVIDER_REFUSED_WORDS } from "../../packages/ui/src/text/failure-words.js";
import { StreamActivityItem } from "../../packages/ui/src/screens/session/stream/StreamActivity.js";

const REFUSED = "RUNTIME_UNAVAILABLE: the model call failed: request-rejected ProviderRefused HTTP 502 attempt 1; retry the step";
const UNKNOWN = "RUNTIME_UNAVAILABLE: the model call failed: unknown attempt 1; retry the step";

it("a provider-refused model call reads as the fixed plain sentence, with a retry", () => {
 expect(PROVIDER_REFUSED_WORDS).toBe("The AI provider refused the request (Rovara is fixing this). Retry the step.");
 expect(plainFailure(REFUSED)).toEqual({ words: PROVIDER_REFUSED_WORDS, retry: true, technical: REFUSED });
 expect(activityErrorWords(REFUSED)).toBe(PROVIDER_REFUSED_WORDS);
});

it("the same call with no named class reads as a failed AI call, never the code or 'unknown attempt'", () => {
 const words = activityErrorWords(UNKNOWN);
 expect(words).toBe("An AI call failed. Retry the step.");
 expect(words).not.toMatch(/RUNTIME_UNAVAILABLE|unknown|attempt/u);
});

it("a plain error line, and words that are already plain, are kept as they are", () => {
 expect(activityErrorWords("The step failed.")).toBe("The step failed.");
 expect(activityErrorWords(PROVIDER_REFUSED_WORDS)).toBe(PROVIDER_REFUSED_WORDS);
});

it("the Activity stream draws an error line in those words", () => {
 renderUi(h("ul", null, h(StreamActivityItem, { item: { kind: "error", at: "2026-12-07T10:00:00.000Z", operationId: "op_1", text: REFUSED } as never })));
 expect(screen.getByText(PROVIDER_REFUSED_WORDS)).toBeTruthy();
 expect(screen.queryByText(/RUNTIME_UNAVAILABLE|ProviderRefused/u)).toBeNull();
});
