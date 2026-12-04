const verifiedCatalogs = new WeakSet();
const ownerListCatalogs = new WeakSet();
const mirrorChecks = new WeakSet();
const bundleChecks = new WeakSet();
function deepFreeze(value) {
    if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
        Object.freeze(value);
        for (const child of Object.values(value))
            deepFreeze(child);
    }
    return value;
}
/** Marks a catalog as verified (its signature held over the exact bytes and the strict schema parsed it): freezes it and registers it. Called only by `loadSignedCatalog`. */
export function registerVerifiedCatalog(catalog) {
    deepFreeze(catalog);
    verifiedCatalogs.add(catalog);
    return catalog;
}
/**
 * Marks a catalog made from the OWNER'S approved image list (owner-image-list.ts) as one a laptop may start images from: freezes it and registers it as verified AND as an owner-list catalog. Called only by `ownerCatalogOf`.
 * `resolveCatalogImage` (the signed-catalog, mirror and bundle rule that Cloud keeps) refuses an owner-list catalog, so this brand never passes for a signed one there.
 */
export function registerOwnerListCatalog(catalog) {
    deepFreeze(catalog);
    verifiedCatalogs.add(catalog);
    ownerListCatalogs.add(catalog);
    return catalog;
}
/** Marks the result of a registry digest check (passed or failed): freezes it and registers it. Called only by the registry checks. */
export function registerMirrorCheck(check) {
    deepFreeze(check);
    mirrorChecks.add(check);
    return check;
}
/** Marks the result of a bundle digest check (passed or failed): freezes it and registers it. Called only by `checkBundleImages`. */
export function registerBundleCheck(check) {
    deepFreeze(check);
    bundleChecks.add(check);
    return check;
}
export const isVerifiedCatalog = (value) => typeof value === "object" && value !== null && verifiedCatalogs.has(value);
export const isOwnerListCatalog = (value) => typeof value === "object" && value !== null && ownerListCatalogs.has(value);
export const isMirrorCheck = (value) => typeof value === "object" && value !== null && mirrorChecks.has(value);
export const isBundleCheck = (value) => typeof value === "object" && value !== null && bundleChecks.has(value);
