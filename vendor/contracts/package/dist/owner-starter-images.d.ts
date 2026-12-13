import { type OwnerImageFamily, type OwnerListEntry } from "./owner-image-list.js";
import { type GcpPackDistribution, type GcpPackFamily, type GcpPackGroup } from "./gcp-pack-images.js";
export interface OwnerStarterImage extends OwnerListEntry {
    /** What a person reads: `postgres:16`. */
    readonly requested: string;
    /** Where the digest came from (the registry, the tag and the day it was read). */
    readonly source: string;
}
export declare const OWNER_STARTER_IMAGES: readonly OwnerStarterImage[];
/** The starter list as list entries (what `normalizeOwnerList` and `ownerCatalogOf` take). Never empty; every entry is checked by the owner-list schema when it is used. */
export declare const ownerStarterEntries: () => OwnerListEntry[];
/** The starter image of a family and major version (`postgres`, `16`), or undefined. */
export declare function starterImageFor(family: OwnerImageFamily, version: string): OwnerStarterImage | undefined;
/** Whether this exact pinned reference (registry, repository and digest) is a starter image. */
export declare const isStarterReference: (reference: string) => boolean;
export declare const HOSTED_AWS_EMULATOR_DIGEST: string | undefined;
/** The emulator as a starter image, or undefined while it has no digest. `digest` is for tests; the release's own is `HOSTED_AWS_EMULATOR_DIGEST`. */
export declare function hostedAwsEmulatorImage(digest?: string | undefined): OwnerStarterImage | undefined;
/** What Code's AWS deployment runs: the starter databases and, when it has a digest, Rovara local AWS. Never empty. */
export declare const hostedStarterImages: (digest?: string | undefined) => readonly OwnerStarterImage[];
/** The hosted starter list as list entries (what `normalizeOwnerList` and `ownerCatalogOf` take). */
export declare const hostedStarterEntries: (digest?: string | undefined) => OwnerListEntry[];
export interface OwnerGcpPackImage {
    /** What a person reads: `fsouza/fake-gcs-server:1.56.1`. */
    readonly requested: string;
    readonly family: GcpPackFamily;
    readonly version: string;
    /** The pinned SOURCE reference (`registry/repository@sha256:<index digest>`). */
    readonly reference: string;
    readonly distribution: GcpPackDistribution;
    /** Behind a gate that is not the licence (BigQuery: the R8 dry run). */
    readonly gate?: "r8_dry_run";
    /** Where the digest came from, the day it was read, and the licence reading that decides `distribution`. */
    readonly source: string;
}
export declare const OWNER_GCP_PACK_IMAGES: readonly OwnerGcpPackImage[];
/** The pack's images of the groups that are on (`mirrored`, `pulled`, `bigquery`), in list order. Nothing of a group that is not named. */
export declare const ownerGcpPackImagesOf: (groups: ReadonlySet<GcpPackGroup>) => OwnerGcpPackImage[];
/** The pack's images the setting value switches on: the one place the setting is read. Unset or unreadable is none. */
export declare const ownerGcpPackImagesFor: (environment: Readonly<Record<string, string | undefined>>) => OwnerGcpPackImage[];
/** The pack's images as list entries (what `normalizeOwnerList` and `ownerCatalogOf` take). */
export declare const ownerGcpPackEntries: (images: readonly OwnerGcpPackImage[]) => OwnerListEntry[];
/** The pack's images the install's registry mirror may copy: every `mirrored` one (the licence allows a copy; BigQuery still needs the R8 gate to be switched on before it is offered). The pulled image is never in this list. */
export declare const ownerGcpPackMirrorable: () => OwnerGcpPackImage[];
/** Whether this exact pinned reference is one the pack pulls straight from the publisher's registry (never mirrored). */
export declare const isPulledFromSourceReference: (reference: string) => boolean;
