import { type LoadedCatalog } from "./catalog-load-core.js";
import { type CatalogSigningKey, type CatalogTrustContext } from "./catalog-trust-core.js";
export type { CatalogSigningKey, CatalogTrustContext };
export declare const CATALOG_TRUSTED_SIGNING_KEYS: readonly CatalogSigningKey[];
/**
 * Whether this build compiles in a catalog signing key at all, valid or not. A build with any is a signed-catalog build (Cloud's): it uses the signed catalog and nothing else, and one whose keys none validate has no catalog
 * and refuses. Decided from the compiled-in LIST, never from the keys that validate (a mistyped key must not turn a signed build into one that reads the owner's list, owner-image-list.ts).
 */
export declare function catalogSigningKeysCompiledIn(list?: readonly CatalogSigningKey[]): boolean;
/** The account id in an ARN (`arn:aws:lambda:us-west-2:123456789012:function:...`), or nothing. */
export declare function accountIdOfArn(arn: string | undefined): string | undefined;
/** The PEM keys a verifier may trust right now. Possibly empty, and then nothing verifies (`loadSignedCatalog`: "no trusted catalog key"). Takes no list: only the compiled-in one. */
export declare function catalogTrustedKeyPems(context: CatalogTrustContext): string[];
/** The signed catalog, verified with the compiled-in keys. `trust` carries the running account (from the process's own identity). Nothing else widens or narrows the keys. */
export declare function loadSignedCatalog(input: {
    catalogBytes: Uint8Array;
    signatureBytes: Uint8Array;
    trust?: CatalogTrustContext;
}): LoadedCatalog;
