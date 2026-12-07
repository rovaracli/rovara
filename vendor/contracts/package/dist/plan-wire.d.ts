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
export {};
