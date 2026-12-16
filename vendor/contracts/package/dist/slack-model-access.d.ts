import { z } from "zod";
/** The route as the Slack service calls it (the control plane client adds its own `/v1/service` rewrite). */
export declare const SLACK_MODEL_ACCESS_SERVICE_PATH = "/v1/model-access";
/** The gateway's own pause header on the answers route (cloud docs/model-gateway-spend-limits.md), as the Slack service reads a refusal. */
export declare const GATEWAY_PAUSE_HEADER = "x-rovara-answers-pause";
/** The reasons the gateway gives for pausing a company's calls. Anything else reads as `paused`. */
export declare const GATEWAY_PAUSE_REASONS: readonly ["no_provider", "monthly_limit", "no_budget", "cost_too_high"];
/** The reasons the gateway gives when the company's AI source cannot serve answers and an admin has something to fix (each has its own words below). Not a limit: never read as `paused`. */
export declare const GATEWAY_SOURCE_PAUSE_REASONS: readonly ["source_unsupported", "byo_model", "byo_refused", "allowance_used", "source_stopped", "source_held"];
export declare const SlackModelAccessResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"install">;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"gateway">;
    baseUrl: z.ZodString;
    model: z.ZodString;
    token: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"unavailable">;
}, z.core.$strict>], "status">;
export type SlackModelAccessResult = z.infer<typeof SlackModelAccessResultSchema>;
/** What the Slack service says in the thread, in fixed words, when the company's AI cannot serve the call. Nothing the gateway or a model sent is echoed. */
export declare const SLACK_MODEL_WORDS: {
    readonly installPaused: "Rovara's AI is paused on this install. Your work is safe; try again later or use your own AI source.";
    /** No gateway here, or a workspace that is not a company's. */
    readonly notSetUp: "Rovara's AI isn't set up for this workspace yet. Ask a company admin to check the setup in Rovara.";
    /** The company has no connected AI source (or the one it has was refused). */
    readonly noProvider: "Your company has no AI connected yet, so I can't answer here. A company admin can connect one in Rovara.";
    /** The company's first "Use AI from" source is one the gateway cannot answer on (its own OpenAI or OpenRouter key, its own endpoint). */
    readonly sourceUnsupported: "Your company's first AI source can't answer questions here yet. A company admin can choose Rovara's AI, Anthropic or Bedrock under Use AI from in Rovara.";
    /** The company's own Bedrock does not carry the answers model, or AWS has not enabled it. */
    readonly byoModel: "Your company's Bedrock doesn't have the model I use for answers. A company admin can add it to the Bedrock connection and enable it in AWS.";
    /** AWS refused Rovara's use of the company's Bedrock role. */
    readonly byoRefused: "AWS refused Rovara's use of your company's Bedrock role. A company admin can test the Bedrock connection again in Rovara settings.";
    /** AI-ALLOWANCE 1214: the company's one-time Rovara AI allowance is used up: not a monthly limit. */
    readonly allowanceUsed: "Your company has used its Rovara AI allowance. A company admin can connect your own AI key in Rovara, Admin, Models and spending.";
    /** GATEWAY-LIMIT-1215: the gateway paused the project's use of the company's own AI account (a call billed more than Rovara reserved for it). Not a limit: nothing to raise, it ends by itself. */
    readonly sourceStopped: "A call on your company's own AI account cost more than the most Rovara reserved for it, so Rovara paused this project's use of it until a company owner or admin chooses Continue. No spending limit was reached; I can answer again after that.";
    /** The same pause when only Rovara's team can end it (the company's OpenRouter account, or an unexpected write): no time is promised. */
    readonly sourceHeld: "A call on your company's own AI account was billed in a way Rovara did not reserve for, so Rovara paused this project's use of it until Rovara's team clears it. No spending limit was reached.";
    /** The company's monthly room for this is used up. */
    readonly paused: "Your company's AI limit for this month is used up, so I can't answer here until it is raised or next month starts.";
    /** Anything else (a gateway fault, a timeout). */
    readonly unavailable: "I couldn't reach your company's AI just now. Please try again in a minute.";
};
/** The fixed refusal kinds (generic: the conversation core reads a gateway refusal as one of these and names nothing of Slack). */
export type ModelRefusal = keyof typeof SLACK_MODEL_WORDS;
export type SlackModelRefusal = ModelRefusal;
/** The words for a gateway pause reason (`no_provider`, or any limit reason) as the Slack service says them. */
export declare function modelRefusalFor(reason: string | undefined): ModelRefusal;
