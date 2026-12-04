import { z } from "zod";
import type { WorkflowReviewFinding } from "./task-workflow.js";
/** The stages that may consult a source. Build (IMPLEMENT) is deliberately absent. */
export declare const CONTEXT_SOURCE_STAGES: readonly ["UNDERSTAND", "PLAN", "PLAN_CRITIQUE", "REVIEW"];
export declare const ContextSourceStageSchema: z.ZodEnum<{
    REVIEW: "REVIEW";
    UNDERSTAND: "UNDERSTAND";
    PLAN: "PLAN";
    PLAN_CRITIQUE: "PLAN_CRITIQUE";
}>;
export type ContextSourceStage = z.infer<typeof ContextSourceStageSchema>;
/** Whether a worker mode (or workflow mode) may use context sources. Anything else, IMPLEMENT included, may not. */
export declare function isContextSourceStage(mode: unknown): mode is ContextSourceStage;
/** A short lower-case name that is safe inside a tool name (`src_<id>_<tool>`); it has no underscore, so the split is unambiguous. */
export declare const ContextSourceIdSchema: z.ZodString;
export declare const CONTEXT_SOURCE_LIMITS: {
    readonly sourcesPerProject: 16;
    readonly toolsPerSource: 16;
    readonly callsPerStage: 25;
    readonly bytesPerResult: number;
    readonly bytesPerStage: number;
    readonly argumentBytes: 1024;
};
export declare const ContextToolRoleSchema: z.ZodEnum<{
    search: "search";
    read: "read";
    status: "status";
}>;
export type ContextToolRole = z.infer<typeof ContextToolRoleSchema>;
/**
 * One tool an admin ticked. `schemaHash` is the hash of the tool's name, input schema and annotations when it was ticked: a source tool that changes
 * is disabled until an admin ticks it again. `attestedReadOnly` is set only when a tool had no read-only annotation and a second admin confirmed it.
 */
export declare const ContextSourceToolSchema: z.ZodObject<{
    upstreamName: z.ZodString;
    role: z.ZodEnum<{
        search: "search";
        read: "read";
        status: "status";
    }>;
    schemaHash: z.ZodString;
    attestedReadOnly: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ContextSourceTool = z.infer<typeof ContextSourceToolSchema>;
/** Who may see quoted content. `citations_only` shows the title, the link and Rovara's one-line summary to everyone and the quote to nobody. */
export declare const QuoteVisibilitySchema: z.ZodEnum<{
    source_acl: "source_acl";
    project_members: "project_members";
    citations_only: "citations_only";
}>;
export type QuoteVisibility = z.infer<typeof QuoteVisibilitySchema>;
export declare const SourceRetentionSchema: z.ZodEnum<{
    live_only: "live_only";
    team_record: "team_record";
}>;
export type SourceRetention = z.infer<typeof SourceRetentionSchema>;
/**
 * Where a source's tools come from: an org connection (`access` must be `read`), or an MCP server an admin approved in the server registry (a private HTTP
 * endpoint on the install allow-list, or a stdio server run by the MCP host). Neither holds a secret here.
 */
export declare const ContextSourceServerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"connection">;
    connectionId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"registered_server">;
    serverId: z.ZodString;
}, z.core.$strict>], "kind">;
export type ContextSourceServer = z.infer<typeof ContextSourceServerSchema>;
export declare const ContextSourceSchema: z.ZodObject<{
    sourceId: z.ZodString;
    label: z.ZodString;
    system: z.ZodOptional<z.ZodString>;
    server: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"connection">;
        connectionId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"registered_server">;
        serverId: z.ZodString;
    }, z.core.$strict>], "kind">;
    tools: z.ZodArray<z.ZodObject<{
        upstreamName: z.ZodString;
        role: z.ZodEnum<{
            search: "search";
            read: "read";
            status: "status";
        }>;
        schemaHash: z.ZodString;
        attestedReadOnly: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    stages: z.ZodArray<z.ZodEnum<{
        REVIEW: "REVIEW";
        UNDERSTAND: "UNDERSTAND";
        PLAN: "PLAN";
        PLAN_CRITIQUE: "PLAN_CRITIQUE";
    }>>;
    quotes: z.ZodEnum<{
        source_acl: "source_acl";
        project_members: "project_members";
        citations_only: "citations_only";
    }>;
    retention: z.ZodEnum<{
        live_only: "live_only";
        team_record: "team_record";
    }>;
    limits: z.ZodObject<{
        callsPerStage: z.ZodInt;
        bytesPerResult: z.ZodInt;
        bytesPerStage: z.ZodInt;
    }, z.core.$strict>;
    liveFacts: z.ZodArray<z.ZodString>;
    sendCodeSnippets: z.ZodBoolean;
}, z.core.$strict>;
export type ContextSource = z.infer<typeof ContextSourceSchema>;
/** The project's list of sources, kept with a revision so a stale write is refused. */
export declare const ContextSourcesDocumentSchema: z.ZodObject<{
    revision: z.ZodInt;
    sources: z.ZodArray<z.ZodObject<{
        sourceId: z.ZodString;
        label: z.ZodString;
        system: z.ZodOptional<z.ZodString>;
        server: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"connection">;
            connectionId: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"registered_server">;
            serverId: z.ZodString;
        }, z.core.$strict>], "kind">;
        tools: z.ZodArray<z.ZodObject<{
            upstreamName: z.ZodString;
            role: z.ZodEnum<{
                search: "search";
                read: "read";
                status: "status";
            }>;
            schemaHash: z.ZodString;
            attestedReadOnly: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        stages: z.ZodArray<z.ZodEnum<{
            REVIEW: "REVIEW";
            UNDERSTAND: "UNDERSTAND";
            PLAN: "PLAN";
            PLAN_CRITIQUE: "PLAN_CRITIQUE";
        }>>;
        quotes: z.ZodEnum<{
            source_acl: "source_acl";
            project_members: "project_members";
            citations_only: "citations_only";
        }>;
        retention: z.ZodEnum<{
            live_only: "live_only";
            team_record: "team_record";
        }>;
        limits: z.ZodObject<{
            callsPerStage: z.ZodInt;
            bytesPerResult: z.ZodInt;
            bytesPerStage: z.ZodInt;
        }, z.core.$strict>;
        liveFacts: z.ZodArray<z.ZodString>;
        sendCodeSnippets: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ContextSourcesDocument = z.infer<typeof ContextSourcesDocumentSchema>;
/** The name of the tool that asks every allowed `search` tool and the Team record at once. */
export declare const SEARCH_TEAM_KNOWLEDGE_TOOL = "search_team_knowledge";
export declare const ContextToolPresentationSchema: z.ZodObject<{
    name: z.ZodString;
    sourceId: z.ZodString;
    upstreamName: z.ZodString;
    role: z.ZodEnum<{
        search: "search";
        read: "read";
        status: "status";
    }>;
    description: z.ZodString;
    inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export type ContextToolPresentation = z.infer<typeof ContextToolPresentationSchema>;
export declare const ContextToolCatalogSchema: z.ZodObject<{
    sources: z.ZodArray<z.ZodObject<{
        sourceId: z.ZodString;
        label: z.ZodString;
        quotes: z.ZodEnum<{
            source_acl: "source_acl";
            project_members: "project_members";
            citations_only: "citations_only";
        }>;
    }, z.core.$strict>>;
    tools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        sourceId: z.ZodString;
        upstreamName: z.ZodString;
        role: z.ZodEnum<{
            search: "search";
            read: "read";
            status: "status";
        }>;
        description: z.ZodString;
        inputSchema: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>>;
    searchTeamKnowledge: z.ZodBoolean;
    unavailable: z.ZodArray<z.ZodString>;
    disabled: z.ZodArray<z.ZodObject<{
        sourceId: z.ZodString;
        tool: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ContextToolCatalog = z.infer<typeof ContextToolCatalogSchema>;
export declare const ContextToolCallRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    tool: z.ZodString;
    arguments: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export type ContextToolCallRequest = z.infer<typeof ContextToolCallRequestSchema>;
export declare const CitationStandingSchema: z.ZodEnum<{
    member: "member";
    outsider: "outsider";
    bot: "bot";
}>;
export type CitationStanding = z.infer<typeof CitationStandingSchema>;
/** A source item a stage used. It holds no quote: the text lives only in the short-lived blob store. */
export declare const CitationSchema: z.ZodObject<{
    sourceId: z.ZodString;
    itemRef: z.ZodString;
    title: z.ZodString;
    url: z.ZodOptional<z.ZodString>;
    fetchedAt: z.ZodString;
    digest: z.ZodString;
    standing: z.ZodEnum<{
        member: "member";
        outsider: "outsider";
        bot: "bot";
    }>;
}, z.core.$strict>;
export type Citation = z.infer<typeof CitationSchema>;
export declare const ContextToolCallResponseSchema: z.ZodObject<{
    status: z.ZodEnum<{
        UNAVAILABLE: "UNAVAILABLE";
        OK: "OK";
        REFUSED: "REFUSED";
    }>;
    text: z.ZodString;
    citations: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sourceId: z.ZodString;
        itemRef: z.ZodString;
        title: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
        fetchedAt: z.ZodString;
        digest: z.ZodString;
        standing: z.ZodEnum<{
            member: "member";
            outsider: "outsider";
            bot: "bot";
        }>;
    }, z.core.$strict>>>;
    truncated: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ContextToolCallResponse = z.infer<typeof ContextToolCallResponseSchema>;
/** Systems whose terms forbid keeping or showing their text (Slack's API terms, CONTEXT decision 4). */
export declare const QUOTE_FORBIDDEN_SYSTEMS: readonly string[];
export declare function isQuoteForbiddenSystem(system: string | undefined): boolean;
/** Company-run installs: `citations_only` until a per-user check exists for the source. Hosted: `project_members`. Slack: always `citations_only`. */
export declare function defaultQuoteVisibility(edition: "enterprise" | "public", system?: string): QuoteVisibility;
/** The retention a source starts with. Slack is always `live_only`; everything else follows the Team record's per-source setting. */
export declare function defaultSourceRetention(system?: string): SourceRetention;
export declare const DEFAULT_CONTEXT_SOURCE_LIMITS: {
    readonly callsPerStage: 25;
    readonly bytesPerResult: number;
    readonly bytesPerStage: number;
};
/** `text` without hidden characters (newline and tab stay), CRLF folded to a newline, and how many were removed. */
export declare function stripHiddenCharacters(text: string): {
    text: string;
    removed: number;
};
/** `[Tracker ABC-123]`: a source's label, a space, and the item's reference. The label may have spaces (`[Team wiki PAGE-12]` reads the last word as the reference). */
export declare const CITATION_MARKER: RegExp;
export declare const SOURCE_ONLY_NOTE = " (cites a source only, with no code or test, so it does not block)";
/**
 * A review finding that cites a source (`[Tracker ABC-123]`) must also point at code or a test (`file`). One that does not is kept but made advisory, so it is read and
 * cannot block the change. Only the finding's own words are changed; its citation stays. A review's approval is never derived from a source: nothing here turns a
 * finding into a pass, and nothing turns a pass into one because a source said so.
 */
export declare function downgradeSourceOnlyFindings(findings: readonly WorkflowReviewFinding[], sources: readonly {
    label: string;
}[]): WorkflowReviewFinding[];
