import { type CredentialSource, type WireTransport } from "./aws.js";
import { type KmsLike, type ProductKeyFingerprinter } from "./product-seal.js";
/**
 * KMS's JSON protocol for the two calls product-key sealing makes (product-seal.ts kmsProductKeyService): GenerateDataKey and
 * Decrypt, both with an encryption context. Node built-ins only (the image holds no node_modules), like aws.ts's other clients.
 * A KMS refusal is thrown with the service's error code as its `name` (InvalidCiphertextException, IncorrectKeyException, ...),
 * so the seal can tell "this record is not ours" from an outage. Blobs travel base64 both ways; nothing here is logged.
 */
export interface KmsClientOptions {
    region: string;
    credentials: CredentialSource;
    transport?: WireTransport;
    endpoint?: string;
    now?: () => number;
}
export declare class KmsRefused extends Error {
    constructor(code: string);
}
/** KmsLike plus GenerateMac (the fingerprint key, an HMAC_256 KMS key: the secret never leaves KMS). */
export interface KmsWithMac extends KmsLike {
    generateMac(input: {
        KeyId: string;
        Message: Uint8Array;
    }): Promise<{
        Mac?: Uint8Array;
    }>;
    /** KMS VerifyMac: true only when KMS answers MacValid true. A wrong MAC is KMS's KMSInvalidMacException (thrown as KmsRefused). */
    verifyMac(input: {
        KeyId: string;
        Message: Uint8Array;
        Mac: Uint8Array;
    }): Promise<boolean>;
}
export declare function awsKms(options: KmsClientOptions): KmsWithMac;
/**
 * Keyed fingerprints (F1-d L4) from a KMS HMAC key: the same input as product-seal.ts hmacFingerprinter, hashed first so the
 * message stays under KMS's 4,096-byte limit. Used where keys are written (the settings service's routes); the gateway never needs it.
 */
export declare function kmsFingerprinter(kms: Pick<KmsWithMac, "generateMac">, keyId: string): ProductKeyFingerprinter;
