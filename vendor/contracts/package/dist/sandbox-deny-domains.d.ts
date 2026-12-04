export interface SandboxDenyRow {
    /** An exact lower-case name, `*.suffix`, or a pattern with a one-label `*` inside. */
    readonly name: string;
    readonly why: string;
}
export declare const SANDBOX_REGISTRY_DENY_ROWS: readonly SandboxDenyRow[];
/** The names, in the order of the rows, for the gateway's `sandboxDenied` setting. */
export declare const SANDBOX_REGISTRY_DENY: readonly string[];
/**
 * Amazon S3 name forms (docs.aws.amazon.com/general/latest/gr/s3.html, checked 2026-11-18). Pattern syntax is the gateway's (`patternCovers`): a leading `*` is one or more labels, an inner `*` exactly one label, and a label that ends in `*`
 * (`s3-*`) is any one label with that prefix. All under `amazonaws.com` (plus the `api.aws` dual-stack form, listed although the docs page does not show it: a deny of a name that does not exist is harmless).
 *  - regional and dual-stack: `s3.<r>`, `s3.dualstack.<r>`, `s3-fips.<r>`, `s3-fips.dualstack.<r>`; the legacy `s3-<r>`; the global `s3.amazonaws.com`, `s3-external-1`, `s3-accelerate`;
 *  - virtual-hosted style: `<bucket>.` in front of any of those (a bucket name may contain dots, so the leading `*` is one or more labels);
 *  - website (`s3-website-<r>`, `s3-website.<r>`), access points (`<ap>.s3-accesspoint[-fips][.dualstack].<r>`), control (`<acct>.s3-control...`), Outposts, directory buckets (`s3express-*`), tables (`s3tables.<r>`).
 */
export declare const SANDBOX_S3_DENY_ROWS: readonly SandboxDenyRow[];
/** The S3 names, in the order of the rows, for the gateway's `sandboxDeniedS3` setting (the only deny a project's allowed websites can lift). */
export declare const SANDBOX_S3_DENY: readonly string[];
/**
 * The same name matching as the gateway's `patternCovers` (egress-gateway-source.ts), in TypeScript, so the worker can decide which of a project's allowed websites are S3 names without running the gateway program. A test runs both over one
 * corpus and fails if they ever disagree. Names are compared whole, lower case.
 */
export declare function sandboxDenyPatternCovers(entry: string, host: string): boolean;
/** Whether `host` is an Amazon S3 name in any form SANDBOX_S3_DENY lists. */
export declare function isSandboxS3Name(host: string): boolean;
/** A host name a project may be allowed to reach in spite of the S3 deny: an exact, lower-case, plain BUCKET name (no wildcard), at most 253 characters, that is an S3 name. HONEST SCOPE (review M2): the gateway judges the TLS server name and then tunnels bytes, and S3 serves every bucket of a region behind one front end, so lifting one bucket host lets that project's sandboxes reach S3 in that region by Host-header fronting; "exact" limits the name a client asks for, not what S3 then serves. The owner accepted this (DEC 254zzz90); the allowed-websites card for an S3 name must say so. Anything else is not one. */
export declare function isProjectAllowableS3Host(host: string): boolean;
/** The most S3 hosts one project may lift (the allowed websites list holds at most 50 entries). */
export declare const PROJECT_S3_ALLOW_MAX = 50;
/** From a project's allowed websites: the exact S3 host names among them, sorted, no duplicates, at most PROJECT_S3_ALLOW_MAX. A wildcard entry and any non-S3 name is left out. */
export declare function projectAllowedS3Hosts(allowedDomains: readonly string[] | undefined): string[];
