import { z } from "zod";
/** The invocation field this travels in, sent only to a worker that lists this feature. */
export declare const EGRESS_POLICY_FEATURE: "invocation.egressPolicy.v1";
export declare const EGRESS_PHASES: readonly ["open", "restricted"];
export type EgressPhase = (typeof EGRESS_PHASES)[number];
/** At most this many project hosts in one policy (the project's list holds 100). */
export declare const EGRESS_POLICY_HOSTS_MAX = 100;
/**
 * An `open` policy is a LEASE (round 2, F2): the worker rewrites it every EGRESS_OPEN_HEARTBEAT_MS while an open invocation runs, and the gateway reads it as open only until its `notAfter`, which is at most EGRESS_OPEN_MAX_MS ahead.
 * A worker that died, a reboot, a hung process: the machine is restricted within the lease, with nobody having to notice.
 */
export declare const EGRESS_OPEN_MAX_MS = 90000;
export declare const EGRESS_OPEN_HEARTBEAT_MS = 30000;
/** At most this many extra blocked hosts (a company's own model gateway hosts) in one policy. */
export declare const EGRESS_POLICY_BLOCKED_MAX = 20;
export declare const EGRESS_POLICY_FILE_MAX_BYTES = 16384;
/** The field of an invocation. The worker takes any short strings and filters (so a broker with a newer rule never makes an older worker refuse an invocation). */
export declare const EgressPolicySchema: z.ZodObject<{
    phase: z.ZodEnum<{
        open: "open";
        restricted: "restricted";
    }>;
    hosts: z.ZodArray<z.ZodString>;
    blocked: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type EgressPolicy = z.infer<typeof EgressPolicySchema>;
/** The policy of anything that is not said: closed, no project hosts. */
export declare const RESTRICTED_NO_HOSTS: EgressPolicy;
/** The file the worker writes and the gateway reads (`/var/lib/rovara-egress/egress-policy.json`): the policy and, for `open`, the moment its lease ends (after which it reads as restricted). */
export interface EgressPolicyFile extends EgressPolicy {
    version: 1;
    notAfter?: number;
}
/** Cloud metadata services by name: the instance's own credentials and identity live behind them. Exact names or `*.suffix` (subdomains only), the gateway's pattern syntax. */
export declare const METADATA_NAME_BLOCK: readonly string[];
/** Cloud metadata services by address, in every spelling the clouds document (AWS IMDS and its IPv6 form, the ECS task endpoint, EKS pod identity, Alibaba, Oracle). A name that RESOLVES to one is refused too. */
export declare const METADATA_ADDRESS_BLOCK: readonly string[];
/**
 * AI model API hosts the model catalog does not list yet (the catalog has the biggest vendors). ONE list, exact host names, lower case. A host on it is refused as an exact address (host-rules.ts), and so is a wildcard over any ancestor of
 * it (`*.deepseek.com`); it is also on the open block list of a Get ready sandbox. To extend: add the vendor's API host here (one name per entry, in the group it belongs to) and add it to the `model_host` probes in
 * tests/unit/project-addresses-rules.test.ts. A vendor that is added to the model catalog needs no entry here: the catalog is read first.
 */
export declare const EXTRA_MODEL_API_HOSTS: readonly string[];
/**
 * The cloud providers' own AI model endpoints and the AI providers the catalog may not have yet, as exact names, `*.suffix` (subdomains only) or the gateway's one-label `*` (a label ending in `*` is any label with that prefix).
 * Google's token hosts are shared by other APIs and are never here. This is part of the ONE list of AI hosts: host-rules.ts (what a person may allow) and the open block list (what a Get ready sandbox may not reach) both read `AI_PROVIDER_BLOCK`.
 */
export declare const AI_PROVIDER_PATTERNS: readonly string[];
/** The AI provider hosts: every host and host suffix (as `*.suffix`) of the model catalog, then AI_PROVIDER_PATTERNS; sorted, no duplicates. */
export declare function aiProviderBlock(): string[];
/** The ONE list of AI provider hosts (see AI_PROVIDER_PATTERNS). */
export declare const AI_PROVIDER_BLOCK: readonly string[];
/** Whether `host` (lower case) is an AI provider host. */
export declare function isAiProviderHost(host: string): boolean;
/** What `open` may not reach by name: metadata and AI provider hosts. The gateway program carries this very list. */
export declare const EGRESS_OPEN_BLOCK: readonly string[];
/**
 * The open-phase resolver (owner 2026-11-30: no third-party DNS; the same AWS infrastructure in beta and prod). Names the VPC DNS firewall would refuse (a project's own hosts, everything in the open phase) are asked, by the gateway container only,
 * of a Route 53 Resolver INBOUND endpoint in a small separate VPC (`infra/lib/open-phase-resolver.ts`) that is peered with the install's VPC and has NO DNS firewall association: it answers any public name and logs every query. The install's own
 * resolver and its firewall are untouched (one resolver for every project, Lambda and Fargate task: nothing widens), and a sandbox cannot reach the endpoint (it only reaches the gateway). The addresses are fixed here so no setting has to travel
 * to the machines: the CDK creates the endpoint with exactly these, the gateway's configuration and the host's firewall rule (sandbox-egress.sh) use exactly these, and a test pins the three together.
 */
export declare const EGRESS_RESOLVER_VPC_CIDR = "10.43.0.0/24";
export declare const EGRESS_RESOLVER_SUBNETS: ReadonlyArray<{
    readonly cidr: string;
    readonly address: string;
}>;
export declare const EGRESS_RESOLVER_ADDRESSES: readonly string[];
/** A plain public-style name: two or more labels, a last label with a letter (so 127.1 and 2130706433 are never names). */
export declare function isPlainName(host: string): boolean;
/** Whether the open phase (and so every phase) refuses this name by the fixed list. */
export declare function isOpenBlockedName(host: string): boolean;
/** Whether an address is one the gateway never connects to: metadata (any spelling, v4-mapped v6 too), loopback, link-local, private, shared, reserved and multicast ranges, anything that is not a plain IPv4 or IPv6 text. */
export declare function isBlockedAddress(address: string): boolean;
/**
 * The hosts of a policy as the broker computes them from the project's whole list: lower-case, an exact host or `*.base`, nothing the Public Suffix List refuses (`isAllowedDomain`), nothing the open block list covers (an AI
 * provider or a metadata name can never be a project address), sorted, no duplicates, at most EGRESS_POLICY_HOSTS_MAX. An Amazon S3 name is kept only as an exact BUCKET host (the one lift the S3 deny allows, `isProjectAllowableS3Host`;
 * DEC 254zzz90: it is region-wide S3 for that project's sandboxes); a bare S3 service host and every wildcard over S3 are dropped. Anything else is dropped, never repaired.
 */
export declare function effectiveHosts(projectHosts: readonly string[] | undefined): string[];
/** The extra blocked hosts of a policy: exact plain names, lower case, sorted, no duplicates, at most EGRESS_POLICY_BLOCKED_MAX; anything else is dropped. */
export declare function effectiveBlocked(blocked: readonly unknown[] | undefined): string[];
/** N2: the policy of one invocation, from its phase, the project's whole list and (for the open phase) the company's own model gateway hosts. */
export declare function effectiveEgress(input: {
    phase: EgressPhase;
    projectHosts: readonly string[] | undefined;
    blockedHosts?: readonly string[] | undefined;
}): EgressPolicy;
/** What a worker does with the field it was sent: anything that does not read is closed, with no project hosts. */
export declare function normalizeEgressPolicy(value: unknown): EgressPolicy;
/** The file for a policy at `now`: `open` carries the moment its lease ends. */
export declare function policyFileOf(policy: EgressPolicy, now: number): EgressPolicyFile;
/** What the gateway makes of the file's text at `now`: anything that does not read exactly, or an `open` that has no future `notAfter` (or one further away than the lease), is closed with no project hosts. */
export declare function parsePolicyFile(text: string, now: number): EgressPolicy;
/** Whether `host` is one of the policy's project hosts (exactly, or under a `*.` entry: subdomains only, never the bare domain). */
export declare function projectCovers(hosts: readonly string[], host: string): boolean;
/** Why a name is refused to a sandbox: fixed words, never the repository's or the person's text. The gateway shows them where it can speak (an HTTP refusal body on port 80, the text a refused port answers with) and logs the code everywhere. */
export declare const EGRESS_REFUSALS: readonly ["not_a_name", "metadata", "ai_provider", "company_gateway", "registry", "s3", "private_address", "blocked_name", "upstream"];
export type EgressRefusal = (typeof EGRESS_REFUSALS)[number];
export declare const EGRESS_REFUSAL_WORDS: Record<EgressRefusal, string>;
/** Only web traffic (80 and 443) is forwarded in any phase. The gateway also LISTENS on these common other ports of its sandbox address and answers a connection with EGRESS_PORT_WORDS and a close, so a client that dials one says why instead of hanging. */
export declare const EGRESS_REFUSED_PORTS: readonly number[];
export declare const EGRESS_PORT_WORDS = "Blocked by Rovara: this machine can only reach web addresses on ports 80 and 443; any other port is not allowed.";
/**
 * THE setting (owner 2026-11-30): whether the AI provider hosts (and the company's own model gateway hosts) are refused to a sandbox in the RESTRICTED phase, that is on every normal task step. OFF until Product AI stage 3 (the worker's
 * model egress through the Product AI route) is live; the Product AI lane flips this one constant to `true`. Cloud metadata is refused in every phase whatever this says, and the open (Get ready) phase refuses the AI hosts from day one.
 * The gateway program carries the value (written in from here); `egressJudge` takes it as an option so a test can run both states.
 */
export declare const RESTRICTED_BLOCKS_AI_PROVIDERS = false;
export type EgressLookup = "host" | "gate";
export interface EgressVerdict {
    readonly allowed: boolean;
    /** Where the name is looked up: the host's resolver (the VPC firewall's base list) or the gateway's own resolver path (the open-phase resolver). */
    readonly route?: EgressLookup;
    /** What let it through, for the live-tunnel sweep: `open`, a `project` host, or the `base` list (the host resolver decides). */
    readonly kind?: "open" | "project" | "base";
    /** Why it was refused (only when `allowed` is false). */
    readonly reason?: EgressRefusal;
}
/**
 * The typed reference of the gateway's name judgement for a SANDBOX, before any lookup. Every phase: metadata is refused; the AI providers and the company's own gateways in the open phase, and in the restricted phase when RESTRICTED_BLOCKS_AI_PROVIDERS is on. `restricted`: the registry deny always; an S3 name only when the project lists that exact host; a project host (exact, or under its `*.`) is looked
 * up by the gateway itself; any other name is left to the host's resolver (the base list), exactly as before. `open`: every plain name except the open block list, looked up by the gateway itself.
 */
export declare function egressJudge(policy: EgressPolicy, host: string, options?: {
    restrictedBlocksAi?: boolean;
}): EgressVerdict;
