/** Where the image holds Docker's store with the worker, executor and verifier images (infra/machine-image.sh writes it, boot.sh's seed_docker_store reads it). */
export declare const MACHINE_IMAGE_SEED_DIR = "/opt/rovara/docker-seed";
/** The AMI tag that says which images (and which recipe) an AMI was baked for. */
export declare const MACHINE_IMAGE_KEY_TAG = "rovara:image-key";
/** The tag every resource of the pipeline and every AMI it makes carries: the release role may tag only AMIs that have it, and the release pins only a pin it recognises by it. */
export declare const MACHINE_IMAGE_PURPOSE_TAG: {
    readonly key: "rovara:purpose";
    readonly value: "machine-image";
};
/** The AMI tag the release sets on the AMI that is pinned now (and removes from the one it replaces): the lifecycle policy never deletes an AMI carrying it. */
export declare const MACHINE_IMAGE_PINNED_TAG = "rovara:pinned";
/** How many of the newest baked AMIs the lifecycle policy keeps besides the pinned one. */
export declare const MACHINE_IMAGE_RETAIN_COUNT = 3;
/** The pin the session provisioner reads (the same setting AUTOREQUALIFY writes: see docs/architecture/machine-image-pin.md for the one-writer rule). */
export declare const MACHINE_IMAGE_PIN_SETTING = "worker-qualified-ami-x86";
/** The bake the last release started and no release has finished yet: `<image key> <Image Builder build version ARN>`, or `none`. */
export declare const MACHINE_IMAGE_PENDING_SETTING = "machine-image-pending";
/** The stack the pipeline lives in (infra/lib/machine-image.ts); the release step does nothing when it does not exist. */
export declare const MACHINE_IMAGE_STACK = "AgentXMachineImage";
/** What the release prints when no image was baked: the machine boots from the stock image and pulls, exactly as before. */
export declare const MACHINE_IMAGE_NOT_BAKED = "MACHINE-IMAGE-NOT-BAKED";
/** The verifier image ref boot.sh pulls at every boot, read from boot.sh itself: the one place it is written. */
export declare function verifierImageOf(bootScript: string): string;
/** The key of one AMI: the exact images it holds and the recipe version that baked them. The same inputs give the same key, so an unchanged release (or a rollback) finds its AMI. */
export declare function machineImageKey(inputs: {
    workerImage: string;
    executorImage: string | undefined;
    verifierImage: string;
    recipeVersion: string;
}): string;
