import { z } from "zod";
import { type ModelRefusal } from "./slack-model-access.js";
import type { SlackThread } from "./slack.js";
/** The Quick or Full question's buttons, and (Task 21) the button that sends the request to the chat agent instead. */
export declare const WORKFLOW_PATH_QUICK_ACTION = "agentx_workflow_path_quick";
export declare const WORKFLOW_PATH_FULL_ACTION = "agentx_workflow_path_full";
export declare const WORKFLOW_PATH_ANSWER_ACTION = "agentx_workflow_path_answer";
export declare const REQUEST_ROUTE_KINDS: readonly ["question", "small_change", "large_change", "unclear"];
export type RequestRouteKind = (typeof REQUEST_ROUTE_KINDS)[number];
/**
 * What a routed request's card suggests: a path, or none. `unclear`: the classifier read the request and could not tell what it needs (Just answer is suggested, as its words say). `unchecked`: the classifier
 * could not run (INTAKE-WORDING-1207), so the card says so and suggests nothing. Saved with the waiting choice, so the card reads the same when it is rebuilt.
 */
export declare const REQUEST_SUGGESTIONS: readonly ["small_change", "large_change", "unclear", "unchecked", "unchecked_source", "unchecked_model", "unchecked_role", "unchecked_refused", "unchecked_busy", "unchecked_no_provider", "unchecked_allowance", "unchecked_source_stopped", "unchecked_source_held", "unchecked_paused", "unchecked_not_set_up", "unchecked_install_paused"];
export type RequestSuggestion = (typeof REQUEST_SUGGESTIONS)[number];
/**
 * The classifier could not run: plain `unchecked` (a fault or a timeout), or because the company's gateway REFUSED the call with a typed reason (`ModelRefusal`, the same reasons the chat itself says): its first "Use AI from" source cannot
 * answer, its own Bedrock lacks the model or AWS refused its role (each with the admin's fix), its AI allowance or month is used up, no AI is connected, or the project's use of its own AI account is paused (a company owner or admin
 * chooses Continue). SLACK-UX-1208: or because the AI provider itself answered: `unchecked_refused` (it refused the request) or `unchecked_busy` (it stayed busy through every retry). The card says which, in fixed words (never the
 * provider's own text or the gateway's); none of these suggests a path.
 */
type UncheckedSuggestion = "unchecked" | "unchecked_source" | "unchecked_model" | "unchecked_role" | "unchecked_refused" | "unchecked_busy" | "unchecked_no_provider" | "unchecked_allowance" | "unchecked_source_stopped" | "unchecked_source_held" | "unchecked_paused" | "unchecked_not_set_up" | "unchecked_install_paused";
export declare const isUncheckedSuggestion: (suggestion: RequestSuggestion | undefined) => boolean;
/**
 * ONE table from the gateway's typed refusal to what the card suggests: a row for every refusal kind, so a new kind is a compile error here until the card has words for it. A plain fault ("unavailable") is the plain `unchecked`; the
 * provider's own answers (`unchecked_refused`, `unchecked_busy`) come from the model runtime, not from a refusal.
 */
export declare const UNCHECKED_OF_REFUSAL: Readonly<Record<ModelRefusal, UncheckedSuggestion>>;
/**
 * SLACK-UX-1208: said in the thread the moment a plain request is read, while the check runs; the same message is then edited in place (chat.update) into the card, the answer or the started notice, so the
 * thread never waits in silence and never holds a second message for one request.
 */
export declare const ROUTE_LOOKING_TEXT = "Looking at this...";
/** How one classification went: the model answered usably, answered something else, ran out of time, or could not be asked. */
export type RequestRouteOutcome = "ok" | "invalid" | "timeout" | "unavailable";
/**
 * The SQS message attribute that marks a queued request as one the Slack service routes first. It travels outside the
 * body, because an older Slack service parses the body strictly; an older service ignores it and answers the request
 * as a chat request, which changes no code.
 */
export declare const SLACK_ROUTE_ATTRIBUTE = "agentxRoute";
export declare const SLACK_ROUTE_SUGGEST = "suggest";
export declare function routeAttributes(): Record<string, {
    DataType: "String";
    StringValue: string;
}>;
/**
 * A task-thread @mention, already saved as a thread note, sent to the Slack service to decide whether it is a question.
 * Same queue, same strict body: the task, the note's Slack timestamp and a `chat:` prefix travel as attributes. A service
 * that does not know this route value ignores it (see `routeOf`).
 */
export declare const SLACK_ROUTE_TASK_QUESTION = "task-question";
export declare const SLACK_TASK_ID_ATTRIBUTE = "agentxTaskId";
export declare const SLACK_NOTE_TS_ATTRIBUTE = "agentxNoteTs";
export declare const SLACK_CHAT_ATTRIBUTE = "agentxChat";
/** Said privately to the sender when a thread reply is saved for the next step (an instruction, or one that could not be checked). */
export declare const TASK_NOTE_SAVED_TEXT = "Saved for the next step.";
export interface TaskQuestionRoute {
    taskId: string;
    /** The saved note's Slack message timestamp (what the "answered" route names). */
    noteTs: string;
    /** The mention's text starts with `chat:`: a question without asking the classifier. */
    chat: boolean;
}
export declare function taskQuestionAttributes(route: TaskQuestionRoute): Record<string, {
    DataType: "String";
    StringValue: string;
}>;
/** The task question a received message carries, or undefined when it is not one or an attribute is missing. */
export declare function taskQuestionOf(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): TaskQuestionRoute | undefined;
/**
 * A task page comment someone asked AgentX to answer (`SlackPageCommentMessageSchema` body). A service that does not
 * know this route value ignores the attribute and then refuses the body, so it never becomes a chat request.
 */
export declare const SLACK_ROUTE_PAGE_COMMENT = "page-comment";
export declare function pageCommentAttributes(): Record<string, {
    DataType: "String";
    StringValue: string;
}>;
/** Whether a received message carries the page comment route. */
export declare function isPageCommentRoute(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): boolean;
/** "suggest" when a received message carries the routing mark, else undefined. Any other value (task-question too) is undefined. */
export declare function routeOf(attributes: Readonly<Record<string, {
    StringValue?: string | undefined;
}>> | undefined): typeof SLACK_ROUTE_SUGGEST | undefined;
export declare const REQUEST_ROUTE_REASON_MAX = 80;
/** How much of the message the model sees. */
export declare const REQUEST_ROUTE_MESSAGE_MAX = 4000;
export declare const REQUEST_ROUTER_SYSTEM_PROMPT: string;
/** The model's whole request: the message, capped, inside tags it cannot write itself. Never logged. */
export declare function requestRouterPrompt(message: string): string;
/**
 * Why a reply was not a route, as a fixed word (never any of the model's text), so a log line can say what shape the reply had:
 * `empty` no text at all; `thinking_only` no text but the model did think (its thinking used the output cap); `truncated` the object was cut off (an unclosed object, or the cap was reached with no object);
 * `prose` text with no object in it; `malformed` an object that is not JSON, or that repeats `kind`; `unknown_kind` an object whose `kind` is missing or not one of the four; `ambiguous` objects that name different kinds;
 * `provider_error` the call itself ended in an error; `call_failed` the call threw.
 */
export declare const REQUEST_ROUTE_INVALID_REASONS: readonly ["empty", "thinking_only", "truncated", "prose", "malformed", "unknown_kind", "ambiguous", "provider_error", "call_failed"];
export type RequestRouteInvalidReason = (typeof REQUEST_ROUTE_INVALID_REASONS)[number];
/**
 * `bare`: the reply was the route object alone (one code fence around it allowed), the form the prompt asks for. A route read out of prose, out of an array or next to other objects is not bare: the reply may be
 * quoting or describing an object rather than giving its own answer, so it is good for a suggestion but never for a start without a press (see the Slack router's `wrapped`).
 */
export type RequestRouteRead = {
    ok: true;
    route: {
        kind: RequestRouteKind;
        reason: string;
    };
    bare: boolean;
} | {
    ok: false;
    reason: RequestRouteInvalidReason;
};
/**
 * Reads the route out of the model's text. The model's FORMAT is not trusted to be exactly one bare object (a Claude 5.x model may wrap it in a code fence or say a sentence first, and its reason can run past
 * the limit), so the first object that names a route is taken wherever it sits: inside any fence, before or after prose. Still refused: no object, an object that is not JSON or repeats `kind`, a `kind` that is not one
 * of the four, and objects that name different kinds (the reply could be quoting the message). `reason` is only ever dropped by the callers, so it is capped and never a cause of refusal.
 */
export declare function readRequestRoute(text: string): RequestRouteRead;
/** The route in the model's text, or undefined (see `readRequestRoute`). */
export declare function parseRequestRoute(text: string): {
    kind: RequestRouteKind;
    reason: string;
} | undefined;
/** A routed request's choice ID: a UUID derived from its Slack event, so a redelivery saves the same choice. */
export declare function routedChoiceId(eventId: string): string;
/** How long a Quick or Full choice waits for its requester. */
export declare const WORKFLOW_CHOICE_RETENTION_SECONDS: number;
/** The one choice item a Slack thread can hold, on the Slack threads table. */
export declare function workflowChoiceKey(thread: SlackThread): {
    pk: string;
    sk: "META";
};
/**
 * The PutItem input (without the table) that saves a request waiting for its requester's choice. It fails when the
 * thread already has a live choice, unless that is this same choice, not yet answered and its card never posted (a
 * redelivered routed request).
 */
export declare function workflowChoicePut(input: {
    thread: SlackThread;
    userId: string;
    instructions: string;
    choiceId: string;
    nowMs: number;
    suggestion?: RequestSuggestion;
}): {
    Item: Record<string, unknown>;
    ConditionExpression: string;
    ExpressionAttributeValues: Record<string, unknown>;
};
/** The UpdateItem input (without the table) that keeps the question's own message with its choice. */
export declare function workflowChoiceQuestionUpdate(thread: SlackThread, choiceId: string, messageTs: string): {
    Key: {
        pk: string;
        sk: "META";
    };
    UpdateExpression: string;
    ConditionExpression: string;
    ExpressionAttributeValues: Record<string, unknown>;
};
/**
 * What a routed request's card says above its buttons; kept when the card is answered. Each suggestion carries its
 * fixed one-line reason (never the model's own words, which come from untrusted text). The card that read the request
 * and could not tell recommends Just answer, the choice that changes nothing; the card whose check could not run says
 * so and recommends nothing.
 */
export declare function suggestionCardText(suggestion: RequestSuggestion): string;
/**
 * A routed request's card: Quick or Full suggested (Start, the other path, Just answer); the three choices with Just
 * answer recommended when the classifier read the request and could not tell; or the three choices with none marked
 * when the classifier could not run. Every button names this one saved request; only its requester can use them.
 */
export declare function suggestionCardMessage(input: {
    choiceId: string;
    requesterId: string;
    suggestion: RequestSuggestion;
}): {
    text: string;
    blocks: Array<Record<string, unknown>>;
};
/**
 * What the requester did with a routed card, for telemetry keyed by the choice: took the suggested path, took the other
 * one, picked a path on a card that suggested none, or asked for an answer.
 */
export declare function routeChoiceLabel(suggestion: RequestSuggestion, chosen: "QUICK" | "FULL" | "ANSWER"): "suggestion_accepted" | "switched_path" | "picked_path" | "just_answer";
/**
 * Decision 134: a clear small change starts Quick on its own. The started message's Stop button closes that task and
 * discards anything it planned or wrote, before a pull request opens. Only the task's owner (the requester) can press it.
 */
export declare const WORKFLOW_STOP_ACTION = "agentx_workflow_stop";
/**
 * The Slack service's ask to start Quick on a routed request the classifier read as a clear small change. It names the
 * request only: the text and the requester come from the broker's own record of the message, written when the Slack
 * ingress queued it (`SlackIntakeRecord`), never from this body.
 */
export declare const QuickAutoStartRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type QuickAutoStartRequest = z.infer<typeof QuickAutoStartRequestSchema>;
/** Why a clear small change was not started on its own: it then gets the card with Start, as before. */
export declare const QUICK_AUTO_START_SKIPS: readonly ["unusual_text", "high_risk", "too_long", "thread_busy", "start_refused", "not_recorded", "design_review"];
export type QuickAutoStartSkip = (typeof QUICK_AUTO_START_SKIPS)[number];
export declare const QuickAutoStartResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    started: z.ZodLiteral<true>;
    taskId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    started: z.ZodLiteral<false>;
    reason: z.ZodEnum<{
        design_review: "design_review";
        not_recorded: "not_recorded";
        start_refused: "start_refused";
        too_long: "too_long";
        unusual_text: "unusual_text";
        high_risk: "high_risk";
        thread_busy: "thread_busy";
    }>;
    code: z.ZodOptional<z.ZodString>;
}, z.core.$strict>], "started">;
export type QuickAutoStartResult = z.infer<typeof QuickAutoStartResultSchema>;
/** What the thread hears when a clear small change started on its own: what started, and how to stop it. */
export declare function quickAutoStartedMessage(input: {
    requesterId: string;
    taskId: string;
}): {
    text: string;
    blocks: Array<Record<string, unknown>>;
};
/** How long the broker keeps a routed message's record for a quick start: the Slack service asks within seconds. */
export declare const SLACK_INTAKE_RECORD_SECONDS: number;
/**
 * Decision 147: in a Slack thread where AgentX answered someone, that same person's later replies count as addressed to
 * AgentX without an @mention, for 24 hours after AgentX's last message in the thread; anyone else still needs a mention.
 * Kept on the Slack threads table, keyed by the thread with its Slack workspace (so another company's thread never
 * matches): one item for the thread (when AgentX last answered there) and one per person it answered, each with a TTL.
 */
export declare const THREAD_CONTINUATION_SECONDS: number;
/** How long a person's item is kept; the window itself is read from the thread's item. */
export declare const THREAD_CONTINUATION_KEEP_SECONDS: number;
export interface ContinuationThread {
    teamId: string;
    channelId: string;
    threadTs: string;
}
export declare function threadContinuationKey(thread: ContinuationThread, userId?: string): {
    pk: string;
    sk: string;
};
/** The two items (without the table) that say AgentX answered `userId` in `thread` at `nowMs`. */
export declare function threadContinuationItems(thread: ContinuationThread, userId: string, nowMs: number): Array<Record<string, unknown>>;
/**
 * Decision 148: the UpdateItem input (without the table) for the thread's item: the last answer and its window, and, once
 * the chat assistant answered here (`assistant`), that mark, which stays (a later small-talk reply or card does not take it away).
 */
export declare function threadContinuationThreadUpdate(thread: ContinuationThread, nowMs: number, assistant: boolean): {
    Key: {
        pk: string;
        sk: string;
    };
    UpdateExpression: string;
    ExpressionAttributeValues: Record<string, unknown>;
};
/** The person's item (without the table): AgentX answered `userId` in `thread` at `nowMs`. */
export declare function threadContinuationPersonItem(thread: ContinuationThread, userId: string, nowMs: number): Record<string, unknown>;
/**
 * Whether `userId`'s reply in `thread` is addressed to AgentX without a mention: AgentX answered this person in this
 * thread, and its last answer there is under 24 hours old. `read` gets one item by its key (undefined when absent).
 */
export declare function isThreadContinuation(read: (key: {
    pk: string;
    sk: string;
}) => Promise<Record<string, unknown> | undefined>, thread: ContinuationThread, userId: string, nowSeconds: number): Promise<boolean>;
/**
 * Decision 148: the continuation of `userId`'s plain reply in `thread`, or undefined when it is not addressed to AgentX
 * (see `isThreadContinuation`). `assistant`: the chat assistant already answered in this thread (it has the thread's
 * workspace and conversation), so the reply goes to it as a message, never to a new task or the card.
 */
export declare function threadContinuationOf(read: (key: {
    pk: string;
    sk: string;
}) => Promise<Record<string, unknown> | undefined>, thread: ContinuationThread, userId: string, nowSeconds: number): Promise<{
    assistant: boolean;
} | undefined>;
export {};
