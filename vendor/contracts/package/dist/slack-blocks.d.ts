import { type MessageAction, type MessagePart } from "./channel-adapter.js";
/** A rich message: plain text, and optionally parts (its whole rich form) and actions under them. */
export interface RichMessage {
    text: string;
    parts?: MessagePart[] | undefined;
    actions?: MessageAction[] | undefined;
}
/** Slack section blocks hold 3,000 characters; a long text is split at a line break where it can be. */
export declare function slackSectionTexts(text: string): string[];
type Block = Record<string, unknown>;
/** A message's Block Kit, or undefined for text alone. Parts, when present, are the whole message; its text is the fallback. */
export declare function slackBlocksOf(message: RichMessage): Block[] | undefined;
/**
 * Block Kit read as a rich message whose parts render back to the same blocks, or undefined for a block it cannot read
 * (the message then goes as text alone). Block IDs are not kept: Slack's handlers match action IDs only.
 */
export declare function channelMessageOfSlackBlocks(text: string, blocks: readonly unknown[]): RichMessage | undefined;
export {};
