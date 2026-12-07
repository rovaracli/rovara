import { z } from "zod";
/** Why Understand says a task does or doesn't need design review. Fixed codes; the plain line beside them is model words, shown through plainLine. */
export declare const DESIGN_REASONS: readonly ["new_api", "api_change", "data_model", "cross_repo_or_service", "new_dependency", "auth", "money", "pii", "infrastructure", "small_change", "bug_fix"];
export declare const DesignReasonSchema: z.ZodEnum<{
    auth: "auth";
    money: "money";
    infrastructure: "infrastructure";
    new_api: "new_api";
    api_change: "api_change";
    data_model: "data_model";
    cross_repo_or_service: "cross_repo_or_service";
    new_dependency: "new_dependency";
    pii: "pii";
    small_change: "small_change";
    bug_fix: "bug_fix";
}>;
export type DesignReason = z.infer<typeof DesignReasonSchema>;
export declare const DESIGN_REASONS_MAX = 4;
export declare const DESIGN_NOTE_MAX = 200;
/** A design touching any of these needs the project's high-risk approver (3.8). Code decides this; model text can only add reasons, never remove them. */
export declare const DESIGN_REVIEW_HIGH_RISK_REASONS: readonly DesignReason[];
export declare function isHighRiskDesign(reasons: readonly DesignReason[]): boolean;
/** The optional field on Understand's `ready` answer. Absent (an older worker) reads as "not needed". */
export declare const IntentDesignSchema: z.ZodObject<{
    needed: z.ZodBoolean;
    reasons: z.ZodArray<z.ZodEnum<{
        auth: "auth";
        money: "money";
        infrastructure: "infrastructure";
        new_api: "new_api";
        api_change: "api_change";
        data_model: "data_model";
        cross_repo_or_service: "cross_repo_or_service";
        new_dependency: "new_dependency";
        pii: "pii";
        small_change: "small_change";
        bug_fix: "bug_fix";
    }>>;
    note: z.ZodString;
}, z.core.$strict>;
export type IntentDesign = z.infer<typeof IntentDesignSchema>;
export declare const DESIGN_REVIEW_MODES: readonly ["auto", "always", "never"];
export declare const DESIGN_REVIEW_TIERS: readonly ["light", "standard", "thorough"];
export declare const DesignReviewTierSchema: z.ZodEnum<{
    light: "light";
    standard: "standard";
    thorough: "thorough";
}>;
export type DesignReviewTier = z.infer<typeof DesignReviewTierSchema>;
export declare const DESIGN_REVIEW_CAP_MIN_USD = 0.5;
export declare const DESIGN_REVIEW_CAP_MAX_USD = 100;
export declare const DESIGN_REVIEW_APPROVERS_MAX = 10;
export declare const DesignReviewApproverSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"maintainers">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"people">;
    memberIds: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"group">;
    groupId: z.ZodString;
}, z.core.$strict>], "kind">;
export type DesignReviewApprover = z.infer<typeof DesignReviewApproverSchema>;
/** The project's "How we work" setting for design review. */
export declare const DesignReviewSettingSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        never: "never";
        auto: "auto";
        always: "always";
    }>;
    tier: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
    allowSkip: z.ZodBoolean;
    capUsdPerTask: z.ZodNumber;
    highRiskApprover: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"maintainers">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"people">;
        memberIds: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"group">;
        groupId: z.ZodString;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>;
export type DesignReviewSetting = z.infer<typeof DesignReviewSettingSchema>;
/** Owner decisions 2026-11-03: auto, Standard (3 reviewers), Skip allowed, maintainers approve high-risk designs. Cost limit per task $15 (owner 2026-11-06, raised from $10 after FU3 made estimates honest; review spend stays inside the task run limit). Stored settings keep their own value. */
export declare const DESIGN_REVIEW_DEFAULT_SETTING: Readonly<DesignReviewSetting>;
/** Owner Q7: at most 2 review rounds and 2 planner revisions per design. */
export declare const DESIGN_REVIEW_ROUNDS_MAX = 2;
export declare const DESIGN_REVIEW_REVISIONS_MAX = 2;
export declare const DESIGN_REVIEW_QUESTIONS_MAX = 3;
export declare const DESIGN_REVIEW_REVIEWERS_MAX = 5;
export declare const DESIGN_REVIEW_FINDINGS_MAX = 30;
export declare const DESIGN_REVIEW_PACKET_ITEMS_MAX = 40;
export declare const DESIGN_SECTIONS: readonly ["§1", "§2", "§3", "§4", "§5", "§6", "§7", "§8"];
export declare const DesignSectionSchema: z.ZodEnum<{
    "\u00A71": "§1";
    "\u00A72": "§2";
    "\u00A73": "§3";
    "\u00A74": "§4";
    "\u00A75": "§5";
    "\u00A76": "§6";
    "\u00A77": "§7";
    "\u00A78": "§8";
}>;
export declare const REVIEWER_ROLES: readonly ["comprehension", "critic", "codebase", "zoom_out", "critic_b"];
export declare const ReviewerRoleSchema: z.ZodEnum<{
    comprehension: "comprehension";
    critic: "critic";
    codebase: "codebase";
    zoom_out: "zoom_out";
    critic_b: "critic_b";
}>;
export type ReviewerRole = z.infer<typeof ReviewerRoleSchema>;
/** Where a finding or a resolution points: a design section, a line of code at a pinned commit, or a source item the reviewer was given. */
/** The same shape as a lesson's code citation (lessons.ts), kept here so this browser-safe file pulls in nothing else: the drift check can later read both alike. */
export declare const DesignCodeCitationSchema: z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    anchor: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>;
export declare const DesignCitationSchema: z.ZodUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"design">;
    section: z.ZodEnum<{
        "\u00A71": "§1";
        "\u00A72": "§2";
        "\u00A73": "§3";
        "\u00A74": "§4";
        "\u00A75": "§5";
        "\u00A76": "§6";
        "\u00A77": "§7";
        "\u00A78": "§8";
    }>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"code">;
    repo: z.ZodString;
    path: z.ZodString;
    startLine: z.ZodNumber;
    endLine: z.ZodNumber;
    anchor: z.ZodString;
    commit: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"source">;
    ref: z.ZodString;
    digest: z.ZodString;
}, z.core.$strict>]>;
export type DesignCitation = z.infer<typeof DesignCitationSchema>;
export declare const DesignModelRefSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export declare const PACKET_ITEM_KINDS: readonly ["design", "requirements", "repo_file", "meta_repo_file", "mcp_item"];
export declare const ReviewerPacketItemSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        design: "design";
        requirements: "requirements";
        repo_file: "repo_file";
        meta_repo_file: "meta_repo_file";
        mcp_item: "mcp_item";
    }>;
    ref: z.ZodString;
    commitOrFetchedAt: z.ZodString;
    digest: z.ZodString;
    bytes: z.ZodNumber;
}, z.core.$strict>;
/** Why the broker voided a reviewer's result (3.4 step 4). Fixed codes only. */
export declare const REVIEWER_VERIFY_FAILURES: readonly ["packet_digest_mismatch", "session_reused", "tool_not_read_only", "model_key_mismatch", "first_call_mismatch", "no_usage_record", "unreadable_output", "timeout"];
/**
 * What proved a verified reviewer's input (3.4, DR-FU2). "proxy_first_call": the packet digest matched AND the model proxy's own count of the key's first call was within tolerance of the
 * packet. "digest_only": only the packet digest was checked (no proxy first-call reader is installed yet). A verified run must say which; the card words come from `INPUT_PROOF_SENTENCES`.
 */
export declare const INPUT_PROOFS: readonly ["proxy_first_call", "digest_only"];
export declare const InputProofSchema: z.ZodEnum<{
    proxy_first_call: "proxy_first_call";
    digest_only: "digest_only";
}>;
export type InputProof = z.infer<typeof InputProofSchema>;
/** The one fixed sentence for each proof. The card shows these and nothing that sounds stronger: "digest_only" never says the proxy confirmed anything. */
export declare const INPUT_PROOF_SENTENCES: Readonly<Record<InputProof, string>>;
export declare function inputProofSentence(proof: InputProof): string;
/** The label for `ReviewerRun.filesRead` on the card: the worker's own list, not something Rovara checked (never use it as citation proof). */
export declare const FILES_READ_LABEL = "reported by the worker";
/**
 * The Light tier runs one Critic "with the comprehension paraphrase in its prompt" (design-review-stage.md 3.4). That Critic has its own registered prompt, with this id, which asks for the paraphrase.
 * The prompt id is bound into the packet digest, so it is the one signal that cannot be forged by the worker: whoever reads that Critic's answer reads it with the paraphrase, and no other reviewer does.
 */
export declare const LIGHT_CRITIC_PROMPT_ID = "design-review-critic-light";
export declare function lightCriticWritesParaphrase(role: ReviewerRole, promptId: string): boolean;
/** One reviewer's run: what it was given and what it cost. This record is the fresh-context evidence on the decision card. */
export declare const ReviewerRunSchema: z.ZodObject<{
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    promptId: z.ZodString;
    promptVersion: z.ZodNumber;
    promptDigest: z.ZodString;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    sourceId: z.ZodString;
    sessionId: z.ZodString;
    modelKeyId: z.ZodString;
    packetDigest: z.ZodString;
    packet: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            design: "design";
            requirements: "requirements";
            repo_file: "repo_file";
            meta_repo_file: "meta_repo_file";
            mcp_item: "mcp_item";
        }>;
        ref: z.ZodString;
        commitOrFetchedAt: z.ZodString;
        digest: z.ZodString;
        bytes: z.ZodNumber;
    }, z.core.$strict>>;
    filesRead: z.ZodArray<z.ZodString>;
    verified: z.ZodBoolean;
    verifyFailure: z.ZodOptional<z.ZodEnum<{
        timeout: "timeout";
        packet_digest_mismatch: "packet_digest_mismatch";
        session_reused: "session_reused";
        tool_not_read_only: "tool_not_read_only";
        model_key_mismatch: "model_key_mismatch";
        first_call_mismatch: "first_call_mismatch";
        no_usage_record: "no_usage_record";
        unreadable_output: "unreadable_output";
    }>>;
    inputProof: z.ZodOptional<z.ZodEnum<{
        proxy_first_call: "proxy_first_call";
        digest_only: "digest_only";
    }>>;
    tokensIn: z.ZodNumber;
    tokensOut: z.ZodNumber;
    costUsd: z.ZodNumber;
    startedAt: z.ZodString;
    endedAt: z.ZodString;
    paraphrase: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ReviewerRun = z.infer<typeof ReviewerRunSchema>;
export declare const DESIGN_FINDING_SEVERITIES: readonly ["blocker", "major", "nit"];
/** A finding's text with case, spacing and punctuation taken out: the form in which two texts are "the same words". */
export declare function normalizedFindingText(text: string): string;
/**
 * A reviewer's own finding, as it was written, kept on the merged finding it was grouped into (M3). The merge step cannot touch these: they are copied by code from the raw findings, so the card can
 * expand a merged finding to the reviewers' words, and the identity of the finding across rounds (`designFindingFingerprint`) is taken from them, never from the merge model's wording (M4).
 */
export declare const RawFindingRecordSchema: z.ZodObject<{
    rawId: z.ZodString;
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    severity: z.ZodEnum<{
        blocker: "blocker";
        major: "major";
        nit: "nit";
    }>;
    text: z.ZodString;
}, z.core.$strict>;
export type RawFindingRecord = z.infer<typeof RawFindingRecordSchema>;
/** The id prefix of the broker's own finding for a reviewer finding that could not be read (own-findings.ts). A requirement id (letters, digits, . _ -) can never make an id with this "~", so no other own finding can clash with it. */
export declare const DESIGN_LOST_FINDING_ID_PREFIX = "rovara~lost-";
export declare const DesignFindingSchema: z.ZodObject<{
    id: z.ZodString;
    severity: z.ZodEnum<{
        blocker: "blocker";
        major: "major";
        nit: "nit";
    }>;
    section: z.ZodEnum<{
        "\u00A71": "§1";
        "\u00A72": "§2";
        "\u00A73": "§3";
        "\u00A74": "§4";
        "\u00A75": "§5";
        "\u00A76": "§6";
        "\u00A77": "§7";
        "\u00A78": "§8";
    }>;
    text: z.ZodString;
    citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"design">;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"source">;
        ref: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>]>>;
    origin: z.ZodOptional<z.ZodEnum<{
        rovara: "rovara";
        reviewers: "reviewers";
    }>>;
    scale: z.ZodOptional<z.ZodEnum<{
        must_fix: "must_fix";
        should_fix: "should_fix";
        note: "note";
    }>>;
    fromReviewers: z.ZodArray<z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>>;
    rawIds: z.ZodArray<z.ZodString>;
    rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
        rawId: z.ZodString;
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        text: z.ZodString;
    }, z.core.$strict>>>;
    fingerprint: z.ZodString;
}, z.core.$strict>;
export type DesignFinding = z.infer<typeof DesignFindingSchema>;
export declare const DESIGN_QUESTION_IDS: readonly ["q1", "q2", "q3"];
export declare const FindingResolutionSchema: z.ZodObject<{
    findingId: z.ZodString;
    action: z.ZodEnum<{
        fixed: "fixed";
        declined: "declined";
        contested: "contested";
        asked: "asked";
    }>;
    evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"design">;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"source">;
        ref: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>]>>>;
    note: z.ZodString;
    settled: z.ZodBoolean;
    questionId: z.ZodOptional<z.ZodEnum<{
        q1: "q1";
        q2: "q2";
        q3: "q3";
    }>>;
}, z.core.$strict>;
export type FindingResolution = z.infer<typeof FindingResolutionSchema>;
/** A design-review question IS an Ask card (`ask-card.ts`): `unclear` is its question line and `options` are Ask options. Its policy (risk, who may answer, no default) is worked out from the review (`designAskPolicy`), never stored or taken from a model. */
export declare const DesignQuestionSchema: z.ZodObject<{
    id: z.ZodEnum<{
        q1: "q1";
        q2: "q2";
        q3: "q3";
    }>;
    unclear: z.ZodString;
    evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"design">;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"code">;
        repo: z.ZodString;
        path: z.ZodString;
        startLine: z.ZodNumber;
        endLine: z.ZodNumber;
        anchor: z.ZodString;
        commit: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"source">;
        ref: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>]>>;
    options: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        consequence: z.ZodString;
    }, z.core.$strict>>;
    recommended: z.ZodString;
    why: z.ZodString;
}, z.core.$strict>;
export type DesignQuestion = z.infer<typeof DesignQuestionSchema>;
/** A person's answer to one design question (DR6): an option of that question, words, or both. Cleaned by the transition that records it. */
export declare const DesignAnswerSchema: z.ZodObject<{
    questionId: z.ZodEnum<{
        q1: "q1";
        q2: "q2";
        q3: "q3";
    }>;
    optionId: z.ZodOptional<z.ZodString>;
    text: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type DesignAnswer = z.infer<typeof DesignAnswerSchema>;
/**
 * A reviewer finding the broker did not use because no citation of it matched what the reviewer was given (3.12 item 5): kept as a role, a severity and a section only, so the card can say "N findings were not used", blockers included
 * (a blocker that was dropped is the one a person most needs to know about). The words of the finding are not kept.
 */
export declare const DroppedDesignFindingSchema: z.ZodObject<{
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    severity: z.ZodEnum<{
        blocker: "blocker";
        major: "major";
        nit: "nit";
    }>;
    section: z.ZodEnum<{
        "\u00A71": "§1";
        "\u00A72": "§2";
        "\u00A73": "§3";
        "\u00A74": "§4";
        "\u00A75": "§5";
        "\u00A76": "§6";
        "\u00A77": "§7";
        "\u00A78": "§8";
    }>;
}, z.core.$strict>;
export type DroppedDesignFinding = z.infer<typeof DroppedDesignFindingSchema>;
export declare const DESIGN_DROPPED_FINDINGS_MAX: number;
export declare const DesignReviewRoundSchema: z.ZodObject<{
    round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    designDigest: z.ZodString;
    reviewers: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        promptId: z.ZodString;
        promptVersion: z.ZodNumber;
        promptDigest: z.ZodString;
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        sourceId: z.ZodString;
        sessionId: z.ZodString;
        modelKeyId: z.ZodString;
        packetDigest: z.ZodString;
        packet: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                design: "design";
                requirements: "requirements";
                repo_file: "repo_file";
                meta_repo_file: "meta_repo_file";
                mcp_item: "mcp_item";
            }>;
            ref: z.ZodString;
            commitOrFetchedAt: z.ZodString;
            digest: z.ZodString;
            bytes: z.ZodNumber;
        }, z.core.$strict>>;
        filesRead: z.ZodArray<z.ZodString>;
        verified: z.ZodBoolean;
        verifyFailure: z.ZodOptional<z.ZodEnum<{
            timeout: "timeout";
            packet_digest_mismatch: "packet_digest_mismatch";
            session_reused: "session_reused";
            tool_not_read_only: "tool_not_read_only";
            model_key_mismatch: "model_key_mismatch";
            first_call_mismatch: "first_call_mismatch";
            no_usage_record: "no_usage_record";
            unreadable_output: "unreadable_output";
        }>>;
        inputProof: z.ZodOptional<z.ZodEnum<{
            proxy_first_call: "proxy_first_call";
            digest_only: "digest_only";
        }>>;
        tokensIn: z.ZodNumber;
        tokensOut: z.ZodNumber;
        costUsd: z.ZodNumber;
        startedAt: z.ZodString;
        endedAt: z.ZodString;
        paraphrase: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    findings: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
        text: z.ZodString;
        citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"design">;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"source">;
            ref: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>]>>;
        origin: z.ZodOptional<z.ZodEnum<{
            rovara: "rovara";
            reviewers: "reviewers";
        }>>;
        scale: z.ZodOptional<z.ZodEnum<{
            must_fix: "must_fix";
            should_fix: "should_fix";
            note: "note";
        }>>;
        fromReviewers: z.ZodArray<z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>>;
        rawIds: z.ZodArray<z.ZodString>;
        rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
            rawId: z.ZodString;
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            text: z.ZodString;
        }, z.core.$strict>>>;
        fingerprint: z.ZodString;
    }, z.core.$strict>>;
    resolutions: z.ZodArray<z.ZodObject<{
        findingId: z.ZodString;
        action: z.ZodEnum<{
            fixed: "fixed";
            declined: "declined";
            contested: "contested";
            asked: "asked";
        }>;
        evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"design">;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"source">;
            ref: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>]>>>;
        note: z.ZodString;
        settled: z.ZodBoolean;
        questionId: z.ZodOptional<z.ZodEnum<{
            q1: "q1";
            q2: "q2";
            q3: "q3";
        }>>;
    }, z.core.$strict>>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            q1: "q1";
            q2: "q2";
            q3: "q3";
        }>;
        unclear: z.ZodString;
        evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"design">;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"code">;
            repo: z.ZodString;
            path: z.ZodString;
            startLine: z.ZodNumber;
            endLine: z.ZodNumber;
            anchor: z.ZodString;
            commit: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"source">;
            ref: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>]>>;
        options: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            consequence: z.ZodString;
        }, z.core.$strict>>;
        recommended: z.ZodString;
        why: z.ZodString;
    }, z.core.$strict>>>;
    answers: z.ZodOptional<z.ZodObject<{
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        answers: z.ZodArray<z.ZodObject<{
            questionId: z.ZodEnum<{
                q1: "q1";
                q2: "q2";
                q3: "q3";
            }>;
            optionId: z.ZodOptional<z.ZodString>;
            text: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        surface: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            github: "github";
            jira: "jira";
            linear: "linear";
            mcp: "mcp";
            web: "web";
            cli: "cli";
        }>>;
    }, z.core.$strict>>;
    oscillation: z.ZodOptional<z.ZodArray<z.ZodString>>;
    mergeModel: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>>;
    droppedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
    }, z.core.$strict>>>;
    unreadableFindings: z.ZodOptional<z.ZodNumber>;
    estimateUsd: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type DesignReviewRound = z.infer<typeof DesignReviewRoundSchema>;
export declare const DESIGN_REVIEW_DECIDED_BY: readonly ["auto", "always", "person", "person_skip", "never"];
export declare const DESIGN_REVIEW_STATUSES: readonly ["estimating", "waiting_cost", "running", "resolving", "waiting_answers", "done", "not_run", "stopped_at_cap"];
/**
 * `rearm_limit`: a person sent the design back more often than the re-review bound allows; they raise the cap or pick a lower tier to review again.
 * `skipped`: a person chose Skip on the spend card (`skipDesignReview`); the review is not retried, re-armed or reopened by a raise or a lower tier.
 */
export declare const DESIGN_REVIEW_NOT_RUN_REASONS: readonly ["no_model_source", "no_verified_model", "cost_declined", "timeout", "worker_failed", "inputs_unverified", "rearm_limit", "skipped", "cancelled", "task_limit", "switched_off"];
/** Re-reviews after a person sent a design back (REQUEST_CHANGES) before a person must raise the cap or pick a lower tier; and retries of a review that did not run. Both reset on such a change. */
export declare const DESIGN_REVIEW_REARMS_MAX = 2;
export declare const DESIGN_REVIEW_RETRIES_MAX = 2;
/** Archived reviews of designs that were sent back (oldest dropped first) and the bytes they may weigh, so the record stays inside its 150 KB limit. */
export declare const DESIGN_REVIEW_EARLIER_MAX = 4;
export declare const DESIGN_REVIEW_EARLIER_MAX_BYTES = 40000;
export declare const DESIGN_REVIEW_APPROVALS_MAX = 20;
/** 3.7: a wait for answers is parked after 7 days and closed as "not decided" after 30 days parked. */
export declare const DESIGN_REVIEW_PARK_AFTER_MS: number;
export declare const DESIGN_REVIEW_CLOSE_AFTER_PARKED_MS: number;
/** 3.7 / Q5 (DR10): the reminders to the people a design waits on, after 24 hours and after 72 hours of waiting. */
export declare const DESIGN_REVIEW_REMIND_AFTER_HOURS: readonly [24, 72];
/** The person a transition names, as the broker authenticated them (the same shape as `answers.by`). */
export declare const DesignReviewActorSchema: z.ZodObject<{
    actorId: z.ZodString;
}, z.core.$strict>;
export type DesignReviewActor = z.infer<typeof DesignReviewActorSchema>;
/** Money and tier decisions a person made, in order. The cap and the tier change only through these. */
export declare const DesignReviewApprovalSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"spend">;
    by: z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>;
    at: z.ZodString;
    approvedUsd: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"raise_cap">;
    by: z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>;
    at: z.ZodString;
    fromUsd: z.ZodNumber;
    capUsd: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"lower_tier">;
    by: z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>;
    at: z.ZodString;
    from: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
    tier: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
}, z.core.$strict>], "kind">;
export type DesignReviewApproval = z.infer<typeof DesignReviewApprovalSchema>;
/** What is kept of the paid rounds when a person sends a design back: who ran, what each cost and what was found. Not the packets or the files read. */
export declare const ArchivedReviewerSchema: z.ZodObject<{
    role: z.ZodEnum<{
        comprehension: "comprehension";
        critic: "critic";
        codebase: "codebase";
        zoom_out: "zoom_out";
        critic_b: "critic_b";
    }>;
    model: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    sessionId: z.ZodString;
    modelKeyId: z.ZodString;
    packetDigest: z.ZodString;
    verified: z.ZodBoolean;
    verifyFailure: z.ZodOptional<z.ZodEnum<{
        timeout: "timeout";
        packet_digest_mismatch: "packet_digest_mismatch";
        session_reused: "session_reused";
        tool_not_read_only: "tool_not_read_only";
        model_key_mismatch: "model_key_mismatch";
        first_call_mismatch: "first_call_mismatch";
        no_usage_record: "no_usage_record";
        unreadable_output: "unreadable_output";
    }>>;
    tokensIn: z.ZodNumber;
    tokensOut: z.ZodNumber;
    costUsd: z.ZodNumber;
}, z.core.$strict>;
export declare const ArchivedFindingSchema: z.ZodObject<{
    id: z.ZodString;
    severity: z.ZodEnum<{
        blocker: "blocker";
        major: "major";
        nit: "nit";
    }>;
    section: z.ZodEnum<{
        "\u00A71": "§1";
        "\u00A72": "§2";
        "\u00A73": "§3";
        "\u00A74": "§4";
        "\u00A75": "§5";
        "\u00A76": "§6";
        "\u00A77": "§7";
        "\u00A78": "§8";
    }>;
    fingerprint: z.ZodString;
    text: z.ZodString;
    action: z.ZodOptional<z.ZodEnum<{
        fixed: "fixed";
        declined: "declined";
        contested: "contested";
        asked: "asked";
    }>>;
    settled: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const ArchivedRoundSchema: z.ZodObject<{
    round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    designDigest: z.ZodString;
    reviewers: z.ZodArray<z.ZodObject<{
        role: z.ZodEnum<{
            comprehension: "comprehension";
            critic: "critic";
            codebase: "codebase";
            zoom_out: "zoom_out";
            critic_b: "critic_b";
        }>;
        model: z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>;
        sessionId: z.ZodString;
        modelKeyId: z.ZodString;
        packetDigest: z.ZodString;
        verified: z.ZodBoolean;
        verifyFailure: z.ZodOptional<z.ZodEnum<{
            timeout: "timeout";
            packet_digest_mismatch: "packet_digest_mismatch";
            session_reused: "session_reused";
            tool_not_read_only: "tool_not_read_only";
            model_key_mismatch: "model_key_mismatch";
            first_call_mismatch: "first_call_mismatch";
            no_usage_record: "no_usage_record";
            unreadable_output: "unreadable_output";
        }>>;
        tokensIn: z.ZodNumber;
        tokensOut: z.ZodNumber;
        costUsd: z.ZodNumber;
    }, z.core.$strict>>;
    findings: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        severity: z.ZodEnum<{
            blocker: "blocker";
            major: "major";
            nit: "nit";
        }>;
        section: z.ZodEnum<{
            "\u00A71": "§1";
            "\u00A72": "§2";
            "\u00A73": "§3";
            "\u00A74": "§4";
            "\u00A75": "§5";
            "\u00A76": "§6";
            "\u00A77": "§7";
            "\u00A78": "§8";
        }>;
        fingerprint: z.ZodString;
        text: z.ZodString;
        action: z.ZodOptional<z.ZodEnum<{
            fixed: "fixed";
            declined: "declined";
            contested: "contested";
            asked: "asked";
        }>>;
        settled: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const EarlierDesignReviewSchema: z.ZodObject<{
    sentBackBy: z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>;
    sentBackAt: z.ZodString;
    spentUsd: z.ZodNumber;
    rounds: z.ZodArray<z.ZodObject<{
        round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        designDigest: z.ZodString;
        reviewers: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            sessionId: z.ZodString;
            modelKeyId: z.ZodString;
            packetDigest: z.ZodString;
            verified: z.ZodBoolean;
            verifyFailure: z.ZodOptional<z.ZodEnum<{
                timeout: "timeout";
                packet_digest_mismatch: "packet_digest_mismatch";
                session_reused: "session_reused";
                tool_not_read_only: "tool_not_read_only";
                model_key_mismatch: "model_key_mismatch";
                first_call_mismatch: "first_call_mismatch";
                no_usage_record: "no_usage_record";
                unreadable_output: "unreadable_output";
            }>>;
            tokensIn: z.ZodNumber;
            tokensOut: z.ZodNumber;
            costUsd: z.ZodNumber;
        }, z.core.$strict>>;
        findings: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
            fingerprint: z.ZodString;
            text: z.ZodString;
            action: z.ZodOptional<z.ZodEnum<{
                fixed: "fixed";
                declined: "declined";
                contested: "contested";
                asked: "asked";
            }>>;
            settled: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type EarlierDesignReview = z.infer<typeof EarlierDesignReviewSchema>;
/**
 * A wait on people (3.7): when it began, when it was parked (7 days), who resumed it, and when it was closed as not decided (30 days parked). A wait for answers always has one. The other two waits (the cost
 * hold, and the design card's decision) have one only once they are parked or resumed (DR10), and it names the workflow `revision` it belongs to: a record for any other revision is history and is never read.
 */
export declare const DesignReviewWaitSchema: z.ZodObject<{
    since: z.ZodString;
    parkedAt: z.ZodOptional<z.ZodString>;
    resumedBy: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
    closedAt: z.ZodOptional<z.ZodString>;
    revision: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
/** Beside `critique` on the workflow snapshot (wired in DR6). */
export declare const WorkflowDesignReviewSchema: z.ZodObject<{
    decidedBy: z.ZodEnum<{
        never: "never";
        person: "person";
        auto: "auto";
        always: "always";
        person_skip: "person_skip";
    }>;
    reasons: z.ZodArray<z.ZodEnum<{
        auth: "auth";
        money: "money";
        infrastructure: "infrastructure";
        new_api: "new_api";
        api_change: "api_change";
        data_model: "data_model";
        cross_repo_or_service: "cross_repo_or_service";
        new_dependency: "new_dependency";
        pii: "pii";
        small_change: "small_change";
        bug_fix: "bug_fix";
    }>>;
    note: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        not_run: "not_run";
        done: "done";
        estimating: "estimating";
        waiting_cost: "waiting_cost";
        running: "running";
        resolving: "resolving";
        waiting_answers: "waiting_answers";
        stopped_at_cap: "stopped_at_cap";
    }>;
    tier: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
    estimateUsd: z.ZodOptional<z.ZodNumber>;
    spentUsd: z.ZodNumber;
    capUsd: z.ZodOptional<z.ZodNumber>;
    startedBy: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
    skippedBy: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
    fromQuick: z.ZodOptional<z.ZodLiteral<true>>;
    approvals: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"spend">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        approvedUsd: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"raise_cap">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        fromUsd: z.ZodNumber;
        capUsd: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"lower_tier">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        from: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
    }, z.core.$strict>], "kind">>>;
    rearms: z.ZodOptional<z.ZodNumber>;
    retries: z.ZodOptional<z.ZodNumber>;
    earlierReviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sentBackBy: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        sentBackAt: z.ZodString;
        spentUsd: z.ZodNumber;
        rounds: z.ZodArray<z.ZodObject<{
            round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            designDigest: z.ZodString;
            reviewers: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                sessionId: z.ZodString;
                modelKeyId: z.ZodString;
                packetDigest: z.ZodString;
                verified: z.ZodBoolean;
                verifyFailure: z.ZodOptional<z.ZodEnum<{
                    timeout: "timeout";
                    packet_digest_mismatch: "packet_digest_mismatch";
                    session_reused: "session_reused";
                    tool_not_read_only: "tool_not_read_only";
                    model_key_mismatch: "model_key_mismatch";
                    first_call_mismatch: "first_call_mismatch";
                    no_usage_record: "no_usage_record";
                    unreadable_output: "unreadable_output";
                }>>;
                tokensIn: z.ZodNumber;
                tokensOut: z.ZodNumber;
                costUsd: z.ZodNumber;
            }, z.core.$strict>>;
            findings: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
                fingerprint: z.ZodString;
                text: z.ZodString;
                action: z.ZodOptional<z.ZodEnum<{
                    fixed: "fixed";
                    declined: "declined";
                    contested: "contested";
                    asked: "asked";
                }>>;
                settled: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    waiting: z.ZodOptional<z.ZodObject<{
        since: z.ZodString;
        parkedAt: z.ZodOptional<z.ZodString>;
        resumedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        closedAt: z.ZodOptional<z.ZodString>;
        revision: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    rounds: z.ZodArray<z.ZodObject<{
        round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        designDigest: z.ZodString;
        reviewers: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            promptId: z.ZodString;
            promptVersion: z.ZodNumber;
            promptDigest: z.ZodString;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            sourceId: z.ZodString;
            sessionId: z.ZodString;
            modelKeyId: z.ZodString;
            packetDigest: z.ZodString;
            packet: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    design: "design";
                    requirements: "requirements";
                    repo_file: "repo_file";
                    meta_repo_file: "meta_repo_file";
                    mcp_item: "mcp_item";
                }>;
                ref: z.ZodString;
                commitOrFetchedAt: z.ZodString;
                digest: z.ZodString;
                bytes: z.ZodNumber;
            }, z.core.$strict>>;
            filesRead: z.ZodArray<z.ZodString>;
            verified: z.ZodBoolean;
            verifyFailure: z.ZodOptional<z.ZodEnum<{
                timeout: "timeout";
                packet_digest_mismatch: "packet_digest_mismatch";
                session_reused: "session_reused";
                tool_not_read_only: "tool_not_read_only";
                model_key_mismatch: "model_key_mismatch";
                first_call_mismatch: "first_call_mismatch";
                no_usage_record: "no_usage_record";
                unreadable_output: "unreadable_output";
            }>>;
            inputProof: z.ZodOptional<z.ZodEnum<{
                proxy_first_call: "proxy_first_call";
                digest_only: "digest_only";
            }>>;
            tokensIn: z.ZodNumber;
            tokensOut: z.ZodNumber;
            costUsd: z.ZodNumber;
            startedAt: z.ZodString;
            endedAt: z.ZodString;
            paraphrase: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        findings: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
            text: z.ZodString;
            citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>;
            origin: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                reviewers: "reviewers";
            }>>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            fromReviewers: z.ZodArray<z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>>;
            rawIds: z.ZodArray<z.ZodString>;
            rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                rawId: z.ZodString;
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                text: z.ZodString;
            }, z.core.$strict>>>;
            fingerprint: z.ZodString;
        }, z.core.$strict>>;
        resolutions: z.ZodArray<z.ZodObject<{
            findingId: z.ZodString;
            action: z.ZodEnum<{
                fixed: "fixed";
                declined: "declined";
                contested: "contested";
                asked: "asked";
            }>;
            evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>>;
            note: z.ZodString;
            settled: z.ZodBoolean;
            questionId: z.ZodOptional<z.ZodEnum<{
                q1: "q1";
                q2: "q2";
                q3: "q3";
            }>>;
        }, z.core.$strict>>;
        questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodEnum<{
                q1: "q1";
                q2: "q2";
                q3: "q3";
            }>;
            unclear: z.ZodString;
            evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>;
            options: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                consequence: z.ZodString;
            }, z.core.$strict>>;
            recommended: z.ZodString;
            why: z.ZodString;
        }, z.core.$strict>>>;
        answers: z.ZodOptional<z.ZodObject<{
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            answers: z.ZodArray<z.ZodObject<{
                questionId: z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>;
                optionId: z.ZodOptional<z.ZodString>;
                text: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            surface: z.ZodOptional<z.ZodEnum<{
                slack: "slack";
                github: "github";
                jira: "jira";
                linear: "linear";
                mcp: "mcp";
                web: "web";
                cli: "cli";
            }>>;
        }, z.core.$strict>>;
        oscillation: z.ZodOptional<z.ZodArray<z.ZodString>>;
        mergeModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        droppedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>>>;
        unreadableFindings: z.ZodOptional<z.ZodNumber>;
        estimateUsd: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    notRunReason: z.ZodOptional<z.ZodEnum<{
        skipped: "skipped";
        timeout: "timeout";
        cancelled: "cancelled";
        no_model_source: "no_model_source";
        no_verified_model: "no_verified_model";
        cost_declined: "cost_declined";
        worker_failed: "worker_failed";
        inputs_unverified: "inputs_unverified";
        rearm_limit: "rearm_limit";
        task_limit: "task_limit";
        switched_off: "switched_off";
    }>>;
}, z.core.$strict>;
export type WorkflowDesignReview = z.infer<typeof WorkflowDesignReviewSchema>;
/** What the task page reads (full reads, Rovara Code version 2 only). The same shape: nothing in it is secret, and every model word is shown as inert text. */
export declare const DesignReviewViewSchema: z.ZodObject<{
    decidedBy: z.ZodEnum<{
        never: "never";
        person: "person";
        auto: "auto";
        always: "always";
        person_skip: "person_skip";
    }>;
    reasons: z.ZodArray<z.ZodEnum<{
        auth: "auth";
        money: "money";
        infrastructure: "infrastructure";
        new_api: "new_api";
        api_change: "api_change";
        data_model: "data_model";
        cross_repo_or_service: "cross_repo_or_service";
        new_dependency: "new_dependency";
        pii: "pii";
        small_change: "small_change";
        bug_fix: "bug_fix";
    }>>;
    note: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        not_run: "not_run";
        done: "done";
        estimating: "estimating";
        waiting_cost: "waiting_cost";
        running: "running";
        resolving: "resolving";
        waiting_answers: "waiting_answers";
        stopped_at_cap: "stopped_at_cap";
    }>;
    tier: z.ZodEnum<{
        light: "light";
        standard: "standard";
        thorough: "thorough";
    }>;
    estimateUsd: z.ZodOptional<z.ZodNumber>;
    spentUsd: z.ZodNumber;
    capUsd: z.ZodOptional<z.ZodNumber>;
    startedBy: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
    skippedBy: z.ZodOptional<z.ZodObject<{
        actorId: z.ZodString;
    }, z.core.$strict>>;
    fromQuick: z.ZodOptional<z.ZodLiteral<true>>;
    approvals: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"spend">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        approvedUsd: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"raise_cap">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        fromUsd: z.ZodNumber;
        capUsd: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"lower_tier">;
        by: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        at: z.ZodString;
        from: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
        tier: z.ZodEnum<{
            light: "light";
            standard: "standard";
            thorough: "thorough";
        }>;
    }, z.core.$strict>], "kind">>>;
    rearms: z.ZodOptional<z.ZodNumber>;
    retries: z.ZodOptional<z.ZodNumber>;
    earlierReviews: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sentBackBy: z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>;
        sentBackAt: z.ZodString;
        spentUsd: z.ZodNumber;
        rounds: z.ZodArray<z.ZodObject<{
            round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
            designDigest: z.ZodString;
            reviewers: z.ZodArray<z.ZodObject<{
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                model: z.ZodObject<{
                    provider: z.ZodString;
                    modelId: z.ZodString;
                }, z.core.$strict>;
                sessionId: z.ZodString;
                modelKeyId: z.ZodString;
                packetDigest: z.ZodString;
                verified: z.ZodBoolean;
                verifyFailure: z.ZodOptional<z.ZodEnum<{
                    timeout: "timeout";
                    packet_digest_mismatch: "packet_digest_mismatch";
                    session_reused: "session_reused";
                    tool_not_read_only: "tool_not_read_only";
                    model_key_mismatch: "model_key_mismatch";
                    first_call_mismatch: "first_call_mismatch";
                    no_usage_record: "no_usage_record";
                    unreadable_output: "unreadable_output";
                }>>;
                tokensIn: z.ZodNumber;
                tokensOut: z.ZodNumber;
                costUsd: z.ZodNumber;
            }, z.core.$strict>>;
            findings: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
                fingerprint: z.ZodString;
                text: z.ZodString;
                action: z.ZodOptional<z.ZodEnum<{
                    fixed: "fixed";
                    declined: "declined";
                    contested: "contested";
                    asked: "asked";
                }>>;
                settled: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    waiting: z.ZodOptional<z.ZodObject<{
        since: z.ZodString;
        parkedAt: z.ZodOptional<z.ZodString>;
        resumedBy: z.ZodOptional<z.ZodObject<{
            actorId: z.ZodString;
        }, z.core.$strict>>;
        closedAt: z.ZodOptional<z.ZodString>;
        revision: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    rounds: z.ZodArray<z.ZodObject<{
        round: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
        designDigest: z.ZodString;
        reviewers: z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            promptId: z.ZodString;
            promptVersion: z.ZodNumber;
            promptDigest: z.ZodString;
            model: z.ZodObject<{
                provider: z.ZodString;
                modelId: z.ZodString;
            }, z.core.$strict>;
            sourceId: z.ZodString;
            sessionId: z.ZodString;
            modelKeyId: z.ZodString;
            packetDigest: z.ZodString;
            packet: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    design: "design";
                    requirements: "requirements";
                    repo_file: "repo_file";
                    meta_repo_file: "meta_repo_file";
                    mcp_item: "mcp_item";
                }>;
                ref: z.ZodString;
                commitOrFetchedAt: z.ZodString;
                digest: z.ZodString;
                bytes: z.ZodNumber;
            }, z.core.$strict>>;
            filesRead: z.ZodArray<z.ZodString>;
            verified: z.ZodBoolean;
            verifyFailure: z.ZodOptional<z.ZodEnum<{
                timeout: "timeout";
                packet_digest_mismatch: "packet_digest_mismatch";
                session_reused: "session_reused";
                tool_not_read_only: "tool_not_read_only";
                model_key_mismatch: "model_key_mismatch";
                first_call_mismatch: "first_call_mismatch";
                no_usage_record: "no_usage_record";
                unreadable_output: "unreadable_output";
            }>>;
            inputProof: z.ZodOptional<z.ZodEnum<{
                proxy_first_call: "proxy_first_call";
                digest_only: "digest_only";
            }>>;
            tokensIn: z.ZodNumber;
            tokensOut: z.ZodNumber;
            costUsd: z.ZodNumber;
            startedAt: z.ZodString;
            endedAt: z.ZodString;
            paraphrase: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        findings: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
            text: z.ZodString;
            citations: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>;
            origin: z.ZodOptional<z.ZodEnum<{
                rovara: "rovara";
                reviewers: "reviewers";
            }>>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            fromReviewers: z.ZodArray<z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>>;
            rawIds: z.ZodArray<z.ZodString>;
            rawFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
                rawId: z.ZodString;
                role: z.ZodEnum<{
                    comprehension: "comprehension";
                    critic: "critic";
                    codebase: "codebase";
                    zoom_out: "zoom_out";
                    critic_b: "critic_b";
                }>;
                severity: z.ZodEnum<{
                    blocker: "blocker";
                    major: "major";
                    nit: "nit";
                }>;
                text: z.ZodString;
            }, z.core.$strict>>>;
            fingerprint: z.ZodString;
        }, z.core.$strict>>;
        resolutions: z.ZodArray<z.ZodObject<{
            findingId: z.ZodString;
            action: z.ZodEnum<{
                fixed: "fixed";
                declined: "declined";
                contested: "contested";
                asked: "asked";
            }>;
            evidence: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>>;
            note: z.ZodString;
            settled: z.ZodBoolean;
            questionId: z.ZodOptional<z.ZodEnum<{
                q1: "q1";
                q2: "q2";
                q3: "q3";
            }>>;
        }, z.core.$strict>>;
        questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            id: z.ZodEnum<{
                q1: "q1";
                q2: "q2";
                q3: "q3";
            }>;
            unclear: z.ZodString;
            evidence: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"design">;
                section: z.ZodEnum<{
                    "\u00A71": "§1";
                    "\u00A72": "§2";
                    "\u00A73": "§3";
                    "\u00A74": "§4";
                    "\u00A75": "§5";
                    "\u00A76": "§6";
                    "\u00A77": "§7";
                    "\u00A78": "§8";
                }>;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"code">;
                repo: z.ZodString;
                path: z.ZodString;
                startLine: z.ZodNumber;
                endLine: z.ZodNumber;
                anchor: z.ZodString;
                commit: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                kind: z.ZodLiteral<"source">;
                ref: z.ZodString;
                digest: z.ZodString;
            }, z.core.$strict>]>>;
            options: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                consequence: z.ZodString;
            }, z.core.$strict>>;
            recommended: z.ZodString;
            why: z.ZodString;
        }, z.core.$strict>>>;
        answers: z.ZodOptional<z.ZodObject<{
            by: z.ZodObject<{
                actorId: z.ZodString;
            }, z.core.$strict>;
            at: z.ZodString;
            answers: z.ZodArray<z.ZodObject<{
                questionId: z.ZodEnum<{
                    q1: "q1";
                    q2: "q2";
                    q3: "q3";
                }>;
                optionId: z.ZodOptional<z.ZodString>;
                text: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
            surface: z.ZodOptional<z.ZodEnum<{
                slack: "slack";
                github: "github";
                jira: "jira";
                linear: "linear";
                mcp: "mcp";
                web: "web";
                cli: "cli";
            }>>;
        }, z.core.$strict>>;
        oscillation: z.ZodOptional<z.ZodArray<z.ZodString>>;
        mergeModel: z.ZodOptional<z.ZodObject<{
            provider: z.ZodString;
            modelId: z.ZodString;
        }, z.core.$strict>>;
        droppedFindings: z.ZodOptional<z.ZodArray<z.ZodObject<{
            role: z.ZodEnum<{
                comprehension: "comprehension";
                critic: "critic";
                codebase: "codebase";
                zoom_out: "zoom_out";
                critic_b: "critic_b";
            }>;
            severity: z.ZodEnum<{
                blocker: "blocker";
                major: "major";
                nit: "nit";
            }>;
            section: z.ZodEnum<{
                "\u00A71": "§1";
                "\u00A72": "§2";
                "\u00A73": "§3";
                "\u00A74": "§4";
                "\u00A75": "§5";
                "\u00A76": "§6";
                "\u00A77": "§7";
                "\u00A78": "§8";
            }>;
        }, z.core.$strict>>>;
        unreadableFindings: z.ZodOptional<z.ZodNumber>;
        estimateUsd: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    notRunReason: z.ZodOptional<z.ZodEnum<{
        skipped: "skipped";
        timeout: "timeout";
        cancelled: "cancelled";
        no_model_source: "no_model_source";
        no_verified_model: "no_verified_model";
        cost_declined: "cost_declined";
        worker_failed: "worker_failed";
        inputs_unverified: "inputs_unverified";
        rearm_limit: "rearm_limit";
        task_limit: "task_limit";
        switched_off: "switched_off";
    }>>;
}, z.core.$strict>;
export type DesignReviewView = WorkflowDesignReview;
/** A playbook with no setting runs the owner's defaults. */
export declare function designReviewSettingOf(playbook: {
    designReview?: DesignReviewSetting | undefined;
}): DesignReviewSetting;
/**
 * The reviewers' fingerprints behind a finding, sorted and each once. They come from the raw findings (the reviewers' own words, grouped by the merge step), and from the finding's own
 * section and text only when it has no raw findings (a finding Rovara adds, or one stored before raw findings were kept). The merge model's wording is never a source.
 */
export declare function designRawFingerprints(finding: {
    section: string;
    text: string;
    rawFindings?: readonly {
        text: string;
    }[] | undefined;
}): string[];
/**
 * The identity of a finding across rounds and in the merge step's exact-duplicate check (M4). Code computes it from the reviewers' raw findings: one raw finding gives that finding's own
 * fingerprint (section + normalised words); a group gives a hash of the sorted set of its members' fingerprints. A model can neither hide a new finding behind an old fingerprint (adding
 * the new raw finding to the group changes the set) nor choose the words the identity is taken from (the merge text is display only).
 * Interface for the carry-over of settled resolutions: equality of this value means the same set of raw findings; `designFindingCoveredBy` is the "every new raw finding was in the earlier
 * one" test; the carry-over adds its own checks (severity, role) on top.
 */
export declare function designFindingFingerprint(finding: {
    section: string;
    text: string;
    rawFindings?: readonly {
        text: string;
    }[] | undefined;
}): string;
/** True when every raw finding of `next` was already a raw finding of `earlier` (same section and words): nothing new is hidden in `next`. */
export declare function designFindingCoveredBy(next: {
    section: string;
    text: string;
    rawFindings?: readonly {
        text: string;
    }[] | undefined;
}, earlier: {
    section: string;
    text: string;
    rawFindings?: readonly {
        text: string;
    }[] | undefined;
}): boolean;
