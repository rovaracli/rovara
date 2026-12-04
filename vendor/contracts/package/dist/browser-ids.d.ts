import { z } from "zod";
export declare const OrgIdSchema: z.ZodString;
export type OrgId = z.infer<typeof OrgIdSchema>;
export declare const ChainRunIdSchema: z.ZodString;
export type ChainRunId = z.infer<typeof ChainRunIdSchema>;
export declare const SlackTeamIdSchema: z.ZodString;
export declare const SlackChannelIdSchema: z.ZodString;
export declare const SlackMessageTimestampSchema: z.ZodString;
export declare const SlackUserIdSchema: z.ZodString;
export declare const SESSION_ID_PATTERN: RegExp;
/** A session id: `ses_` for a task or local session, the chain run's own id for a chain session (Plan 4 pins `sessionId = ChainRunId`). */
export declare const SessionIdSchema: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
export type SessionId = z.infer<typeof SessionIdSchema>;
/** The outside place a session is bound to: one Slack thread, one Linear issue or one ticket of any other tracker, at `BINDING#<kind>` (Plan 9 posts through it). */
export declare const SessionBindingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"slack_thread">;
    teamId: z.ZodString;
    channelId: z.ZodString;
    threadTs: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"linear_issue">;
    issueId: z.ZodString;
    url: z.ZodString;
    workspace: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"tracker_item">;
    system: z.ZodString;
    id: z.ZodString;
    url: z.ZodString;
}, z.core.$strict>], "kind">;
export type SessionBinding = z.infer<typeof SessionBindingSchema>;
