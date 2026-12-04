import type { SourceRef } from "./e2e-application.js";
import type { E2ESourceSnapshot } from "./e2e-source.js";
/** An application with neither a source-owned package.json nor a native project identity file: its identity cannot be established, which is not a malformed source. */
export declare class E2EApplicationIdentityMissingError extends Error {
    name: string;
}
export declare function e2eApplicationMetadataSourcePaths(appSourcePaths: readonly string[], sourcePaths: readonly string[], applicationId: string): string[];
export declare function e2eApplicationMetadataSourceRefs(snapshot: E2ESourceSnapshot, applicationId: string, appSourcePaths: readonly string[]): SourceRef[];
