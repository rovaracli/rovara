import type { VerifiedCatalog } from "./service-catalog-images.js";
export type LoadedCatalog = {
    ok: true;
    catalog: VerifiedCatalog;
    keyId: string;
} | {
    ok: false;
    reason: string;
};
/**
 * The catalog a caller may trust: size caps, the signature over the exact bytes, then the strict schema. A signed but half-pinned file does not get through (the schema refuses it), and neither does an unsigned
 * or wrongly signed one. An empty key list is "no trusted catalog key". Returns a reason in fixed words instead of throwing.
 */
export declare function loadSignedCatalogWith(input: {
    catalogBytes: Uint8Array;
    signatureBytes: Uint8Array;
}, trustedKeys: readonly string[]): LoadedCatalog;
