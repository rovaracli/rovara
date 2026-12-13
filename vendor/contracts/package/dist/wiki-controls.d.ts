import { z } from "zod";
/** "Give the wiki to agents": a person's choice, on or off. With no choice made it is ON once the project has a good build (owner decision 2026-12-13). */
export declare const WikiAgentSwitchBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    on: z.ZodBoolean;
}, z.core.$strict>;
export type WikiAgentSwitchBody = z.infer<typeof WikiAgentSwitchBodySchema>;
/** "Refresh now": a new build run over the pages whose cited files changed, the pages people marked wrong, and planned pages that have no page yet. */
export declare const WikiRefreshBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type WikiRefreshBody = z.infer<typeof WikiRefreshBodySchema>;
/** "Delete wiki": removes the pages, notes, flags, build records, saved answers, the agents switch and the build's own rows. */
export declare const WikiDeleteBodySchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
export type WikiDeleteBody = z.infer<typeof WikiDeleteBodySchema>;
/** Whether the company has an AI key connected, as far as this install can tell. `unknown`: the gateway says at the first call (a run then ends "needs an AI key"). */
export declare const WIKI_AI_KEY_STATES: readonly ["connected", "missing", "unknown"];
export type WikiAiKeyState = (typeof WIKI_AI_KEY_STATES)[number];
/** The words of the controls that are not the build run's own (`WIKI_BUILD_WORDS`). */
export declare const WIKI_CONTROLS_WORDS: {
    readonly notAllowed: "Only company owners and admins, or this project's admins, can build the wiki.";
    readonly projectNotFound: "project not found";
    readonly unreadable: "The project's wiki could not be read just now. Try again.";
    readonly unavailable: "Building the wiki isn't available for this company yet.";
    readonly auditUnavailable: "The record of this change could not be written, so nothing was done. Try again.";
    readonly nothingToRefresh: "No page is marked wrong, changed or missing, so there is nothing to refresh.";
    readonly buildFirst: "Build the wiki first, then refresh it.";
    readonly deleteWhileRunning: "Stop the wiki build, then delete the wiki.";
    readonly deleted: "The wiki was deleted.";
};
/** What the controls show beside the build's own state. `refreshPages`: pages Refresh now would rewrite for sure (changed files or marked wrong); planned pages with no page yet are found when it starts. */
export declare const WikiControlsExtraSchema: z.ZodObject<{
    canManage: z.ZodBoolean;
    aiKey: z.ZodEnum<{
        unknown: "unknown";
        connected: "connected";
        missing: "missing";
    }>;
    connectKey: z.ZodOptional<z.ZodString>;
    agents: z.ZodObject<{
        on: z.ZodBoolean;
    }, z.core.$strict>;
    auto: z.ZodObject<{
        on: z.ZodBoolean;
        label: z.ZodLiteral<"Build and keep this project's wiki up to date automatically">;
        who: z.ZodLiteral<"Company owners and admins, and this project's admins, can change this.">;
    }, z.core.$strict>;
    wiki: z.ZodObject<{
        pages: z.ZodNumber;
        refreshPages: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiControlsExtra = z.infer<typeof WikiControlsExtraSchema>;
/** The route family, under a project. GET reads the state; every other act is a POST with a strict body. Hosted and laptop serve the same paths and answers. */
export declare const WIKI_BUILD_ROUTES: {
    readonly state: {
        readonly method: "GET";
        readonly path: "/v1/app/projects/{project}/wiki-build";
    };
    readonly start: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build";
    };
    readonly continue: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/continue";
    };
    readonly stop: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/stop";
    };
    readonly refresh: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/refresh";
    };
    readonly agents: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/agents";
    };
    readonly auto: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/auto";
    };
    readonly delete: {
        readonly method: "POST";
        readonly path: "/v1/app/projects/{project}/wiki-build/delete";
    };
};
/**
 * The state every route answers with (start, continue, stop, refresh and the agents switch answer it too: 202 when a run was started or stopped, 200 otherwise and for a repeat of a request id).
 * `limits.budgetCents` is the build's own hard cap and `summary.spentCents` what it spent, in cents; both are placeholders until the first measured build, so the page shows PAGES (`summary`) and
 * only names the cap once priced. `payer` is always the project's monthly limit. Every sentence (`message`, `connectKey`) is fixed.
 */
export declare const WikiControlsViewSchema: z.ZodIntersection<z.ZodObject<{
    status: z.ZodEnum<{
        none: "none";
        stopped: "stopped";
        built: "built";
        running: "running";
    }>;
    limits: z.ZodObject<{
        pages: z.ZodNumber;
        budgetCents: z.ZodNumber;
        wallClockMin: z.ZodNumber;
        pageReserveCents: z.ZodNumber;
    }, z.core.$strict>;
    taskId: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodOptional<z.ZodString>;
    stop: z.ZodOptional<z.ZodEnum<{
        infrastructure: "infrastructure";
        upkeep_paused: "upkeep_paused";
        needs_ai_key: "needs_ai_key";
        time_used: "time_used";
        budget_used: "budget_used";
        stopped_by_person: "stopped_by_person";
        built: "built";
        repo_unreadable: "repo_unreadable";
        pages_used: "pages_used";
        access_lost: "access_lost";
        code_moved: "code_moved";
        page_too_large: "page_too_large";
    }>>;
    message: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodObject<{
        pagesPlanned: z.ZodNumber;
        pagesWritten: z.ZodNumber;
        pagesKeptFromEarlier: z.ZodNumber;
        claimsKept: z.ZodNumber;
        claimsDropped: z.ZodNumber;
        spentCents: z.ZodNumber;
    }, z.core.$strict>>;
    canContinue: z.ZodOptional<z.ZodBoolean>;
    needsLimit: z.ZodOptional<z.ZodBoolean>;
    nextStep: z.ZodOptional<z.ZodString>;
    notWritten: z.ZodOptional<z.ZodNumber>;
    payer: z.ZodLiteral<"project">;
    stoppedBy: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    canManage: z.ZodBoolean;
    aiKey: z.ZodEnum<{
        unknown: "unknown";
        connected: "connected";
        missing: "missing";
    }>;
    connectKey: z.ZodOptional<z.ZodString>;
    agents: z.ZodObject<{
        on: z.ZodBoolean;
    }, z.core.$strict>;
    auto: z.ZodObject<{
        on: z.ZodBoolean;
        label: z.ZodLiteral<"Build and keep this project's wiki up to date automatically">;
        who: z.ZodLiteral<"Company owners and admins, and this project's admins, can change this.">;
    }, z.core.$strict>;
    wiki: z.ZodObject<{
        pages: z.ZodNumber;
        refreshPages: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>>;
export type WikiControlsViewAnswer = z.infer<typeof WikiControlsViewSchema>;
/** The answer of Delete wiki. */
export declare const WikiDeleteAnswerSchema: z.ZodObject<{
    deleted: z.ZodLiteral<true>;
    message: z.ZodString;
    view: z.ZodIntersection<z.ZodObject<{
        status: z.ZodEnum<{
            none: "none";
            stopped: "stopped";
            built: "built";
            running: "running";
        }>;
        limits: z.ZodObject<{
            pages: z.ZodNumber;
            budgetCents: z.ZodNumber;
            wallClockMin: z.ZodNumber;
            pageReserveCents: z.ZodNumber;
        }, z.core.$strict>;
        taskId: z.ZodOptional<z.ZodString>;
        startedAt: z.ZodOptional<z.ZodString>;
        stop: z.ZodOptional<z.ZodEnum<{
            infrastructure: "infrastructure";
            upkeep_paused: "upkeep_paused";
            needs_ai_key: "needs_ai_key";
            time_used: "time_used";
            budget_used: "budget_used";
            stopped_by_person: "stopped_by_person";
            built: "built";
            repo_unreadable: "repo_unreadable";
            pages_used: "pages_used";
            access_lost: "access_lost";
            code_moved: "code_moved";
            page_too_large: "page_too_large";
        }>>;
        message: z.ZodOptional<z.ZodString>;
        summary: z.ZodOptional<z.ZodObject<{
            pagesPlanned: z.ZodNumber;
            pagesWritten: z.ZodNumber;
            pagesKeptFromEarlier: z.ZodNumber;
            claimsKept: z.ZodNumber;
            claimsDropped: z.ZodNumber;
            spentCents: z.ZodNumber;
        }, z.core.$strict>>;
        canContinue: z.ZodOptional<z.ZodBoolean>;
        needsLimit: z.ZodOptional<z.ZodBoolean>;
        nextStep: z.ZodOptional<z.ZodString>;
        notWritten: z.ZodOptional<z.ZodNumber>;
        payer: z.ZodLiteral<"project">;
        stoppedBy: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            at: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        canManage: z.ZodBoolean;
        aiKey: z.ZodEnum<{
            unknown: "unknown";
            connected: "connected";
            missing: "missing";
        }>;
        connectKey: z.ZodOptional<z.ZodString>;
        agents: z.ZodObject<{
            on: z.ZodBoolean;
        }, z.core.$strict>;
        auto: z.ZodObject<{
            on: z.ZodBoolean;
            label: z.ZodLiteral<"Build and keep this project's wiki up to date automatically">;
            who: z.ZodLiteral<"Company owners and admins, and this project's admins, can change this.">;
        }, z.core.$strict>;
        wiki: z.ZodObject<{
            pages: z.ZodNumber;
            refreshPages: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiDeleteAnswer = z.infer<typeof WikiDeleteAnswerSchema>;
