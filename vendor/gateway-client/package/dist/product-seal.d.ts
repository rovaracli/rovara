export declare const PRODUCT_KEY_PURPOSE = "rovara-product-ai-key";
/** The row a sealed key belongs to. Every field is part of the binding. */
export interface ProductKeyRow {
    iss: string;
    cid: string;
    owner: string;
    sourceId: string;
    versionId: string;
}
/** Where data keys come from (KMS deployed). Both calls are bound to the row by `context`. */
export interface ProductKeyService {
    generateDataKey(context: Readonly<Record<string, string>>): Promise<{
        plaintext: Uint8Array;
        wrapped: Uint8Array;
    }>;
    unwrapDataKey(wrapped: Uint8Array, context: Readonly<Record<string, string>>): Promise<Uint8Array>;
}
/** Fixed words, no detail: another key, another row, or damaged. */
export declare class SealedProductKeyRefused extends Error {
    constructor();
}
export declare const productKeyContext: (row: ProductKeyRow) => Record<string, string>;
export declare class ProductKeySealer {
    private readonly keys;
    constructor(keys: ProductKeyService);
    seal(plaintext: string, row: ProductKeyRow): Promise<string>;
    open(sealed: string, row: ProductKeyRow): Promise<string>;
}
/** The subset of the AWS SDK's aggregated `KMS` client this needs (structural: no SDK import in this package). */
export interface KmsLike {
    generateDataKey(input: {
        KeyId: string;
        KeySpec: "AES_256";
        EncryptionContext: Record<string, string>;
    }): Promise<{
        Plaintext?: Uint8Array;
        CiphertextBlob?: Uint8Array;
    }>;
    decrypt(input: {
        KeyId: string;
        CiphertextBlob: Uint8Array;
        EncryptionContext: Record<string, string>;
    }): Promise<{
        Plaintext?: Uint8Array;
    }>;
}
/** Data keys from KMS under the gateway's own product-key key. Decrypt names the key, so a record wrapped by any other key is refused. */
export declare function kmsProductKeyService(kms: KmsLike, keyId: string): ProductKeyService;
/** Data keys wrapped by a 32-byte key held in memory: tests and a laptop only, never a deployed gateway. */
export declare function localProductKeyService(key: Uint8Array): ProductKeyService;
/** Key fingerprints are a KEYED HMAC (F1-d L4), never a plain hash of the key: a leaked fingerprint can't be checked against a guessed key. */
export type ProductKeyFingerprinter = (input: {
    cid: string;
    owner: string;
    sourceId: string;
    key: string;
}) => Promise<string>;
export declare function hmacFingerprinter(secret: Uint8Array): ProductKeyFingerprinter;
