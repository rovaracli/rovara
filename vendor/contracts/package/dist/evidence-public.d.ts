import { type EvidenceTrustClass } from "./check-kinds.js";
import { EVIDENCE_CHECK_OUTCOMES, EVIDENCE_ISOLATIONS, EVIDENCE_LEVELS, EVIDENCE_RESULTS, type EvidencePackV2, type EvidencePackV2Read, type NewerEvidence } from "./evidence.js";
import { type PublicEvidenceAi } from "./evidence-ai.js";
/** The kinds of change the public summary can name (O43, O61). The change type is decided by Rovara, so a caller gives it; the pack holds none yet. Anything else is not shown. */
export declare const PUBLIC_CHANGE_TYPE_WORDS: Readonly<{
    readonly bug_fix: "Bug fix";
    readonly feature: "Feature";
    readonly refactor: "Refactor";
    readonly dependency_upgrade: "Dependency upgrade";
    readonly config_only: "Config only";
    readonly test_only: "Test only";
    readonly docs_only: "Docs only";
}>;
export type PublicChangeType = keyof typeof PUBLIC_CHANGE_TYPE_WORDS;
/** The only "weakest stage" words a public summary prints, written here word for word (the writer's CI words). Any other stage words may hold anything, so the summary says only that there is one. */
export declare const PUBLIC_WEAKEST_WORDS: readonly string[];
/** The residual of a run that is not sealed, in fixed words (O44): it is on every sandbox run, so a reader never takes "checked" for "walled off". Until the by-name model-host block exists (TE-F1/B1) the network was simply open; when it lands this line must name what still gets out (DECISIONS 163b D3: direct IP or DNS-over-HTTPS). */
export declare const PUBLIC_NOT_SEALED_WORDS = "Not sealed: outside network access was open in this run";
/** Where the details are (behind sign-in, O27). */
export declare const PUBLIC_DETAILS_WORDS = "Full details, screenshots and test output are behind sign-in";
export declare const PUBLIC_RENDER_LIMITS: Readonly<{
    readonly lineMax: 300;
    readonly linkMax: 300;
}>;
/** What the public summary may know about a pack: counts, flags and members of fixed tables. There is NOT ONE free-text field in it, by construction. */
export interface PublicEvidenceView {
    ai?: PublicEvidenceAi | undefined;
    aiNotRecorded?: boolean | undefined;
    result: (typeof EVIDENCE_RESULTS)[number] | "newer";
    reached: (typeof EVIDENCE_LEVELS)[number] | "newer";
    isolation: (typeof EVIDENCE_ISOLATIONS)[number] | "newer";
    /** Some check's proof rests on scripted AI replies. */
    scripted: boolean;
    /** "ci_none" and "ci_unreadable" are the two weakest-stage words the summary prints; "other" is any other words (not printed); undefined: no weakest stage. */
    weakest: "ci_none" | "ci_unreadable" | "other" | undefined;
    checks: {
        total: number;
        byOutcome: Record<(typeof EVIDENCE_CHECK_OUTCOMES)[number] | "newer", number>;
        tests: {
            total: number;
            failed: number;
            added: number;
        } | undefined;
        coverage: {
            linesChanged: number;
            linesCovered: number;
        } | undefined;
        /** How many checks are worded as scripted AI replies, and how many carry each trust class (only checks that carry one). */
        scripted: number;
        byTrust: Record<EvidenceTrustClass | "newer", number>;
    };
    dependencies: {
        total: number;
        byTrust: Record<EvidenceTrustClass | "newer", number>;
        oldestRecordedOn: string | undefined;
    };
    proof: {
        proven: number;
        loadFailureOnOld: number;
        heldDraft: boolean;
        markedReadyAnyway: boolean;
    } | undefined;
    weakening: {
        instructionFiles: number;
        ciExecutedFiles: number;
        absentOnNew: number;
        skipRise: number;
        removedTests: number;
        changedTestConfig: number;
        changedSnapshots: number;
        changedFixtures: number;
    };
    notTested: number;
    newer: boolean;
}
/**
 * The allow-list: the fields of a pack the public summary reads, and what is kept of each. Everything else in the pack is not looked at. Only the shapes below leave this function.
 * producer.isolation, level.reached, result; level.weakest.words (only as one of two fixed phrases); checks[].after, .proofBasis, .trust, .tests.{total,failed,errored,newTests (length)}, .coverage.{linesChanged,linesCovered};
 * dependencies[].trust, .recordedOn / .recording.recordedOn (only as a date); proof.{provenCount,loadFailureOnOld,heldDraft,override (present or not)}; weakening.* and flags.* (lengths and counts only); notTested (length only).
 */
export declare function publicEvidenceView(input: EvidencePackV2 | EvidencePackV2Read, newer?: NewerEvidence): PublicEvidenceView;
export interface PublicEvidenceOptions {
    /** What `readEvidencePack` reported, for the "newer evidence" line. */
    newer?: NewerEvidence | undefined;
    /** The kind of change, as Rovara decided it (O61). Shown only when it is one of `PUBLIC_CHANGE_TYPE_WORDS`. */
    changeType?: string | undefined;
    /**
     * Where the details are (behind sign-in): ONE configured Rovara origin (`https://host`, a public name with at least two labels: no IP address, port, path, query or credentials) and the task's opaque id. The renderer builds
     * `<origin>/t/<id>` itself, so no caller can put another host, or a customer, team or project name in a path. If either is not valid, the line says "open in Rovara" and has no link.
     */
    details?: {
        origin: string;
        taskId: string;
    } | undefined;
    /** Today's date (YYYY-MM-DD, the caller's clock: the renderer has none). With it, a recording more than 90 days old says so. */
    today?: string | undefined;
}
export interface PublicEvidenceRendering {
    firstLine: string;
    body: string[];
    text: string;
}
/** The link to a task's page behind sign-in, or undefined when the origin or the id is not valid. */
export declare function publicDetailsUrl(origin: unknown, taskId: unknown): string | undefined;
/** The view as fixed words. Pure; the same view and options always give the same text. */
export declare function renderPublicView(view: PublicEvidenceView, options?: PublicEvidenceOptions): PublicEvidenceRendering;
/** The public summary of a v2 pack: the allow-listed view of it, in fixed words. */
export declare function renderEvidencePublic(input: EvidencePackV2 | EvidencePackV2Read, options?: PublicEvidenceOptions): PublicEvidenceRendering;
