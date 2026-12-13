// Test services on Code's AWS deployment (DEC 254zm): the install's OWN copies of the starter images, one ECR repository per hosted starter image, in the install's own account and region.
//
// Why copies: a hosted worker pulls nothing from Docker Hub (no outside registry at boot, no Docker Hub secret, no rate limit). The controller copies each starter image ONCE, BY DIGEST, into its repository
// (scripts/test-services-mirror.ts), so the copy's index digest IS the starter's digest (a copy by digest keeps the index manifest byte for byte). The digest stays the identity everywhere: a tag on a copy is a
// label for people, never what is pulled or trusted.
//
// One source: the repositories, their names and the references a worker runs are all made HERE from the starter list (owner-starter-images.ts, a guard file, unchanged). The infrastructure (one repository per starter and
// the worker role's read grant), the worker's boot stage (through the worker image's own copy of this file: test-services-mirror-cli.ts) and the copy script all read these functions, so they cannot disagree.
//
// The broker's catalog keys an image by its catalog repository and digest (`svc/postgres@sha256:<digest>`, ownerImageReferences), never by where it is pulled from, so the broker's catalog (from the Docker Hub
// references) and a hosted worker's (from these mirrored references) are the same catalog: the same ids, the same digests.
import { ENVIRONMENT_NAME_PATTERN } from "./environments.js";
import { OwnerListEntrySchema, majorOfVersion, parseImageReference } from "./owner-image-list.js";
import { HOSTED_AWS_EMULATOR_IMAGE_NAME } from "./hosted-aws-emulator.js";
import { AWS_EMULATOR_ENGINE_VERSION } from "./generated/aws-emulator-services.js";
import { hostedStarterImages } from "./owner-starter-images.js";
/** An ECR registry host of one account and region: `<12 digits>.dkr.ecr.<region>.amazonaws.com`. */
export const ECR_REGISTRY_PATTERN = /^[0-9]{12}\.dkr\.ecr\.[a-z]{2}(?:-[a-z]+)+-[0-9]\.amazonaws\.com$/u;
/** One repository's name: `agentx-<env>--test-services/<image>-<major>/<image>` (the one rule, for the starters, the emulator's repository before it has a digest, and the build that pushes to it). */
const mirrorRepositoryName = (env, image, version) => `agentx-${env}--test-services/${image}-${majorOfVersion(version)}/${image}`;
/** The repository of Rovara local AWS in an environment's mirror, whether or not the image has a digest yet (the build pushes to it BEFORE a digest exists to pin). */
export function hostedAwsEmulatorRepositoryName(env) {
    if (typeof env !== "string" || !ENVIRONMENT_NAME_PATTERN.test(env))
        throw new Error("the test service mirror needs a named environment");
    return mirrorRepositoryName(env, HOSTED_AWS_EMULATOR_IMAGE_NAME, AWS_EMULATOR_ENGINE_VERSION);
}
/** The ECR repositories an environment's mirror CREATES, in order: one per hosted starter image and always the emulator's, so its repository exists (private, empty) before the first build and before a digest is pinned. */
export function testServiceMirrorRepositoryNames(env, starters = hostedStarterImages()) {
    const names = testServiceMirrorRepositories(env, starters).map((mirror) => ({ repositoryName: mirror.repositoryName, starter: mirror.starter.requested }));
    const emulator = hostedAwsEmulatorRepositoryName(env);
    return names.some((entry) => entry.repositoryName === emulator) ? names : [...names, { repositoryName: emulator, starter: `${HOSTED_AWS_EMULATOR_IMAGE_NAME}:${AWS_EMULATOR_ENGINE_VERSION}` }];
}
/**
 * The repositories of an environment's mirror, one per hosted starter image (the five databases and, once it has a digest, Rovara local AWS: owner-starter-images.ts `hostedStarterImages`), in the list's order. Throws on a name
 * that is not an environment name. `starters` is for tests; a release's own is the hosted starter list.
 */
export function testServiceMirrorRepositories(env, starters = hostedStarterImages()) {
    if (typeof env !== "string" || !ENVIRONMENT_NAME_PATTERN.test(env))
        throw new Error("the test service mirror needs a named environment");
    return starters.map((starter) => {
        const parsed = parseImageReference(starter.reference);
        if (parsed?.digest === undefined)
            throw new Error("a starter image is not pinned by digest");
        const image = parsed.repository.split("/").at(-1);
        // The repository name carries the MAJOR version (`postgres-16`, `rovara-local-aws-1`): for the databases that is the whole version, and an engine release (`1.0.1217`) must not put dots in a name the boot stage matches.
        return { starter, repositoryName: mirrorRepositoryName(env, image, starter.version), digest: parsed.digest, tag: `${starter.version}-${parsed.digest.slice(0, 12)}` };
    });
}
/**
 * The owner list a hosted worker runs from: each starter, named by the install's own copy (`<registry>/<repository>@sha256:<the starter's digest>`), with the starter's family and version. Every entry passes the owner-list
 * schema (pinned by digest, no tag, the family the image's own). Throws on a registry that is not an ECR registry or an environment that is not a name.
 */
export function mirroredStarterEntries(registry, env, starters = hostedStarterImages()) {
    if (typeof registry !== "string" || !ECR_REGISTRY_PATTERN.test(registry))
        throw new Error("the test service mirror is an ECR registry of this account");
    return testServiceMirrorRepositories(env, starters).map((repository) => OwnerListEntrySchema.parse({ reference: `${registry}/${repository.repositoryName}@sha256:${repository.digest}`, family: repository.starter.family, version: repository.starter.version }));
}
