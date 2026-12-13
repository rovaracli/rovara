import { z } from "zod";
/** The task purpose of a wiki build run. */
export declare const WIKI_BUILD_PURPOSE: "wiki_build";
/** The operation mode of a build run's own step. */
export declare const WIKI_BUILD_WORKFLOW_MODE: "WIKI_BUILD";
/** A worker that lists this runs a wiki build (`workflowMode: "WIKI_BUILD"`); the broker sends one only to such a worker. */
export declare const WIKI_BUILD_FEATURE: "task.wikiBuild.v1";
/** The tools a build run's model session has: read-only file tools. No shell, no write, no network tool (the worker enforces it; a test names this list). */
export declare const WIKI_BUILD_TOOLS: readonly ["read", "grep", "find", "ls"];
/** Who pays: the project (its monthly limit), never the person who pressed Build. */
export declare const WIKI_BUILD_PAYER_KIND: "project";
export declare const WIKI_BUILD_LIMIT_NAMES: readonly ["pages", "budgetCents", "wallClockMin", "pageReserveCents"];
export type WikiBuildLimitName = (typeof WIKI_BUILD_LIMIT_NAMES)[number];
/**
 * `pages`: pages one run may write (W0's per-project page cap). `budgetCents`: the build's own hard cap (placeholder $25 until the first measured build). `wallClockMin`: the run's clock.
 * `pageReserveCents`: what one page is assumed to cost at most before it starts; a page starts only when spend + reserve fits under the cap, and the worker stops the page's session before a turn that could cross it.
 * It is $3, not $1: the overview of a project with several repositories reads a lot of code (about 40 turns of ~76k tokens each, seen on a real project), and a $1 reserve ended every such run with no page written.
 */
export declare const WIKI_BUILD_LIMITS_DEFAULT: {
    readonly pages: 300;
    readonly budgetCents: 2500;
    readonly wallClockMin: 180;
    readonly pageReserveCents: 300;
};
export declare const WIKI_BUILD_LIMITS_MAX: {
    readonly pages: 300;
    readonly budgetCents: 10000;
    readonly wallClockMin: 480;
    readonly pageReserveCents: 500;
};
/** The smallest page reserve a setting may give: a reserve of zero would let the last page start with nothing left. */
export declare const WIKI_PAGE_RESERVE_MIN_CENTS: 10;
export declare const WikiBuildLimitsSchema: z.ZodObject<{
    pages: z.ZodNumber;
    budgetCents: z.ZodNumber;
    wallClockMin: z.ZodNumber;
    pageReserveCents: z.ZodNumber;
}, z.core.$strict>;
export type WikiBuildLimits = z.infer<typeof WikiBuildLimitsSchema>;
/**
 * The limits a run uses. For each limit: the project's value (the default when absent or not valid), cut down to the company lock when there is one, never above the maximum. The page
 * reserve is the one limit that only goes UP under a lock (a bigger reserve is the stricter one). A damaged value is read as the default, never looser. Pure; never throws.
 */
export declare function effectiveWikiBuildLimits(project?: unknown, lock?: unknown): WikiBuildLimits;
/**
 * Whether one more page may start: the spend so far plus the page's reserve is at or under the cap. A spend that is not a whole number of cents at or above zero (unknown, damaged) never
 * fits: a run that cannot tell what it spent stops.
 */
export declare function wikiPageFits(spentCents: unknown, limits: Pick<WikiBuildLimits, "budgetCents" | "pageReserveCents">): boolean;
/**
 * The page kinds a build writes (a subset of the store's `WIKI_PAGE_KINDS`), and their stages, in order: (1) the overview and one page per repository; (2) module pages, most active first;
 * (3) "How the repos connect", only with two or more repositories. The file map (W0) is the free stage 0 before any of these.
 */
export declare const WIKI_BUILD_PAGE_KINDS: readonly ["overview", "repo", "module", "connections", "architecture", "topic"];
export type WikiBuildPageKind = (typeof WIKI_BUILD_PAGE_KINDS)[number];
/** Stage 4 is written last: the architecture page and the topic pages can then be given the earlier pages as a map. */
export declare const WIKI_STAGE_OF: Readonly<Record<WikiBuildPageKind, 1 | 2 | 3 | 4>>;
/** The id of the build's short planning step (a pseudo page: it writes no page; its answer is the list of topic pages). */
export declare const WIKI_TOPIC_PLAN_ID: "plan-topics";
/** The most topic pages one build plans, and the longest title and purpose a planned topic may have. */
export declare const WIKI_TOPICS_MAX = 12;
export declare const WIKI_TOPIC_TITLE_MAX = 80;
export declare const WIKI_TOPIC_PURPOSE_MAX = 200;
export declare const WIKI_TOPIC_FOLDERS_MAX = 6;
/** One page the run will write: what it is about. No text from a repository decides it; the paths come from the file map's own listing. The id is the store's page id (W2). */
export declare const WikiPagePlanSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        architecture: "architecture";
        repo: "repo";
        connections: "connections";
        overview: "overview";
        module: "module";
        topic: "topic";
        topic_plan: "topic_plan";
    }>;
    stage: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>, z.ZodLiteral<3>, z.ZodLiteral<4>]>;
    title: z.ZodOptional<z.ZodString>;
    purpose: z.ZodOptional<z.ZodString>;
    folders: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    repo: z.ZodOptional<z.ZodString>;
    path: z.ZodOptional<z.ZodString>;
    parentId: z.ZodOptional<z.ZodString>;
    position: z.ZodNumber;
    order: z.ZodEnum<{
        fixed: "fixed";
        size: "size";
        write_first: "write_first";
        activity: "activity";
    }>;
}, z.core.$strict>;
export type WikiPagePlan = z.infer<typeof WikiPagePlanSchema>;
/** A stored quote: at most this many characters (review fix 2). Longer quotes are cut by the broker after the check, never stored whole. */
export declare const WIKI_QUOTE_MAX_CHARS = 200;
export declare const WIKI_PAGE_SECTIONS_MAX = 12;
export declare const WIKI_SECTION_CLAIMS_MAX = 24;
/** The store keeps at most 3 citations per claim (`WIKI_LIMITS.citationsPerClaim`). */
export declare const WIKI_CLAIM_CITATIONS_MAX = 3;
export declare const WIKI_PAGE_LINKS_MAX = 24;
/** Citations one page may carry in all: the page check reads them in chunks of the shared check's limit. */
export declare const WIKI_PAGE_CITATIONS_MAX = 256;
/** A place a sentence came from. The commit must be the run's pinned commit for that repository, or the citation is not found. */
export declare const WikiDraftCitationSchema: z.ZodObject<{
    repo: z.ZodString;
    path: z.ZodString;
    commit: z.ZodString;
    line: z.ZodNumber;
    quote: z.ZodString;
}, z.core.$strict>;
export type WikiDraftCitation = z.infer<typeof WikiDraftCitationSchema>;
export declare const WikiDraftClaimSchema: z.ZodObject<{
    sentence: z.ZodString;
    citations: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        quote: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiDraftClaim = z.infer<typeof WikiDraftClaimSchema>;
/** A section heading: model-written and not a claim, so it is short and stored inert. The page's title and summary are never the model's (see the broker's page check). */
export declare const WikiDraftSectionSchema: z.ZodObject<{
    heading: z.ZodString;
    claims: z.ZodArray<z.ZodObject<{
        sentence: z.ZodString;
        citations: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            line: z.ZodNumber;
            quote: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
/**
 * A link between two repositories ("How the repos connect"): a sentence, the citation on the FROM side and the citation on the TO side. It is kept only when both sides' sources are found,
 * in different repositories (review: "each link cited on both sides").
 */
export declare const WikiDraftLinkSchema: z.ZodObject<{
    sentence: z.ZodString;
    from: z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        quote: z.ZodString;
    }, z.core.$strict>;
    to: z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        quote: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiDraftLink = z.infer<typeof WikiDraftLinkSchema>;
/**
 * One arrow of a page's diagram: `from` and `to` are short names of two parts, `label` says what passes between them, and ONE citation says where in the code that is true. The model never writes diagram syntax: the broker drops an
 * edge whose source is not found and renders the Mermaid text itself, so every arrow has a source.
 */
export declare const WikiDraftEdgeSchema: z.ZodObject<{
    from: z.ZodString;
    to: z.ZodString;
    label: z.ZodString;
    citation: z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        quote: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiDraftEdge = z.infer<typeof WikiDraftEdgeSchema>;
/** Edges one page's diagram may carry. */
export declare const WIKI_DIAGRAM_EDGES_MAX = 24;
export declare const WikiPageDraftSchema: z.ZodObject<{
    pageId: z.ZodString;
    sections: z.ZodArray<z.ZodObject<{
        heading: z.ZodString;
        claims: z.ZodArray<z.ZodObject<{
            sentence: z.ZodString;
            citations: z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                commit: z.ZodString;
                line: z.ZodNumber;
                quote: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    links: z.ZodDefault<z.ZodArray<z.ZodObject<{
        sentence: z.ZodString;
        from: z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            line: z.ZodNumber;
            quote: z.ZodString;
        }, z.core.$strict>;
        to: z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            line: z.ZodNumber;
            quote: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>>>;
    diagram: z.ZodOptional<z.ZodObject<{
        edges: z.ZodArray<z.ZodObject<{
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodString;
            citation: z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                commit: z.ZodString;
                line: z.ZodNumber;
                quote: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiPageDraft = z.infer<typeof WikiPageDraftSchema>;
/**
 * The planning step's answer: topic pages (one idea each, across folders). Plain data: the broker cleans every title, keeps only folders the file map lists, caps the count and decides the page ids. Nothing in it names a path to read or an instruction.
 */
export declare const WikiTopicPlanDraftSchema: z.ZodObject<{
    pageId: z.ZodLiteral<"plan-topics">;
    topics: z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        purpose: z.ZodString;
        folders: z.ZodDefault<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type WikiTopicPlanDraft = z.infer<typeof WikiTopicPlanDraftSchema>;
/**
 * `built`: every planned page was handed out. `budget_used`: the next page did not fit under the cap, or the gateway refused for a spent limit. `page_too_large`: ONE page needed more than its own reserve (`pageReserveCents`), so its
 * session was stopped before it could cost more; the build cap itself is not used up, and a Continue tries that page once more and then skips it. `pages_used`: the page limit. `time_used`: the clock. `stopped_by_person`: Stop.
 * `needs_ai_key`: the company has no AI key connected (or the gateway refused for that reason). `repo_unreadable`: Rovara could not read a repository at its commit. `access_lost`: the person who
 * started it can no longer build the wiki (read again before every page). `infrastructure`: anything else. `code_moved`: the commit the run was pinned to is no longer on the default branch (it was rewritten), so the run could not read it; a new Build pins the current head. `upkeep_paused` (lead 4 N1): a NIGHTLY refresh the gateway refused at the project's upkeep limit; only an
 * unattended run ends with it.
 */
export declare const WIKI_BUILD_END_WORDS: readonly ["built", "budget_used", "pages_used", "time_used", "stopped_by_person", "needs_ai_key", "repo_unreadable", "access_lost", "infrastructure", "code_moved", "upkeep_paused", "page_too_large"];
export declare const WikiBuildEndWordSchema: z.ZodEnum<{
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
}>;
export type WikiBuildEndWord = z.infer<typeof WikiBuildEndWordSchema>;
/** The words a person is told (fixed; never a model's, a worker's or a repository's). */
export declare const WIKI_BUILD_WORDS: {
    readonly busy: "Rovara is already building this project's wiki.";
    readonly connectKey: "Connect an AI key to build the wiki.";
    readonly notAllowed: "Only company owners and admins, or this project's admins, can build the wiki.";
    readonly noRepositories: "This project has no repository Rovara can read, so there is nothing to build.";
    readonly noMap: "Map the project's files first, then build the wiki.";
    readonly nothingToContinue: "There is no stopped wiki build to continue.";
    readonly raiseCap: "This wiki build used its own spending limit, and that limit cannot be changed from this page yet. The pages it finished are kept and can be read. Refresh now writes the pages that are missing.";
    readonly built: "Wiki built.";
    readonly budget_used: "The wiki build reached its spending limit. It kept the pages it finished.";
    readonly page_too_large: "One page needed more than its share of the build budget. Nothing was charged past it. The pages it finished are kept.";
    readonly pages_used: "The wiki build reached its page limit. It kept the pages it finished.";
    readonly time_used: "The wiki build ran out of time. It kept the pages it finished.";
    readonly stopped_by_person: "The wiki build was stopped. It kept the pages it finished.";
    readonly needs_ai_key: "Connect an AI key to build the wiki. The pages already written are kept.";
    readonly repo_unreadable: "Rovara could not read a repository at the commit it started from. It kept the pages it finished.";
    readonly access_lost: "The person who started the wiki build can no longer build it. It kept the pages it finished.";
    readonly infrastructure: "The wiki build could not go on: its AI calls failed, or Rovara had a fault. If the AI calls failed, check the model your company chose under AI and spending. Try again; finished pages are kept.";
    readonly code_moved: "The code changed while the wiki build was starting, so Rovara could not read the commit it planned from. Nothing was lost. Start the build again and it will plan from the latest code.";
    readonly upkeep_paused: "Nightly upkeep reached its spending limit, so the wiki refresh paused. It kept the pages it finished.";
};
/** "Tell Rovara what matters": at most this many characters. Notes only steer order; they never become wiki text (every claim still needs a citation). */
export declare const WIKI_NOTES_MAX_CHARS = 2000;
/** What a run reports. */
export declare const WikiBuildSummarySchema: z.ZodObject<{
    pagesPlanned: z.ZodNumber;
    pagesWritten: z.ZodNumber;
    pagesKeptFromEarlier: z.ZodNumber;
    claimsKept: z.ZodNumber;
    claimsDropped: z.ZodNumber;
    spentCents: z.ZodNumber;
}, z.core.$strict>;
export type WikiBuildSummary = z.infer<typeof WikiBuildSummarySchema>;
/** The commits a run reads, one per repository: fixed when the run starts, the same for every page and every check. */
export declare const WikiBuildPinsSchema: z.ZodArray<z.ZodObject<{
    repo: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>>;
export type WikiBuildPins = z.infer<typeof WikiBuildPinsSchema>;
/**
 * What the broker tells the worker about a wiki build: the limits the run started with and, as a cross-check only, the commit each repository was pinned at (the preparation carries the same pins and
 * refuses any difference). The company, the project and the task are NEVER in it: the worker's callback is scoped by the operation. Nothing here adds or changes what the run reads.
 */
export declare const WikiBuildWireSchema: z.ZodObject<{
    limits: z.ZodObject<{
        pages: z.ZodNumber;
        budgetCents: z.ZodNumber;
        wallClockMin: z.ZodNumber;
        pageReserveCents: z.ZodNumber;
    }, z.core.$strict>;
    pins: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiBuildWire = z.infer<typeof WikiBuildWireSchema>;
