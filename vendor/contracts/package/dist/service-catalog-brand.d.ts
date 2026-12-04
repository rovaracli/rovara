import type { BundleImageCheck, MirrorCheck, VerifiedCatalog } from "./service-catalog-images.js";
import type { ServiceCatalog } from "./service-catalog.js";
/** Marks a catalog as verified (its signature held over the exact bytes and the strict schema parsed it): freezes it and registers it. Called only by `loadSignedCatalog`. */
export declare function registerVerifiedCatalog(catalog: ServiceCatalog): VerifiedCatalog;
/**
 * Marks a catalog made from the OWNER'S approved image list (owner-image-list.ts) as one a laptop may start images from: freezes it and registers it as verified AND as an owner-list catalog. Called only by `ownerCatalogOf`.
 * `resolveCatalogImage` (the signed-catalog, mirror and bundle rule that Cloud keeps) refuses an owner-list catalog, so this brand never passes for a signed one there.
 */
export declare function registerOwnerListCatalog(catalog: ServiceCatalog): VerifiedCatalog;
/** Marks the result of a registry digest check (passed or failed): freezes it and registers it. Called only by the registry checks. */
export declare function registerMirrorCheck(check: MirrorCheck): MirrorCheck;
/** Marks the result of a bundle digest check (passed or failed): freezes it and registers it. Called only by `checkBundleImages`. */
export declare function registerBundleCheck(check: BundleImageCheck): BundleImageCheck;
export declare const isVerifiedCatalog: (value: unknown) => boolean;
export declare const isOwnerListCatalog: (value: unknown) => boolean;
export declare const isMirrorCheck: (value: unknown) => boolean;
export declare const isBundleCheck: (value: unknown) => boolean;
