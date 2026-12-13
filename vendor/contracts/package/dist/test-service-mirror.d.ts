import { type OwnerListEntry } from "./owner-image-list.js";
import { type OwnerStarterImage } from "./owner-starter-images.js";
/** An ECR registry host of one account and region: `<12 digits>.dkr.ecr.<region>.amazonaws.com`. */
export declare const ECR_REGISTRY_PATTERN: RegExp;
/** One repository of the mirror: the starter it holds and the ECR repository name. */
export interface TestServiceMirrorRepository {
    /** The starter image (its pinned Docker Hub reference and digest). */
    readonly starter: OwnerStarterImage;
    /**
     * The ECR repository name, `agentx-<env>--test-services/<image>-<major>/<image>`: the last part is the image's own name, so the family is read from it exactly as from the Docker Hub name. The first part is NOT
     * `agentx-<env>/`: that is the environment's ECR pull-through prefix (public.ecr.aws), where the worker role may import and create repositories; the copies stay outside it. The double hyphen is one no environment name holds (ENVIRONMENT_NAME_PATTERN), so no other environment's pull-through prefix (`agentx-prod-test-services/` for an environment named prod-test-services) can match either.
     */
    readonly repositoryName: string;
    /** The starter's 64 hex digest (the copy's digest). */
    readonly digest: string;
    /** The tag the copy carries, `<major>-<first 12 of the digest>`: unique per digest, so an immutable tag never has to move. A label only. */
    readonly tag: string;
}
/** The repository of Rovara local AWS in an environment's mirror, whether or not the image has a digest yet (the build pushes to it BEFORE a digest exists to pin). */
export declare function hostedAwsEmulatorRepositoryName(env: string): string;
/** The ECR repositories an environment's mirror CREATES, in order: one per hosted starter image and always the emulator's, so its repository exists (private, empty) before the first build and before a digest is pinned. */
export declare function testServiceMirrorRepositoryNames(env: string, starters?: readonly OwnerStarterImage[]): Array<{
    repositoryName: string;
    starter: string;
}>;
/**
 * The repositories of an environment's mirror, one per hosted starter image (the five databases and, once it has a digest, Rovara local AWS: owner-starter-images.ts `hostedStarterImages`), in the list's order. Throws on a name
 * that is not an environment name. `starters` is for tests; a release's own is the hosted starter list.
 */
export declare function testServiceMirrorRepositories(env: string, starters?: readonly OwnerStarterImage[]): TestServiceMirrorRepository[];
/**
 * The owner list a hosted worker runs from: each starter, named by the install's own copy (`<registry>/<repository>@sha256:<the starter's digest>`), with the starter's family and version. Every entry passes the owner-list
 * schema (pinned by digest, no tag, the family the image's own). Throws on a registry that is not an ECR registry or an environment that is not a name.
 */
export declare function mirroredStarterEntries(registry: string, env: string, starters?: readonly OwnerStarterImage[]): OwnerListEntry[];
