import { z } from "zod";
import { type PlanDocumentKind } from "./workflow-plan-document.js";
/** The words of the planner's prompt that ask for an E2E intent (`planDocumentInstructions`); a prompt that has them is answered in the fenced block. Pinned by a test against the broker's prompt. */
export declare const PLAN_PROMPT_E2E_MARKER = "E2EFeaturePlanIntent has exactly these members";
/** Whether a planner's prompt asks for an E2E intent, which the wire form cannot carry. */
export declare const planPromptAsksForE2E: (prompt: string) => boolean;
/** The name of the answer tool for a kind of document. */
export declare const planAnswerToolName: (kind: PlanDocumentKind) => string;
/** The wire schema of a kind of document: the answer tool's parameters. */
export declare function planWireSchema(kind: PlanDocumentKind): z.ZodType;
type Json = Record<string, unknown>;
/**
 * The document a planner would have written, from the answer tool's arguments (already checked against `planWireSchema`; a value of the wrong shape is passed on as it is, for the reader to name). A member the
 * wire form leaves out is left out here. The result is JSON for `parsePlanDocument`, not a stored plan.
 */
export declare function planFromWire(args: unknown): Json;
/** The text the planner's reader reads, from the answer tool's arguments: the fenced block of the document. */
export declare function planBlockFromWire(args: unknown): string;
/** The sentence a planner's prompt opens with when the plan is typed into a fenced block: how the block is written and that nothing else is read. The broker's prompt and `planPromptForAnswerTool` share it. */
export declare const PLAN_FENCED_BLOCK_LEAD = "End your answer with exactly one fenced block whose info string is agentx-plan: its opening line is exactly ```agentx-plan (three backticks, then agentx-plan, never json), and its closing line is three backticks. It holds one JSON object of this shape, and Rovara reads nothing else from your answer.";
/**
 * The planner's prompt for a step that has the answer tool (C-PLANTOOL): the document shape stays and the instruction to end the answer with a fenced block goes, so the prompt does not ask for the block and the tool in
 * the same breath (G1206-280 leftover). A prompt that does not open with the lead (any other step's) is returned as it was.
 */
export declare function planPromptForAnswerTool(prompt: string): string;
export {};
