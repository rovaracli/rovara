import { z } from "zod";
import { type OrgId } from "./browser-ids.js";
/** Most flag rows (open AND resolved: resolved rows are not pruned yet) one `openClaimFlagPages` read looks at; more than this is read as "any page may be flagged". */
export declare const WIKI_FLAG_SCAN_MAX = 2000;
export declare const WIKI_LIMITS: {
    /** Pages in one project's wiki (W0's `pagesPerProject`). */
    readonly pagesPerProject: 300;
    /** The prose of one page (headings, paragraphs and diagrams), in UTF-8 bytes. */
    readonly pageTextBytes: 8192;
    /** Blocks (headings, paragraphs, diagrams) on one page. */
    readonly blocksPerPage: 120;
    /** Claims on one page, and citations per claim. */
    readonly claimsPerPage: 80;
    readonly citationsPerClaim: 3;
    /** Claims one paragraph or diagram rests on. */
    readonly claimsPerBlock: 12;
    /** Repositories one page names (the overview and "How the repos connect" name several). */
    readonly reposPerPage: 20;
    /** A note's text and a "Mark wrong" reason, in characters. */
    readonly noteChars: 2000;
    readonly reasonChars: 500;
    /** Notes and open flags kept per page. */
    readonly notesPerPage: 50;
    readonly flagsPerPage: 200;
    /** What a build record keeps of dropped claims and skipped places. */
    readonly droppedPerBuild: 500;
    readonly skippedPerBuild: 200;
};
/** The longest stored code quote, in characters (code points). Longer quotes are cut; every stored quote is redacted first. */
export declare const WIKI_QUOTE_MAX = 200;
/** How long an answer record is kept (days), like Ask's answers. */
export declare const WIKI_ANSWER_RETENTION_DAYS = 30;
/** The most expired answer records one sweep deletes. */
export declare const WIKI_ANSWER_SWEEP_MAX = 200;
/** A project name (the project's AgentX name) and a repository's name inside the project: the same lower-case pattern, so neither can hold a `#`. */
export declare const WikiProjectSchema: z.ZodString;
export declare const WikiRepoSchema: z.ZodString;
/** A page id: a lower-case slug (`overview`, `repo-beacon-api`, `beacon-api--billing`). Stable across refreshes, so notes and flags stay on their page. */
export declare const WikiPageIdSchema: z.ZodString;
/** Claim, block, note, flag, build and answer ids: short opaque ids, never a `#`. */
export declare const WikiIdSchema: z.ZodString;
/** A full commit hash (SHA-1 or SHA-256): every page is written from a fixed commit of each repository. */
export declare const WikiCommitSchema: z.ZodString;
/** A path inside a repository: relative, no `..` segment, no backslash, no control characters. */
export declare const WikiPathSchema: z.ZodString;
export declare const WikiPersonIdSchema: z.ZodString;
export declare const WikiTaskIdSchema: z.ZodString;
/**
 * The kinds of page the build writes (plan.ts makes exactly these). `architecture`: the main parts and how a request or job moves through them, with one cited diagram. `topic`: one idea across folders ("How sign-in works"), chosen
 * by the build's short planning step. Kinds nothing wrote or read (data flow, glossary, patterns, how to run, docs) were removed; a later lane that builds one adds it here with its writer.
 */
export declare const WIKI_PAGE_KINDS: readonly ["overview", "repo", "module", "connections", "architecture", "topic"];
export declare const WikiPageKindSchema: z.ZodEnum<{
    architecture: "architecture";
    repo: "repo";
    connections: "connections";
    overview: "overview";
    module: "module";
    topic: "topic";
}>;
export type WikiPageKind = z.infer<typeof WikiPageKindSchema>;
/** Which commit of a repository a page was written from. */
export declare const WikiRepoCommitSchema: z.ZodObject<{
    repo: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>;
export type WikiRepoCommit = z.infer<typeof WikiRepoCommitSchema>;
/** Where a claim came from: a file and line at a fixed commit, with a short redacted quote of what is there (for re-checking; never shown to people). */
export declare const WikiCitationSchema: z.ZodObject<{
    repo: z.ZodString;
    path: z.ZodString;
    commit: z.ZodString;
    line: z.ZodNumber;
    lineEnd: z.ZodOptional<z.ZodNumber>;
    quote: z.ZodString;
}, z.core.$strict>;
export type WikiCitation = z.infer<typeof WikiCitationSchema>;
/**
 * A claim's source state. `found`: W1's strict prose check found every quote at its cited line (the only state a claim is WRITTEN in). `changed`: a cited file changed since (the free
 * freshness check); the claim "may be out of date". `not_found`: a later re-check did not find it; never given to agents.
 */
export declare const WIKI_SOURCE_STATES: readonly ["found", "changed", "not_found"];
export declare const WikiSourceStateSchema: z.ZodEnum<{
    changed: "changed";
    found: "found";
    not_found: "not_found";
}>;
export type WikiSourceState = z.infer<typeof WikiSourceStateSchema>;
export declare const WikiClaimSchema: z.ZodObject<{
    claimId: z.ZodString;
    text: z.ZodString;
    citations: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        lineEnd: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodString;
    }, z.core.$strict>>;
    source: z.ZodEnum<{
        changed: "changed";
        found: "found";
        not_found: "not_found";
    }>;
    checkedAt: z.ZodString;
}, z.core.$strict>;
export type WikiClaim = z.infer<typeof WikiClaimSchema>;
/**
 * The prose of a page, in order. A paragraph or a diagram names the claims it rests on, so a stale or flagged claim marks (or hides) exactly its paragraph.
 * A `diagram` block is written by the build's page check, never by a model: the model returns cited edges, code drops every edge whose source is not found and renders the Mermaid text itself, and the block names the claims
 * (one per arrow) it rests on, so every arrow has a source. The page view, the agent files and the MCP tool render it.
 */
export declare const WikiBlockSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"heading">;
    blockId: z.ZodString;
    level: z.ZodUnion<readonly [z.ZodLiteral<2>, z.ZodLiteral<3>]>;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"paragraph">;
    blockId: z.ZodString;
    text: z.ZodString;
    claimIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"diagram">;
    blockId: z.ZodString;
    mermaid: z.ZodString;
    claimIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>], "kind">;
export type WikiBlock = z.infer<typeof WikiBlockSchema>;
/** A page as the build run writes it (W3). The store checks it again: claims all `found`, every block's claims on the page, the size limits, ids unique. */
export declare const WikiPageWriteSchema: z.ZodObject<{
    pageId: z.ZodString;
    kind: z.ZodEnum<{
        architecture: "architecture";
        repo: "repo";
        connections: "connections";
        overview: "overview";
        module: "module";
        topic: "topic";
    }>;
    title: z.ZodString;
    summary: z.ZodString;
    parentId: z.ZodOptional<z.ZodString>;
    order: z.ZodNumber;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"heading">;
        blockId: z.ZodString;
        level: z.ZodUnion<readonly [z.ZodLiteral<2>, z.ZodLiteral<3>]>;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"paragraph">;
        blockId: z.ZodString;
        text: z.ZodString;
        claimIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"diagram">;
        blockId: z.ZodString;
        mermaid: z.ZodString;
        claimIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>], "kind">>;
    claims: z.ZodArray<z.ZodObject<{
        claimId: z.ZodString;
        text: z.ZodString;
        citations: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            line: z.ZodNumber;
            lineEnd: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodString;
        }, z.core.$strict>>;
        source: z.ZodEnum<{
            changed: "changed";
            found: "found";
            not_found: "not_found";
        }>;
        checkedAt: z.ZodString;
    }, z.core.$strict>>;
    buildId: z.ZodString;
}, z.core.$strict>;
export type WikiPageWrite = z.infer<typeof WikiPageWriteSchema>;
/** A page as stored and read back (the write plus when it was written). */
export type WikiPage = WikiPageWrite & {
    writtenAt: string;
};
/** One line of the page index: what the tree, `wiki_list` and the agents' `AGENTX-WIKI.md` are made from. No prose, no quotes. */
export declare const WikiIndexEntrySchema: z.ZodObject<{
    pageId: z.ZodString;
    kind: z.ZodEnum<{
        architecture: "architecture";
        repo: "repo";
        connections: "connections";
        overview: "overview";
        module: "module";
        topic: "topic";
    }>;
    title: z.ZodString;
    summary: z.ZodString;
    parentId: z.ZodOptional<z.ZodString>;
    order: z.ZodNumber;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    writtenAt: z.ZodString;
    claims: z.ZodObject<{
        found: z.ZodNumber;
        changed: z.ZodNumber;
    }, z.core.$strict>;
    checkedAt: z.ZodOptional<z.ZodString>;
    flagged: z.ZodBoolean;
}, z.core.$strict>;
export type WikiIndexEntry = z.infer<typeof WikiIndexEntrySchema>;
export declare const WikiNoteApprovalSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    state: z.ZodLiteral<"pending">;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"approved">;
    by: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>], "state">;
export type WikiNoteApproval = z.infer<typeof WikiNoteApprovalSchema>;
export declare const WikiNoteChangedAcknowledgementSchema: z.ZodObject<{
    by: z.ZodString;
    at: z.ZodString;
}, z.core.$strict>;
export type WikiNoteChangedAcknowledgement = z.infer<typeof WikiNoteChangedAcknowledgementSchema>;
/** A note by a named person, pinned to a page. Shown to people at once; given to agents only once approved. It survives every refresh (it is stored apart from the page). */
export declare const WikiNoteSchema: z.ZodObject<{
    noteId: z.ZodString;
    pageId: z.ZodString;
    text: z.ZodString;
    authorId: z.ZodString;
    createdAt: z.ZodString;
    file: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
    changedAcknowledgement: z.ZodOptional<z.ZodObject<{
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>>;
    approval: z.ZodDiscriminatedUnion<[z.ZodObject<{
        state: z.ZodLiteral<"pending">;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"approved">;
        by: z.ZodString;
        at: z.ZodString;
    }, z.core.$strict>], "state">;
}, z.core.$strict>;
export type WikiNote = z.infer<typeof WikiNoteSchema>;
export declare const WikiNoteAddSchema: z.ZodObject<{
    file: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
    text: z.ZodString;
    pageId: z.ZodString;
    authorId: z.ZodString;
}, z.core.$strict>;
export type WikiNoteAdd = z.infer<typeof WikiNoteAddSchema>;
/** Who said a page or claim was wrong: a person ("Mark wrong", with an optional reason in their words), a task's step, or an answer that found the code disagreed. */
export declare const WikiFlaggedBySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"person">;
    personId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task">;
    taskId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"answer">;
    answerId: z.ZodString;
}, z.core.$strict>], "kind">;
export type WikiFlaggedBy = z.infer<typeof WikiFlaggedBySchema>;
export declare const WIKI_FLAG_STATES: readonly ["open", "resolved"];
export declare const WikiFlagSchema: z.ZodObject<{
    flagId: z.ZodString;
    pageId: z.ZodString;
    claimId: z.ZodOptional<z.ZodString>;
    by: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"answer">;
        answerId: z.ZodString;
    }, z.core.$strict>], "kind">;
    reason: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodString;
    state: z.ZodEnum<{
        open: "open";
        resolved: "resolved";
    }>;
}, z.core.$strict>;
export type WikiFlag = z.infer<typeof WikiFlagSchema>;
export declare const WikiFlagAddSchema: z.ZodObject<{
    pageId: z.ZodString;
    claimId: z.ZodOptional<z.ZodString>;
    by: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"person">;
        personId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task">;
        taskId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"answer">;
        answerId: z.ZodString;
    }, z.core.$strict>], "kind">;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WikiFlagAdd = z.infer<typeof WikiFlagAddSchema>;
/** `auto`: the build Rovara starts by itself when a project connects or gains a repository. */
export declare const WIKI_BUILD_KINDS: readonly ["first", "refresh", "nightly", "auto"];
export declare const WIKI_BUILD_STATES: readonly ["running", "done", "stopped", "failed"];
export declare const WIKI_BUILD_STOP_REASONS: readonly ["cap", "person", "repo_unreadable", "no_ai_key", "unpriced_model", "failed"];
/** Why a claim was dropped (W1's `ClaimDropReason`): fixed words, never the claim's or the file's text. */
export declare const WIKI_CLAIM_DROP_REASONS: readonly ["uncited", "source_not_found", "unreadable", "code_name_not_in_quote", "too_many_code_names"];
export declare const WIKI_SKIP_REASONS: readonly ["secret_shaped", "generated", "vendored", "binary", "too_large", "page_cap", "unreadable"];
export declare const WikiBuildRecordSchema: z.ZodObject<{
    buildId: z.ZodString;
    kind: z.ZodEnum<{
        auto: "auto";
        refresh: "refresh";
        nightly: "nightly";
        first: "first";
    }>;
    state: z.ZodEnum<{
        failed: "failed";
        done: "done";
        stopped: "stopped";
        running: "running";
    }>;
    startedBy: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    counts: z.ZodObject<{
        pagesWritten: z.ZodNumber;
        claimsKept: z.ZodNumber;
        claimsDropped: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
    dropped: z.ZodArray<z.ZodObject<{
        pageId: z.ZodString;
        reason: z.ZodEnum<{
            unreadable: "unreadable";
            uncited: "uncited";
            source_not_found: "source_not_found";
            code_name_not_in_quote: "code_name_not_in_quote";
            too_many_code_names: "too_many_code_names";
        }>;
    }, z.core.$strict>>;
    skipped: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        reason: z.ZodEnum<{
            too_large: "too_large";
            binary: "binary";
            unreadable: "unreadable";
            secret_shaped: "secret_shaped";
            generated: "generated";
            vendored: "vendored";
            page_cap: "page_cap";
        }>;
    }, z.core.$strict>>;
    spentCents: z.ZodOptional<z.ZodNumber>;
    pagesPlanned: z.ZodOptional<z.ZodNumber>;
    maxPageCents: z.ZodOptional<z.ZodNumber>;
    stopReason: z.ZodOptional<z.ZodEnum<{
        person: "person";
        failed: "failed";
        cap: "cap";
        repo_unreadable: "repo_unreadable";
        no_ai_key: "no_ai_key";
        unpriced_model: "unpriced_model";
    }>>;
}, z.core.$strict>;
export type WikiBuildRecord = z.infer<typeof WikiBuildRecordSchema>;
export declare const WIKI_ANSWER_CHANNELS: readonly ["slack", "web", "linear", "mcp"];
export declare const WikiAnswerRecordWriteSchema: z.ZodObject<{
    answerId: z.ZodString;
    askedBy: z.ZodString;
    channel: z.ZodEnum<{
        slack: "slack";
        linear: "linear";
        mcp: "mcp";
        web: "web";
    }>;
    question: z.ZodString;
    answer: z.ZodString;
    outcome: z.ZodEnum<{
        answered: "answered";
        partly: "partly";
        dont_know: "dont_know";
    }>;
    sources: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        lineEnd: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodString;
    }, z.core.$strict>>;
    pagesRead: z.ZodArray<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    threadId: z.ZodOptional<z.ZodString>;
    taskSources: z.ZodOptional<z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        kind: z.ZodLiteral<"task_state">;
        taskId: z.ZodString;
        quote: z.ZodString;
    }, z.core.$strict>>>;
    codeSourceNumbers: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
}, z.core.$strict>;
export type WikiAnswerRecordWrite = z.infer<typeof WikiAnswerRecordWriteSchema>;
/** `notRight`: the asker pressed "Not right" on this answer (J5; the one change a record gets after it is written). */
export type WikiAnswerRecord = WikiAnswerRecordWrite & {
    createdAt: string;
    expiresAt: number;
    notRight?: boolean;
};
export * from "./wiki-keys.js";
export declare const WIKI_PROJECT_NOT_FOUND = "project not found";
export declare const WIKI_PAGE_NOT_FOUND = "That wiki page is not there.";
export declare const WIKI_UNAVAILABLE = "The project wiki could not be read just now. Try again.";
export declare const WIKI_NOT_FOR_SCRIPT_TOKENS = "A script token cannot read the project wiki.";
/** The fixed footer line under every page. */
export declare const WIKI_TRUST_LINE = "Written by Rovara from the code. It can be wrong. The code is the truth.";
export declare const WikiLastBuildSchema: z.ZodObject<{
    buildId: z.ZodString;
    kind: z.ZodEnum<{
        auto: "auto";
        refresh: "refresh";
        nightly: "nightly";
        first: "first";
    }>;
    state: z.ZodEnum<{
        failed: "failed";
        done: "done";
        stopped: "stopped";
        running: "running";
    }>;
    startedAt: z.ZodString;
    endedAt: z.ZodOptional<z.ZodString>;
    stopReason: z.ZodOptional<z.ZodEnum<{
        person: "person";
        failed: "failed";
        cap: "cap";
        repo_unreadable: "repo_unreadable";
        no_ai_key: "no_ai_key";
        unpriced_model: "unpriced_model";
    }>>;
}, z.core.$strict>;
export declare const WikiIndexResponseSchema: z.ZodObject<{
    project: z.ZodString;
    state: z.ZodEnum<{
        ready: "ready";
        empty: "empty";
    }>;
    agentsEnabled: z.ZodBoolean;
    pages: z.ZodArray<z.ZodObject<{
        pageId: z.ZodString;
        kind: z.ZodEnum<{
            architecture: "architecture";
            repo: "repo";
            connections: "connections";
            overview: "overview";
            module: "module";
            topic: "topic";
        }>;
        title: z.ZodString;
        summary: z.ZodString;
        parentId: z.ZodOptional<z.ZodString>;
        order: z.ZodNumber;
        repos: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        writtenAt: z.ZodString;
        claims: z.ZodObject<{
            found: z.ZodNumber;
            changed: z.ZodNumber;
        }, z.core.$strict>;
        checkedAt: z.ZodOptional<z.ZodString>;
        flagged: z.ZodBoolean;
    }, z.core.$strict>>;
    lastBuild: z.ZodOptional<z.ZodObject<{
        buildId: z.ZodString;
        kind: z.ZodEnum<{
            auto: "auto";
            refresh: "refresh";
            nightly: "nightly";
            first: "first";
        }>;
        state: z.ZodEnum<{
            failed: "failed";
            done: "done";
            stopped: "stopped";
            running: "running";
        }>;
        startedAt: z.ZodString;
        endedAt: z.ZodOptional<z.ZodString>;
        stopReason: z.ZodOptional<z.ZodEnum<{
            person: "person";
            failed: "failed";
            cap: "cap";
            repo_unreadable: "repo_unreadable";
            no_ai_key: "no_ai_key";
            unpriced_model: "unpriced_model";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiIndexResponse = z.infer<typeof WikiIndexResponseSchema>;
/** Bounded title, summary and page-text search for one project. Snippets contain only page prose, never stored citations. */
export declare const WikiSearchResponseSchema: z.ZodObject<{
    project: z.ZodString;
    query: z.ZodString;
    results: z.ZodArray<z.ZodObject<{
        pageId: z.ZodString;
        title: z.ZodString;
        summary: z.ZodString;
        snippet: z.ZodString;
    }, z.core.$strict>>;
    trustLine: z.ZodLiteral<"Written by Rovara from the code. It can be wrong. The code is the truth.">;
}, z.core.$strict>;
export type WikiSearchResponse = z.infer<typeof WikiSearchResponseSchema>;
/** A claim as people see it: no quotes. */
export declare const WikiShownClaimSchema: z.ZodObject<{
    claimId: z.ZodString;
    text: z.ZodString;
    source: z.ZodEnum<{
        changed: "changed";
        found: "found";
        not_found: "not_found";
    }>;
    citations: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        lineEnd: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    flagged: z.ZodBoolean;
}, z.core.$strict>;
export type WikiShownClaim = z.infer<typeof WikiShownClaimSchema>;
export declare const WikiShownNoteSchema: z.ZodObject<{
    noteId: z.ZodString;
    text: z.ZodString;
    author: z.ZodString;
    createdAt: z.ZodString;
    file: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
    approval: z.ZodEnum<{
        approved: "approved";
        pending: "pending";
    }>;
}, z.core.$strict>;
export type WikiShownNote = z.infer<typeof WikiShownNoteSchema>;
export declare const WikiPageResponseSchema: z.ZodObject<{
    project: z.ZodString;
    page: z.ZodObject<{
        pageId: z.ZodString;
        kind: z.ZodEnum<{
            architecture: "architecture";
            repo: "repo";
            connections: "connections";
            overview: "overview";
            module: "module";
            topic: "topic";
        }>;
        title: z.ZodString;
        summary: z.ZodString;
        parentId: z.ZodOptional<z.ZodString>;
        repos: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        writtenAt: z.ZodString;
        blocks: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"heading">;
            blockId: z.ZodString;
            level: z.ZodUnion<readonly [z.ZodLiteral<2>, z.ZodLiteral<3>]>;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"paragraph">;
            blockId: z.ZodString;
            text: z.ZodString;
            claimIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"diagram">;
            blockId: z.ZodString;
            mermaid: z.ZodString;
            claimIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>], "kind">>;
        claims: z.ZodArray<z.ZodObject<{
            claimId: z.ZodString;
            text: z.ZodString;
            source: z.ZodEnum<{
                changed: "changed";
                found: "found";
                not_found: "not_found";
            }>;
            citations: z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                commit: z.ZodString;
                line: z.ZodNumber;
                lineEnd: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            flagged: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    notes: z.ZodArray<z.ZodObject<{
        noteId: z.ZodString;
        text: z.ZodString;
        author: z.ZodString;
        createdAt: z.ZodString;
        file: z.ZodOptional<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
        }, z.core.$strict>>;
        approval: z.ZodEnum<{
            approved: "approved";
            pending: "pending";
        }>;
    }, z.core.$strict>>;
    openFlags: z.ZodNumber;
    trustLine: z.ZodLiteral<"Written by Rovara from the code. It can be wrong. The code is the truth.">;
}, z.core.$strict>;
export type WikiPageResponse = z.infer<typeof WikiPageResponseSchema>;
export declare const WikiSourcesResponseSchema: z.ZodObject<{
    project: z.ZodString;
    pageId: z.ZodString;
    files: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        ranges: z.ZodArray<z.ZodObject<{
            line: z.ZodNumber;
            lineEnd: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        claimIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiSourcesResponse = z.infer<typeof WikiSourcesResponseSchema>;
/** Who reads a page: a person (every note, pending marked; every claim) or an agent (approved notes only; flagged and `not_found` claims and the blocks resting on them left out). */
export type WikiAudience = "person" | "agent";
/** What an agent learns of an open flag: which page or claim is marked, never who marked it or why. */
export type WikiAgentFlag = Pick<WikiFlag, "flagId" | "pageId" | "state" | "claimId">;
/** A page as read for an audience. For an agent, a page with an open page-level flag is not returned at all. */
export interface WikiPageRead {
    page: WikiPage;
    notes: WikiNote[];
    /** Open flags on the page and its claims. For audience "person" each is the whole flag (who, why, when); an agent gets only which claim (or the page) is marked. */
    flags: Array<WikiAgentFlag & Partial<Pick<WikiFlag, "by" | "reason" | "createdAt">>>;
    /** Block ids whose claims include a `changed` one ("may be out of date"). */
    staleBlockIds: string[];
}
/**
 * The build run's write seam (W3's `WikiPageSink`): one project's pages in one company, both fixed when the sink is made (`WikiStore.pageSink(project)`). `putPage` writes or rewrites a
 * page (notes and flags on it are kept); `deletePages` deletes pages with their notes and flags (unknown ids are skipped; answers how many went); `listPages` is the page index.
 */
export interface WikiPageSink {
    readonly companyId: OrgId;
    readonly project: string;
    putPage(page: WikiPageWrite): Promise<void>;
    deletePages(pageIds: readonly string[]): Promise<number>;
    listPages(): Promise<WikiIndexEntry[]>;
}
export interface WikiRepositoryDeletion {
    pages: number;
    notes: number;
    flags: number;
}
export interface WikiPersonErasure {
    notes: number;
    reasons: number;
    answers: number;
}
/**
 * One company's wiki store. The company is fixed when the store is made (from live membership, never a caller's input); every method takes the project, and every key is built from both.
 * Who may call which method is the caller's check (the routes: any project role reads; C1: contributors add notes and flags, maintainers approve; W3/W4: maintainers build and delete).
 * Inputs are parsed with the schemas above (a bad input is refused, never repaired), except that quotes are redacted and cut to `WIKI_QUOTE_MAX` before they are stored.
 */
export interface WikiStore {
    readonly companyId: OrgId;
    /** The build run's seam for one project (W3). */
    pageSink(project: string): WikiPageSink;
    /** The page index (bounded by `WIKI_LIMITS.pagesPerProject`). */
    readIndex(project: string): Promise<WikiIndexEntry[]>;
    /** Page title, summary and text blocks for bounded search; does not read notes or flags. */
    readPageBody(project: string, pageId: string): Promise<{
        title: string;
        summary: string;
        blocks: WikiBlock[];
    } | undefined>;
    readPage(project: string, pageId: string, audience: WikiAudience): Promise<WikiPageRead | undefined>;
    /** Writes (or rewrites) one page: its index row and body together. Notes and flags on it are kept. Refused past `pagesPerProject` pages. */
    writePage(project: string, page: WikiPageWrite): Promise<void>;
    /** Changes claims' source state (the freshness check, a re-check). Unknown claim ids are ignored; answers how many changed. */
    markClaims(project: string, pageId: string, changes: ReadonlyArray<{
        claimId: string;
        source: WikiSourceState;
    }>): Promise<number>;
    /**
     * The free freshness check's re-pin: every cited place of the page still holds at `heads`, so the page, its claims and their citations move to those commits (the store's rule that all of a page's citations share the
     * page's commit is kept) and every `changed` claim is `found` again. Free; the page's `writtenAt` and its notes and flags are untouched. Answers false when the page is gone or changed meanwhile.
     */
    repinPage(project: string, pageId: string, heads: readonly WikiRepoCommit[]): Promise<boolean>;
    /** Notes that the free check looked at the page now (a page that kept its old pin because some claims changed). Answers false when the page is gone. */
    touchPage(project: string, pageId: string): Promise<boolean>;
    /** Deletes one page with its notes and flags. */
    deletePage(project: string, pageId: string): Promise<boolean>;
    /** Deletes every page naming the repository (single-repo and cross-repo pages), with their notes and flags. */
    deleteRepository(project: string, repo: string): Promise<WikiRepositoryDeletion>;
    /**
     * Deletes every page naming a repository that is not in `current` (the project's repositories now). Every reader that knows the project's current repositories calls it before reading
     * (the read routes do), so a repository removed from the project leaves nothing behind on the next read, whichever path removed it.
     */
    pruneRepositories(project: string, current: readonly string[]): Promise<WikiRepositoryDeletion>;
    /** Deletes the whole project wiki: pages, notes, flags, build records and answer records. */
    deleteWiki(project: string): Promise<number>;
    addNote(project: string, note: WikiNoteAdd): Promise<WikiNote>;
    /** Approves a pending note (the caller checked the approver is a maintainer or a company owner or admin). Answers undefined when there is no such note. */
    approveNote(project: string, pageId: string, noteId: string, by: string): Promise<WikiNote | undefined>;
    /** Records that the note's author or a maintainer reviewed its changed file. */
    acknowledgeNote(project: string, pageId: string, noteId: string, by: string): Promise<WikiNote | undefined>;
    deleteNote(project: string, pageId: string, noteId: string): Promise<boolean>;
    addFlag(project: string, flag: WikiFlagAdd): Promise<WikiFlag>;
    /** Resolves every open flag on a page (a refresh rewrote it). */
    resolveFlags(project: string, pageId: string): Promise<number>;
    /**
     * The pages of the project that have an open CLAIM-level flag (a "Mark wrong" on one claim, or a J1/J5 flag), with the time of the newest such flag. Page-level flags are not here (the index says
     * `flagged`). Reads at most `WIKI_FLAG_SCAN_MAX` flag rows; `complete` is false when there were more (the caller must then treat every page as possibly flagged, never a partial answer).
     */
    openClaimFlagPages(project: string): Promise<{
        pages: Array<{
            pageId: string;
            latestAt: string;
        }>;
        complete: boolean;
    }>;
    writeBuild(project: string, record: WikiBuildRecord): Promise<void>;
    readBuild(project: string, buildId: string): Promise<WikiBuildRecord | undefined>;
    /** The most recent build (by start time), if any. */
    lastBuild(project: string): Promise<WikiBuildRecord | undefined>;
    /** The project's build records, newest first, at most `max`. */
    listBuilds(project: string, max: number): Promise<WikiBuildRecord[]>;
    /** Writes an answer record that expires `WIKI_ANSWER_RETENTION_DAYS` after now (and first sweeps expired ones, `expireAnswers`). */
    writeAnswer(project: string, record: WikiAnswerRecordWrite): Promise<WikiAnswerRecord>;
    /** An answer record, or undefined when there is none or it has expired. */
    readAnswer(project: string, answerId: string): Promise<WikiAnswerRecord | undefined>;
    /**
     * The project's answer records that have not expired, in key order (J5: the gap list is read from them), at most `scanMax` of them; `more` is true when there were more rows than that. Records carry their asker's id:
     * the caller must never show it. Without a scope, task-private records are excluded;
     * a task scope selects only that task's records written by the given asker.
     */
    listAnswers(project: string, scanMax: number, scope?: {
        taskId: string;
        askedBy: string;
    }): Promise<{
        records: WikiAnswerRecord[];
        more: boolean;
    }>;
    /** The asker presses "Not right" (J5): sets the record's `notRight` once. `marked` the first time, `already` after, undefined when there is no such record, it has expired, or it is not this person's. */
    markAnswerNotRight(project: string, answerId: string, personId: string): Promise<"marked" | "already" | undefined>;
    /** Deletes up to `limit` (default and most `WIKI_ANSWER_SWEEP_MAX`) answer records of the project whose time is past. Answers how many went. */
    expireAnswers(project: string, limit?: number): Promise<number>;
    /** The person-erase step: the person's notes and answer records are deleted and their "Mark wrong" reasons removed, in every given project. */
    erasePerson(projects: readonly string[], personId: string): Promise<WikiPersonErasure>;
}
