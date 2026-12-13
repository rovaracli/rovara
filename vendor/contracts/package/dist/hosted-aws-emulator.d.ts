import type { CatalogEntry, Emulator } from "./service-catalog.js";
/** The catalog family (and the name of the id) of Rovara local AWS. */
export declare const HOSTED_AWS_EMULATOR_FAMILY: "local-aws";
/** The last name of the image's repository, in the source registry and in the install's copy: what says that an entry of this family is the emulator image (the family is read from it, as a database's is from `postgres`). */
export declare const HOSTED_AWS_EMULATOR_IMAGE_NAME = "rovara-local-aws";
/**
 * The NAME the image has in the starter list (the broker's catalog keys an image by its repository and digest, never by where it is pulled from). Nothing is published there and nothing ever pulls from it: `.invalid` is a host
 * that can never resolve, so no copy can be made from it by mistake. The image lives only in each install's own private ECR repository (`testServiceMirrorRepositoryNames`).
 */
export declare const HOSTED_AWS_EMULATOR_SOURCE: {
    readonly registry: "private.rovara.invalid";
    readonly repository: "svc/rovara-local-aws";
};
/**
 * What the build pins, and where it comes from: the ONE home of these values (the build gives them to the Containerfile as build arguments and to the build script as variables; a test reads the Containerfile and the
 * stack against them). To move to another engine release: change the release (regenerate the service table, `AWS_EMULATOR_ENGINE_VERSION`), the package's sha256 for linux/amd64 and, if the fork changed, its snapshot commit.
 */
export declare const HOSTED_AWS_EMULATOR_BUILD: {
    /** The public snapshot of the fork (the Go front, its licence files and README), cloned anonymously. Only source is public; the image never is. */
    readonly forkRepository: "https://github.com/rovaracli/rovara-local-aws";
    /**
     * The snapshot commit (`snapshot/<first 12 of it>` on the fork): the fork's rovara/engine-<release> branch for CI. The build refuses a checkout that is not exactly this commit. The front at this commit is
     * engine-agnostic at run time (it starts whatever engine binary the image holds), but its service identification tables (front/services_gen.go) are generated from the service table of ONE release, so this commit
     * must be the front regenerated for `AWS_EMULATOR_ENGINE_VERSION` (the fork's `gen -check` proves it against Code's table; the weekly updater, scripts/aws-emulator/weekly-update.sh, moves both together).
     */
    readonly forkCommit: "49f9e2f59e1ef4d1f26681d83999bc7659ed7f46";
    /** The image's one platform: every Rovara machine is x86_64. */
    readonly platform: "linux/amd64";
    /** The sha256 of AWS's signed x86_64 package of the table's engine release (`aws-emulator_<AWS_EMULATOR_ENGINE_VERSION>-1_amd64.deb`), read by scripts/aws-emulator/verify-engine-package.sh after the gpgv VALIDSIG by the signer below (the Containerfile checks both again). */
    readonly engineDebSha256: "5f04ca25922d1f43a499e1ac643e7f0821db1cf01b999638ded8359bffa9cba8";
    /** The fingerprint of AWS's publishing key: the only key the package's signature may be by. */
    readonly engineSignerFingerprint: "98BCF336A3BE53B734E967C52E5BF49BD940F624";
    readonly engineBaseUrl: "https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS";
    /** The Containerfile, in this repository. */
    readonly containerfile: "environments/local-aws/Containerfile";
};
/** Whether an image repository is the emulator's: only its last name counts (the same rule as for a database), so the install's copy and the source both pass. */
export declare const isHostedAwsEmulatorRepository: (repository: string) => boolean;
/** The services Rovara local AWS lists in each tier on purpose; every other service of the generated table is `available` (the chooser never picks it by default). The same lists as the signed catalog's entry. */
export declare const HOSTED_AWS_EMULATOR_SERVICES: Emulator["services"];
/** What Rovara starts the emulator with, fixed here and read from nowhere else. 512 MiB: private memory is held to 256 MiB at peak and the 64 MiB /tmp counts against the container. */
export declare const HOSTED_AWS_EMULATOR_PROFILE: Pick<CatalogEntry, "run" | "health" | "resources" | "connect" | "reset"> & {
    licence: string;
    emulator: Emulator;
};
