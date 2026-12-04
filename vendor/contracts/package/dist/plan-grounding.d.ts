import type { PlanDocument } from "./workflow-plan-document.js";
/**
 * T7a PLANGROUNDING: which scenarios of a coding plan are tried on the unchanged code before the owner is asked. They are the scenarios of an application intent (schema version 2)
 * that `scenarioProves` ties to a "Not changing" entry, in the intent's order, without those that have an AI navigation (`agent`) step: those need a model, and a check before
 * approval never spends one. An empty answer means there is nothing to ground.
 */
export declare function groundingScenarioIds(plan: Pick<PlanDocument, "e2e" | "scenarioProves" | "notChanging">): string[];
/** True when the plan has scenarios that prove a "Not changing" entry but every one of them needs AI navigation, so none can be tried before approval. */
export declare function groundingScenariosAllAiOnly(plan: Pick<PlanDocument, "e2e" | "scenarioProves" | "notChanging">): boolean;
