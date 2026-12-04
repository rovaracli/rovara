// Spec 062 Phase 5b: the orchestrator service routes' messages under neutral names. They serve every conversation,
// a Slack thread's or an adapter's; the schemas are the same objects as their Slack-named originals, so the wire
// format does not change.
import { SlackCommentAnsweredRequestSchema, SlackThreadNoteAnsweredRequestSchema, SlackThreadNoteAnsweredResultSchema, SlackThreadPrepareResultSchema, SlackThreadWorkspaceResultSchema, SlackWorkspaceCloseCompleteResultSchema, SlackWorkspaceCloseStartResultSchema, SlackWorkspaceLimitSchema, } from "./slack.js";
export const WorkspaceLimitSchema = SlackWorkspaceLimitSchema;
export const ThreadWorkspaceResultSchema = SlackThreadWorkspaceResultSchema;
export const ThreadPrepareResultSchema = SlackThreadPrepareResultSchema;
export const WorkspaceCloseStartResultSchema = SlackWorkspaceCloseStartResultSchema;
export const WorkspaceCloseCompleteResultSchema = SlackWorkspaceCloseCompleteResultSchema;
export const CommentAnsweredRequestSchema = SlackCommentAnsweredRequestSchema;
export const ThreadNoteAnsweredRequestSchema = SlackThreadNoteAnsweredRequestSchema;
export const ThreadNoteAnsweredResultSchema = SlackThreadNoteAnsweredResultSchema;
