export type SmallTalkKind = "greeting" | "thanks" | "help" | "ack";
/** Where the message was said: a new request in the channel, or a reply inside a task's own thread. */
export type SmallTalkPlace = "channel" | "task";
/** Only messages this short are read as small talk; anything longer goes to the classifier. */
export declare const SMALL_TALK_MAX_CHARS = 80;
/**
 * What small talk `text` is, or undefined when it is anything else. The whole message must be made of small-talk
 * phrases ("hi", "hello team", "thanks!", "hey, what can you do?"); a single other word ("hi, fix the README") makes it
 * a request, which the classifier sorts. Asking what the assistant can do wins over a greeting, and a greeting over thanks.
 * With `acknowledgements` (a reply inside a task's thread), a bare "ok", "great" or "got it" is small talk too (`ack`).
 */
export declare function smallTalkOf(text: string, options?: {
    acknowledgements?: boolean;
}): SmallTalkKind | undefined;
/** The fixed reply to small talk. It never quotes the message. In a task's thread it also says the reply was not added to the task. */
export declare function smallTalkReply(kind: SmallTalkKind, place?: SmallTalkPlace): string;
