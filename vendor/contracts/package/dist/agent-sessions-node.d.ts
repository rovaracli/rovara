import { z } from "zod";
import type { DeviceIdSchema, SessionMessageIdSchema, SessionEventIdSchema, SessionActionSchema, SessionStatusSchema, LocalToolSchema, SessionEventSchema, SessionAnchorSchema, SessionGoneAnchorSchema, SessionMessageSchema, AgentOriginViewSchema, SessionMakeAgentCopiedSchema, SessionMakeAgentBodySchema } from "./agent-sessions.js";
import { type SessionId, SESSION_LEVELS, SessionSubjectSchema, SessionWhereSchema, SessionLegSchema, SessionSummarySchema, SessionOwnerSchema, SessionAgentSchema, SessionStartedBySchema } from "./agent-sessions.js";
import { SessionBindingSchema, type SessionBinding } from "./browser-ids.js";
export declare const SESSION_MESSAGES_MAX = 1000;
export declare const STEER_RATE: {
    readonly perPersonPerHour: 20;
    readonly perSessionPerHour: 60;
};
export declare const LOCAL_REGISTER_SHARES_MAX = 10;
export declare const SESSION_FOLLOWERS_MAX = 200;
export declare const PRESENCE_TTL_SECONDS = 90;
export declare const LIVE_ENDED_KEEP_HOURS = 24;
/** The most Slack channel bindings of an org the project page reads to find a project's channels (a longer list is cut, and the cut is logged). */
export declare const SESSION_PROJECT_BINDINGS_MAX = 2000;
/** The most entries of a project's roster that a list of its agents reads (a longer roster is cut, and the cut is logged). */
export declare const PROJECT_ROSTER_LIST_MAX = 200;
export declare const LIVE_INDEX_SCAN_MAX = 1000;
export declare const HOME_FAILURE_DAYS = 7;
/** How long a session's own records stay (owner answer 8, 2026-10-22; a placeholder constant). */
export declare const SESSION_RETENTION_DAYS = 365;
export declare const CHANGES_FEED_DAYS = 7;
/**
 * How long the changes feed holds its cursor back (milliseconds). A feed item is stamped with the summary's `computedAt`, which is taken before the follower checks and the
 * write, and two writers (the broker and the outbox publisher) write it, so an item can land after a newer one was already read. `GET /v1/app/changes` therefore never
 * hands out a cursor newer than this far behind now: items inside the window come again on the next read.
 */
export declare const CHANGES_SETTLE_MS = 30000;
export declare const CHANGES_PAGE_MAX = 500;
export declare const SESSION_SWEEP_PAGE = 100;
export declare const SESSION_SWEEP_BUDGET_MS = 20000;
export declare const PROJECTOR_SESSIONS_PER_BATCH_MAX = 100;
export declare const PROJECTOR_CONCURRENCY = 8;
export declare const REALTIME_EVENTS_PER_PUBLISH = 5;
export declare const REALTIME_PUBLISH_DEADLINE_MS = 1000;
export declare const REALTIME_TOKEN_SECONDS = 900;
export declare const LOCAL_HEARTBEAT_SECONDS = 60;
export declare const LOCAL_OFFLINE_MINUTES = 10;
/** A Mac that has said nothing for this long has gone for good: its session ends `cancelled` (the session sweep finds it). */
export declare const LOCAL_ABANDONED_HOURS = 24;
/** The most turns in one update from a Mac: each is a `TURN#` item and a `local_turn` event, so 40 turns, the state, the device and the request stay under DynamoDB's 100 items in ONE transaction. */
export declare const LOCAL_UPDATE_TURNS_MAX = 40;
export declare const LOCAL_TURN_MAX_CHARS = 4000;
export declare const LOCAL_TURNS_MAX = 2000;
export declare const DEVICES_PER_MEMBER_MAX = 10;
export declare const HANDOFF_SUMMARY_MAX_BYTES = 8192;
/**
 * A person's or an agent's name as a session keeps it: control characters become spaces, every format character other than ZWNJ and ZWJ (bidi
 * controls, tag characters, soft hyphens, zero-width spaces) is dropped, and the rest is cleaned and cut to 80 characters between whole character
 * clusters. A ZWJ emoji, a Persian name with ZWNJ and a flag keep their meaning. `undefined` when nothing is left. The session schemas accept exactly
 * what this leaves alone, so a start that builds a record with this never fails on a name. An email address is never part of a name (release 0.4.16): a name
 * that is one is `undefined` (callers say "Someone" or "a member"), and one that holds one keeps the rest.
 */
export declare function cleanSessionName(name: string): string | undefined;
/** What started a run no person started (Plan 4's trigger dispatch passes it; Plan 5 records it on the session). */
export declare const SessionTriggerSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        event: "event";
        schedule: "schedule";
    }>;
    triggerId: z.ZodString;
}, z.core.$strict>;
export type SessionTrigger = z.infer<typeof SessionTriggerSchema>;
export type DeviceId = z.infer<typeof DeviceIdSchema>;
export type SessionMessageId = z.infer<typeof SessionMessageIdSchema>;
export type SessionEventId = z.infer<typeof SessionEventIdSchema>;
/**
 * The id of one event, the same every time the same occurrence is recorded: `"evt_" + sha256Hex(kind + "\n" + occurrence).slice(0, 24)`.
 * `occurrence` names what happened (a message id, an approval id, a source record and its time), so a retry writes the same key.
 */
export declare function sessionEventId(kind: string, occurrence: string): string;
/** The link to a session: `<origin>/app/sessions/<sessionId>`, the one task address (UX2 slice 2; `/s/<id>` redirects there). */
export declare function sessionLink(origin: string, sessionId: SessionId): string;
export declare const ENDED_SESSION_STATUSES: readonly ["succeeded", "failed", "cancelled"];
export type SessionAction = z.infer<typeof SessionActionSchema>;
export declare const SessionKindSchema: z.ZodEnum<{
    chain: "chain";
    local: "local";
    task: "task";
}>;
export declare const SessionModeSchema: z.ZodEnum<{
    delegate: "delegate";
}>;
export declare const SessionLevelSchema: z.ZodEnum<{
    view: "view";
    use: "use";
    edit: "edit";
}>;
export type SessionKind = z.infer<typeof SessionKindSchema>;
export type SessionStatus = z.infer<typeof SessionStatusSchema>;
export type SessionMode = z.infer<typeof SessionModeSchema>;
export type LocalTool = z.infer<typeof LocalToolSchema>;
export type SessionLevel = (typeof SESSION_LEVELS)[number];
export type SessionSubject = z.infer<typeof SessionSubjectSchema>;
export type SessionWhere = z.infer<typeof SessionWhereSchema>;
export type SessionLeg = z.infer<typeof SessionLegSchema>;
export type SessionSummary = z.infer<typeof SessionSummarySchema>;
export type SessionOwner = z.infer<typeof SessionOwnerSchema>;
export type SessionAgent = z.infer<typeof SessionAgentSchema>;
export type SessionStartedBy = z.infer<typeof SessionStartedBySchema>;
/** The session's header, at `agentSessionKey(orgId, sessionId, "META")`. The work itself stays in the task, run and chain records. */
export declare const AgentSessionRecordSchema: z.ZodObject<{
    orgId: z.ZodString;
    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
    kind: z.ZodEnum<{
        chain: "chain";
        local: "local";
        task: "task";
    }>;
    mode: z.ZodEnum<{
        delegate: "delegate";
    }>;
    subject: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"chain">;
        chainRunId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        deviceId: z.ZodString;
        tool: z.ZodEnum<{
            rovara: "rovara";
            "claude-code": "claude-code";
            codex: "codex";
            "gemini-cli": "gemini-cli";
            "cursor-cli": "cursor-cli";
        }>;
    }, z.core.$strict>], "kind">;
    legs: z.ZodArray<z.ZodObject<{
        seq: z.ZodNumber;
        subject: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"task">;
            taskId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"chain">;
            chainRunId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"local">;
            deviceId: z.ZodString;
            tool: z.ZodEnum<{
                rovara: "rovara";
                "claude-code": "claude-code";
                codex: "codex";
                "gemini-cli": "gemini-cli";
                "cursor-cli": "cursor-cli";
            }>;
        }, z.core.$strict>], "kind">;
        where: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"cloud">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"mac">;
            deviceId: z.ZodString;
            label: z.ZodString;
        }, z.core.$strict>], "kind">;
        startedAt: z.ZodString;
        endedAt: z.ZodOptional<z.ZodString>;
        endedBy: z.ZodOptional<z.ZodEnum<{
            end: "end";
            handoff: "handoff";
        }>>;
    }, z.core.$strict>>;
    where: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"cloud">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"mac">;
        deviceId: z.ZodString;
        label: z.ZodString;
    }, z.core.$strict>], "kind">;
    project: z.ZodOptional<z.ZodString>;
    agent: z.ZodOptional<z.ZodObject<{
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
        name: z.ZodString;
        version: z.ZodUnion<readonly [z.ZodNumber, z.ZodLiteral<"draft">]>;
    }, z.core.$strict>>;
    title: z.ZodString;
    owner: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    startedBy: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"event">;
        triggerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        triggerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"local">;
    }, z.core.$strict>], "kind">;
    origin: z.ZodUnion<readonly [z.ZodEnum<{
        slack: "slack";
        jira: "jira";
        linear: "linear";
        mcp: "mcp";
        event: "event";
        schedule: "schedule";
        chain: "chain";
        cli: "cli";
        github_issue: "github_issue";
        tracker: "tracker";
        offer: "offer";
        app: "app";
        nightly: "nightly";
        test_run: "test_run";
        automatic: "automatic";
    }>, z.ZodLiteral<"local">]>;
    payer: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project">;
        project: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
        agentId: z.ZodUnion<readonly [z.ZodEnum<{
            "rovara-code": "rovara-code";
            "ticket-triage": "ticket-triage";
            "root-cause-analyst": "root-cause-analyst";
            "code-reviewer": "code-reviewer";
            "deploy-reviewer": "deploy-reviewer";
            "service-reviewer": "service-reviewer";
        }>, z.ZodString]>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"chain">;
        chainId: z.ZodString;
    }, z.core.$strict>], "kind">>;
    retryOf: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodString]>>;
    followerCount: z.ZodNumber;
    summary: z.ZodObject<{
        status: z.ZodEnum<{
            failed: "failed";
            stopped: "stopped";
            waiting: "waiting";
            starting: "starting";
            paused: "paused";
            cancelled: "cancelled";
            running: "running";
            needs_person: "needs_person";
            succeeded: "succeeded";
        }>;
        step: z.ZodOptional<z.ZodString>;
        peek: z.ZodOptional<z.ZodString>;
        lastRunFailed: z.ZodOptional<z.ZodLiteral<true>>;
        workflowBlocked: z.ZodOptional<z.ZodLiteral<true>>;
        answered: z.ZodOptional<z.ZodLiteral<true>>;
        costUsd: z.ZodNumber;
        runLimitUsd: z.ZodOptional<z.ZodNumber>;
        stopAtUsd: z.ZodOptional<z.ZodNumber>;
        needsPeople: z.ZodArray<z.ZodString>;
        pendingApprovals: z.ZodNumber;
        offline: z.ZodOptional<z.ZodLiteral<true>>;
        display: z.ZodOptional<z.ZodObject<{
            state: z.ZodEnum<{
                failed: "failed";
                queued: "queued";
                checking: "checking";
                merged: "merged";
                planning: "planning";
                closed: "closed";
                needs_you: "needs_you";
                building: "building";
                understanding: "understanding";
                reviewing_design: "reviewing_design";
                paused_budget: "paused_budget";
                ready_to_merge: "ready_to_merge";
                finished_run: "finished_run";
            }>;
            reason: z.ZodOptional<z.ZodString>;
            next: z.ZodOptional<z.ZodString>;
            nextOthers: z.ZodOptional<z.ZodString>;
            retryable: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>>;
        digest: z.ZodString;
        computedAt: z.ZodString;
    }, z.core.$strict>;
    summaryRevision: z.ZodNumber;
    revision: z.ZodNumber;
    lastTakeOverApprovalId: z.ZodOptional<z.ZodString>;
    moving: z.ZodOptional<z.ZodObject<{
        requestId: z.ZodString;
        until: z.ZodString;
    }, z.core.$strict>>;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AgentSessionRecord = z.infer<typeof AgentSessionRecordSchema>;
export type SessionEvent = z.infer<typeof SessionEventSchema>;
export type SessionAnchor = z.infer<typeof SessionAnchorSchema>;
export type SessionGoneAnchor = z.infer<typeof SessionGoneAnchorSchema>;
export type SessionMessage = z.infer<typeof SessionMessageSchema>;
export { SessionBindingSchema, type SessionBinding };
/**
 * Where an agent came from, as its draft stores it and each version published from the draft copies it: the session it was made from (and that session's task), who made it and when. The create-from-session
 * route sets it once; no other route can, and nothing edits it afterwards. Drafts and versions made before this have none.
 */
export declare const AgentOriginSchema: z.ZodObject<{
    kind: z.ZodLiteral<"session">;
    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
    taskId: z.ZodOptional<z.ZodString>;
    createdBy: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>;
export type AgentOrigin = z.infer<typeof AgentOriginSchema>;
export type AgentOriginView = z.infer<typeof AgentOriginViewSchema>;
export type SessionMakeAgentCopied = z.infer<typeof SessionMakeAgentCopiedSchema>;
export type SessionMakeAgentBody = z.infer<typeof SessionMakeAgentBodySchema>;
export declare const SESSION_ENDED_MESSAGE = "This session has ended.";
export declare const SESSION_REVISION_CONFLICT_MESSAGE = "This session changed since you loaded it. Reload it and try again.";
/** SESSION_LEVEL_REQUIRED, for a person whose share is too low. `action` is a verb phrase such as "stop it". */
export declare function sessionLevelRequiredMessage(level: SessionLevel, action: string, owner: string): string;
/** SESSION_LEVEL_REQUIRED, for a viewer of the session's project. */
export declare function sessionViewerOnlyMessage(project: string): string;
/** SESSION_ON_MAC. */
export declare function sessionOnMacMessage(owner: string): string;
/** LOCAL_AGENT_NOT_ALLOWED, for a tool the company hasn't allowed. */
export declare function localToolNotAllowedMessage(tool: string): string;
/** LOCAL_AGENT_NOT_ALLOWED, for a project that doesn't allow local agents. */
export declare function localAgentsNotAllowedOnProjectMessage(project: string): string;
export { AGENT_SESSION_CONTRACT_VERSION, SESSION_TITLE_MAX, SESSION_PEEK_MAX_CHARS, SESSION_EVENT_TEXT_MAX, SESSION_EVENTS_PAGE_MAX, SESSION_MESSAGE_MAX_CHARS, SESSION_MESSAGES_PAGE_MAX, SESSION_LEGS_MAX, SESSION_NEEDS_PEOPLE_MAX, SESSION_SHARES_MAX, PRESENCE_HEARTBEAT_SECONDS, LIVE_PAGE_MAX, LIVE_VIEWING_MAX, LIVE_FILTERS, HOME_CARDS_MAX, HOME_CARD_BUTTONS_MAX, DEVICE_LABEL_MAX, NAME_MAX_CHARS, DIGEST_MAX, NEEDS_PERSON_MAX_CHARS, DELIVERY_REASON_MAX_CHARS, lineText, blockText, InstantSchema, DeveloperIdSchema, NAME_UNSAFE, PersonNameSchema, CountSchema, SESSION_ID_PATTERN, SessionIdSchema, DeviceIdSchema, SessionMessageIdSchema, SessionEventIdSchema, type SessionId, SESSION_KINDS, SESSION_STATUSES, STATUS_WORDS, SESSION_MODES, LOCAL_TOOLS, SESSION_LEVELS, SESSION_STATUS_WORDS, LEVEL_WORDS, SESSION_ACTIONS, SessionActionSchema, SessionStatusSchema, LocalToolSchema, SessionSubjectSchema, SessionWhereSchema, SessionLegSchema, SessionSummarySchema, SessionOwnerSchema, SessionAgentSchema, SessionStartedBySchema, SESSION_EVENT_TYPES, SESSION_EVENT_SOURCES, SessionEventSchema, SESSION_ANCHOR_TARGETS, SESSION_ANCHOR_STATES, SESSION_ANCHOR_EXCERPT_MAX, SESSION_ANCHORS_MAX, SessionAnchorRefSchema, type SessionAnchorRef, SessionAnchorSchema, SessionGoneAnchorSchema, SessionAnchorInputSchema, type SessionAnchorInput, SessionMessageSchema, AgentOriginViewSchema, MAKE_AGENT_NOT_COPIED_REASON, SessionMakeAgentCopiedSchema, SessionMakeAgentBodySchema } from "./agent-sessions.js";
