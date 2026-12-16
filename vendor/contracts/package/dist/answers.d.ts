import { z } from "zod";
/** The route the doors call (hosted core and `rovara up`): POST, body `AnswerRequest`, answer `AnswerResponse`. `{project}` is the project's name. */
export declare const ANSWER_ROUTE_PATH = "/v1/app/projects/{project}/answers";
export declare const ANSWER_LIMITS: {
    /** Tool calls the model may make for one answer; the next one is refused and the model is told to answer. */
    readonly toolCalls: 8;
    /** Different code files one answer may open. */
    readonly codeFiles: 6;
    /** Lines of one code read. */
    readonly linesPerRead: 200;
    /** `code_find` lookups (path and name search) one answer may make, the paths one shows, and the repository entries one search looks through. */
    readonly codeFinds: 3;
    readonly findHits: 20;
    readonly findScanEntries: 20000;
    /** The files a `code_find` lists by TEXT (the code host's own search, one request per repository). */
    readonly findTextHits: 10;
    /** A code line longer than this is cut. */
    readonly lineChars: 400;
    /** One tool result, in UTF-8 bytes, after framing is applied to the text. */
    readonly resultBytes: 8192;
    /** Wiki pages one search reads the text of (the rest are matched on title and summary only). */
    readonly searchPageReads: 40;
    /** Hits one search shows. */
    readonly searchHits: 5;
    /** Model turns for one answer (the tool calls and the final answer, with room for badly formed replies, each told what was wrong). */
    readonly modelTurns: 10;
    /** The most the model may write in one turn. */
    readonly outputTokens: 1500;
    /** The longest an answer may take, start to end. */
    readonly wallClockMs: 60000;
    /** The most input and output tokens one answer may use when the model is not priced (the dollar ceiling cannot be told then). */
    readonly tokenCeiling: 200000;
    /** The size of what the model is shown in one turn, in bytes. */
    readonly transcriptBytes: 80000;
    /** Sentences kept in an answer and sources shown. */
    readonly sentences: 12;
    readonly sources: 8;
    readonly citationsPerSentence: 3;
    /** Wiki claims one answer may flag as out of date. */
    readonly flagsPerAnswer: 3;
};
/** PLACEHOLDER (owner DEC 254z-amend2): the most one answer may cost, in cents. Reserved with the gateway before the model is called. */
export declare const ANSWER_COST_CEILING_CENTS = 15;
/** PLACEHOLDER (owner DEC 254z-amend): answers one person may ask in an hour, across the company's projects. */
export declare const ANSWERS_PER_PERSON_PER_HOUR = 20;
/** Thread memory: the last turns kept and for how long after the last message. */
export declare const ANSWER_THREAD_TURNS = 6;
export declare const ANSWER_THREAD_HOURS = 24;
export declare const ANSWER_CHANNELS: readonly ["slack", "web", "linear", "mcp"];
export type AnswerChannel = (typeof ANSWER_CHANNELS)[number];
/** The body of the route. A repeat of the same request id from the same person is the same answer and spends nothing. */
export declare const AnswerRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    question: z.ZodString;
    threadId: z.ZodOptional<z.ZodString>;
    channel: z.ZodDefault<z.ZodEnum<{
        slack: "slack";
        linear: "linear";
        mcp: "mcp";
        web: "web";
    }>>;
    context: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    pageId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AnswerRequest = z.infer<typeof AnswerRequestSchema>;
/** `not_set_up`: no model is set up here (hosted: the gateway's answers purpose is not wired yet). Nothing was spent, nothing was recorded, and no action is offered. */
export declare const ANSWER_OUTCOMES: readonly ["answered", "partly", "not_found", "not_set_up"];
export type AnswerOutcome = (typeof ANSWER_OUTCOMES)[number];
/** The words the engine says, fixed in code. The model writes none of them. */
export declare const ANSWER_WORDS: {
    readonly notSetUp: "Answers are not set up here yet.";
    readonly notFound: "I don't know. The wiki and the code I can read do not cover this.";
    /** The code was read and the thing asked about is not in it (no test command is defined): said instead of "I don't know", with what was checked as the answer's unconfirmed line. */
    readonly notThere: "I looked in the code and did not find this.";
    /** The same for a question with several parts, none of which the code confirmed: each part is named below it, so no single part is called "this". */
    readonly notThereParts: "I looked in the code and could not confirm any part of this.";
    /** The model's replies were not usable (not the shape the service reads) after it was told what was wrong: never "I don't know", which would say the code was looked at and did not hold the answer. */
    readonly couldNotWrite: "I couldn't put an answer together just now. Try asking again, or start a task to get one.";
    /** The code could not be read at all for this answer (the host did not answer, or the project has no readable repository): never "I don't know", which would say the code was looked at. */
    readonly codeUnreadable: "I couldn't read this project's code just now, so I can't answer this here. Start the task to get an answer.";
    readonly partly: "I could not confirm all of this, so I left out what I could not find in the code.";
    readonly wikiOutdated: "I checked the code: the wiki was out of date here.";
    readonly ranOut: "I ran out of room before I could finish. A task can dig deeper.";
    readonly taskButton: "Start a Quick task";
    readonly projectNotFound: "project not found";
    readonly rate: "You've asked a lot of questions lately. Try again a little later.";
    readonly unavailable: "Couldn't answer that just now.";
    readonly limitReached: "This project has reached its spending limit for now.";
    /** The gateway paused answers because of the company's AI choice, and an admin can fix it (each its own words; the outcome is still `not_set_up`). */
    readonly sourceUnsupported: "Answers can't run on your company's first AI source yet. A company admin can choose Rovara's AI, Anthropic or Bedrock under Use AI from.";
    readonly byoModel: "Your company's Bedrock doesn't have the model answers use. A company admin can add it to the connection and enable it in AWS.";
    readonly byoRefused: "AWS refused Rovara's use of your company's Bedrock role. A company admin can test the connection in settings.";
    /** AI-ALLOWANCE 1214: the company's one-time Rovara AI allowance is used up (the gateway's `answers_paused` with `allowance_used`): not a monthly pause. */
    readonly allowanceUsed: "Rovara AI allowance used. A company admin can connect your own AI key in Admin, Models and spending.";
    /** GATEWAY-LIMIT-1215: the gateway paused the project's use of the company's OWN AI account (`answers_paused` with `source_stopped`): not a limit, and nobody raises anything; it ends by itself. */
    readonly sourceStopped: "A call on your company's own AI account cost more than the most Rovara reserved for it, so Rovara paused this project's use of it until a company owner or admin chooses Continue. No spending limit was reached.";
    /** The same pause when only Rovara's team can end it (`source_held`: the company's OpenRouter account, or an unexpected write): no time is promised. */
    readonly sourceHeld: "A call on your company's own AI account was billed in a way Rovara did not reserve for, so Rovara paused this project's use of it until Rovara's team clears it. No spending limit was reached.";
    /** The company's monthly answers limit or budget has no room (the gateway's `answers_paused`), or one answer cannot fit it. */
    readonly paused: "Answers are paused for this month.";
    readonly badRequest: "An answer needs a request ID and a question of 1 to 1,000 characters.";
};
export declare const AnswerCodeCitationSchema: z.ZodObject<{
    n: z.ZodNumber;
    repo: z.ZodString;
    path: z.ZodString;
    line: z.ZodNumber;
    lineEnd: z.ZodOptional<z.ZodNumber>;
    commit: z.ZodString;
}, z.core.$strict>;
export declare const AnswerTaskCitationSchema: z.ZodObject<{
    n: z.ZodNumber;
    kind: z.ZodLiteral<"task_state">;
    taskId: z.ZodString;
    quote: z.ZodString;
}, z.core.$strict>;
export declare const AnswerCitationSchema: z.ZodUnion<readonly [z.ZodObject<{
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
}, z.core.$strict>]>;
export type AnswerCitation = z.infer<typeof AnswerCitationSchema>;
export declare const AnswerActionSchema: z.ZodObject<{
    kind: z.ZodLiteral<"quick_task">;
    label: z.ZodLiteral<"Start a Quick task">;
    title: z.ZodString;
}, z.core.$strict>;
export type AnswerAction = z.infer<typeof AnswerActionSchema>;
export declare const AnswerResponseSchema: z.ZodObject<{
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
export type AnswerResponse = z.infer<typeof AnswerResponseSchema>;
/** GET /v1/app/projects/{project}/wiki/answers: this person's own retained questions on the project (any channel, not tied to a task), newest first. */
export declare const AnswerListResponseSchema: z.ZodObject<{
    entries: z.ZodArray<z.ZodObject<{
        answerId: z.ZodString;
        threadId: z.ZodOptional<z.ZodString>;
        question: z.ZodString;
        answer: z.ZodString;
        outcome: z.ZodEnum<{
            answered: "answered";
            not_found: "not_found";
            partly: "partly";
        }>;
        createdAt: z.ZodString;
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
        wikiPages: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    more: z.ZodBoolean;
}, z.core.$strict>;
export type AnswerListResponse = z.infer<typeof AnswerListResponseSchema>;
/** GET /v1/app/projects/{project}/tasks/{taskId}/answers: only this asker's retained turns. */
export declare const AnswerHistoryResponseSchema: z.ZodObject<{
    entries: z.ZodArray<z.ZodObject<{
        answerId: z.ZodString;
        threadId: z.ZodOptional<z.ZodString>;
        question: z.ZodString;
        answer: z.ZodString;
        createdAt: z.ZodString;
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
    }, z.core.$strict>>;
    more: z.ZodBoolean;
}, z.core.$strict>;
export type AnswerHistoryResponse = z.infer<typeof AnswerHistoryResponseSchema>;
