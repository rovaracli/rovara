import { z } from "zod";
export declare const LOADED_KNOWLEDGE_STAGES: readonly ["understand", "plan", "plan_check", "build", "review"];
export declare const LoadedKnowledgeStageSchema: z.ZodEnum<{
    plan: "plan";
    build: "build";
    review: "review";
    plan_check: "plan_check";
    understand: "understand";
}>;
export type LoadedKnowledgeStage = z.infer<typeof LoadedKnowledgeStageSchema>;
/** The most items one record lists: loaded ones first, then what was left out. */
export declare const MAX_LOADED_KNOWLEDGE_ITEMS = 300;
/**
 * The most bytes a record's JSON may take. A worker event is bounded at 64 KiB and a larger payload is dropped whole, so the record is cut
 * well inside that (the event carries a little more than the record, and credential redaction can lengthen strings).
 */
export declare const MAX_LOADED_KNOWLEDGE_BYTES: number;
export declare const LoadedKnowledgeRoleSchema: z.ZodEnum<{
    CRITIC: "CRITIC";
    SECURITY: "SECURITY";
}>;
export declare const LoadedKnowledgeWhySchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"always">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"required">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"matched">;
    detail: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"named">;
    detail: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"read_by_tool">;
}, z.core.$strict>], "kind">;
/** The fixed reasons a rule was left out. Text from a file never becomes a reason. */
export declare const LoadedKnowledgeSkipReasonSchema: z.ZodEnum<{
    too_large: "too_large";
    unreadable: "unreadable";
    not_requested: "not_requested";
    duplicate: "duplicate";
    symlink: "symlink";
    bad_front_matter: "bad_front_matter";
    not_matched: "not_matched";
    excluded_stage: "excluded_stage";
    over_budget: "over_budget";
    not_in_plan_set: "not_in_plan_set";
    found_not_run: "found_not_run";
    overridden: "overridden";
}>;
export declare const LoadedKnowledgeItemSchema: z.ZodObject<{
    layer: z.ZodEnum<{
        meta: "meta";
        project: "project";
        company: "company";
        repo: "repo";
        group: "group";
        folder: "folder";
    }>;
    repo: z.ZodOptional<z.ZodString>;
    path: z.ZodOptional<z.ZodString>;
    scopeDir: z.ZodString;
    format: z.ZodString;
    activation: z.ZodOptional<z.ZodEnum<{
        auto: "auto";
        always: "always";
        manual: "manual";
        fileMatch: "fileMatch";
    }>>;
    patterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
    name: z.ZodOptional<z.ZodString>;
    bytes: z.ZodNumber;
    digest: z.ZodOptional<z.ZodString>;
    fileDigest: z.ZodOptional<z.ZodString>;
    readAt: z.ZodOptional<z.ZodEnum<{
        base: "base";
        working: "working";
        knowledgeCommit: "knowledgeCommit";
    }>>;
    locked: z.ZodOptional<z.ZodLiteral<true>>;
    status: z.ZodEnum<{
        skipped: "skipped";
        available: "available";
        loaded: "loaded";
    }>;
    why: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"always">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"required">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"matched">;
        detail: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"named">;
        detail: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"read_by_tool">;
    }, z.core.$strict>], "kind">>;
    reason: z.ZodOptional<z.ZodEnum<{
        too_large: "too_large";
        unreadable: "unreadable";
        not_requested: "not_requested";
        duplicate: "duplicate";
        symlink: "symlink";
        bad_front_matter: "bad_front_matter";
        not_matched: "not_matched";
        excluded_stage: "excluded_stage";
        over_budget: "over_budget";
        not_in_plan_set: "not_in_plan_set";
        found_not_run: "found_not_run";
        overridden: "overridden";
    }>>;
}, z.core.$strict>;
export type LoadedKnowledgeItem = z.infer<typeof LoadedKnowledgeItemSchema>;
export declare const LoadedKnowledgeManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        review: "review";
        plan_check: "plan_check";
        understand: "understand";
    }>;
    role: z.ZodOptional<z.ZodEnum<{
        CRITIC: "CRITIC";
        SECURITY: "SECURITY";
    }>>;
    recordTruncated: z.ZodOptional<z.ZodLiteral<true>>;
    metaRepo: z.ZodOptional<z.ZodObject<{
        name: z.ZodString;
        knowledgeCommit: z.ZodString;
    }, z.core.$strict>>;
    repos: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        commit: z.ZodOptional<z.ZodString>;
        readAt: z.ZodEnum<{
            base: "base";
            working: "working";
        }>;
    }, z.core.$strict>>;
    items: z.ZodArray<z.ZodObject<{
        layer: z.ZodEnum<{
            meta: "meta";
            project: "project";
            company: "company";
            repo: "repo";
            group: "group";
            folder: "folder";
        }>;
        repo: z.ZodOptional<z.ZodString>;
        path: z.ZodOptional<z.ZodString>;
        scopeDir: z.ZodString;
        format: z.ZodString;
        activation: z.ZodOptional<z.ZodEnum<{
            auto: "auto";
            always: "always";
            manual: "manual";
            fileMatch: "fileMatch";
        }>>;
        patterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
        name: z.ZodOptional<z.ZodString>;
        bytes: z.ZodNumber;
        digest: z.ZodOptional<z.ZodString>;
        fileDigest: z.ZodOptional<z.ZodString>;
        readAt: z.ZodOptional<z.ZodEnum<{
            base: "base";
            working: "working";
            knowledgeCommit: "knowledgeCommit";
        }>>;
        locked: z.ZodOptional<z.ZodLiteral<true>>;
        status: z.ZodEnum<{
            skipped: "skipped";
            available: "available";
            loaded: "loaded";
        }>;
        why: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"always">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"required">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"matched">;
            detail: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"named">;
            detail: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"read_by_tool">;
        }, z.core.$strict>], "kind">>;
        reason: z.ZodOptional<z.ZodEnum<{
            too_large: "too_large";
            unreadable: "unreadable";
            not_requested: "not_requested";
            duplicate: "duplicate";
            symlink: "symlink";
            bad_front_matter: "bad_front_matter";
            not_matched: "not_matched";
            excluded_stage: "excluded_stage";
            over_budget: "over_budget";
            not_in_plan_set: "not_in_plan_set";
            found_not_run: "found_not_run";
            overridden: "overridden";
        }>>;
    }, z.core.$strict>>;
    omitted: z.ZodObject<{
        skipped: z.ZodNumber;
        available: z.ZodNumber;
        loaded: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    skills: z.ZodArray<z.ZodObject<{
        source: z.ZodLiteral<"meta">;
        repo: z.ZodString;
        path: z.ZodString;
        commit: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>;
    skippedSkills: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        reason: z.ZodEnum<{
            too_large: "too_large";
            digest_mismatch: "digest_mismatch";
            unreadable: "unreadable";
            not_pinned: "not_pinned";
            over_cap: "over_cap";
            symlink: "symlink";
            bad_front_matter: "bad_front_matter";
            bad_name: "bad_name";
            duplicate_name: "duplicate_name";
        }>;
    }, z.core.$strict>>;
    sources: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        count: z.ZodNumber;
    }, z.core.$strict>>;
    budget: z.ZodObject<{
        alwaysOnBytes: z.ZodNumber;
        alwaysOnLimitBytes: z.ZodNumber;
        additionsBytes: z.ZodNumber;
        additionsLimitBytes: z.ZodNumber;
        skipped: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type LoadedKnowledgeManifest = z.infer<typeof LoadedKnowledgeManifestSchema>;
/** The progress-event field the worker carries a record in: `{ loadedKnowledge: <manifest> }`. */
export declare const LOADED_KNOWLEDGE_EVENT_FIELD = "loadedKnowledge";
/** The manifest in a worker progress payload, or undefined for anything else (including a malformed one: it is dropped, never partly stored). */
export declare function loadedKnowledgeOfProgress(payload: unknown): LoadedKnowledgeManifest | undefined;
export declare const LoadedKnowledgeStageRecordSchema: z.ZodObject<{
    stage: z.ZodEnum<{
        plan: "plan";
        build: "build";
        review: "review";
        plan_check: "plan_check";
        understand: "understand";
    }>;
    operationId: z.ZodString;
    recordedAt: z.ZodString;
    role: z.ZodOptional<z.ZodEnum<{
        CRITIC: "CRITIC";
        SECURITY: "SECURITY";
    }>>;
    manifest: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            review: "review";
            plan_check: "plan_check";
            understand: "understand";
        }>;
        role: z.ZodOptional<z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>>;
        recordTruncated: z.ZodOptional<z.ZodLiteral<true>>;
        metaRepo: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            knowledgeCommit: z.ZodString;
        }, z.core.$strict>>;
        repos: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            commit: z.ZodOptional<z.ZodString>;
            readAt: z.ZodEnum<{
                base: "base";
                working: "working";
            }>;
        }, z.core.$strict>>;
        items: z.ZodArray<z.ZodObject<{
            layer: z.ZodEnum<{
                meta: "meta";
                project: "project";
                company: "company";
                repo: "repo";
                group: "group";
                folder: "folder";
            }>;
            repo: z.ZodOptional<z.ZodString>;
            path: z.ZodOptional<z.ZodString>;
            scopeDir: z.ZodString;
            format: z.ZodString;
            activation: z.ZodOptional<z.ZodEnum<{
                auto: "auto";
                always: "always";
                manual: "manual";
                fileMatch: "fileMatch";
            }>>;
            patterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
            name: z.ZodOptional<z.ZodString>;
            bytes: z.ZodNumber;
            digest: z.ZodOptional<z.ZodString>;
            fileDigest: z.ZodOptional<z.ZodString>;
            readAt: z.ZodOptional<z.ZodEnum<{
                base: "base";
                working: "working";
                knowledgeCommit: "knowledgeCommit";
            }>>;
            locked: z.ZodOptional<z.ZodLiteral<true>>;
            status: z.ZodEnum<{
                skipped: "skipped";
                available: "available";
                loaded: "loaded";
            }>;
            why: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                kind: z.ZodLiteral<"always">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"required">;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"matched">;
                detail: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"named">;
                detail: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"read_by_tool">;
            }, z.core.$strict>], "kind">>;
            reason: z.ZodOptional<z.ZodEnum<{
                too_large: "too_large";
                unreadable: "unreadable";
                not_requested: "not_requested";
                duplicate: "duplicate";
                symlink: "symlink";
                bad_front_matter: "bad_front_matter";
                not_matched: "not_matched";
                excluded_stage: "excluded_stage";
                over_budget: "over_budget";
                not_in_plan_set: "not_in_plan_set";
                found_not_run: "found_not_run";
                overridden: "overridden";
            }>>;
        }, z.core.$strict>>;
        omitted: z.ZodObject<{
            skipped: z.ZodNumber;
            available: z.ZodNumber;
            loaded: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        skills: z.ZodArray<z.ZodObject<{
            source: z.ZodLiteral<"meta">;
            repo: z.ZodString;
            path: z.ZodString;
            commit: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>>;
        skippedSkills: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            reason: z.ZodEnum<{
                too_large: "too_large";
                digest_mismatch: "digest_mismatch";
                unreadable: "unreadable";
                not_pinned: "not_pinned";
                over_cap: "over_cap";
                symlink: "symlink";
                bad_front_matter: "bad_front_matter";
                bad_name: "bad_name";
                duplicate_name: "duplicate_name";
            }>;
        }, z.core.$strict>>;
        sources: z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            count: z.ZodNumber;
        }, z.core.$strict>>;
        budget: z.ZodObject<{
            alwaysOnBytes: z.ZodNumber;
            alwaysOnLimitBytes: z.ZodNumber;
            additionsBytes: z.ZodNumber;
            additionsLimitBytes: z.ZodNumber;
            skipped: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strip>;
export declare const LoadedKnowledgeResponseReaderSchema: z.ZodObject<{
    stages: z.ZodArray<z.ZodObject<{
        stage: z.ZodEnum<{
            plan: "plan";
            build: "build";
            review: "review";
            plan_check: "plan_check";
            understand: "understand";
        }>;
        operationId: z.ZodString;
        recordedAt: z.ZodString;
        role: z.ZodOptional<z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>>;
        manifest: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            stage: z.ZodEnum<{
                plan: "plan";
                build: "build";
                review: "review";
                plan_check: "plan_check";
                understand: "understand";
            }>;
            role: z.ZodOptional<z.ZodEnum<{
                CRITIC: "CRITIC";
                SECURITY: "SECURITY";
            }>>;
            recordTruncated: z.ZodOptional<z.ZodLiteral<true>>;
            metaRepo: z.ZodOptional<z.ZodObject<{
                name: z.ZodString;
                knowledgeCommit: z.ZodString;
            }, z.core.$strict>>;
            repos: z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                commit: z.ZodOptional<z.ZodString>;
                readAt: z.ZodEnum<{
                    base: "base";
                    working: "working";
                }>;
            }, z.core.$strict>>;
            items: z.ZodArray<z.ZodObject<{
                layer: z.ZodEnum<{
                    meta: "meta";
                    project: "project";
                    company: "company";
                    repo: "repo";
                    group: "group";
                    folder: "folder";
                }>;
                repo: z.ZodOptional<z.ZodString>;
                path: z.ZodOptional<z.ZodString>;
                scopeDir: z.ZodString;
                format: z.ZodString;
                activation: z.ZodOptional<z.ZodEnum<{
                    auto: "auto";
                    always: "always";
                    manual: "manual";
                    fileMatch: "fileMatch";
                }>>;
                patterns: z.ZodOptional<z.ZodArray<z.ZodString>>;
                name: z.ZodOptional<z.ZodString>;
                bytes: z.ZodNumber;
                digest: z.ZodOptional<z.ZodString>;
                fileDigest: z.ZodOptional<z.ZodString>;
                readAt: z.ZodOptional<z.ZodEnum<{
                    base: "base";
                    working: "working";
                    knowledgeCommit: "knowledgeCommit";
                }>>;
                locked: z.ZodOptional<z.ZodLiteral<true>>;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    available: "available";
                    loaded: "loaded";
                }>;
                why: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    kind: z.ZodLiteral<"always">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"required">;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"matched">;
                    detail: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"named">;
                    detail: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    kind: z.ZodLiteral<"read_by_tool">;
                }, z.core.$strict>], "kind">>;
                reason: z.ZodOptional<z.ZodEnum<{
                    too_large: "too_large";
                    unreadable: "unreadable";
                    not_requested: "not_requested";
                    duplicate: "duplicate";
                    symlink: "symlink";
                    bad_front_matter: "bad_front_matter";
                    not_matched: "not_matched";
                    excluded_stage: "excluded_stage";
                    over_budget: "over_budget";
                    not_in_plan_set: "not_in_plan_set";
                    found_not_run: "found_not_run";
                    overridden: "overridden";
                }>>;
            }, z.core.$strict>>;
            omitted: z.ZodObject<{
                skipped: z.ZodNumber;
                available: z.ZodNumber;
                loaded: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>;
            skills: z.ZodArray<z.ZodObject<{
                source: z.ZodLiteral<"meta">;
                repo: z.ZodString;
                path: z.ZodString;
                commit: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>>;
            skippedSkills: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                reason: z.ZodEnum<{
                    too_large: "too_large";
                    digest_mismatch: "digest_mismatch";
                    unreadable: "unreadable";
                    not_pinned: "not_pinned";
                    over_cap: "over_cap";
                    symlink: "symlink";
                    bad_front_matter: "bad_front_matter";
                    bad_name: "bad_name";
                    duplicate_name: "duplicate_name";
                }>;
            }, z.core.$strict>>;
            sources: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                count: z.ZodNumber;
            }, z.core.$strict>>;
            budget: z.ZodObject<{
                alwaysOnBytes: z.ZodNumber;
                alwaysOnLimitBytes: z.ZodNumber;
                additionsBytes: z.ZodNumber;
                additionsLimitBytes: z.ZodNumber;
                skipped: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type LoadedKnowledgeResponse = z.infer<typeof LoadedKnowledgeResponseReaderSchema>;
export declare const LoadedKnowledgeTextReaderSchema: z.ZodUnion<readonly [z.ZodObject<{
    available: z.ZodLiteral<true>;
    repo: z.ZodString;
    path: z.ZodString;
    commit: z.ZodString;
    truncated: z.ZodBoolean;
    text: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    available: z.ZodLiteral<false>;
    reason: z.ZodEnum<{
        changed: "changed";
        unreadable: "unreadable";
        not_kept: "not_kept";
    }>;
}, z.core.$strip>]>;
export type LoadedKnowledgeText = z.infer<typeof LoadedKnowledgeTextReaderSchema>;
