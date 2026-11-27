// Gate: the protected-resource check on the web and app change sets just previewed. Reads records only.
// The list is the pipeline tree's own ops/pipeline/protected.json. Replacement Conditional counts as a replacement.
import { fileURLToPath } from "node:url";
import { checkProtected, parseProtected } from "../lib/protected.ts";
import type { ProtectedList } from "../lib/protected.ts";
import type { Gate } from "../types.ts";

const LIST_PATH = fileURLToPath(new URL("../protected.json", import.meta.url));

export const gate: Gate = {
  name: "protected",
  phases: ["change-sets"],
  async run(input) {
    let list: ProtectedList;
    try { list = parseProtected(input.ports.fs.readText(LIST_PATH)); } catch (error) {
      return { result: "fail", failures: [`cannot read the protected list: ${error instanceof Error ? error.message : String(error)}`] };
    }
    if (input.changeSets.length === 0) return { result: "fail", failures: ["no change set was given to check"] };
    const result = checkProtected(list, input.changeSets);
    const data = { parts: input.changeSets.map((cs) => cs.part), rows: result.checkedRows };
    return result.failures.length === 0 ? { result: "pass", notes: result.notes, data } : { result: "fail", failures: result.failures, notes: result.notes, data };
  },
};
