import { createPublicKey } from "node:crypto";
/** A trusted key, as a PEM "PUBLIC KEY" (SubjectPublicKeyInfo). A private key, a certificate or a non-P-256 key is refused. */
export declare function parseBundlePublicKey(pem: string): {
    keyId: string;
    key: ReturnType<typeof createPublicKey>;
};
