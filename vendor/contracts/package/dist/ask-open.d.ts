import { type AskPolicy } from "./ask-card.js";
import { type DesignQuestion, type DesignReason, type WorkflowDesignReview } from "./design-review.js";
/** The policy of a design question: a design that touches data, login, money, personal data, other services or infrastructure is high risk, and its questions are answered by the task owner (or a People co-owner) only (G1206-256). No default: a design decision is a person's. */
export declare function designAskPolicy(review: {
    reasons: readonly DesignReason[];
}): AskPolicy;
export type OpenAsk = {
    family: "understand";
    round: number;
    policy: AskPolicy;
} | {
    family: "design";
    round: number;
    questions: readonly DesignQuestion[];
    policy: AskPolicy;
};
interface AskWorkflow {
    stage: string;
    state: string;
    intent?: {
        rounds: number;
        assessment?: {
            kind: string;
        } | undefined;
    } | undefined;
    designReview?: WorkflowDesignReview | undefined;
}
/** The Ask the task waits on, or undefined: Understand's questions (UNDERSTAND/WAITING with a questions assessment), or the design review's question card (status "waiting_answers", the latest round asked and not answered). */
export declare function openAskOf(workflow: AskWorkflow): OpenAsk | undefined;
export {};
