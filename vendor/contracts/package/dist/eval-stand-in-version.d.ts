/** The row generator's version. Change it whenever the generator would write different rows for the same schema: every stand-in set made with the old one is then a new version. */
export declare const STAND_IN_ROW_GENERATOR_VERSION = "rows-v1";
/** The most of each kind one set names (a bound, never a silent cut: a longer list is refused). */
export declare const STAND_IN_SET_LIMITS: Readonly<{
    images: 64;
    seeds: 256;
    answerSets: 256;
}>;
/** What a stand-in set was made from. Each seed and answer set is a sha-256 (hex) of its content; an image is its digest reference. */
export interface StandInSetParts {
    readonly images: readonly string[];
    /** Content digests of the seed files and seed commands, in the order they are loaded (order changes the data, so it is part of the version). */
    readonly seeds: readonly string[];
    readonly generatorVersion: string;
    /** Digests of the stored answer sets (an unordered set). */
    readonly answerSets: readonly string[];
}
/** Whether a value is a stand-in set version (a sha-256 in lower-case hex). */
export declare const isStandInSetVersion: (value: unknown) => value is string;
/**
 * The version of a stand-in set: SHA-256 (hex) over a fixed domain and the canonical JSON of the named parts. Images and answer sets are sets (sorted, repeats removed); seeds keep their order. Throws RangeError naming the part,
 * never its value, for a part that is not what it must be.
 */
export declare function standInSetVersion(parts: StandInSetParts): string;
/**
 * The settings fingerprint of a measurement made against a stand-in set: the approved fingerprint (`evalSettingsFingerprintOf` without a version) bound with the version. With no version it returns the fingerprint unchanged, so
 * every eval without stand-ins keeps its key. Throws RangeError for a fingerprint or a version that is not 64 hex characters.
 */
export declare function standInSettingsFingerprint(settingsFingerprint: string, version: string | undefined): string;
