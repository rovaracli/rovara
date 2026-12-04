import { type AttributePath, type Condition, type DocumentKey, type IndexDefinition, type IndexSortRange, type SortKeyRange, type StoredDocument, type TransactItem, type UpdateOp } from "./document-store.js";
import type { JsonValue } from "./json.js";
/** Orders two strings by Unicode code point, which is the same as UTF-8 byte order and SQLite's BINARY collation. */
export declare function compareText(a: string, b: string): number;
/** Orders two numbers, or two strings; undefined for any other pair (different types do not compare). */
export declare function compareScalars(a: unknown, b: unknown): number | undefined;
export declare function deepEqual(a: JsonValue | undefined, b: JsonValue | undefined): boolean;
/** The value at a path, or undefined. A document that is absent holds nothing. */
export declare function valueAt(document: StoredDocument | undefined, path: AttributePath): JsonValue | undefined;
/** Whether a condition holds for a document (undefined: the item does not exist). See `Condition` for the rules. */
export declare function evaluateCondition(document: StoredDocument | undefined, condition: Condition): boolean;
/** Whether a sort key is in a range. */
export declare function sortKeyInRange(sortKey: string, range: SortKeyRange | undefined): boolean;
/** Whether an index sort value is in a range (a value of a different type than the bound is outside it). */
export declare function indexSortInRange(value: string | number, range: IndexSortRange | undefined): boolean;
/** Where a document sits in an index: its partition value and sort value, or undefined when it is not in the index. */
export declare function indexPlacement(index: IndexDefinition, document: StoredDocument): {
    partition: string;
    sort: string | number | undefined;
} | undefined;
export declare function assertValidKey(key: DocumentKey): void;
/** Checks the key, that the value is plain JSON within the depth limit, and the size limit. */
export declare function assertValidDocument(document: StoredDocument): void;
export declare function assertValidOps(ops: readonly UpdateOp[]): void;
/** Checks a transaction: size, no repeated key, valid steps. */
export declare function assertValidTransaction(items: readonly TransactItem[]): void;
/** Checks the keys of the document's indexes: right type, and no empty text. A document that lacks an attribute is simply not in that index. */
export declare function assertValidIndexAttributes(indexes: readonly IndexDefinition[], document: StoredDocument): void;
/** The ids of the keys in a list, refusing a repeat (a `getMany` rule). */
export declare function assertDistinctKeys(keys: readonly DocumentKey[]): void;
/** The document after applying `ops` to `document` (undefined: create it from `key`). Throws `invalid_request` for a bad path or type. */
export declare function applyUpdateOps(document: StoredDocument | undefined, key: DocumentKey, ops: readonly UpdateOp[]): StoredDocument;
