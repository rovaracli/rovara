import { z } from "zod";
import { type CATALOG_EDITIONS, type ServiceCatalog } from "./service-catalog.js";
import { type SubstituteImage } from "./test-env-dependency.js";
export type CatalogEdition = (typeof CATALOG_EDITIONS)[number];
declare const verifiedCatalogBrand: unique symbol;
/**
 * A catalog whose signature was checked over its exact bytes and whose strict schema held. The ONLY function that returns one is `loadSignedCatalog` (service-catalog-verify.ts); `resolveCatalogImage` takes nothing
 * else, so an unsigned or hand-built catalog cannot decide which image starts. The brand is also checked at run time (a private registry, `service-catalog-brand.ts`): a raw or cloned catalog is refused.
 */
export type VerifiedCatalog = ServiceCatalog & {
    readonly [verifiedCatalogBrand]: true;
};
/** Every catalog repository is under this root in the install's registry: `rovara-catalog/<env>/svc/<name>`. */
export declare const CATALOG_REGISTRY_ROOT = "rovara-catalog";
/** A registry host with an optional port: no scheme, no path, no credentials. */
export declare const CatalogRegistryHostSchema: z.ZodString;
/** The registry repository of a catalog repository (`svc/postgres`) in a named environment. Refuses anything that is not a name the catalog makes. */
export declare function catalogRepositoryName(env: string, repository: string): string;
/**
 * The repositories of the released catalog (`environments/service-catalog/catalog.json`), for code that cannot read the file (the CDK app is bundled for an Enterprise install). A contract test compares it with the
 * data file, so a catalog release that adds a repository fails until this list says so.
 */
export declare const SERVICE_CATALOG_REPOSITORIES: readonly string[];
/** The distinct repositories of a catalog, sorted. One registry repository exists per entry of this list (postgres 15, 16 and 17 share one). */
export declare function catalogRepositories(catalog: ServiceCatalog): string[];
/** `<registry>/<repository name>@sha256:<digest>`: the only form in which a catalog image is ever named for a pull. A tag cannot be built with this function. */
export declare function catalogImageReference(input: {
    registry: string;
    repositoryName: string;
    digest: string;
}): string;
export interface CatalogPin {
    readonly id: string;
    readonly repository: string;
    readonly digest: string;
    readonly platforms: readonly string[];
    readonly editions: readonly CatalogEdition[];
}
/** The entries that can be started: not retired, and pinned. An unpinned catalog has none. */
export declare function catalogPins(catalog: ServiceCatalog, edition?: CatalogEdition): CatalogPin[];
/** The helpers every run uses, whatever the project: pulled ahead with the defaults. Test-account proxies are not here (only with `ta`). */
export declare const PREPULL_ALWAYS_HELPER_NAMES: readonly ["dns-helper"];
export declare const PREPULL_MAX_IMAGES = 16;
export declare const PrepullListSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    catalogRevision: z.ZodNumber;
    images: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        repository: z.ZodString;
        digest: z.ZodString;
        platforms: z.ZodArray<z.ZodEnum<{
            "linux/arm64": "linux/arm64";
            "linux/amd64": "linux/amd64";
        }>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PrepullList = z.infer<typeof PrepullListSchema>;
/**
 * The images a worker pulls ahead of its first run, sorted by id: EVERY pinned, non-retired entry that a run can start from a real image (backing `local` or `emulated`: Postgres 15/16/17, MySQL, Valkey, Redis, RabbitMQ, the
 * emulator), plus the pinned defaults of the other families (the fake server) and the always-used helpers. A `helper` that is not always used (the test-account proxy, only with `ta`) and a non-default `fake` are not here. An unpinned
 * catalog gives an empty list (nothing is pulled before there is a digest). The broker refuses any dependency whose entry is not in this list (`isPrepulledEntry`), because the worker pulls nothing at run time.
 * It names a repository and a digest and nothing else: the registry host is the install's.
 */
export declare function catalogPrepullList(catalog: ServiceCatalog): PrepullList;
/** The name of a catalog image inside a release bundle (`svc-postgres-16`). Within the bundle's own name rule (BundleImageName). */
export declare function catalogBundleImageName(catalogId: string): string;
/** The images a bundle must carry for this catalog's Enterprise entries: name and digest reference, for the bundle builder. `source` is the registry the images were mirrored into and the environment it is for. */
export declare function catalogBundleImages(catalog: ServiceCatalog, source: {
    registry: string;
    env: string;
}): Array<{
    name: string;
    sourceRef: string;
}>;
export type BundleCatalogProblem = {
    id: string;
    problem: "missing";
} | {
    id: string;
    problem: "digest_mismatch";
    bundleDigest: string;
} | {
    id: string;
    problem: "unexpected_image";
    bundleImage: string;
};
/**
 * Whether a signed bundle's image list holds, for every Enterprise entry the catalog pins, an image of the entry's bundle name whose digest is exactly the catalog's. A bundle image with the catalog's name prefix that
 * the catalog does not pin is reported too (a bundle may not carry an image the catalog never reviewed). The bundle's signature is checked elsewhere (`verifyBundleSignature`); this reads the list that signature covers.
 */
export declare function bundleCatalogProblems(bundle: {
    images: ReadonlyArray<{
        name: string;
        sourceRef: string;
    }>;
}, catalog: ServiceCatalog): BundleCatalogProblem[];
/** The result of checking one image of a bundle against the catalog: the bundle holds the catalog's digest (`ok`), or does not (`missing`, `digest_mismatch`). The bundle's own signature is checked elsewhere. */
export type BundleImageCheck = {
    readonly id: string;
    readonly ok: true;
    readonly digest: string;
} | {
    readonly id: string;
    readonly ok: false;
    readonly code: "missing" | "digest_mismatch";
    readonly message: string;
};
/** One result per Enterprise entry the catalog pins; the `digest` of an `ok` result is the digest the bundle's image reference names, which equals the catalog's. */
export declare function checkBundleImages(bundle: {
    images: ReadonlyArray<{
        name: string;
        sourceRef: string;
    }>;
}, catalog: ServiceCatalog): BundleImageCheck[];
/** The result of asking a registry for the manifest of a digest and hashing the bytes (`checkMirrorServesDigest`, service-catalog-verify.ts). */
export type MirrorCheck = {
    id: string;
    ok: true;
    digest: string;
} | {
    id: string;
    ok: false;
    code: "missing" | "digest_mismatch" | "unreachable";
    message: string;
};
export declare const CATALOG_IMAGE_SOURCES: readonly ["rovara_registry", "signed_bundle", "company_registry"];
/**
 * What the install actually serves for an entry: where it comes from and the RESULT of the check that the source holds a digest (the registry's bytes hashed, or the bundle's image list read). Not a bare digest: a
 * caller has to have run a check to have one, and a check that failed is a refusal.
 */
export type ServedImage = {
    readonly source: "signed_bundle";
    readonly check: BundleImageCheck;
} | {
    readonly source: "rovara_registry" | "company_registry";
    readonly check: MirrorCheck;
};
/** An admin approval of a substitute image (TS40 makes the record). The port returns a LIVE approval, or nothing (never a revoked one). */
export interface SubstituteApprovalRecord {
    readonly approvalRef: string;
    readonly catalogId: string;
    readonly catalogDigest: string;
    readonly digest: string;
}
export interface SubstituteApprovalPort {
    find(approvalRef: string): Promise<SubstituteApprovalRecord | undefined>;
}
export declare const CATALOG_IMAGE_REFUSALS: readonly ["unknown_entry", "retired", "not_pinned", "edition_not_offered", "source_not_allowed", "digest_mismatch", "substitute_not_allowed", "substitute_replaces_other_digest", "substitute_approval_missing", "substitute_approval_mismatch", "substitute_not_served", "not_verified"];
export type CatalogImageRefusal = (typeof CATALOG_IMAGE_REFUSALS)[number];
export type ResolvedCatalogImage = {
    ok: true;
    id: string;
    kind: "catalog";
    repository: string;
    digest: string;
    source: ServedImage["source"];
} | {
    ok: true;
    id: string;
    kind: "substitute";
    repository: string;
    digest: string;
    catalogDigest: string;
    approvalRef: string;
    source: ServedImage["source"];
    label: string;
} | {
    ok: false;
    id: string;
    code: CatalogImageRefusal;
    message: string;
};
/** Fixed words (4.1.5 and DC-TS-1). `service` is the catalog id's name part. */
export declare const CATALOG_IMAGE_MESSAGES: Record<CatalogImageRefusal, (service: string) => string>;
/** The evidence label of a substitute (2.4): never plain "real". */
export declare const substituteImageLabel: (catalogId: string) => string;
export interface ResolveCatalogImageInput {
    /** From `loadSignedCatalog`: nothing else is accepted. */
    readonly catalog: VerifiedCatalog;
    readonly catalogId: string;
    readonly edition: CatalogEdition;
    /** What the install serves for this id, with the result of the digest check. */
    readonly served: ServedImage;
    /** The backing's substitute image, when it names one. */
    readonly substitute?: SubstituteImage | undefined;
    readonly approvals: SubstituteApprovalPort;
}
/** The sources an edition may use: Public pulls from Rovara's registry; Enterprise uses the signed bundle or the company's own registry. */
export declare const CATALOG_EDITION_SOURCES: Record<CatalogEdition, readonly ServedImage["source"][]>;
/**
 * Decides whether an image may start, and which digest it is. Fails closed: bad input, a port that throws and every unmet check are refusals, never exceptions. A started image is ALWAYS pinned by digest.
 */
export declare function resolveCatalogImage(input: ResolveCatalogImageInput): Promise<ResolvedCatalogImage>;
/** Every request resolved on its own. One image's refusal (or failure) never reaches another's result. */
export declare function resolveCatalogImages(requests: readonly ResolveCatalogImageInput[]): Promise<ResolvedCatalogImage[]>;
export {};
