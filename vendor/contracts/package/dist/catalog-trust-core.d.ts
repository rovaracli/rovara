export interface CatalogSigningKey {
    /** SHA-256 (hex) of the key's SubjectPublicKeyInfo DER, as `parseBundlePublicKey` computes it. A key whose id does not match its PEM is dropped. */
    readonly keyId: string;
    /** The public key as a PEM PUBLIC KEY (SPKI), ECDSA P-256. */
    readonly publicKey: string;
    readonly algorithm: "ECDSA_SHA_256";
}
export interface CatalogTrustContext {
    /** The AWS account the process is running in, from its own identity, or undefined. Code trusts the same keys in every account; an install that adds an account-bound key list (Cloud's staging) does it outside this package. */
    readonly runningAccountId: string | undefined;
}
export interface CatalogTrustLists {
    readonly real: readonly CatalogSigningKey[];
}
/** The PEM keys that count: the real ones. */
export declare function trustedKeyPemsOf(_context: CatalogTrustContext, lists: CatalogTrustLists): string[];
