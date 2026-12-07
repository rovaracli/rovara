import { z } from "zod";
/** The route as the Slack service calls it (the control plane client adds its own `/v1/service` rewrite). */
export declare const SLACK_ANSWER_SERVICE_PATH = "/v1/answers";
/** The longest framed text of an answer that is attached to the task a person starts from it. */
export declare const SLACK_ANSWER_ATTACH_MAX = 10000;
/** The longest message the door sends: a longer one is not a question this door answers (the answer service takes at most this many characters). */
export declare const SLACK_ANSWER_QUESTION_MAX = 1000;
/** The body: the request's id (a UUID the Slack service derived from the Slack event, so a redelivery is the same answer and spends nothing) and the person's words. Nothing else is read. */
export declare const SlackAnswerAskSchema: z.ZodObject<{
    requestId: z.ZodString;
    question: z.ZodString;
}, z.core.$strict>;
export type SlackAnswerAsk = z.infer<typeof SlackAnswerAskSchema>;
/**
 * Why no answer was made here, with nothing said to the person: the Slack service then does what it did before (the chat agent answers a question, the card offers the choices).
 *  - `not_available`: answers are not served for this thread (no company workspace, an unbound channel, a thread that holds a task, a core that does not serve answers, an account nobody owns);
 *  - `no_role`: the person has no role on the project (the answer service read it live);
 *  - `bad_question`: the words are not a question the answer service takes.
 */
export declare const SLACK_ANSWER_DECLINES: readonly ["not_available", "no_role", "bad_question"];
/** Why an answer could not be made, said to the person in fixed words (the answer service's own, `ANSWER_WORDS`). */
export declare const SLACK_ANSWER_REFUSALS: readonly ["rate", "limit_reached", "unavailable"];
export declare const SlackAnswerResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"answered">;
    answer: z.ZodObject<{
        answerId: z.ZodOptional<z.ZodString>;
        threadId: z.ZodString;
        outcome: z.ZodEnum<{
            answered: "answered";
            not_found: "not_found";
            partly: "partly";
            not_set_up: "not_set_up";
        }>;
        text: z.ZodString;
        honesty: z.ZodOptional<z.ZodString>;
        unconfirmed: z.ZodArray<z.ZodString>;
        sources: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            n: z.ZodNumber;
            repo: z.ZodString;
            path: z.ZodString;
            line: z.ZodNumber;
            lineEnd: z.ZodOptional<z.ZodNumber>;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            n: z.ZodNumber;
            kind: z.ZodLiteral<"task_state">;
            taskId: z.ZodString;
            quote: z.ZodString;
        }, z.core.$strict>]>>;
        wikiPages: z.ZodArray<z.ZodObject<{
            pageId: z.ZodString;
            title: z.ZodString;
        }, z.core.$strict>>;
        action: z.ZodOptional<z.ZodObject<{
            kind: z.ZodLiteral<"quick_task">;
            label: z.ZodLiteral<"Start a Quick task">;
            title: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    attach: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"declined">;
    reason: z.ZodEnum<{
        not_available: "not_available";
        no_role: "no_role";
        bad_question: "bad_question";
    }>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"refused">;
    reason: z.ZodEnum<{
        unavailable: "unavailable";
        limit_reached: "limit_reached";
        rate: "rate";
    }>;
}, z.core.$strict>], "status">;
export type SlackAnswerResult = z.infer<typeof SlackAnswerResultSchema>;
/** The Slack thread's id as the answer service keeps its memory: workspace, channel and thread, so two workspaces of one company never share a thread. Only characters the answer service takes. */
export declare function slackAnswerThreadId(thread: {
    teamId: string;
    channelId: string;
    threadTs: string;
}): string;
/** The words the Slack door says itself (the answer's own words are the answer service's). */
export declare const SLACK_ANSWER_WORDS: {
    readonly looking: "Looking...";
    readonly notAvailable: "I can't answer questions here yet.";
    readonly noRole: "You need a role on this project before I can answer here.";
    readonly badQuestion: "Ask me a question of up to 1,000 characters.";
};
/** Text cut into Slack sections, at line breaks where it can, never more than `SECTIONS_MAX` of them. */
export declare function slackAnswerSections(text: string): string[];
/**
 * The one message an answer is in Slack: the answer's words (already made safe for Slack by the Slack service), and, only when a choice was saved for it, the one button. The button is the existing Quick
 * choice (`WORKFLOW_PATH_QUICK_ACTION` on this saved choice), so only the person who asked can press it and the start is their own Start press with every normal check.
 */
export declare function slackAnswerCard(input: {
    text: string;
    button?: {
        requesterId: string;
        choiceId: string;
    };
}): {
    text: string;
    blocks: Array<Record<string, unknown>>;
};
