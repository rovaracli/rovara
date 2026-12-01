import type { LookupAddress, LookupOptions } from "node:dns";
/** Fixed words for an endpoint address the guard refuses (never the address itself). */
export declare const ENDPOINT_ADDRESS_REFUSED = "This address can't be used: it must be an https address on port 443 of a public host.";
/** True when `address` (an IP address as DNS or a URL gives it) is NOT a public unicast address; anything unreadable is refused. */
export declare function endpointAddressProblem(address: string): boolean;
export interface EndpointTarget {
    hostname: string;
    path: string;
    literal: boolean;
}
/**
 * A company's endpoint base URL, checked: https, port 443, no user/password, no query/fragment, a public IP literal or a host name with
 * a dot that is not a local name. The base path (e.g. `/v1`) is kept; `/chat/completions` is added to it. undefined: refused.
 */
export declare function endpointTarget(baseUrl: unknown): EndpointTarget | undefined;
/** How the gateway resolves a name: every address it answers (the system resolver by default, injected in tests). */
export type EndpointResolver = (hostname: string, signal: AbortSignal) => Promise<ReadonlyArray<{
    address: string;
    family: number;
}>>;
export declare const ENDPOINT_MAX_ADDRESSES = 32;
export declare const ENDPOINT_RESOLVE_MS = 5000;
/**
 * Resolves the name now and returns the one address to connect to, or undefined when the name has no address, too many, or ANY
 * address that is not public unicast (an attacker controls every answer of their own name, so one bad answer refuses all).
 */
export declare function checkedAddress(target: EndpointTarget, resolve: EndpointResolver, signal: AbortSignal): Promise<{
    address: string;
    family: 4 | 6;
} | undefined>;
/** A `lookup` for the connection that only ever answers the checked address: the socket cannot reach anything else. */
export declare function pinnedLookup(address: string, family: 4 | 6): (hostname: string, options: LookupOptions, callback: (error: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void) => void;
