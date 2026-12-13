import { z } from "zod";
import { type OrgId } from "./browser-ids.js";
/** The worker lists this when it can take `wikiContext`. In `WORKER_INVOCATION_FEATURES`; an older worker is sent none, which is safe (the task runs as without the wiki). */
export declare const WIKI_AGENT_FEATURE: "task.wikiContext.v1";
/** The folder (in the workspace root, beside the repositories and in none of them) the pages are placed in, read-only. */
export declare const WIKI_AGENT_FOLDER = "agentx-wiki";
export declare const WIKI_AGENT_PAGES_FOLDER = "pages";
export declare const WIKI_AGENT_INDEX_FILE = "AGENTX-WIKI.md";
/** The index in every step's prompt stays within this many bytes. */
export declare const WIKI_AGENT_INDEX_MAX_BYTES: number;
/** The fixed instruction every step gets with the index. */
export declare const WIKI_AGENT_INSTRUCTION = "The wiki is a map written by a machine. Use it to choose where to look. Confirm in the code. If they disagree, the code wins.";
/** The mark on a paragraph whose cited file changed since the page was written (or could not be checked now). */
export declare const WIKI_STALE_MARK = "[may be out of date]";
export declare const wikiModeAllows: (mode: string | undefined) => boolean;
export declare const WIKI_AGENT_LIMITS: {
    /** Pages in one delivery. */
    readonly pages: 40;
    /** Approved notes shown at the top of one page. */
    readonly notesPerPage: 10;
    /** The whole `wikiContext`, as JSON, in UTF-8 bytes (the broker stops adding pages before this; the schema refuses more). */
    readonly contextBytes: number;
    /** A page with more than this share of its cited paragraphs out of date is not given at all ("pages mostly out of date" never reach an agent). */
    readonly mostlyStaleShare: 0.5;
};
/** A claim as the agent's copy needs it: the places it came from (for the re-check at the task's base commit). The sentence itself is in the block that rests on it. */
export declare const WikiAgentClaimSchema: z.ZodObject<{
    claimId: z.ZodString;
    source: z.ZodEnum<{
        changed: "changed";
        found: "found";
    }>;
    citations: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        line: z.ZodNumber;
        lineEnd: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiAgentClaim = z.infer<typeof WikiAgentClaimSchema>;
export declare const WikiAgentPageSchema: z.ZodObject<{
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
        source: z.ZodEnum<{
            changed: "changed";
            found: "found";
        }>;
        citations: z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            line: z.ZodNumber;
            lineEnd: z.ZodOptional<z.ZodNumber>;
            quote: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    notes: z.ZodArray<z.ZodObject<{
        noteId: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
    staleBlockIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type WikiAgentPage = z.infer<typeof WikiAgentPageSchema>;
export declare const WikiContextSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    project: z.ZodString;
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
            source: z.ZodEnum<{
                changed: "changed";
                found: "found";
            }>;
            citations: z.ZodArray<z.ZodObject<{
                repo: z.ZodString;
                path: z.ZodString;
                commit: z.ZodString;
                line: z.ZodNumber;
                lineEnd: z.ZodOptional<z.ZodNumber>;
                quote: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        notes: z.ZodArray<z.ZodObject<{
            noteId: z.ZodString;
            text: z.ZodString;
        }, z.core.$strict>>;
        staleBlockIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
    leftOut: z.ZodNumber;
}, z.core.$strict>;
export type WikiContext = z.infer<typeof WikiContextSchema>;
/** Why a delivered page was not placed for the agent. */
export declare const WIKI_DROP_REASONS: readonly ["mostly_out_of_date", "not_readable"];
export declare const WikiReadReportSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    project: z.ZodString;
    phase: z.ZodEnum<{
        read: "read";
        given: "given";
    }>;
    pages: z.ZodArray<z.ZodObject<{
        pageId: z.ZodString;
        stale: z.ZodNumber;
    }, z.core.$strict>>;
    dropped: z.ZodArray<z.ZodObject<{
        pageId: z.ZodString;
        reason: z.ZodEnum<{
            mostly_out_of_date: "mostly_out_of_date";
            not_readable: "not_readable";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiReadReport = z.infer<typeof WikiReadReportSchema>;
/** The progress-event field the worker carries its report in: `{ wikiReadReport: <report> }`. */
export declare const WIKI_READ_REPORT_FIELD = "wikiReadReport";
/** The report in a worker progress payload, or undefined for anything else (a malformed report is dropped whole, never partly used). */
export declare function wikiReadReportOfProgress(payload: unknown): WikiReadReport | undefined;
export interface WikiUseKey {
    pk: string;
    sk: string;
}
/** `ORG#<company>#WIKIUSE#<project>`: the project's switch and the per-task page reports. The company purge removes it by its `ORG#<company>#` prefix. */
export declare function wikiUsePartition(orgId: OrgId, project: string): string;
/** The project's "Give the wiki to agents" switch row. Absent means: ON once the project has a good build. */
export declare const wikiAgentSwitchKey: (orgId: OrgId, project: string) => WikiUseKey;
/** What one task's agents were given and read of this project's wiki (keyed company, project and task). */
export declare const wikiUseKey: (orgId: OrgId, project: string, taskId: string) => WikiUseKey;
/** The sort prefix of the task rows, for a delete or a list. */
export declare const WIKI_USE_TASK_PREFIX = "TASK#";
/** The delivery ref: which task and stage an operation's wiki was built for (so the report is filed under the right task). `ORG#<company>#WIKIUSE#<project>` / `OP#<operation>`. */
export declare const wikiUseRefKey: (orgId: OrgId, project: string, operationId: string) => WikiUseKey;
export declare function wikiUseRowKey(orgId: OrgId, project: string, sk: string): WikiUseKey;
export declare const WikiAgentSwitchRowSchema: z.ZodObject<{
    companyId: z.ZodString;
    project: z.ZodString;
    entityType: z.ZodLiteral<"WIKI_AGENT_SWITCH">;
    on: z.ZodBoolean;
    changedAt: z.ZodString;
}, z.core.$loose>;
export declare const WikiUseRowSchema: z.ZodObject<{
    companyId: z.ZodString;
    project: z.ZodString;
    entityType: z.ZodLiteral<"WIKI_AGENT_USE">;
    taskId: z.ZodString;
    given: z.ZodArray<z.ZodString>;
    read: z.ZodArray<z.ZodString>;
    updatedAt: z.ZodString;
}, z.core.$loose>;
export declare const WikiUseRefRowSchema: z.ZodObject<{
    companyId: z.ZodString;
    project: z.ZodString;
    entityType: z.ZodLiteral<"WIKI_AGENT_USE_REF">;
    taskId: z.ZodString;
    operationId: z.ZodString;
}, z.core.$loose>;
