import type { CheckReport } from "./checks.js";
export declare const AGENT_ACCOUNT_LABEL = "*Agent's account:*";
/** Ruling Z: the line a turn adds when the pull request it opened is a draft, whatever the turn's own reports said. */
export declare const DRAFT_PULL_REQUEST_LINE = "Opened as a draft: AgentX's checks found failures.";
/**
 * The reply's leading verdict, ending with the label for the agent's own account, or "" when the turn has
 * no report so the reply stays exactly as it was (Review Focus 5). Only the turn's last report is used,
 * so an earlier task's stale verdict never leads. A turn whose pull request opened as a draft (Ruling Z) says so, even
 * when it ran no task: the pull request itself shows its checks.
 */
export declare function checksReplyPrefix(reports: readonly CheckReport[], options?: {
    draftPullRequest?: boolean;
}): string;
