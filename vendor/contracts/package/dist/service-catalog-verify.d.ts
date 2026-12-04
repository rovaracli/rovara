import { z } from "zod";
import { type ServiceCatalog } from "./service-catalog.js";
import { type CatalogEdition, type MirrorCheck } from "./service-catalog-images.js";
export declare const sha256HexOf: (data: Uint8Array) => string;
export declare const CATALOG_FILE = "catalog.json";
export declare const CATALOG_SIGNATURE_FILE = "catalog.sig.json";
export declare const CATALOG_SIGNATURE_ALGORITHM = "ecdsa-p256-sha256";
export declare const CATALOG_SIGNATURE_MAX_BYTES: number;
export declare const CATALOG_MAX_BYTES: number;
export declare const CatalogSignatureSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    algorithm: z.ZodLiteral<"ecdsa-p256-sha256">;
    keyId: z.ZodString;
    catalogSha256: z.ZodString;
    signature: z.ZodString;
}, z.core.$strict>;
export type CatalogSignature = z.infer<typeof CatalogSignatureSchema>;
/** The exact bytes a catalog signature covers: the domain prefix, then the file's bytes. */
export declare const catalogSigningMessage: (catalogBytes: Uint8Array) => Buffer;
export type CatalogSignatureCheck = {
    ok: true;
    keyId: string;
    catalogSha256: string;
} | {
    ok: false;
    reason: string;
};
/** Checks `signature` against the exact `catalogBytes`. Fails closed and never throws. */
export declare function verifyCatalogSignature(input: {
    catalogBytes: Uint8Array;
    signature: CatalogSignature;
    trustedKeys: readonly string[];
}): CatalogSignatureCheck;
/** One platform of an image: the child manifest digest of the index, and the SBOM hash and scan time recorded for exactly that manifest. */
export declare const ImageChildStatementSchema: z.ZodObject<{
    platform: z.ZodEnum<{
        "linux/arm64": "linux/arm64";
        "linux/amd64": "linux/amd64";
    }>;
    digest: z.ZodString;
    sbomRef: z.ZodString;
    scannedAt: z.ZodString;
}, z.core.$strict>;
export type ImageChildStatement = z.infer<typeof ImageChildStatementSchema>;
/** The one SBOM hash an entry carries in the catalog when it has several platforms: the SHA-256 of `<platform>=<sbom hash>` lines in platform order. The per-platform hashes are in the evidence and the statement. */
export declare function combinedSbomRef(children: ReadonlyArray<{
    platform: string;
    sbomRef: string;
}>): string;
export declare const ImageStatementSchema: z.ZodObject<{
    id: z.ZodString;
    repository: z.ZodString;
    digest: z.ZodString;
    sbomRef: z.ZodString;
    scannedAt: z.ZodString;
    children: z.ZodArray<z.ZodObject<{
        platform: z.ZodEnum<{
            "linux/arm64": "linux/arm64";
            "linux/amd64": "linux/amd64";
        }>;
        digest: z.ZodString;
        sbomRef: z.ZodString;
        scannedAt: z.ZodString;
    }, z.core.$strict>>;
    javaScan: z.ZodOptional<z.ZodObject<{
        sha256: z.ZodString;
        sbomSha256: z.ZodString;
        criticalOpen: z.ZodLiteral<0>;
        highOpen: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ImageStatement = z.infer<typeof ImageStatementSchema>;
/** The text an image signature covers (domain prefix, then one field per line, in this order; the children by platform, four lines each). */
export declare function imageStatementMessage(statement: ImageStatement): Buffer;
export declare const SignedImageStatementSchema: z.ZodObject<{
    statement: z.ZodObject<{
        id: z.ZodString;
        repository: z.ZodString;
        digest: z.ZodString;
        sbomRef: z.ZodString;
        scannedAt: z.ZodString;
        children: z.ZodArray<z.ZodObject<{
            platform: z.ZodEnum<{
                "linux/arm64": "linux/arm64";
                "linux/amd64": "linux/amd64";
            }>;
            digest: z.ZodString;
            sbomRef: z.ZodString;
            scannedAt: z.ZodString;
        }, z.core.$strict>>;
        javaScan: z.ZodOptional<z.ZodObject<{
            sha256: z.ZodString;
            sbomSha256: z.ZodString;
            criticalOpen: z.ZodLiteral<0>;
            highOpen: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    keyId: z.ZodString;
    signature: z.ZodString;
}, z.core.$strict>;
export type SignedImageStatement = z.infer<typeof SignedImageStatementSchema>;
export declare function verifyImageStatement(input: {
    signed: SignedImageStatement;
    trustedKeys: readonly string[];
}): {
    ok: true;
    keyId: string;
} | {
    ok: false;
    reason: string;
};
export declare const MIRROR_MANIFEST_MAX_BYTES: number;
/** Fetches the manifest a registry serves for `repositoryName@sha256:<digest>`; nothing when the registry does not have it. The registry is asked BY DIGEST. */
export interface RegistryManifestPort {
    manifestBytes(repositoryName: string, digest: string): Promise<Uint8Array | undefined>;
}
/** One image: the registry must hold the manifest of exactly `digest`. The bytes are hashed here; the registry's word is not taken. */
export declare function checkMirrorServesDigest(port: RegistryManifestPort, input: {
    id: string;
    repositoryName: string;
    digest: string;
}): Promise<MirrorCheck>;
/**
 * Every pinned entry of an edition against the company's registry. Each image is checked on its own: a mismatch or an outage for one never stops another (the result lists them all).
 * `repositoryNameFor` is the company's own repository path for a catalog repository.
 */
export declare function checkCatalogMirror(input: {
    catalog: ServiceCatalog;
    edition?: CatalogEdition;
    port: RegistryManifestPort;
    repositoryNameFor: (catalogRepository: string) => string;
}): Promise<MirrorCheck[]>;
