import type { TestEnvDependencyKind } from "./test-env-dependency.js";
export declare const GCP_PACK_FAMILIES: readonly ["pubsub", "firestore", "datastore", "bigtable", "spanner", "gcs", "bigquery"];
export type GcpPackFamily = (typeof GCP_PACK_FAMILIES)[number];
export declare const isGcpPackFamily: (family: unknown) => family is GcpPackFamily;
/** The project id the emulators and the code are told. Made up: no emulator checks it, and it is the same in every run, so it can never name a real project. */
export declare const GCP_FAKE_PROJECT_ID = "rovara-test-project";
/** The stack or laptop setting that switches the pack on, group by group. Unset, empty or anything else: nothing of the pack is on. */
export declare const GCP_PACK_SETTING_VARIABLE = "ROVARA_TEST_SERVICES_GCP_PACK";
export declare const GCP_PACK_GROUPS: readonly ["mirrored", "pulled", "bigquery"];
export type GcpPackGroup = (typeof GCP_PACK_GROUPS)[number];
/** The groups a setting value switches on: a comma list of exactly `mirrored`, `pulled` and `bigquery` (case and spaces ignored); every other word is dropped. Fail closed: undefined or empty is none. */
export declare function gcpPackGroupsOf(value: string | undefined): ReadonlySet<GcpPackGroup>;
/** How the image reaches a machine that runs it: `mirrored` (the licence allows Rovara's own registry copy) or `pulled_from_source` (never copied; pulled by digest from the publisher's registry). */
export declare const GCP_PACK_DISTRIBUTIONS: readonly ["mirrored", "pulled_from_source"];
export type GcpPackDistribution = (typeof GCP_PACK_DISTRIBUTIONS)[number];
export interface GcpPackFamilyInfo {
    /** The ONLY registry and repository this family's image may come from. */
    readonly registry: string;
    readonly repository: string;
    readonly distribution: GcpPackDistribution;
    /** Present on the entries that sit behind a gate that is not the licence. */
    readonly gate?: "r8_dry_run";
    readonly kind: TestEnvDependencyKind;
    /** The name the code reaches the emulator by on the run's network. */
    readonly alias: string;
    /** The port the emulator listens on (the first is the one the connection variables name). */
    readonly ports: readonly number[];
    /** What the image's licence file says, as an SPDX id or a `LicenseRef-` name. */
    readonly licence: string;
    /** The environment variables the Google client libraries read, with the run's placeholders (`{host}`, `{port}`, `{endpoint}`). */
    readonly env: Readonly<Record<string, string>>;
    /** What a person reads. */
    readonly name: string;
}
export declare const GCP_PACK: Readonly<Record<GcpPackFamily, GcpPackFamilyInfo>>;
/** The group a family is switched on with. */
export declare const gcpPackGroupOf: (family: GcpPackFamily) => GcpPackGroup;
/** Whether an image reference's registry and repository are the one this pack family may use (no other image, whatever its last name). */
export declare const gcpPackSourceMatches: (family: GcpPackFamily, registry: string, repository: string) => boolean;
/**
 * Variable names no Google client reads as a credential and that this pack must therefore never set: the pack points clients at emulators that need none. Used by the environment builder's check and by the tests.
 */
export declare const GCP_CREDENTIAL_VARIABLES: readonly string[];
