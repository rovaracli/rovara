import type { z } from "zod";
import type { StepIdSchema, AGENT_STEP_KINDS, StepSettingsSchema, InstructionLayerSchema, StepSpecSchema, ResolvedStepSchema, ConnectorSelectorSchema, ToolGrantSchema, ApprovalRulesSchema, TriggerSpecSchema, SkillRefSchema, RecipeOverlaySchema, ResolvedRecipeSchema } from "./agent-recipe.js";
import { CODING_STEP_KINDS, AgentConnectorTypeSchema } from "./agent-recipe.js";
import { type WorkflowProgram } from "./task-workflow-node.js";
export type StepId = z.infer<typeof StepIdSchema>;
export type CodingStepKind = (typeof CODING_STEP_KINDS)[number];
export type AgentStepKind = (typeof AGENT_STEP_KINDS)[number];
export type StepSettings = z.infer<typeof StepSettingsSchema>;
export type InstructionLayer = z.infer<typeof InstructionLayerSchema>;
export type StepSpec = z.infer<typeof StepSpecSchema>;
export type ResolvedStep = z.infer<typeof ResolvedStepSchema>;
export type AgentConnectorType = z.infer<typeof AgentConnectorTypeSchema>;
export type ConnectorSelector = z.infer<typeof ConnectorSelectorSchema>;
export type ToolGrant = z.infer<typeof ToolGrantSchema>;
export type ApprovalRules = z.infer<typeof ApprovalRulesSchema>;
/**
 * The ways a run can start. In a custom agent's recipe they say how the agent may be started (G10); on a trigger record (triggers.ts) an `event` or `schedule` spec is the
 * live one. A built-in recipe lists `person` alone: its suggested triggers are Plan 4 data (builtin-triggers.ts), never recipe content.
 */
export declare const TRIGGER_KINDS_AT_LAUNCH: readonly ["person", "event", "schedule"];
export type TriggerSpec = z.infer<typeof TriggerSpecSchema>;
export type SkillRef = z.infer<typeof SkillRefSchema>;
export type RecipeOverlay = z.infer<typeof RecipeOverlaySchema>;
export type ResolvedRecipe = z.infer<typeof ResolvedRecipeSchema>;
/** A recipe with nothing in it: what an agent built from scratch starts from. */
export declare const EMPTY_RECIPE: ResolvedRecipe;
export type RecipeLayer = ResolvedRecipe["chain"][number];
export type ResolvedSkill = ResolvedRecipe["skills"][number];
/** A problem with where it is (`path`, dotted) and what is wrong (`message`, which does not repeat the path). */
export interface RecipeProblem {
    path: string;
    message: string;
}
/** The problem as one line: `<path>: <message>`. */
export declare function formatRecipeProblem(problem: RecipeProblem): string;
/** The runner a recipe needs: Rovara Code's workflow engine for coding steps, the agent-step runner otherwise. */
export declare function recipeRunner(recipe: ResolvedRecipe): "coding" | "agent_steps";
/**
 * The recipe after one more layer. The base is not changed. A `steps` patch for an id no step has is left out here;
 * `overlayProblems` reports it. Added skills need `resolveSkill` (the registry knows their names and digests).
 */
export declare function applyOverlay(base: ResolvedRecipe, overlay: RecipeOverlay, layer: RecipeLayer, resolveSkill?: (ref: SkillRef) => ResolvedSkill): ResolvedRecipe;
/** Patches in an overlay's `steps` that name no step of the recipe it applies to (after its own `sequence`). */
export declare function overlayProblems(base: ResolvedRecipe, overlay: RecipeOverlay): RecipeProblem[];
/** Problems with a recipe's tool grants that can be seen without a project: a name selector that no connector an agent can use is called. */
export declare function toolGrantProblems(tools: readonly ToolGrant[]): RecipeProblem[];
/** Why a recipe can't be published or run, in terms of its structure. Empty when it can. */
export declare function recipeProblems(recipe: ResolvedRecipe): RecipeProblem[];
/**
 * The workflow program a coding recipe's engine follows, or undefined when the engine's own path (Rovara Code's
 * version 1: same step kinds, order and review settings) already is that recipe, or when the recipe isn't a coding one.
 */
export declare function codingProgram(recipe: ResolvedRecipe): WorkflowProgram | undefined;
/** SHA-256 of the recipe's canonical JSON (hex): equal recipes have equal digests whatever their key order. */
export declare function recipeDigest(recipe: ResolvedRecipe): string;
/**
 * JSON-pointer paths (`/steps/1/settings/model`) of what differs between two recipes. The chain is left out but for
 * the versions of what the recipe builds on, reported as `/base/version`; `/allowMentions` shows like any other field.
 */
export declare function diffRecipes(before: ResolvedRecipe, after: ResolvedRecipe): string[];
/** JSON-pointer paths of what an overlay sets, down to each setting of a step (`/steps/build/model`). */
export declare function overlayPaths(overlay: RecipeOverlay): string[];
export { INSTRUCTIONS_MAX_BYTES, STEP_NAME_MAX, APPROVAL_PROMPT_MAX, MAX_RECIPE_STEPS, MAX_RECIPE_TOOL_GRANTS, MAX_ALWAYS_ASK_RULES, MAX_RECIPE_TRIGGERS, MAX_RESOLVED_SKILLS, utf8, InstructionTextSchema, Sha256HexSchema, StepIdSchema, CODING_STEP_KINDS, AGENT_STEP_KINDS, PI_TOOL_NAMES, PiToolNameSchema, type PiToolName, READ_ONLY_TOOLS, STEP_TOOLS, StepThinkingLevelSchema, StepSettingsSchema, CheckStepSettingsSchema, InstructionLayerSchema, ResolvedStepSettingsSchema, ResolvedCheckStepSettingsSchema, StepNameSchema, ReviewerSchema, OnFindingsSchema, stepVariants, StepSpecSchema, ResolvedStepSchema, AgentConnectorTypeSchema, ConnectorSelectorSchema, ToolGrantSchema, AlwaysAskSchema, ApprovalRulesSchema, TriggerSpecSchema, SkillRefSchema, RecipeOverlaySchema, RESOLVED_RECIPE_SCHEMA_VERSION, ResolvedRecipeSchema } from "./agent-recipe.js";
