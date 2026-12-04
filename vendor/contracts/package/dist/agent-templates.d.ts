import { type BuiltinAgentId } from "./agent.js";
import { type ResolvedRecipe } from "./agent-recipe-node.js";
export interface BuiltinVersion {
    version: number;
    recipe: ResolvedRecipe;
    /** SHA-256 of `recipe` (`recipeDigest`). */
    digest: string;
    /** What shipped this version, as people read it. */
    releasedIn: string;
    /** What this version does or changes, in a sentence. */
    notes: string;
}
export interface BuiltinAgent {
    name: string;
    description: string;
    /** What the agent can't do until more connectors exist, shown next to it. Absent when nothing is missing (no built-in sets it since Plan 4 Task 27: the connectors exist). */
    needsLaterConnectors?: string;
    versions: readonly BuiltinVersion[];
}
/**
 * Rovara Code version 2: what the planner and the builder are told about input rules, tests and checks. General guidance for any change, found wanting in three graded rehearsals: input accepted
 * through a loose conversion, a new option never tested with the existing ones or above the item count, and a Checks section without the repository's CI checks. The plan check's matching checklist
 * is in the plan check's own prompt (`PLAN_CRITIC_QUALITY_CHECKLIST`). Version 1 never had either.
 */
export declare const ROVARA_CODE_PLAN_GUIDANCE: string;
export declare const ROVARA_CODE_BUILD_GUIDANCE: string;
export declare const BUILTIN_AGENTS: Record<BuiltinAgentId, BuiltinAgent>;
/** The newest released version of a built-in agent. */
export declare function currentBuiltinVersion(id: BuiltinAgentId): number;
/**
 * Whether an org created from now on is pinned to Rovara Code version 2. Off until Task 8 (the plan check) is built, because a 1.1.0 task would otherwise
 * run without Understand or the plan check; Task 8 flips it. An explicit pin of 2 (tests, internal trials) works either way.
 */
export declare const ROVARA_CODE_V2_FOR_NEW_ORGS = false;
/**
 * The version an org runs before it has any settings for a built-in: the newest release, except Rovara Code, which stays on version 1 until the org adopts
 * version 2 (new orgs are created pinned to it). Plan 6 question 16: orgs on version 1 keep today's behaviour until an admin adopts the new one.
 */
export declare function builtinDefaultPin(id: BuiltinAgentId): number;
/** A copy of one released version's recipe. A version that doesn't exist is `NOT_FOUND`. */
export declare function builtinRecipe(id: BuiltinAgentId, version: number): ResolvedRecipe;
