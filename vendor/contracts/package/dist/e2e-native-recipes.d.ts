import { type E2EAppRecipe, type E2EMissingInput } from "./e2e-node.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
/** Conservatively derives only the two frozen native source tuples; it executes no project tooling. */
export declare function deriveE2ENativeApplicationRecipe(input: {
    snapshot: E2ESourceSnapshot;
    applicationId: string;
    targetId: string;
}): {
    recipe: E2EAppRecipe | null;
    missingInputs: E2EMissingInput[];
};
