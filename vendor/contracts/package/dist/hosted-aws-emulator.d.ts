import type { CatalogEntry, Emulator } from "./service-catalog.js";
/** The catalog family (and the name of the id) of Rovara local AWS. */
export declare const HOSTED_AWS_EMULATOR_FAMILY: "local-aws";
/** The last name of the image's repository, in the source registry and in the install's copy: what says that an entry of this family is the emulator image (the family is read from it, as a database's is from `postgres`). */
export declare const HOSTED_AWS_EMULATOR_IMAGE_NAME = "rovara-local-aws";
/** Where the image is published, for the copy into the install's registry. Public: the copy needs no sign-in. */
export declare const HOSTED_AWS_EMULATOR_SOURCE: {
    readonly registry: "ghcr.io";
    readonly repository: "rovaracli/rovara-local-aws";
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
