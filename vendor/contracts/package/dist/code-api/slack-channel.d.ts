import { z } from "zod";
/** One channel linked to a project. `name` is the channel's Slack name (without the #), kept when the channel was linked or read; absent when it could not be read, or when the channel is private and the reader is neither a company owner or admin nor a member of the project: show `#<channelId>`. */
export declare const SlackLinkedChannelSchema: z.ZodObject<{
    channelId: z.ZodString;
    name: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    shared: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    confirmedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    confirmedByName: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    paused: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    pausedReason: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    pausedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type SlackLinkedChannel = z.infer<typeof SlackLinkedChannelSchema>;
/** The company's connected workspace (null when there is none) and the project's linked channel(s). */
export declare const SlackProjectChannelViewSchema: z.ZodObject<{
    workspace: z.ZodNullable<z.ZodObject<{
        teamId: z.ZodString;
    }, z.core.$strip>>;
    channels: z.ZodArray<z.ZodObject<{
        channelId: z.ZodString;
        name: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        shared: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        confirmedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        confirmedByName: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        paused: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        pausedReason: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        pausedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type SlackProjectChannelView = z.infer<typeof SlackProjectChannelViewSchema>;
/** One channel of the picker, marked with the project of this company it is linked to, if any. */
export declare const SlackPickerChannelSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    isPrivate: z.ZodBoolean;
    shared: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    linked: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    linkedProject: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type SlackPickerChannel = z.infer<typeof SlackPickerChannelSchema>;
/** The picker: about 50 channels (more when the last page Slack gave was fuller) and, while Slack's list goes on, the `cursor` that "More channels" sends back. */
export declare const SlackChannelPickerViewSchema: z.ZodObject<{
    workspace: z.ZodObject<{
        teamId: z.ZodString;
    }, z.core.$strip>;
    channels: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        isPrivate: z.ZodBoolean;
        shared: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        linked: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        linkedProject: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>>;
    nextCursor: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type SlackChannelPickerView = z.infer<typeof SlackChannelPickerViewSchema>;
export declare const SLACK_PROJECT_CHANNEL_EXAMPLE: SlackProjectChannelView;
export declare const SLACK_CHANNEL_PICKER_EXAMPLE: SlackChannelPickerView;
