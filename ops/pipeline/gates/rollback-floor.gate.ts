// Gate: the release's tag must not be below a rollback floor. Runs in a rollback AND in a release: when the live Cloud sha is unknown a rollback cannot be told from a release,
// so a below-floor tag must not pass as "release". An adoption run deploys what is already live and is skipped. Floors come from the pipeline tree's rollback-floors.json.
import { judgeRef, loadFloors } from "../lib/floors.ts";
import type { Gate } from "../types.ts";

export const gate: Gate = {
  name: "rollback-floor",
  phases: ["preflight"],
  async run(input) {
    const { manifest } = input;
    if (manifest.mode === "adoption") return { result: "skipped", skippedReason: "an adoption run deploys what is already live" };
    let floors;
    try { floors = loadFloors(input.ports, input.dirs.pipeline); } catch (error) { return { result: "fail", failures: [error instanceof Error ? error.message : String(error)] }; }
    const verdict = await judgeRef(input.ports, floors, manifest.cloud);
    const data = { mode: manifest.mode, floors: floors.floors.length, tag: manifest.cloud.tag };
    return verdict.failures.length === 0 ? { result: "pass", notes: verdict.notes, data } : { result: "fail", failures: verdict.failures, notes: verdict.notes, data };
  },
};
