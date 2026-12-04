// Port lane L9a, port S1: object storage. PROVISIONAL (owner decision 58, until Pratik agrees; see docs/ports.md).
//
// Where files live that are too big or too plain for the document store: proof evidence, plan documents, a worker's results. In
// Cloud this is an S3 bucket (objects tagged with a retention class and expired by a lifecycle rule). The shape is the one lane L7b
// wrote for evidence (`EvidenceBlobStore`), promoted to a registry point so every lane that stores a file asks the same port.
// Code's adapters: the document store as the default, and an opt-in S3
// bucket (`@agentx/broker/plugins/object-storage-s3`, convergence lane A3, owner decision 72 O2).
//
// Keys are the caller's, are case-sensitive and look like paths (`private/<owner>/<workspace>/evidence/<task>/<digest>`). A key is
// checked by `isValidObjectKey` before any adapter uses it, so no adapter ever turns a key into a place outside its own store.
export class ObjectTooBigError extends Error {
    bytes;
    limit;
    constructor(bytes, limit) {
        super(`an object of ${String(bytes)} bytes does not fit this store (${String(limit)} at most)`);
        this.bytes = bytes;
        this.limit = limit;
        this.name = "ObjectTooBigError";
    }
}
/** The key already holds an object and the `put` did not ask to overwrite it. Nothing was changed. */
export class ObjectConflictError extends Error {
    key;
    constructor(key) {
        super("an object is already stored at this key (objects are immutable unless a put asks to overwrite)");
        this.key = key;
        this.name = "ObjectConflictError";
    }
}
export class ObjectKeyError extends Error {
    constructor(message) {
        super(message);
        this.name = "ObjectKeyError";
    }
}
export class ObjectMetaError extends Error {
    constructor(message) {
        super(message);
        this.name = "ObjectMetaError";
    }
}
export const OBJECT_KEY_MAX_CHARS = 1_024;
/**
 * Longest part between two slashes: 128, the same as the plain-id rule of the evidence erase (`PLAIN` in core/proof/evidence-erase.ts), so any id that erase accepts can be a part.
 * A folder adapter keeps a part as one file name of at most 255 bytes and spells a capital letter with two characters, so it refuses a part of 128 characters that is mostly capitals
 * (a lower-case id of 128 characters fits). Other adapters have no such limit.
 */
export const OBJECT_KEY_SEGMENT_MAX_CHARS = 128;
const SEGMENT = /^[A-Za-z0-9._=:@+,~-]+$/;
/**
 * Whether a key is one every adapter can keep: parts joined by `/`, each part 1 to 80 letters, digits or `. _ = : @ + , ~ -`, no part
 * that is `.` or `..`, no leading, trailing or doubled slash, at most 1024 characters.
 */
export function isValidObjectKey(key) {
    if (key.length === 0 || key.length > OBJECT_KEY_MAX_CHARS)
        return false;
    return key.split("/").every((part) => part.length <= OBJECT_KEY_SEGMENT_MAX_CHARS && part !== "." && part !== ".." && SEGMENT.test(part));
}
export function assertObjectKey(key) {
    if (!isValidObjectKey(key))
        throw new ObjectKeyError("an object key is parts of letters, digits and . _ = : @ + , ~ - joined by single slashes (no . or .. part)");
}
/** A prefix: a key's start. It may end in `/`, and it is never empty. */
export function assertObjectPrefix(prefix) {
    const body = prefix.endsWith("/") ? prefix.slice(0, -1) : prefix;
    if (prefix === "" || !isValidObjectKey(body === "" ? "x" : body))
        throw new ObjectKeyError("an object key prefix is the start of a key and is never empty");
}
/**
 * The most small text facts an object can carry, and their size (names and values, as UTF-8), so every adapter can keep them with the object. 2 KB is S3's own limit on user metadata
 * (convergence lane A3), so what one adapter keeps every adapter keeps.
 */
export const OBJECT_METADATA_LIMITS = { entries: 32, bytes: 2_048 };
export function assertObjectMeta(meta) {
    const entries = Object.entries(meta.metadata);
    const size = entries.reduce((sum, [name, value]) => sum + Buffer.byteLength(name) + Buffer.byteLength(value), 0);
    if (entries.length > OBJECT_METADATA_LIMITS.entries || size > OBJECT_METADATA_LIMITS.bytes)
        throw new ObjectMetaError("an object's metadata is at most 32 small text facts of 2 KB in all");
    if (meta.contentType === "" || meta.contentType.length > 200)
        throw new ObjectMetaError("an object has a content type of 1 to 200 characters");
}
