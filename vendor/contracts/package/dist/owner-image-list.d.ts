import { z } from "zod";
import { isOwnerListCatalog } from "./service-catalog-brand.js";
import { type GcpPackFamily } from "./gcp-pack-images.js";
import type { VerifiedCatalog } from "./service-catalog-images.js";
import { HOSTED_AWS_EMULATOR_FAMILY } from "./hosted-aws-emulator.js";
export { isOwnerListCatalog };
export declare const OWNER_IMAGE_DEFAULT_REGISTRY = "docker.io";
export declare const OWNER_IMAGE_REFERENCE_MAX = 300;
export interface ImageReference {
    /** The registry host (with an optional port). `docker.io` for a name with no host; `index.docker.io` and `registry-1.docker.io` are `docker.io`. */
    registry: string;
    /** The repository path; a Docker Hub name with no `/` is under `library/`. */
    repository: string;
    tag?: string;
    /** The 64 hex characters of a `@sha256:` digest. */
    digest?: string;
}
/**
 * An image reference as Docker reads it, or undefined for anything that is not a plain one: lower-case names only, no scheme, no credentials, no spaces or control characters, a digest only in the `@sha256:<64 hex>` form.
 * A first part is a registry host only when it holds a `.` or a `:` or is `localhost` (Docker's own rule).
 */
export declare function parseImageReference(text: unknown): ImageReference | undefined;
/** `registry/repository` of a parsed reference: the name an image has with no tag or digest. */
export declare const imageNameOf: (reference: Pick<ImageReference, "registry" | "repository">) => string;
/** `registry/repository@sha256:<digest>`: the only form in which an owner-approved image is ever started, inspected or pulled. */
export declare const pinnedImageReference: (reference: Pick<ImageReference, "registry" | "repository">, digest: string) => string;
/** How a person reads where an image comes from: "Docker Hub" for docker.io, otherwise the host. */
export declare const registryLabelOf: (registry: string) => string;
/** The image as a person reads it: `postgres:16 from Docker Hub` (the official Docker Hub images lose their `library/`). */
export declare function describeImage(reference: ImageReference): string;
export declare const OWNER_IMAGE_FAMILIES: readonly ["postgres", "mysql", "redis", "mongodb"];
export type OwnerImageFamily = (typeof OWNER_IMAGE_FAMILIES)[number];
export declare const OwnerImageFamilySchema: z.ZodEnum<{
    postgres: "postgres";
    mysql: "mysql";
    redis: "redis";
    mongodb: "mongodb";
}>;
/**
 * Every family a list ENTRY may have: the four an owner may approve, the GCP pack's (gcp-pack-images.ts) and Rovara local AWS (hosted-aws-emulator.ts). The pack's families and the emulator are in the STARTER list only
 * (owner-starter-images.ts, `OWNER_GCP_PACK_IMAGES`, `hostedStarterImages`): an owner's own approval (`ownerImageRequest`, the env list, a stored approval) stays on the four, so a repository or a person can never name an image for a
 * pack family or for the emulator. An entry of a pack family must name exactly the repository the pack gives it; an entry of the emulator's family must be an image named `rovara-local-aws`.
 */
export type OwnerListFamily = OwnerImageFamily | GcpPackFamily | typeof HOSTED_AWS_EMULATOR_FAMILY;
export declare const OWNER_LIST_FAMILIES: readonly ["postgres", "mysql", "redis", "mongodb", "pubsub", "firestore", "datastore", "bigtable", "spanner", "gcs", "bigquery", "local-aws"];
export declare const OwnerListFamilySchema: z.ZodEnum<{
    "local-aws": "local-aws";
    pubsub: "pubsub";
    firestore: "firestore";
    datastore: "datastore";
    bigtable: "bigtable";
    spanner: "spanner";
    gcs: "gcs";
    bigquery: "bigquery";
    postgres: "postgres";
    mysql: "mysql";
    redis: "redis";
    mongodb: "mongodb";
}>;
/** The family an image is by its repository's last name (`postgres`, `mysql`, `redis`, `mongo`; `valkey` runs as Redis), or undefined for any other image: nothing else has a run profile, so nothing else can be approved. */
export declare function familyOfRepository(repository: string): OwnerImageFamily | undefined;
/** The version a tag names (`16`, `16.4`, `16.4-alpine`, `v7.2`: the leading numbers), or undefined for a tag with none (`latest`, `stable`, a branch name). */
export declare function versionOfTag(tag: string | undefined): string | undefined;
export declare const majorOfVersion: (version: string) => string;
/** The catalog id an owner-approved image has: `postgres@16`. */
export declare const ownerCatalogIdOf: (family: OwnerListFamily, version: string) => string;
/** A version: major[.minor[.patch]], three digits each, except a patch of up to five (AWS Emulator's releases run past 999: `1.0.1217`). */
export declare const OWNER_LIST_VERSION: RegExp;
/** The least an entry carries that the worker needs to rebuild the same catalog: the pinned reference, its family and its version. */
export declare const OwnerListEntrySchema: z.ZodObject<{
    reference: z.ZodString;
    family: z.ZodEnum<{
        "local-aws": "local-aws";
        pubsub: "pubsub";
        firestore: "firestore";
        datastore: "datastore";
        bigtable: "bigtable";
        spanner: "spanner";
        gcs: "gcs";
        bigquery: "bigquery";
        postgres: "postgres";
        mysql: "mysql";
        redis: "redis";
        mongodb: "mongodb";
    }>;
    version: z.ZodString;
}, z.core.$strict>;
export type OwnerListEntry = z.infer<typeof OwnerListEntrySchema>;
/** What Code keeps for each image the owner approved (or a script listed): the entry and how and when it came to be approved. */
export declare const OwnerServiceImageSchema: z.ZodObject<{
    reference: z.ZodString;
    family: z.ZodEnum<{
        postgres: "postgres";
        mysql: "mysql";
        redis: "redis";
        mongodb: "mongodb";
    }>;
    version: z.ZodString;
    requested: z.ZodString;
    origin: z.ZodEnum<{
        env: "env";
        page: "page";
    }>;
    approvedAt: z.ZodString;
    project: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type OwnerServiceImage = z.infer<typeof OwnerServiceImageSchema>;
/** The version and family a tag-form reference stands for, or the reason it cannot be approved. Pure: nothing is pulled. */
export type OwnerImageRequest = {
    ok: true;
    requested: string;
    reference: ImageReference & {
        tag: string;
    };
    family: OwnerImageFamily;
    version: string;
} | {
    ok: false;
    reason: "not_a_reference" | "has_digest" | "no_tag" | "unsupported_family" | "no_version";
};
export declare const OWNER_IMAGE_REFUSALS: Record<Extract<OwnerImageRequest, {
    ok: false;
}>["reason"], string>;
/** What `requested` (a tag-form reference such as `postgres:16`) would approve. */
export declare function ownerImageRequest(requested: unknown): OwnerImageRequest;
/**
 * The valid entries of a list, one per catalog id, sorted by id. When two name the same family and major version the FIRST in the order given is kept (the broker lists the built-in starter images first, so an image can never take
 * a starter's place). The broker, the worker and the guard's image list all use this, so they agree.
 */
export declare function normalizeOwnerList(entries: readonly unknown[]): OwnerListEntry[];
/** The key a plan names an owner-approved image by: its catalog repository and digest. */
export declare const ownerImageKey: (repository: string, digest: string) => string;
/** The references an owner list lets start, by key (`svc/postgres@sha256:<digest>`): what the worker turns a plan's repository and digest back into. */
export declare function ownerImageReferences(entries: readonly unknown[]): Map<string, string>;
/** The full digest references of a list, in its order: what the guard lets start. */
export declare const ownerListReferences: (entries: readonly unknown[]) => string[];
export declare const OWNER_LIST_CATALOG_REVISION = 1000;
/** The registry host and environment name an owner-list install gives the worker where the signed path gives its mirror: placeholders, never used to name an image (an `.invalid` host resolves nowhere). The images are named by `ownerImageReferences`. */
export declare const OWNER_LIST_REGISTRY = "owner-list.invalid";
export declare const OWNER_LIST_CATALOG_ENV = "owner";
/**
 * The catalog of an owner list, or undefined for an empty one. Every entry is `ownerApproved`, digest-pinned, in the public edition, with the family's fixed profile; the entries are real software (`backing: "local"`) and, in the starter
 * list only, Rovara local AWS (`backing: "emulated"`, hosted-aws-emulator.ts). There is no fake or helper entry, so a dependency that needs one is "not available yet" at the broker, and so is an AWS service while the list has no emulator. The highest version of each family is its default. Deterministic: the same list gives the same catalog in the broker and in the worker.
 */
export declare function ownerCatalogOf(entries: readonly unknown[]): VerifiedCatalog | undefined;
