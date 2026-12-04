import { z } from "zod";
/** An image reference pinned to a digest (never a mutable tag). */
export declare const ImageDigest: z.ZodString;
export declare const ReleaseManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    version: z.ZodString;
    gitCommit: z.ZodString;
    environmentPlaceholder: z.ZodLiteral<"qqenv-placeholderqq">;
    templates: z.ZodArray<z.ZodObject<{
        region: z.ZodString;
        part: z.ZodEnum<{
            access: "access";
            foundation: "foundation";
            identity: "identity";
            "control-plane": "control-plane";
            gateway: "gateway";
            runtime: "runtime";
            slack: "slack";
        }>;
        file: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    packages: z.ZodArray<z.ZodObject<{
        assetId: z.ZodString;
        file: z.ZodString;
        sha256: z.ZodString;
        parts: z.ZodArray<z.ZodString>;
        bucketParameter: z.ZodString;
        keyParameter: z.ZodString;
        hashParameter: z.ZodString;
        keyParameterValue: z.ZodString;
    }, z.core.$strict>>;
    enterprisePackages: z.ZodOptional<z.ZodArray<z.ZodObject<{
        assetId: z.ZodString;
        file: z.ZodString;
        sha256: z.ZodString;
        parts: z.ZodArray<z.ZodString>;
        bucketParameter: z.ZodString;
        keyParameter: z.ZodString;
        hashParameter: z.ZodString;
        keyParameterValue: z.ZodString;
    }, z.core.$strict>>>;
    legalDocuments: z.ZodOptional<z.ZodArray<z.ZodObject<{
        file: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>>;
    images: z.ZodObject<{
        worker: z.ZodOptional<z.ZodString>;
        slack: z.ZodOptional<z.ZodString>;
        executor: z.ZodOptional<z.ZodString>;
        embedder: z.ZodOptional<z.ZodString>;
        gateway: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    bootStage2Sha256: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ReleaseManifest = z.infer<typeof ReleaseManifestSchema>;
/**
 * For a reader that only deploys what it checks (the in-account bundle deployer): the release manifest with fields this version does not know DROPPED, every field it does know checked
 * exactly as `ReleaseManifestSchema` checks it. A later release that adds an optional field therefore cannot stop an installed deployer from reading it (the deployer is upgraded by a bundle,
 * so a deployer that refused every newer release could not be upgraded). A change that must stop older readers bumps `schemaVersion`, which stays a literal here. Unknown fields are never read.
 */
export declare function parseReleaseManifestIgnoringUnknownFields(json: unknown): ReleaseManifest;
