import { z } from "zod";
export declare const McpServerIdSchema: z.ZodString;
/**
 * Review S1. The id of a package-run server starts with this, and the id is the last part of the name of its secrets. The runner execution role may read only secrets whose name starts with it,
 * so the tokens of address-based servers (ids that never start with it) are out of reach of any task. Address-based ids are made so that they cannot (see `newServerId`).
 */
export declare const PACKAGE_SERVER_ID_PREFIX = "mcppkg";
export declare const isPackageServerId: (serverId: string) => boolean;
/**
 * `needs_reapproval`: a package-run entry that was stored before the approval bound its install (no lockfile or bundle hash). It is never served and cannot be approved as it
 * is; an admin looks at it again by adding the package again. (Stdio never shipped switched on, so no running install has one; the status exists so that reading an old row
 * never throws and never serves.)
 *
 * `changed_needs_review` (T10): a package-run server that was approved and whose tools, when it started, were not the ones approved (for example after a Rovara upgrade changed the Node
 * version). It is paused: never served. The admin looks again by adding the package again (the same flow as any new proposal, which shows what it offers now) and turns the old entry off.
 */
export declare const MCP_SERVER_STATUSES: readonly ["awaiting_approval", "approved", "disabled", "needs_reapproval", "changed_needs_review"];
export declare const McpServerStatusSchema: z.ZodEnum<{
    approved: "approved";
    disabled: "disabled";
    awaiting_approval: "awaiting_approval";
    needs_reapproval: "needs_reapproval";
    changed_needs_review: "changed_needs_review";
}>;
export type McpServerStatus = z.infer<typeof McpServerStatusSchema>;
/** The address of a private HTTPS MCP server: https, no login, query or fragment; a DNS name or an IP address; any port. */
export declare function privateMcpAddressProblem(value: string): string | undefined;
export declare const McpHttpAddressSchema: z.ZodString;
/** An exact version (no range, no tag such as `latest`), so what runs is what the admin saw. */
export declare const EXACT_VERSION: RegExp;
/** Why an env name may not be given to a package-run server, or undefined when it may. */
export declare function mcpSecretEnvNameProblem(name: string): string | undefined;
export declare const McpSecretEnvNameSchema: z.ZodString;
/** One address a package-run server may reach: the exact host and port the admin approved. */
export declare const McpStdioDestinationSchema: z.ZodObject<{
    host: z.ZodString;
    port: z.ZodNumber;
}, z.core.$strict>;
export type McpStdioDestination = z.infer<typeof McpStdioDestinationSchema>;
export declare const McpStdioSizeSchema: z.ZodObject<{
    cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
    memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
}, z.core.$strict>;
export type McpStdioSize = z.infer<typeof McpStdioSizeSchema>;
export declare const MCP_STDIO_DEFAULT_SIZE: McpStdioSize;
/**
 * A stdio server the MCP host runs: an npm package at an exact version, with fixed arguments. The approval binds ALL of this: the tarball's `integrity`, the `lockfileHash` of the
 * dependency tree, the `bundleHash` of the exact files that run, the destinations, the secret names and the size. Nothing is installed again for an approved entry.
 */
export declare const McpStdioSpecSchema: z.ZodObject<{
    integrity: z.ZodString;
    lockfileHash: z.ZodString;
    bundleHash: z.ZodString;
    registry: z.ZodLiteral<"npm">;
    name: z.ZodString;
    version: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        port: z.ZodNumber;
    }, z.core.$strict>>>;
    secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
    size: z.ZodDefault<z.ZodObject<{
        cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
        memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type McpStdioSpec = z.infer<typeof McpStdioSpecSchema>;
/**
 * What an admin types: the integrity is optional here (the install computes it and shows it; if they give one, the install's must equal it). The two hashes are NOT typed: only the
 * install computes them, so an admin (or a forged request) cannot name the bundle that will run.
 */
export declare const McpStdioProposalSchema: z.ZodObject<{
    integrity: z.ZodOptional<z.ZodString>;
    registry: z.ZodLiteral<"npm">;
    name: z.ZodString;
    version: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        port: z.ZodNumber;
    }, z.core.$strict>>>;
    secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
    size: z.ZodDefault<z.ZodObject<{
        cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
        memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type McpStdioProposal = z.infer<typeof McpStdioProposalSchema>;
/** The spec as an entry holds it: only a `needs_reapproval` or `disabled` entry may lack the two hashes (see `McpServerEntrySchema`). */
declare const McpStdioStoredSpecSchema: z.ZodObject<{
    integrity: z.ZodString;
    lockfileHash: z.ZodOptional<z.ZodString>;
    bundleHash: z.ZodOptional<z.ZodString>;
    registry: z.ZodLiteral<"npm">;
    name: z.ZodString;
    version: z.ZodString;
    args: z.ZodArray<z.ZodString>;
    destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        port: z.ZodNumber;
    }, z.core.$strict>>>;
    secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
    size: z.ZodDefault<z.ZodObject<{
        cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
        memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type McpStdioStoredSpec = z.infer<typeof McpStdioStoredSpecSchema>;
export declare const McpServerProposalTransportSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"http">;
    address: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"stdio">;
    spec: z.ZodObject<{
        integrity: z.ZodOptional<z.ZodString>;
        registry: z.ZodLiteral<"npm">;
        name: z.ZodString;
        version: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
            host: z.ZodString;
            port: z.ZodNumber;
        }, z.core.$strict>>>;
        secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
        size: z.ZodDefault<z.ZodObject<{
            cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
            memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>], "kind">;
export type McpServerProposalTransport = z.infer<typeof McpServerProposalTransportSchema>;
export declare const McpServerTransportSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"http">;
    address: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"stdio">;
    spec: z.ZodObject<{
        integrity: z.ZodString;
        lockfileHash: z.ZodString;
        bundleHash: z.ZodString;
        registry: z.ZodLiteral<"npm">;
        name: z.ZodString;
        version: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
            host: z.ZodString;
            port: z.ZodNumber;
        }, z.core.$strict>>>;
        secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
        size: z.ZodDefault<z.ZodObject<{
            cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
            memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>], "kind">;
export type McpServerTransport = z.infer<typeof McpServerTransportSchema>;
/** What the test showed. The tools are shown to the admin before they approve; the hash binds the approval to exactly this list. */
export declare const McpServerProbeSchema: z.ZodObject<{
    at: z.ZodString;
    toolsHash: z.ZodString;
    hashVersion: z.ZodOptional<z.ZodLiteral<2>>;
    tools: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        description: z.ZodString;
        annotation: z.ZodEnum<{
            read_only: "read_only";
            unannotated: "unannotated";
            unsafe: "unsafe";
        }>;
        schemaHash: z.ZodString;
        descriptionHash: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type McpServerProbe = z.infer<typeof McpServerProbeSchema>;
export declare const McpServerEntrySchema: z.ZodObject<{
    serverId: z.ZodString;
    label: z.ZodString;
    status: z.ZodEnum<{
        approved: "approved";
        disabled: "disabled";
        awaiting_approval: "awaiting_approval";
        needs_reapproval: "needs_reapproval";
        changed_needs_review: "changed_needs_review";
    }>;
    transport: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"http">;
        address: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"stdio">;
        spec: z.ZodObject<{
            integrity: z.ZodString;
            lockfileHash: z.ZodOptional<z.ZodString>;
            bundleHash: z.ZodOptional<z.ZodString>;
            registry: z.ZodLiteral<"npm">;
            name: z.ZodString;
            version: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            destinations: z.ZodDefault<z.ZodArray<z.ZodObject<{
                host: z.ZodString;
                port: z.ZodNumber;
            }, z.core.$strict>>>;
            secretEnv: z.ZodDefault<z.ZodArray<z.ZodString>>;
            size: z.ZodDefault<z.ZodObject<{
                cpu: z.ZodUnion<readonly [z.ZodLiteral<256>, z.ZodLiteral<512>, z.ZodLiteral<1024>]>;
                memoryMiB: z.ZodUnion<readonly [z.ZodLiteral<512>, z.ZodLiteral<1024>, z.ZodLiteral<2048>]>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">;
    hasSecret: z.ZodOptional<z.ZodBoolean>;
    secretVersion: z.ZodOptional<z.ZodString>;
    probe: z.ZodObject<{
        at: z.ZodString;
        toolsHash: z.ZodString;
        hashVersion: z.ZodOptional<z.ZodLiteral<2>>;
        tools: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            description: z.ZodString;
            annotation: z.ZodEnum<{
                read_only: "read_only";
                unannotated: "unannotated";
                unsafe: "unsafe";
            }>;
            schemaHash: z.ZodString;
            descriptionHash: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    install: z.ZodOptional<z.ZodObject<{
        packageCount: z.ZodNumber;
        unpackedBytes: z.ZodNumber;
    }, z.core.$strict>>;
    requestedBy: z.ZodString;
    requestedAt: z.ZodString;
    decidedBy: z.ZodOptional<z.ZodString>;
    decidedAt: z.ZodOptional<z.ZodString>;
    pausedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type McpServerEntry = z.infer<typeof McpServerEntrySchema>;
/**
 * Reads a stored row. A package-run entry from before the approval bound its install (approved or waiting, with no lockfile or bundle hash) is read as `needs_reapproval`
 * rather than failing or being served; a disabled one stays disabled. Anything else that does not parse is `undefined` (it is not served and can never make a host allowed).
 */
export declare function readStoredMcpServerEntry(raw: unknown): McpServerEntry | undefined;
/**
 * The complete spec of a package-run entry that may run (approved) or be approved (waiting), or undefined for anything else: a `needs_reapproval` or disabled entry, an http entry,
 * or an entry missing a hash. The one place the serving and approving code narrows an entry to a spec.
 */
export declare function stdioSpecIfComplete(entry: McpServerEntry): McpStdioSpec | undefined;
/** The codes a test of an address can end in. They are fixed words: a server's own error text is never shown (it can hold addresses and banners). */
export declare const MCP_PROBE_FAILURES: {
    readonly not_allowed_address: "That address is one Rovara never calls (this machine, a link-local or metadata address, or a multicast address).";
    readonly dns_failed: "Rovara could not find that host name.";
    readonly unreachable: "Rovara could not connect to that address.";
    readonly timed_out: "The server did not answer in time.";
    readonly unauthorized: "The server asked for a login. Add a connection with its token and choose it.";
    readonly not_mcp: "The server answered, but not as an MCP server.";
    readonly host_unavailable: "The MCP host is not set up in this install, so stdio servers cannot be used.";
    readonly host_refused: "The MCP host would not start that package.";
    readonly destination_refused: "This address is outside the ranges your install allows.";
    readonly host_busy: "Rovara is testing other servers right now. Wait a few minutes and try again.";
    readonly install_failed: "Rovara could not install that package.";
};
export type McpProbeFailure = keyof typeof MCP_PROBE_FAILURES;
/**
 * Why an install of a package failed, as the sentence the admin reads. The install task keeps the same table (broker `mcp-runner/install-main.ts`) and a test keeps the two equal; the
 * broker shows THIS table's sentence for the code the host reports, never the host's words. A package or rule name is not part of any sentence.
 */
export declare const MCP_INSTALL_FAILURES: {
    readonly invalid_request: "That package name or version cannot be installed.";
    readonly integrity_mismatch: "The package's checksum is not the one you typed.";
    readonly not_found: "Your registry does not have that package or version.";
    readonly download_failed: "Rovara could not download that package from your registry.";
    readonly bad_package: "The package file is not one Rovara can unpack.";
    readonly wrong_package: "Your registry returned a different package from the one asked for.";
    readonly git_dependency: "This package needs a git dependency. Rovara installs only from your registry.";
    readonly unsupported_manifest: "This package changes the versions of its dependencies with overrides or resolutions. Rovara does not support that in this version.";
    readonly install_scripts: "This package needs install steps or a native build. Rovara does not run install steps, so this package cannot be used yet.";
    readonly lockfile_policy: "This package's dependencies are not allowed.";
    readonly resolve_failed: "Rovara could not work out this package's dependencies from your registry.";
    readonly install_failed: "Rovara could not install this package's dependencies from your registry.";
    readonly no_program: "This package does not offer a program Rovara can run.";
    readonly too_large: "This package is larger than Rovara allows.";
    readonly timed_out: "Installing this package took longer than Rovara allows.";
    readonly bundle_failed: "Rovara could not prepare this package to run.";
    readonly upload_failed: "Rovara could not store the prepared package.";
};
export type McpInstallFailureCode = keyof typeof MCP_INSTALL_FAILURES;
/** Why the controller stopped a server's task. Fixed words (the same list the task runner uses). */
export declare const MCP_TASK_STOP_REASONS: readonly ["idle", "lifetime", "disabled", "secret_replaced", "crash", "leftover", "room", "approval_changed", "tools_changed", "failed", "done", "shutdown"];
export type McpTaskStopReason = (typeof MCP_TASK_STOP_REASONS)[number];
/**
 * One thing that happened to a package-run server, as the controller writes it and the broker reads it. Ids, fixed words, hashes and counts. `addresses` (an egress change) is host
 * names and addresses the admin approved: the broker puts it in the org's audit details, never in a fact.
 */
export declare const McpControllerEventSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"task_started">;
    serverId: z.ZodString;
    at: z.ZodString;
    trigger: z.ZodEnum<{
        call: "call";
        warm: "warm";
    }>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"task_stopped">;
    serverId: z.ZodString;
    at: z.ZodString;
    reason: z.ZodEnum<{
        failed: "failed";
        disabled: "disabled";
        lifetime: "lifetime";
        done: "done";
        idle: "idle";
        approval_changed: "approval_changed";
        secret_replaced: "secret_replaced";
        crash: "crash";
        leftover: "leftover";
        room: "room";
        tools_changed: "tools_changed";
        shutdown: "shutdown";
    }>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"egress_updated">;
    serverId: z.ZodString;
    at: z.ZodString;
    added: z.ZodNumber;
    removed: z.ZodNumber;
    addresses: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"changed_needs_review">;
    serverId: z.ZodString;
    at: z.ZodString;
    approved: z.ZodString;
    observed: z.ZodString;
}, z.core.$strict>], "type">;
export type McpControllerEvent = z.infer<typeof McpControllerEventSchema>;
export {};
