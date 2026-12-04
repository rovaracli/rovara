import { type ChannelCommand, type ChannelCommandKind, type ChannelCommandResult } from "./channel-adapter.js";
import { AgentXError } from "./errors.js";
/**
 * Phase 7c: a command that ran nowhere or may have run. `refused`: the adapter answered with its own error code, or a
 * 4xx, so nothing was done. `unanswered`: no readable answer came (a timeout, a lost connection, a 5xx), so it may have.
 */
export declare class ChannelCommandFailed extends AgentXError {
    readonly outcome: "refused" | "unanswered";
    readonly adapterCode?: string | undefined;
    constructor(outcome: "refused" | "unanswered", message: string, adapterCode?: string | undefined);
}
/** What a command carries besides its envelope (version, ID, channel, time), which the client adds. */
export type ChannelCommandInput<K extends ChannelCommandKind> = Omit<Extract<ChannelCommand, {
    kind: K;
}>, "version" | "id" | "channel" | "createdAt" | "kind">;
/**
 * Sends one command to `url` and answers its checked result. Throws FORBIDDEN when the answer is not signed for this
 * command, and ChannelCommandFailed when the adapter refused it or gave no readable answer.
 */
export declare function sendSignedChannelCommand<K extends ChannelCommandKind>(options: {
    url: URL;
    secret: string;
    channel: string;
    fetch: typeof fetch;
    now: () => number;
    signal?: AbortSignal;
}, kind: K, input: ChannelCommandInput<K>): Promise<ChannelCommandResult<K>>;
