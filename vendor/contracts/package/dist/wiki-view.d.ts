import { z } from "zod";
import { WikiPageKindSchema, type WikiIndexEntry, type WikiPageRead } from "./wiki-store.js";
/** The commit each repository's pages were written (or re-pinned) at, and the default branch's head as the last free check saw it. */
export declare const WikiFreshnessSchema: z.ZodObject<{
    state: z.ZodEnum<{
        unknown: "unknown";
        current: "current";
        empty: "empty";
        behind: "behind";
    }>;
    line: z.ZodString;
    pinned: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    head: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>>;
    checkedAt: z.ZodOptional<z.ZodString>;
    pagesChanged: z.ZodNumber;
    pagesRepinned: z.ZodNumber;
    pagesTotal: z.ZodNumber;
    upkeep: z.ZodObject<{
        ran: z.ZodBoolean;
        reason: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiFreshness = z.infer<typeof WikiFreshnessSchema>;
export declare const WikiPageFreshnessSchema: z.ZodObject<{
    state: z.ZodEnum<{
        unknown: "unknown";
        current: "current";
        changed: "changed";
        behind: "behind";
    }>;
    pinned: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
    head: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>>;
    checkedAt: z.ZodOptional<z.ZodString>;
    changedClaims: z.ZodNumber;
    totalClaims: z.ZodNumber;
    line: z.ZodString;
}, z.core.$strict>;
export type WikiPageFreshness = z.infer<typeof WikiPageFreshnessSchema>;
/** The sentence under a page's title. Fixed words and short commit ids only. */
export declare function pageFreshnessLine(input: {
    state: WikiPageFreshness["state"];
    pinned: ReadonlyArray<{
        repo: string;
        commit: string;
    }>;
    changedClaims: number;
}): string;
/** The sentence for the whole wiki's top bar. */
export declare function wikiFreshnessLine(input: {
    state: WikiFreshness["state"];
    pinned: ReadonlyArray<{
        repo: string;
        commit: string;
    }>;
    checkedAt?: string | undefined;
    pagesChanged: number;
}): string;
export declare const WikiIndexViewResponseSchema: z.ZodObject<{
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
    freshness: z.ZodObject<{
        state: z.ZodEnum<{
            unknown: "unknown";
            current: "current";
            empty: "empty";
            behind: "behind";
        }>;
        line: z.ZodString;
        pinned: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        head: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>>;
        checkedAt: z.ZodOptional<z.ZodString>;
        pagesChanged: z.ZodNumber;
        pagesRepinned: z.ZodNumber;
        pagesTotal: z.ZodNumber;
        upkeep: z.ZodObject<{
            ran: z.ZodBoolean;
            reason: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiIndexViewResponse = z.infer<typeof WikiIndexViewResponseSchema>;
export declare const WIKI_TREE_GROUPS: readonly ["overview", "architecture", "topics", "repositories", "connections"];
export declare const WIKI_TREE_GROUP_TITLES: Readonly<Record<(typeof WIKI_TREE_GROUPS)[number], string>>;
export interface WikiTreeNode {
    pageId: string;
    kind: z.infer<typeof WikiPageKindSchema>;
    title: string;
    summary: string;
    order: number;
    parentId?: string | undefined;
    attention: "none" | "changed" | "disputed";
    children: WikiTreeNode[];
}
export declare const WikiTreeNodeSchema: z.ZodType<WikiTreeNode>;
export declare const WikiTreeResponseSchema: z.ZodObject<{
    project: z.ZodString;
    state: z.ZodEnum<{
        ready: "ready";
        empty: "empty";
    }>;
    groups: z.ZodArray<z.ZodObject<{
        group: z.ZodEnum<{
            architecture: "architecture";
            repositories: "repositories";
            connections: "connections";
            overview: "overview";
            topics: "topics";
        }>;
        title: z.ZodString;
        nodes: z.ZodArray<z.ZodType<WikiTreeNode, unknown, z.core.$ZodTypeInternals<WikiTreeNode, unknown>>>;
    }, z.core.$strict>>;
    pageCount: z.ZodNumber;
}, z.core.$strict>;
export type WikiTreeResponse = z.infer<typeof WikiTreeResponseSchema>;
/** The tree of a project's pages: groups in a fixed order, repository pages with their module pages under them. A page whose parent is not in the index is a top-level node of its group. Pure. */
export declare function buildWikiTree(project: string, pages: ReadonlyArray<WikiIndexEntry>): WikiTreeResponse;
export declare const WikiSourceMarkSchema: z.ZodObject<{
    n: z.ZodNumber;
    claimId: z.ZodString;
    repo: z.ZodString;
    path: z.ZodString;
    line: z.ZodNumber;
    lineEnd: z.ZodOptional<z.ZodNumber>;
    commit: z.ZodString;
    state: z.ZodEnum<{
        changed: "changed";
        found: "found";
        not_found: "not_found";
    }>;
    flagged: z.ZodBoolean;
    codeHostPath: z.ZodString;
}, z.core.$strict>;
export type WikiSourceMark = z.infer<typeof WikiSourceMarkSchema>;
export declare const WikiPageViewResponseSchema: z.ZodObject<{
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
    contents: z.ZodArray<z.ZodObject<{
        blockId: z.ZodString;
        level: z.ZodUnion<readonly [z.ZodLiteral<2>, z.ZodLiteral<3>]>;
        text: z.ZodString;
    }, z.core.$strict>>;
    marks: z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        claimId: z.ZodString;
        repo: z.ZodString;
        path: z.ZodString;
        line: z.ZodNumber;
        lineEnd: z.ZodOptional<z.ZodNumber>;
        commit: z.ZodString;
        state: z.ZodEnum<{
            changed: "changed";
            found: "found";
            not_found: "not_found";
        }>;
        flagged: z.ZodBoolean;
        codeHostPath: z.ZodString;
    }, z.core.$strict>>;
    blockMarks: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodNumber>>;
    diagrams: z.ZodArray<z.ZodObject<{
        blockId: z.ZodString;
        mermaid: z.ZodString;
        edges: z.ZodArray<z.ZodObject<{
            from: z.ZodString;
            to: z.ZodString;
            label: z.ZodString;
            mark: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    staleBlockIds: z.ZodArray<z.ZodString>;
    freshness: z.ZodObject<{
        state: z.ZodEnum<{
            unknown: "unknown";
            current: "current";
            changed: "changed";
            behind: "behind";
        }>;
        pinned: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        head: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>>;
        checkedAt: z.ZodOptional<z.ZodString>;
        changedClaims: z.ZodNumber;
        totalClaims: z.ZodNumber;
        line: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiPageViewResponse = z.infer<typeof WikiPageViewResponseSchema>;
/** The pieces of a page view that are computed from the page itself (no head, no check): contents, numbered marks, the marks per block and the diagrams' edges. Pure. */
export declare function wikiPageViewParts(read: Pick<WikiPageRead, "page" | "staleBlockIds" | "flags">): Pick<WikiPageViewResponse, "contents" | "marks" | "blockMarks" | "diagrams" | "staleBlockIds">;
export declare const WikiHistoryEntrySchema: z.ZodObject<{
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
    startedBy: z.ZodEnum<{
        Rovara: "Rovara";
        "a person": "a person";
    }>;
    pagesWritten: z.ZodNumber;
    claimsKept: z.ZodNumber;
    claimsDropped: z.ZodNumber;
    spentCents: z.ZodOptional<z.ZodNumber>;
    stopReason: z.ZodOptional<z.ZodEnum<{
        person: "person";
        failed: "failed";
        cap: "cap";
        repo_unreadable: "repo_unreadable";
        no_ai_key: "no_ai_key";
        unpriced_model: "unpriced_model";
    }>>;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiHistoryEntry = z.infer<typeof WikiHistoryEntrySchema>;
export declare const WIKI_HISTORY_MAX = 30;
export declare const WikiHistoryResponseSchema: z.ZodObject<{
    project: z.ZodString;
    builds: z.ZodArray<z.ZodObject<{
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
        startedBy: z.ZodEnum<{
            Rovara: "Rovara";
            "a person": "a person";
        }>;
        pagesWritten: z.ZodNumber;
        claimsKept: z.ZodNumber;
        claimsDropped: z.ZodNumber;
        spentCents: z.ZodOptional<z.ZodNumber>;
        stopReason: z.ZodOptional<z.ZodEnum<{
            person: "person";
            failed: "failed";
            cap: "cap";
            repo_unreadable: "repo_unreadable";
            no_ai_key: "no_ai_key";
            unpriced_model: "unpriced_model";
        }>>;
        repos: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiHistoryResponse = z.infer<typeof WikiHistoryResponseSchema>;
/** `deleted`: a person deleted the wiki; Rovara does not build it again by itself. */
export declare const WIKI_AUTO_STATES: readonly ["not_started", "started", "waiting", "not_applicable", "deleted"];
export declare const WikiEstimateSchema: z.ZodObject<{
    basis: z.ZodEnum<{
        not_measured: "not_measured";
        measured: "measured";
    }>;
    builds: z.ZodNumber;
    perPageCents: z.ZodOptional<z.ZodNumber>;
    pages: z.ZodNumber;
    estimateCents: z.ZodOptional<z.ZodNumber>;
    capCents: z.ZodNumber;
    line: z.ZodString;
}, z.core.$strict>;
export type WikiEstimate = z.infer<typeof WikiEstimateSchema>;
/**
 * What the company's default answers: the choice, who may change it, and the estimate line the new-project step shows beside "Build the wiki automatically?". A new project has no finished build to measure from, so the
 * estimate is the "not measured yet" line with the cap a build would run under.
 */
export declare const WikiAutoDefaultViewSchema: z.ZodObject<{
    on: z.ZodBoolean;
    canManage: z.ZodBoolean;
    question: z.ZodLiteral<"Build the wiki automatically?">;
    estimate: z.ZodObject<{
        basis: z.ZodEnum<{
            not_measured: "not_measured";
            measured: "measured";
        }>;
        builds: z.ZodNumber;
        perPageCents: z.ZodOptional<z.ZodNumber>;
        pages: z.ZodNumber;
        estimateCents: z.ZodOptional<z.ZodNumber>;
        capCents: z.ZodNumber;
        line: z.ZodString;
    }, z.core.$strict>;
    changedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WikiAutoDefaultView = z.infer<typeof WikiAutoDefaultViewSchema>;
export declare const WikiSettingsResponseSchema: z.ZodObject<{
    project: z.ZodString;
    canManage: z.ZodBoolean;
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
        startedBy: z.ZodEnum<{
            Rovara: "Rovara";
            "a person": "a person";
        }>;
        pagesWritten: z.ZodNumber;
        claimsKept: z.ZodNumber;
        claimsDropped: z.ZodNumber;
        spentCents: z.ZodOptional<z.ZodNumber>;
        stopReason: z.ZodOptional<z.ZodEnum<{
            person: "person";
            failed: "failed";
            cap: "cap";
            repo_unreadable: "repo_unreadable";
            no_ai_key: "no_ai_key";
            unpriced_model: "unpriced_model";
        }>>;
        repos: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        report: z.ZodObject<{
            pagesPlanned: z.ZodOptional<z.ZodNumber>;
            pagesWritten: z.ZodNumber;
            claimsKept: z.ZodNumber;
            claimsDropped: z.ZodNumber;
            skipped: z.ZodNumber;
            endWord: z.ZodOptional<z.ZodEnum<{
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
        }, z.core.$strict>;
    }, z.core.$strict>>;
    freshness: z.ZodObject<{
        state: z.ZodEnum<{
            unknown: "unknown";
            current: "current";
            empty: "empty";
            behind: "behind";
        }>;
        line: z.ZodString;
        pinned: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>;
        head: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>>>;
        checkedAt: z.ZodOptional<z.ZodString>;
        pagesChanged: z.ZodNumber;
        pagesRepinned: z.ZodNumber;
        pagesTotal: z.ZodNumber;
        upkeep: z.ZodObject<{
            ran: z.ZodBoolean;
            reason: z.ZodOptional<z.ZodString>;
            at: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>;
    agents: z.ZodObject<{
        on: z.ZodBoolean;
    }, z.core.$strict>;
    autoSwitch: z.ZodObject<{
        on: z.ZodBoolean;
        label: z.ZodLiteral<"Build and keep this project's wiki up to date automatically">;
        who: z.ZodLiteral<"Company owners and admins, and this project's admins, can change this.">;
    }, z.core.$strict>;
    upkeep: z.ZodObject<{
        on: z.ZodBoolean;
        ran: z.ZodBoolean;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    auto: z.ZodObject<{
        state: z.ZodEnum<{
            not_started: "not_started";
            not_applicable: "not_applicable";
            waiting: "waiting";
            started: "started";
            deleted: "deleted";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    estimate: z.ZodObject<{
        basis: z.ZodEnum<{
            not_measured: "not_measured";
            measured: "measured";
        }>;
        builds: z.ZodNumber;
        perPageCents: z.ZodOptional<z.ZodNumber>;
        pages: z.ZodNumber;
        estimateCents: z.ZodOptional<z.ZodNumber>;
        capCents: z.ZodNumber;
        line: z.ZodString;
    }, z.core.$strict>;
    readers: z.ZodLiteral<"Everyone with a role on this project can read the wiki.">;
}, z.core.$strict>;
export type WikiSettingsResponse = z.infer<typeof WikiSettingsResponseSchema>;
export declare const WIKI_READERS_LINE: "Everyone with a role on this project can read the wiki.";
