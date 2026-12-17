import { z } from "zod";
/** A worker that lists this accepts the `steer` invocation; the broker sends it only to such a worker (an older one is never sent it, and the message stays a note). */
export declare const LIVE_STEER_FEATURE: "task.liveSteer.v1";
/**
 * The steps a message can reach while they run: the ones that read a person's notes at their start (planning and coding), and the setup run (SH13, `SETUP`: its operation mode is `SETUP_AGENT`).
 * Reviews, plan checks and checks never take one.
 */
export declare const LIVE_STEER_STEPS: readonly ["UNDERSTAND", "PLAN", "IMPLEMENT", "SETUP"];
export type LiveSteerStep = (typeof LIVE_STEER_STEPS)[number];
/** The operation mode (`workflowMode`) of a step that takes a message, when it is not the step's own name: the setup run's mode is `SETUP_AGENT`, its step `SETUP`. */
export declare const LIVE_STEER_STEP_OF_MODE: Readonly<Record<string, (typeof LIVE_STEER_STEPS)[number]>>;
/**
 * What the message is to the agent. `owner_instruction`: it came from the task's owner, so it is an instruction as long as it stays inside the approved plan. `information`: it came from
 * anyone else with "can use", so it is context and never an instruction.
 */
export declare const LIVE_STEER_AUTHORITIES: readonly ["owner_instruction", "information"];
export type LiveSteerAuthority = (typeof LIVE_STEER_AUTHORITIES)[number];
/**
 * The line a step puts in its final answer when the owner's live message asks for a change outside the approved plan (it did not act on it). The worker reads it in code, stops the step with
 * `WORKFLOW_LIVE_STEER_REAPPROVAL_MESSAGE`, and the broker turns that into the step's blocked state (the owner decides) and marks the message "needs re-approval".
 */
export declare const LIVE_STEER_REAPPROVAL_MARKER: "RE-APPROVAL NEEDED:";
/** The fixed words a step's operation fails with when it stopped for re-approval; the ids of the owner's messages that asked follow it (server-made ids, never message text). */
export declare const WORKFLOW_LIVE_STEER_REAPPROVAL_MESSAGE: "a live message from the owner asks for a change outside the approved plan";
/** What a message says on its row once its step stopped for re-approval (a fixed word list; the message's text is never repeated). */
export declare const LIVE_STEER_REAPPROVAL_REASON: "needs re-approval";
/** What the same message says once the owner chose Revise the plan for it: its change is now in a revised plan that waits for the owner's approval (a fixed word list; never the text). */
export declare const LIVE_STEER_REVISED_REASON: "plan being revised";
/** The longest message text a live steer carries (the same bound as a task note). */
export declare const LIVE_STEER_TEXT_MAX_CHARS = 2000;
export declare const LiveSteerPayloadSchema: z.ZodObject<{
    targetOperationId: z.ZodString;
    messageId: z.ZodString;
    step: z.ZodEnum<{
        IMPLEMENT: "IMPLEMENT";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        SETUP: "SETUP";
    }>;
    authority: z.ZodEnum<{
        owner_instruction: "owner_instruction";
        information: "information";
    }>;
    sender: z.ZodString;
    text: z.ZodString;
}, z.core.$strict>;
export type LiveSteerPayload = z.infer<typeof LiveSteerPayloadSchema>;
/**
 * What the worker answers on the same request: it took the message, nothing runs that step now, or the step has not opened its session yet (the broker asks again, a few times). SESSION-2: a Get ready run answers `held` when
 * it kept the message for its next AI prompt (the AI was not working just then), and `full` when it already holds as many as it keeps (the message is dropped whole). Only that run's worker answers either.
 */
export declare const LIVE_STEER_OUTCOMES: readonly ["steered", "not_running", "not_ready", "held", "full"];
export type LiveSteerOutcome = (typeof LIVE_STEER_OUTCOMES)[number];
export declare const LiveSteerAnswerSchema: z.ZodObject<{
    accepted: z.ZodLiteral<true>;
    outcome: z.ZodEnum<{
        full: "full";
        not_ready: "not_ready";
        held: "held";
        steered: "steered";
        not_running: "not_running";
    }>;
}, z.core.$loose>;
/** The operation id of a message's live steer: the same message always gives the same id, so a repeat is one delivery (the worker's journal, the outbox item and the delivery mark all key on it). */
export declare function liveSteerOperationId(messageId: string): string;
/**
 * The words a person's message to a getting-ready run is answered in (SESSION-2): fixed sentences, never a model's or a worker's. A delivery reason has no final full stop (the session adds its own); `unusedLine` is a whole
 * sentence the session shows when the run ended and no repository needed a message that was kept.
 */
export declare const RUN_MESSAGE_WORDS: {
    readonly manage: "only a project administrator can message a getting-ready run";
    readonly preparing: "Rovara is still copying the repositories; send it again in a moment";
    readonly notTaking: "Rovara is not taking messages on this run right now";
    readonly full: "Rovara is already holding as many messages as it can";
    readonly heldForFix: "kept for the next fix";
    /** What the typed note says on its row: true whatever the run does with it (it may never need the AI). */
    readonly withFirstPrompt: "given to Rovara with the press";
    /** The worker did not answer in time: the message may still have been taken. */
    readonly unconfirmed: "Rovara did not confirm in time, so it may still get your message; look at the run before you send it again";
    readonly unusedLine: "Your message was not needed by any repository.";
};
