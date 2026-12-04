// Test services slice 1: which catalog keys a verifier trusts, as pure functions of the lists it is GIVEN. NOT exported from the package's index: production code reaches it only through `catalog-trust.ts`, which gives
// it the compiled-in list and nothing else. (Cloud's staging-only key, its build flavor and its testing seam are Cloud's and are not carried here.)
import { parseBundlePublicKey } from "./signing-key.js";
function pemsOf(keys) {
    return keys.flatMap((key) => {
        try {
            return key.algorithm === "ECDSA_SHA_256" && parseBundlePublicKey(key.publicKey).keyId === key.keyId ? [key.publicKey] : [];
        }
        catch {
            return [];
        }
    });
}
/** The PEM keys that count: the real ones. */
export function trustedKeyPemsOf(_context, lists) {
    return pemsOf(lists.real);
}
