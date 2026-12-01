import { type AwsCallOptions, type CredentialSource, type WireTransport } from "./aws.js";
/** DynamoDB's wire format (AttributeValue) and the few calls the gateway makes. Plain values: string, safe integer, boolean, Uint8Array, arrays, objects. */
export type Plain = string | number | boolean | null | Uint8Array | Plain[] | {
    [key: string]: Plain;
};
export type Item = Record<string, Plain>;
type Wire = Record<string, unknown>;
export declare function marshal(value: Plain): Wire;
export declare function marshalItem(item: Readonly<Record<string, Plain>>): Record<string, Wire>;
export declare function unmarshal(value: unknown): Plain;
export declare function unmarshalItem(value: unknown): Item;
/** Builds one expression's attribute names and values, so none is unused (DynamoDB refuses unused ones). */
export declare class Expr {
    #private;
    readonly names: Record<string, string>;
    readonly values: Record<string, Plain>;
    name(attribute: string): string;
    value(value: Plain): string;
    /** The ExpressionAttributeNames/Values members, omitted when empty. */
    wire(): {
        ExpressionAttributeNames?: Record<string, string>;
        ExpressionAttributeValues?: Record<string, Wire>;
    };
}
export interface Key {
    pk: string;
    sk: string;
}
export interface TransactPut {
    kind: "Put";
    table: string;
    item: Item;
    condition?: (e: Expr) => string;
}
export interface TransactUpdate {
    kind: "Update";
    table: string;
    key: Key;
    update: (e: Expr) => string;
    condition?: (e: Expr) => string;
}
/** Writes nothing: fences the transaction on another item (DynamoDB ConditionCheck; IAM dynamodb:ConditionCheckItem). */
export interface TransactCheck {
    kind: "Check";
    table: string;
    key: Key;
    condition: (e: Expr) => string;
}
export type TransactAction = TransactPut | TransactUpdate | TransactCheck;
/** Why a transaction did not apply. "condition": item i's condition failed (reasons by index); "retry": a conflict or throttle. */
export declare class TransactionRefused extends Error {
    readonly reasons: readonly string[];
    constructor(reasons: readonly string[]);
    conditionFailed(index: number): boolean;
}
export interface DynamoOptions {
    region: string;
    credentials: CredentialSource;
    transport?: WireTransport;
    endpoint?: string;
    now?: () => number;
}
/** DynamoDB calls with consistent reads by default, bounded reads retried twice on throttling, writes never retried here. */
export declare class Dynamo {
    #private;
    constructor(options: DynamoOptions);
    get(table: string, key: Key, options?: AwsCallOptions & {
        consistent?: boolean;
    }): Promise<Item | undefined>;
    query(table: string, input: {
        index?: string;
        key: (e: Expr) => string;
        limit: number;
        consistent?: boolean;
        descending?: boolean;
    }, options?: AwsCallOptions): Promise<Item[]>;
    /** One conditional put. Returns false when its condition failed; throws on anything else. */
    put(table: string, item: Item, condition?: (e: Expr) => string, options?: AwsCallOptions): Promise<boolean>;
    update(table: string, key: Key, update: (e: Expr) => string, condition?: (e: Expr) => string, options?: AwsCallOptions): Promise<boolean>;
    /** Markers table only (the role allows DeleteItem nowhere else). */
    delete(table: string, key: Key, condition: (e: Expr) => string, options?: AwsCallOptions): Promise<boolean>;
    /**
     * All or nothing. `token` makes a retry of the same request idempotent for ten minutes (DynamoDB ClientRequestToken): an
     * unknown outcome is retried once with the same token, so a write that did apply is not applied twice.
     * Throws TransactionRefused (nothing applied), AwsUnknownError (still unknown) or AwsNotSentError.
     */
    transact(actions: readonly TransactAction[], token: string, options?: AwsCallOptions): Promise<void>;
}
export {};
