import { z } from "zod";
import { SessionIdSchema, SESSION_ID_PATTERN, type SessionId } from "./browser-ids.js";
/**
 * The version of the shapes clients read (`SessionViewSchema`, `SessionTileSchema`, `SessionEventSchema`). Removing or renaming a key
 * there bumps it and needs Plans 5, 7 and 8; adding an optional key or a new enum value stays under the same version.
 */
export declare const AGENT_SESSION_CONTRACT_VERSION = 1;
export declare const SESSION_TITLE_MAX = 200;
export declare const SESSION_PEEK_MAX_CHARS = 280;
export declare const SESSION_EVENT_TEXT_MAX = 500;
export declare const SESSION_EVENTS_PAGE_MAX = 200;
/** The same limit as a task page comment (`COMMENT_TEXT_MAX_CHARS`). */
export declare const SESSION_MESSAGE_MAX_CHARS = 2000;
/** New messages in one page of `GET …/messages`; a page with a cursor also repeats up to this many just before it (see `SessionMessagePageSchema`). */
export declare const SESSION_MESSAGES_PAGE_MAX = 100;
export declare const SESSION_LEGS_MAX = 20;
export declare const SESSION_NEEDS_PEOPLE_MAX = 50;
export declare const SESSION_SHARES_MAX = 50;
export declare const PRESENCE_HEARTBEAT_SECONDS = 30;
export declare const LIVE_PAGE_MAX = 100;
/** The people a Live tile names as looking at a session; `viewingNowCount` counts them all. */
export declare const LIVE_VIEWING_MAX = 5;
/** The filters of `GET /v1/app/live`. */
export declare const LIVE_FILTERS: readonly ["all", "mine", "team", "needs_me", "failed"];
export declare const HOME_CARDS_MAX = 10;
export declare const HOME_CARD_BUTTONS_MAX = 3;
export declare const DEVICE_LABEL_MAX = 60;
export declare const NAME_MAX_CHARS = 80;
export declare const DIGEST_MAX = 128;
export declare const NEEDS_PERSON_MAX_CHARS = 200;
export declare const DELIVERY_REASON_MAX_CHARS = 200;
export declare function lineText(max: number): z.ZodString;
export declare function blockText(max: number, min?: number): z.ZodString;
export declare const InstantSchema: z.ZodString;
export declare const DeveloperIdSchema: z.ZodString;
export declare const NAME_UNSAFE: RegExp;
export declare const PersonNameSchema: z.ZodString;
export declare const CountSchema: z.ZodNumber;
export { SessionIdSchema, SESSION_ID_PATTERN };
export declare const DeviceIdSchema: z.ZodString;
export declare const SessionMessageIdSchema: z.ZodString;
export declare const SessionEventIdSchema: z.ZodString;
export type { SessionId };
export declare const SESSION_KINDS: readonly ["task", "chain", "local"];
export declare const SESSION_STATUSES: readonly ["starting", "running", "needs_person", "paused", "waiting", "stopped", "succeeded", "failed", "cancelled"];
/** What each status that isn't plain says to a person (a stopped or between-turn session stays open: owner answer 3). */
export declare const STATUS_WORDS: {
    readonly waiting: "Waiting for you";
    readonly stopped: "Stopped";
    readonly paused: "Paused for budget";
    readonly needs_person: "Needs a person";
};
/** Ask and Pair are later plans (owner answer 10); every session Plan 5 creates is `delegate`. */
export declare const SESSION_MODES: readonly ["delegate"];
export declare const LOCAL_TOOLS: readonly ["rovara", "claude-code", "codex", "gemini-cli", "cursor-cli"];
/** What a person may do on a session; compared with `atLeast` from agent.ts (view < use < edit). */
export declare const SESSION_LEVELS: readonly ["view", "use", "edit"];
/** What a status says in one or two words on a tile, with no colour or icon to carry it: the fixed words of `STATUS_WORDS` where there are some, else the status plainly. */
export declare const SESSION_STATUS_WORDS: Record<(typeof SESSION_STATUSES)[number], string>;
export declare const LEVEL_WORDS: {
    readonly view: "can view";
    readonly use: "can use";
    readonly edit: "can edit";
};
/** What a person may do on a session (`sessionActionsFor` in the broker decides who gets which; `make_agent` is added when the person may create agents in the session's project, checked live as the route checks it; `close` is the task owner's, on a task session that is still open). */
export declare const SESSION_ACTIONS: readonly ["watch", "comment", "steer", "stop", "retry", "take_over", "share", "handoff", "make_agent", "close"];
export declare const SessionActionSchema: z.ZodEnum<{
    stop: "stop";
    handoff: "handoff";
    close: "close";
    retry: "retry";
    comment: "comment";
    share: "share";
    watch: "watch";
    steer: "steer";
    take_over: "take_over";
    make_agent: "make_agent";
}>;
export declare const SessionStatusSchema: z.ZodEnum<{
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
export declare const LocalToolSchema: z.ZodEnum<{
    rovara: "rovara";
    "claude-code": "claude-code";
    codex: "codex";
    "gemini-cli": "gemini-cli";
    "cursor-cli": "cursor-cli";
}>;
/** What the session is about: a Rovara Code or agent task, a chain run, or a local agent on a Mac. */
export declare const SessionSubjectSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
/** Where it runs now. */
export declare const SessionWhereSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"cloud">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"mac">;
    deviceId: z.ZodString;
    label: z.ZodString;
}, z.core.$strict>], "kind">;
/** One stretch of a session on one place; a move between a Mac and the cloud starts a new leg (owner answer 11). */
export declare const SessionLegSchema: z.ZodObject<{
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
}, z.core.$strict>;
/** What Live, Home and the header show; recomputed from the source records, redacted, and never moved backwards (Task 7a). */
export declare const SessionSummarySchema: z.ZodObject<{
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
export declare const SessionOwnerSchema: z.ZodObject<{
    developerId: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>;
export declare const SessionAgentSchema: z.ZodObject<{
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
}, z.core.$strict>;
export declare const SessionStartedBySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
export declare const SESSION_EVENT_TYPES: readonly ["started", "status", "step", "comment", "steer", "steer_delivered", "steer_not_delivered", "take_over", "stopped", "retried", "shared", "handoff", "local_turn", "ended"];
export declare const SESSION_EVENT_SOURCES: readonly ["app", "slack", "linear", "mac", "page"];
/**
 * One line of a session's timeline, at `EVENT#<at>#<eventId>`. Events are ordered by `at`, then `eventId`; a page's cursor is the last item's
 * sort key. Once early events expire, the first readable event may come after `started` (owner answer 8).
 */
export declare const SessionEventSchema: z.ZodObject<{
    eventId: z.ZodString;
    at: z.ZodString;
    type: z.ZodEnum<{
        step: "step";
        status: "status";
        stopped: "stopped";
        shared: "shared";
        started: "started";
        handoff: "handoff";
        comment: "comment";
        steer: "steer";
        take_over: "take_over";
        steer_delivered: "steer_delivered";
        steer_not_delivered: "steer_not_delivered";
        retried: "retried";
        local_turn: "local_turn";
        ended: "ended";
    }>;
    actor: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"member">;
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"system">;
    }, z.core.$strict>], "kind">>;
    source: z.ZodOptional<z.ZodEnum<{
        slack: "slack";
        linear: "linear";
        app: "app";
        page: "page";
        mac: "mac";
    }>>;
    messageId: z.ZodOptional<z.ZodString>;
    text: z.ZodString;
}, z.core.$strict>;
/** The parts of a session a comment can be pinned to, each with a stable id in the session view: a paragraph of the plan (`p1`, `p2`, ...), a step of an agent run, a file in the changes. */
export declare const SESSION_ANCHOR_TARGETS: readonly ["plan_block", "step", "change_file"];
/** What a pinned comment says about its part now: `current` (the part is as the person saw it), `outdated` (it changed) or `gone` (it is not in the reader's view). */
export declare const SESSION_ANCHOR_STATES: readonly ["current", "outdated", "gone"];
export declare const SESSION_ANCHOR_EXCERPT_MAX = 200;
/** The most parts a session view lists for pinning: 200 plan paragraphs, 100 steps and 300 changed files. */
export declare const SESSION_ANCHORS_MAX = 600;
export declare const ANCHOR_ID_MAX_CHARS = 300;
export declare const ANCHOR_REVISION_MAX_CHARS = 64;
/** A part of the session and the revision of it now, as the session view lists it (`plan_block`: `v<plan version>`; `step`: the step's status; `change_file`: `+<added>-<removed>`). */
export declare const SessionAnchorRefSchema: z.ZodObject<{
    target: z.ZodEnum<{
        step: "step";
        plan_block: "plan_block";
        change_file: "change_file";
    }>;
    targetId: z.ZodString;
    revision: z.ZodString;
}, z.core.$strict>;
export type SessionAnchorRef = z.infer<typeof SessionAnchorRefSchema>;
/** A pinned comment's anchor as it is stored and read: the part, the revision the person was looking at, and the excerpt they quoted (display only; redacted when stored). */
export declare const SessionAnchorSchema: z.ZodObject<{
    target: z.ZodEnum<{
        step: "step";
        plan_block: "plan_block";
        change_file: "change_file";
    }>;
    targetId: z.ZodString;
    revision: z.ZodString;
    excerpt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** A pinned comment's anchor for a reader who can't see the part now (`anchorState: "gone"`): only the kind of part. No id (a changed file's id is its path), no revision and no excerpt. */
export declare const SessionGoneAnchorSchema: z.ZodObject<{
    target: z.ZodEnum<{
        step: "step";
        plan_block: "plan_block";
        change_file: "change_file";
    }>;
}, z.core.$strict>;
/** The anchor a client sends: the same, with an excerpt of any characters (at most 200), which the server cleans, redacts and flattens to one line before it stores it. */
export declare const SessionAnchorInputSchema: z.ZodObject<{
    target: z.ZodEnum<{
        step: "step";
        plan_block: "plan_block";
        change_file: "change_file";
    }>;
    targetId: z.ZodString;
    revision: z.ZodString;
    excerpt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SessionAnchorInput = z.infer<typeof SessionAnchorInputSchema>;
/** A comment (for people only) or a message to the agent (needs "can use"), at `MESSAGE#<messageId>`. */
export declare const SessionMessageSchema: z.ZodObject<{
    messageId: z.ZodString;
    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
    kind: z.ZodEnum<{
        comment: "comment";
        steer: "steer";
    }>;
    source: z.ZodEnum<{
        slack: "slack";
        linear: "linear";
        app: "app";
        page: "page";
    }>;
    author: z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>;
    text: z.ZodString;
    createdAt: z.ZodString;
    editedAt: z.ZodOptional<z.ZodString>;
    deletedAt: z.ZodOptional<z.ZodString>;
    rev: z.ZodNumber;
    delivery: z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            queued: "queued";
            delivered: "delivered";
            not_delivered: "not_delivered";
        }>;
        at: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    deliveryObservation: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        state: z.ZodEnum<{
            checking: "checking";
            not_used: "not_used";
            outside_plan: "outside_plan";
        }>;
    }, z.core.$strict>>>;
    anchor: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        target: z.ZodEnum<{
            step: "step";
            plan_block: "plan_block";
            change_file: "change_file";
        }>;
        targetId: z.ZodString;
        revision: z.ZodString;
        excerpt: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        target: z.ZodEnum<{
            step: "step";
            plan_block: "plan_block";
            change_file: "change_file";
        }>;
    }, z.core.$strict>]>>;
    anchorState: z.ZodOptional<z.ZodEnum<{
        current: "current";
        outdated: "outdated";
        gone: "gone";
    }>>;
    threadId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * An origin as a person reads it on a draft or a version, worked out live for them: with the session (its title and link) when they may read that session now; otherwise only `{ kind: "session", visible: false }`,
 * with no id, no title, no person and no time, and the same once the session is deleted or past its retention.
 */
export declare const AgentOriginViewSchema: z.ZodUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"session">;
    visible: z.ZodLiteral<true>;
    sessionId: z.ZodUnion<readonly [z.ZodString, z.ZodString]>;
    taskId: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    link: z.ZodString;
    createdBy: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"session">;
    visible: z.ZodLiteral<false>;
}, z.core.$strict>]>;
/** The fixed reason `POST /v1/app/sessions/{id}/agent` gives with `copied: false`: the caller can't use the session's agent now (not shared with them, not published, archived or turned off), so the draft is built from nothing. Never the agent's id or name. */
export declare const MAKE_AGENT_NOT_COPIED_REASON: "AGENT_NOT_USABLE";
/** What the 201 says about the session's agent: `copied: true`, or `copied: false` with the reason. */
export declare const SessionMakeAgentCopiedSchema: z.ZodUnion<readonly [z.ZodObject<{
    copied: z.ZodLiteral<true>;
}, z.core.$strict>, z.ZodObject<{
    copied: z.ZodLiteral<false>;
    reason: z.ZodLiteral<"AGENT_NOT_USABLE">;
}, z.core.$strict>]>;
/** `POST /v1/app/sessions/{id}/agent`: the name is the session's title when left out. The project, the agent kind and the goal come from the session; nothing else is taken from the body. */
export declare const SessionMakeAgentBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
