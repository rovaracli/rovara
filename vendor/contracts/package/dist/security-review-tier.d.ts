import { z } from "zod";
/**
 * The security review is scaled by what the change touches (owner decision 2026-12-06). The tier is decided by the broker from the change tier's own predicates (`security-tier.ts` in the broker, which reuses the
 * change-tier classification and adds no second classifier); this file is the shared vocabulary: the three levels, the kinds a security finding may have, which kinds may block, the reviewer's instructions for each
 * level, and the one sentence that says it ("Light security check: docs-only change").
 *
 * - light: a docs-only and/or tests-only change. Only secrets and dangerous file types are checked.
 * - normal: ordinary code. The usual security review, security issues only.
 * - full: a change that touches auth, permissions, secrets, money, infrastructure, dependency manifests, network or command execution, or user data. A focused checklist.
 * Whatever the level, a robustness or quality finding never blocks as a security finding: it is a note.
 */
export declare const SECURITY_REVIEW_LEVELS: readonly ["light", "normal", "full"];
export declare const SecurityReviewLevelSchema: z.ZodEnum<{
    light: "light";
    normal: "normal";
    full: "full";
}>;
export type SecurityReviewLevel = z.infer<typeof SecurityReviewLevelSchema>;
/**
 * What a security finding is about. `secret`, `dangerous_file` and `security` may block (the level says which); `robustness` (input validation, error handling and the like that is not an exploitable problem) and `quality` never block
 * as security; `outside_tier` is a remark that is outside what this level checks (set by the reader, never asked of the reviewer). The last three are notes.
 */
export declare const SECURITY_FINDING_KINDS: readonly ["secret", "dangerous_file", "security", "robustness", "quality", "outside_tier"];
export declare const SecurityFindingKindSchema: z.ZodEnum<{
    security: "security";
    secret: "secret";
    dangerous_file: "dangerous_file";
    robustness: "robustness";
    quality: "quality";
    outside_tier: "outside_tier";
}>;
export type SecurityFindingKind = z.infer<typeof SecurityFindingKindSchema>;
/** The kinds the reviewer is asked to choose between (`outside_tier` is only ever written by the reader). */
export declare const SECURITY_ASKED_KINDS: readonly ["secret", "dangerous_file", "security", "robustness", "quality"];
/**
 * The security classes a finding's words can name. Blocking must not rest on the reviewer's own label: a finding labelled "robustness" or "quality" whose text names one of these is read as a "security" finding (the level's
 * rules then decide, so a light check still treats it as outside the check). Data, not code: plain lowercase phrases; a word ending in "*" matches any word it starts (so "deserializ*" matches "deserialization"), and every
 * other word also matches its plural. Matched on whole words, case and punctuation ignored. Generic: no language, repository or customer is named.
 */
export declare const SECURITY_CLASS_PHRASES: Readonly<Record<string, readonly string[]>>;
/** The security class a finding's words name, or undefined. */
export declare function securityClassNamed(text: string | undefined): string | undefined;
/** A finding's kind as the gate reads it: the reviewer's label, except that a robustness or quality finding whose text names a security class is a `security` finding. */
export declare function effectiveSecurityKind(finding: {
    kind?: string | undefined;
    text?: string | undefined;
}): string | undefined;
/** Whether a finding of this kind may block as a security finding (before the level). A finding with no kind is read as before: it may. */
export declare const securityKindMayBlock: (kind: string | undefined) => boolean;
/** Whether a finding of this kind may block at this level: a light check blocks only on a secret or a dangerous file type. */
export declare const securityKindBlocksAt: (level: SecurityReviewLevel, kind: string | undefined) => boolean;
export declare const SECURITY_REVIEW_REASON_MAX = 200;
/** What the worker is sent: the level and why. */
export declare const SecurityReviewTierSchema: z.ZodObject<{
    level: z.ZodEnum<{
        light: "light";
        normal: "normal";
        full: "full";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export type SecurityReviewTier = z.infer<typeof SecurityReviewTierSchema>;
/** What the task keeps (`flow.securityReview`): the tier, a stable code for why, the words, and the candidate it was decided for. */
export declare const SecurityReviewRecordSchema: z.ZodObject<{
    level: z.ZodEnum<{
        light: "light";
        normal: "normal";
        full: "full";
    }>;
    code: z.ZodString;
    reason: z.ZodString;
    candidateDigest: z.ZodString;
}, z.core.$strict>;
export type SecurityReviewRecord = z.infer<typeof SecurityReviewRecordSchema>;
/** The sentence the task shows for the security review: "Light security check: docs-only change". */
export declare const securityScopeSentence: (tier: Pick<SecurityReviewTier, "level" | "reason">) => string;
/** Ask for a kind on every finding, and say what each one means. Only added when the broker sent a tier (an older broker's strict report schema refuses the field). */
export declare const SECURITY_KIND_RULE = "Give every finding a \"kind\": \"secret\" (a credential, token, key or password in the change), \"dangerous_file\" (an executable, binary or archive, an install or self-running script, or a symbolic link that does not belong), \"security\" (an exploitable security problem), \"robustness\" (input validation, error handling or hardening that is not an exploitable problem here), or \"quality\" (anything else). Only secret, dangerous_file and security findings can block; a robustness or quality finding is a note: set \"blocking\": false on it.";
/** The reviewer's job at a level. Generic: no language, repository or customer is named. */
export declare function securityTierFocus(tier: SecurityReviewTier): string;
/**
 * A security finding read under a tier: a robustness or quality finding is a note; at the light level anything but a secret or a dangerous file type is a remark outside the check, also a note. A finding with no kind is left as it
 * is (it blocks by the old rule) except that a kind the level does not check is moved to `outside_tier`. The label is not the reviewer's last word: a robustness or quality finding whose text names a security class
 * (`effectiveSecurityKind`) is read as `security` and the level's rules apply to it (it blocks at normal and full, and is outside a light check).
 */
export declare function securityFindingUnderTier<T extends {
    kind?: SecurityFindingKind | undefined;
    blocking?: boolean | undefined;
    text?: string | undefined;
}>(finding: T, level: SecurityReviewLevel): T;
/** What the security reviewer's run reads from the broker's review context: the tier (the security role only), whether the answer asks for a kind, and the option the reader of the answer is given. Kept here so the run itself branches on nothing. */
export declare function securityTierOptions(role: "CRITIC" | "SECURITY", context: {
    securityTier?: SecurityReviewTier | undefined;
} | undefined): {
    tier: SecurityReviewTier | undefined;
    asked: boolean;
    parse: {
        securityLevel?: SecurityReviewLevel;
    };
};
/** Whether an answer asks for a finding's kind: the security reviewer under a tier, and only to a reader that knows the `blocking` flag it rides on. */
export declare const securityKindsAsked: (role: string, securityTier: boolean | undefined, notes: boolean | undefined) => boolean;
/** The answer shape with the kind asked for: the field in the JSON and the rule for its words. */
export declare function withSecurityKinds(shape: string, asked: boolean): string;
/** A finding read under the reviewer's tier: only a security reviewer's, only when a tier was sent, and not for a reader that predates the flags. */
export declare function findingUnderTier<T extends {
    kind?: SecurityFindingKind | undefined;
    blocking?: boolean | undefined;
}>(finding: T, options: {
    role?: string | undefined;
    securityLevel?: SecurityReviewLevel | undefined;
    notes?: boolean | undefined;
}): T;
