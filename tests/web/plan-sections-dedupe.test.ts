// Owner pick 12 follow-up (Opus review): a file listed under "Files that change" is not listed again under "Files it touches", and the work list under the steps is "Progress".
import { describe, expect, it } from "vitest";
import { onlyCited } from "../../packages/ui/src/screens/session/stream/PlanSections.js";

describe("the files a plan points at", () => {
  it("leaves out a file already listed as changing, and keeps the order of the rest", () => {
    expect(onlyCited(["src/a.ts", "src/b.ts"], ["src/c.ts", "src/a.ts", "src/d.ts"])).toEqual(["src/c.ts", "src/d.ts"]);
  });
  it("keeps every file when none is listed as changing (a design lists none)", () => {
    expect(onlyCited(undefined, ["src/a.ts"])).toEqual(["src/a.ts"]);
    expect(onlyCited([], undefined)).toEqual([]);
  });
});
