/** The sizes every adapter must accept at least. An adapter may allow more, never less. */
export const DOCUMENT_STORE_LIMITS = {
    /** `pk` and `sk` are each at most this many UTF-8 bytes. */
    maxKeyBytes: 1_024,
    /** One document, as compact JSON. */
    maxDocumentBytes: 400 * 1_024,
    /** Items in one transaction. */
    maxTransactItems: 100,
    /** All the documents a transaction writes, added up as compact JSON bytes. */
    maxTransactBytes: 4 * 1_024 * 1_024,
    /** Keys in one `getMany`. The keys must be different from each other. */
    maxGetMany: 100,
    /** Items in one query page. */
    maxPageSize: 1_000,
    /** Nesting depth of a document. */
    maxDepth: 32,
};
/** `"workflow.revision"` is `["workflow", "revision"]`. A name that holds a dot is written as an array. */
export function attributePath(path) {
    if (typeof path !== "string")
        return path;
    const parts = path.split(".");
    if (parts.some((part) => part === ""))
        throw new Error("an attribute path has no empty part");
    return parts;
}
/** Builders for conditions. `when.absent()` is the "write only if this item is new" test. */
export const when = {
    /** The item itself does not exist (the key attribute is absent). */
    absent: () => ({ op: "notExists", path: ["pk"] }),
    /** The item itself exists. */
    present: () => ({ op: "exists", path: ["pk"] }),
    exists: (path) => ({ op: "exists", path: attributePath(path) }),
    notExists: (path) => ({ op: "notExists", path: attributePath(path) }),
    eq: (path, value) => ({ op: "eq", path: attributePath(path), value }),
    lt: (path, value) => ({ op: "lt", path: attributePath(path), value }),
    lte: (path, value) => ({ op: "lte", path: attributePath(path), value }),
    gt: (path, value) => ({ op: "gt", path: attributePath(path), value }),
    gte: (path, value) => ({ op: "gte", path: attributePath(path), value }),
    beginsWith: (path, prefix) => ({ op: "beginsWith", path: attributePath(path), prefix }),
    and: (...conditions) => ({ op: "and", conditions }),
    or: (...conditions) => ({ op: "or", conditions }),
    not: (condition) => ({ op: "not", condition }),
};
export const change = {
    set: (path, value) => ({ op: "set", path: attributePath(path), value }),
    setIfAbsent: (path, value) => ({ op: "setIfAbsent", path: attributePath(path), value }),
    remove: (path) => ({ op: "remove", path: attributePath(path) }),
    add: (path, amount) => ({ op: "add", path: attributePath(path), amount }),
};
export class DocumentStoreError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = "DocumentStoreError";
    }
    get retryable() {
        return this.code !== "invalid_request";
    }
}
/** Every item of a query, following cursors. */
export async function queryAll(store, request) {
    const items = [];
    let cursor;
    do {
        const page = await store.query(cursor === undefined ? request : { ...request, cursor });
        items.push(...page.items);
        cursor = page.cursor;
    } while (cursor !== undefined);
    return items;
}
/** Every item of an index query, following cursors. */
export async function queryIndexAll(store, request) {
    const items = [];
    let cursor;
    do {
        const page = await store.queryIndex(cursor === undefined ? request : { ...request, cursor });
        items.push(...page.items);
        cursor = page.cursor;
    } while (cursor !== undefined);
    return items;
}
