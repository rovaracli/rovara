import { z } from "zod";
/** OpenAI's Sign in with ChatGPT accepts only this local callback for the dynamic client (the spike
 * of 2026-10-11: an https callback is refused). The sign-in therefore ends on the person's own
 * computer: the CLI listens there, and from Slack the person pastes the address it ends on. */
export declare const CHATGPT_CALLBACK_URL = "http://127.0.0.1:1455/auth/callback";
/** The name OpenAI's consent screen shows ("Use ChatGPT to sign in to Rovara"). */
export declare const CHATGPT_AGENT_NAME = "Rovara";
/** How long a started connection may take to finish. */
export declare const CHATGPT_CONNECT_STATE_SECONDS: number;
/** The error OpenAI answers when a ChatGPT plan's shared usage limit is reached (#342 falls back on it). */
export declare const CHATGPT_PLAN_LIMIT_ERROR = "subscription_sharing_usage_limit_exceeded";
export declare const CHATGPT_USAGE_URL = "https://chatgpt.com/settings/usage";
/** #343: an install's Sign in with ChatGPT is off until an admin turns it on; this model is preferred when a plan allows it. */
export declare const CHATGPT_DEFAULT_PREFERRED_MODEL = "gpt-6.1-sol";
/** A ChatGPT model ID, as OpenAI's model list names them (gpt-6.1-sol, gpt-5.5). */
export declare const ChatGptModelIdSchema: z.ZodString;
export declare const CHATGPT_CONNECTION_STATUSES: readonly ["connected", "limit-reached", "revoked"];
export type ChatGptConnectionStatus = (typeof CHATGPT_CONNECTION_STATUSES)[number];
/** POST /v1/dev/chatgpt/connection: the address to open, and until when it can be finished. */
export declare const ChatGptConnectStartSchema: z.ZodObject<{
    authorizeUrl: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strip>;
export type ChatGptConnectStart = z.infer<typeof ChatGptConnectStartSchema>;
/** POST /v1/dev/chatgpt/connection/finish: the address the browser ended on (pasted, from Slack or
 * a CLI that could not listen), or the three values the CLI's own callback received. */
export declare const ChatGptConnectFinishRequestSchema: z.ZodUnion<readonly [z.ZodObject<{
    callbackUrl: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    code: z.ZodString;
    state: z.ZodString;
    clientId: z.ZodString;
}, z.core.$strict>]>;
export type ChatGptConnectFinishRequest = z.infer<typeof ChatGptConnectFinishRequestSchema>;
/** GET /v1/dev/chatgpt/connection, and the answer to finish and to disconnect. */
export declare const ChatGptConnectionViewSchema: z.ZodObject<{
    connected: z.ZodBoolean;
    status: z.ZodOptional<z.ZodEnum<{
        connected: "connected";
        revoked: "revoked";
        "limit-reached": "limit-reached";
    }>>;
    email: z.ZodOptional<z.ZodString>;
    connectedAt: z.ZodOptional<z.ZodString>;
    models: z.ZodOptional<z.ZodArray<z.ZodString>>;
    statusAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type ChatGptConnectionView = z.infer<typeof ChatGptConnectionViewSchema>;
/** GET /v1/admin/chatgpt (#343): what `rovara doctor` shows about Sign in with ChatGPT, read by the control plane. */
export declare const ChatGptHealthSchema: z.ZodObject<{
    enabled: z.ZodBoolean;
    preferredModel: z.ZodString;
    connected: z.ZodNumber;
    connectedComplete: z.ZodBoolean;
    reachable: z.ZodObject<{
        auth: z.ZodBoolean;
        api: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$loose>;
export type ChatGptHealth = z.infer<typeof ChatGptHealthSchema>;
/** #340, spec 062 FR-041: the three ChatGPT commands as a person types them in any conversation; anything else is an ordinary request. */
export type ChatGptCommand = "connect" | "status" | "disconnect";
export declare function parseChatGptCommand(text: string): ChatGptCommand | undefined;
