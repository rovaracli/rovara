import { z } from "zod";
import { type DocumentStore } from "./ports/document-store.js";
/** The longest a cached base score is used (DECISIONS 170: "a maximum age"). A project may set it lower (`maxAgeDays`), never higher. */
export declare const EVAL_BASE_CACHE_TTL_DAYS = 30;
/** The rounds that can have measured a base score (a working sandbox's round never fills the cache). */
export declare const EVAL_BASE_ROUND_KINDS: readonly ["check_sealed", "check_unsealed"];
export declare const EvalBaseRecordSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    standInSetVersion: z.ZodOptional<z.ZodString>;
    measures: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        unit: z.ZodString;
        direction: z.ZodEnum<{
            up_good: "up_good";
            down_good: "down_good";
        }>;
        value: z.ZodNumber;
        spread: z.ZodOptional<z.ZodNumber>;
        count: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    questions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        samples: z.ZodArray<z.ZodObject<{
            pass: z.ZodBoolean;
            answer: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    caseCount: z.ZodNumber;
    recordedOn: z.ZodString;
    roundKind: z.ZodEnum<{
        check_unsealed: "check_unsealed";
        check_sealed: "check_sealed";
    }>;
    runnerSchemaVersion: z.ZodNumber;
}, z.core.$strict>;
export type EvalBaseRecord = z.infer<typeof EvalBaseRecordSchema>;
/** Everything a base score depends on. The `hiddenSetHash` is the hidden set's SHA-256, or the word `none`. */
export interface EvalBaseCacheKeyParts {
    readonly company: string;
    readonly project: string;
    /** Writer attestation commit (40/64 hex). V1 keys include it; dependency-keyed V2 reads do not. */
    readonly baseCommit: string;
    /** Trusted hash of ALL code files at this revision; omit only for legacy per-commit records. */
    readonly codeHash?: string;
    /** Pinned scorer/judge, required together with codeHash. */
    readonly judgePin?: string;
    readonly evalSetHash: string;
    readonly hiddenSetHash: string;
    /** `evalCommandFingerprint` of the eval command. */
    readonly commandFingerprint: string;
    /** The catalog row id of the model the eval called. */
    readonly catalogRowId: string;
    readonly model: string;
    /** The EXACT model version the eval called (the provider's snapshot or version id, not the family name). A new version is a new key: the old code is re-run only then (DECISIONS 170). */
    readonly modelVersion: string;
    /** Fingerprint of the rule, pinned judge, image and route used to measure the score. */
    readonly settingsFingerprint: string;
    /**
     * L4-E34 (E4): the version of the stand-in set (images, seeds, row generator, answer sets) the score was measured against (`standInSetVersion`). Absent: the eval used no stand-ins, and the key is what it was before this part
     * existed. A new version is a new key: a fresh base run under the approved cap, never a score taken against other data.
     */
    readonly standInSetVersion?: string;
}
/** What the runner attests about a base round: it ran in a Rovara-only checkout of the base commit (nothing of the coding agent's), with the working sandbox paused. Without it a base score is neither compared nor cached. */
export interface EvalBaseAttestation {
    readonly checkout: "rovara_only";
    readonly workingSandboxPaused: true;
    readonly baseCommit: string;
}
/**
 * The ONLY way to make an attestation, branded so a hand-written object is not one. It must be called by the code that makes the Rovara-only checkout of the base commit, AFTER it has checked the working sandbox is paused (the
 * runner seam: TE-B1's fresh round is the natural home). The factory cannot verify that itself; what it prevents is a plain object (a runner's claim, a test double in production code) passing as one.
 */
export declare function attestRovaraOnlyBaseCheckout(args: {
    readonly baseCommit: string;
}): EvalBaseAttestation;
/** True for an object `attestRovaraOnlyBaseCheckout` made. */
export declare function isEvalBaseAttestation(value: unknown): value is EvalBaseAttestation;
/** SHA-256 (hex) of an eval command's text under a fixed domain. */
export declare function evalCommandFingerprint(command: string): string;
/**
 * The cache key: SHA-256 (hex) over a fixed domain and the canonical JSON of the NAMED parts (so text cannot move from one part to another). Throws RangeError naming the part, never its value, when a part is not what it must be.
 */
export declare function evalBaseCacheKey(parts: EvalBaseCacheKeyParts): string;
/** Who wrote a record: only Rovara's own base round, for the commit the key names. */
export interface EvalBaseWriteProvenance {
    readonly writer: "rovara_base_round";
    readonly baseCommit: string;
}
/** Persisted seconds, not milliseconds. A stale host may only finish its own mark. */
export interface EvalBaselineMark {
    readonly claimId: string;
    readonly startedAt: number;
    readonly expiresAt: number;
    readonly state: "measuring" | "finished";
}
export type EvalBaselineStart = {
    status: "started";
    mark: EvalBaselineMark;
} | {
    status: "measuring" | "unavailable";
};
/** The read and write seam. TE-C1's baseline store implements the same two calls. */
export interface BaseScoreCache {
    /** The record for these parts, or undefined (a miss, an unreadable record, another company's, an expired one, a store that is down). */
    read(parts: EvalBaseCacheKeyParts): Promise<EvalBaseRecord | undefined>;
    /** Refresh requires these document-backed operations; score-only legacy caches can still serve saved scores. */
    readMeasurement?(parts: EvalBaseCacheKeyParts): Promise<"idle" | "measuring" | "unavailable">;
    startMeasurement?(parts: EvalBaseCacheKeyParts): Promise<EvalBaselineStart>;
    finishMeasurement?(parts: EvalBaseCacheKeyParts, mark: EvalBaselineMark): Promise<void>;
    write(parts: EvalBaseCacheKeyParts, record: EvalBaseRecord, provenance: EvalBaseWriteProvenance): Promise<"stored" | "refused">;
}
/** The cache over the document store, for one company. */
export declare function createDocumentBaseScoreCache(store: Pick<DocumentStore, "get" | "put" | "ttlAttribute">, options: {
    companyId: string;
    now?: () => number; /** A shorter maximum age than the default, in whole days (1 to 30). */
    maxAgeDays?: number;
}): BaseScoreCache;
