export interface PackageKeyFile {
    path: string;
    text: string;
}
export type PackageKeySource = "npmrc" | "yarnrc" | "lockfile";
/** One place a repository points at a registry: the host, the scope that routes there (when one does) and which file said so. */
export interface RegistryRef {
    host: string;
    scope?: string | undefined;
    source: PackageKeySource;
}
/** A token VALUE written in a committed file. The value is never carried: only where it is. */
export interface CommittedToken {
    file: string;
    line: number;
    host?: string | undefined;
}
export interface ParsedConfig {
    refs: RegistryRef[];
    committed: CommittedToken[];
}
/** Registries and git hosts that need no company token (public reads). A scope routed to one of them is not a private registry. */
export declare const PUBLIC_PACKAGE_HOSTS: ReadonlySet<string>;
export declare const PACKAGE_KEY_LIMITS: {
    readonly lines: 20000;
    readonly lineLength: 4096;
    readonly refs: 64;
};
export declare function hostOfUrl(value: string): string | undefined;
export declare function parseNpmrc(text: string, path: string): ParsedConfig;
export declare function parseYarnrcClassic(text: string): ParsedConfig;
/** Walks the lines once, remembering the top-level block and the entry (scope or registry) being read. */
export declare function parseYarnrcYml(text: string, path: string): ParsedConfig;
/** The scope a tarball or metadata path belongs to: `/download/@acme/pkg/1.0.0/hash` and `/@acme%2fpkg` both say `@acme`. */
export declare function scopeOfRegistryPath(path: string): string | undefined;
export declare function parseLockfile(text: string): ParsedConfig;
/** Which parser reads a file, by its base name. A file the detector does not know is skipped. */
export declare function parserFor(path: string): ((text: string, path: string) => ParsedConfig) | undefined;
