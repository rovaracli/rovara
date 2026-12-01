import { type Dynamo, type Key } from "./dynamo.js";
import { CURRENT_STAGE, type ProductKeyTable, type StoredRow, type TableWrite } from "./product-keys.js";
/**
 * Every key of the company tables starts with this, followed by the install and company (`CO#` + JSON.stringify([iss, cid]) ...), so the
 * role's dynamodb:LeadingKeys condition can refuse any other key. The gateway's deploy.ts re-exports it (one definition).
 */
export declare const GATEWAY_COMPANY_KEY_PREFIX = "CO#";
/** The table's TTL attribute (infra/lib/model-gateway.ts sets it; the contract test pins the two). */
export declare const PRODUCT_KEYS_TTL_ATTRIBUTE = "expiresAt";
/** Splits a store key `CO#[iss,cid]#rest` into the table key. Anything else is refused (never guessed). */
export declare function productKeyTableKey(key: string): Key;
export declare class DynamoProductKeyTable implements ProductKeyTable {
    #private;
    private readonly db;
    private readonly table;
    constructor(db: Dynamo, table: string);
    get(key: string, read?: {
        stage: typeof CURRENT_STAGE;
    }): Promise<StoredRow | undefined>;
    transact(writes: readonly TableWrite[]): Promise<boolean>;
}
