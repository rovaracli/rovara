/** What an object is stored with. */
export interface ObjectMeta {
    contentType: string;
    /** Small text facts about the object (its digest and kind), checked back on a stat. */
    metadata: Readonly<Record<string, string>>;
    /**
     * Names how long the object is kept. The classes are the caller's words (`evidence-std`, `evidence-short`); the adapter maps a class to
     * a number of days from its own settings, and keeps an object of an unknown class until it is deleted.
     */
    retention: string;
}
export interface ObjectStat {
    bytes: number;
    metadata: Readonly<Record<string, string>>;
}
/** What a caller may ask of a `put` beyond the object itself. */
export interface ObjectPutOptions {
    /**
     * Objects are immutable by default: a `put` on a key that already holds an object (that has not expired) throws `ObjectConflictError` and changes nothing, even when
     * two writers race for the key (exactly one wins). A caller that really means to replace an object says so with `overwrite: true`, and names why where it does.
     */
    overwrite?: true;
}
export interface ObjectStorage {
    /**
     * Stores the object. All of it is stored or none (a reader never sees half an object). An existing object is never replaced unless `options.overwrite` is set (see
     * `ObjectPutOptions`). Throws `ObjectConflictError` for a key that is taken, `ObjectTooBigError` for an object this store cannot hold, `ObjectKeyError` for a bad key and
     * `ObjectMetaError` for metadata that is too large.
     */
    put(key: string, bytes: Uint8Array, meta: ObjectMeta, options?: ObjectPutOptions): Promise<void>;
    /** The object, or undefined when there is none, it has expired, or it is bigger than `maxBytes` (never cut). */
    get(key: string, maxBytes: number): Promise<Uint8Array | undefined>;
    /** The size and metadata the store holds for the key, or undefined (none, or expired). */
    stat(key: string): Promise<ObjectStat | undefined>;
    /** Deletes the object. Deleting what is not there is not an error. */
    delete(key: string): Promise<void>;
    /**
     * Deletes every object whose key starts with `prefix` (a plain text prefix, as in S3: `a/b` also matches `a/bc`, so callers end a prefix
     * with `/` when they mean a folder). The prefix must not be empty. True when none is left.
     */
    deletePrefix(prefix: string): Promise<boolean>;
}
export declare class ObjectTooBigError extends Error {
    readonly bytes: number;
    readonly limit: number;
    constructor(bytes: number, limit: number);
}
/** The key already holds an object and the `put` did not ask to overwrite it. Nothing was changed. */
export declare class ObjectConflictError extends Error {
    readonly key: string;
    constructor(key: string);
}
export declare class ObjectKeyError extends Error {
    constructor(message: string);
}
export declare class ObjectMetaError extends Error {
    constructor(message: string);
}
export declare const OBJECT_KEY_MAX_CHARS = 1024;
/**
 * Longest part between two slashes: 128, the same as the plain-id rule of the evidence erase (`PLAIN` in core/proof/evidence-erase.ts), so any id that erase accepts can be a part.
 * A folder adapter keeps a part as one file name of at most 255 bytes and spells a capital letter with two characters, so it refuses a part of 128 characters that is mostly capitals
 * (a lower-case id of 128 characters fits). Other adapters have no such limit.
 */
export declare const OBJECT_KEY_SEGMENT_MAX_CHARS = 128;
/**
 * Whether a key is one every adapter can keep: parts joined by `/`, each part 1 to 80 letters, digits or `. _ = : @ + , ~ -`, no part
 * that is `.` or `..`, no leading, trailing or doubled slash, at most 1024 characters.
 */
export declare function isValidObjectKey(key: string): boolean;
export declare function assertObjectKey(key: string): void;
/** A prefix: a key's start. It may end in `/`, and it is never empty. */
export declare function assertObjectPrefix(prefix: string): void;
/**
 * The most small text facts an object can carry, and their size (names and values, as UTF-8), so every adapter can keep them with the object. 2 KB is S3's own limit on user metadata
 * (convergence lane A3), so what one adapter keeps every adapter keeps.
 */
export declare const OBJECT_METADATA_LIMITS: {
    readonly entries: 32;
    readonly bytes: 2048;
};
export declare function assertObjectMeta(meta: ObjectMeta): void;
