// @vitest-environment jsdom
// V4: when a stage ran on a model other than the one wanted, the Pipeline tab says so in fixed words: "Used X because Y was unavailable." Nothing shows without a fallback.
import { expect, it } from "vitest";
import { workspaceFixture as fixture } from "./support/workspace-fixture.js";

/** The session as the server sends it: the task carries `modelFallbacks` and the whole fixture goes through the strict task and session view schemas. */
const withFallbacks = (modelFallbacks?: unknown) => fixture({}, modelFallbacks === undefined ? {} : { modelFallbacks });
it("is refused by the strict task view when an entry is malformed, so the screen never sees one", () => {
 const bad = [{ stage: "build", used: 7, wanted: null, reasonCode: "MODEL_STALE" }, { stage: "build", used: "m/a", wanted: null, reasonCode: "raw provider exception" }, { stage: "build", used: "m/a", wanted: "m/\u0007b", reasonCode: "MODEL_STALE" }];
 for (const entry of bad) expect(() => withFallbacks([entry])).toThrow();
 expect(() => withFallbacks("nope")).toThrow();
 expect(() => withFallbacks(Array(65).fill({ stage: "build", used: "m/a", wanted: null, reasonCode: "MODEL_STALE" }))).toThrow();
});
