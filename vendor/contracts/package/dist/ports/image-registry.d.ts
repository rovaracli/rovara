import type { SavedEnvRegistryAuth } from "../saved-env-image.js";
/** What one adapter can do. The core asks before it queues a build or names an image to a worker, so a worker is never sent what it cannot do. */
export interface ImageRegistryCapabilities {
    /** A worker can push an image it built to this registry with its own container tooling (the worker holds the login, nothing else). */
    workerPush: boolean;
    /** A worker can pull an image from this registry by digest. */
    workerPull: boolean;
    /** `startScan` does something. */
    scan: boolean;
}
/** What `list` says of one image the registry holds. */
export interface RegistryImage {
    /** `sha256:<64 hex>`. */
    digest: string;
    tags: string[];
    /** When the image was pushed (an ISO instant). */
    pushedAt: string;
}
/** `matches`: the repository is the one Rovara makes. `absent`: there is none (a first push makes it). `unusable`: it exists with other settings, so nothing is pushed or pulled. */
export type RepositoryState = "matches" | "absent" | "unusable";
export interface RegistryLogin {
    auth: SavedEnvRegistryAuth;
    /** When the login stops working (ms since the epoch); never later than `auth.expiresAt`. */
    expiresAtMs: number;
}
export interface RepositoryCall {
    companyId: string;
    /** A name `savedEnvRepositoryName` made. */
    repository: string;
}
export type ImageRegistryErrorCode = 
/** The registry could not be reached or could not do it now. Retry later. */
"unavailable"
/** The call is not one this adapter does (an unknown shape of repository name, a login it cannot bound to one repository). Never retried. */
 | "refused";
export declare class ImageRegistryError extends Error {
    readonly code: ImageRegistryErrorCode;
    constructor(code: ImageRegistryErrorCode, message: string);
    get retryable(): boolean;
}
export interface ImageRegistry {
    readonly capabilities: ImageRegistryCapabilities;
    inspect(call: RepositoryCall): Promise<RepositoryState>;
    /** A login that lives at most `maxSeconds`. Throws `ImageRegistryError`. */
    login(call: RepositoryCall & {
        access: "push" | "pull";
        maxSeconds: number;
    }): Promise<RegistryLogin>;
    /** The images of the repository, or `absent`. */
    list(call: RepositoryCall): Promise<RegistryImage[] | "absent">;
    /** Deletes these images (by digest). Digests the registry does not hold are ignored. */
    deleteImages(call: RepositoryCall & {
        digests: readonly string[];
    }): Promise<void>;
    /** Deletes the repository with its images. `absent`: it did not exist, which counts as done. */
    deleteRepository(call: RepositoryCall): Promise<"deleted" | "absent">;
    startScan?(call: RepositoryCall & {
        digest: string;
    }): Promise<void>;
    /** Lets go of what the adapter holds (a connection, a timer) so the process can exit. */
    close?(): Promise<void> | void;
}
