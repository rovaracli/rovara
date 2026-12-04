import { z } from "zod";
/** The foundation stack's output, and the control plane's stack parameter of the same name: the NAT gateways' Elastic IPs, comma-separated (empty on an install without them). */
export declare const NAT_EGRESS_ADDRESSES_OUTPUT = "NatEgressAddresses";
/** The variable the broker reads the addresses from (the stack parameter's value, as is). */
export declare const EGRESS_ADDRESSES_VARIABLE = "ROVARA_EGRESS_ADDRESSES";
/** The most addresses an install lists: two NAT gateways today (one per zone); room for a third zone and a spare. */
export declare const EGRESS_ADDRESSES_MAX = 4;
/** The days of notice Rovara promises before any of these addresses changes. The settings line, the docs and the pilot pack say this number. */
export declare const EGRESS_ADDRESS_NOTICE_DAYS = 30;
/** One public IPv4 address as text: four decimal octets, no leading zeros. Whether it is public is the foundation's own fact (an Elastic IP); a private or reserved range is refused as well. */
export declare const EGRESS_IPV4: RegExp;
/**
 * The stack parameter's AllowedPattern: empty, or 1 to EGRESS_ADDRESSES_MAX addresses separated by commas. No space, no quote, no other character, so the value is safe as a plain
 * environment variable. (It is not packed into AGENTX_SETTINGS: a packed value cannot hold a comma.)
 */
export declare const EGRESS_ADDRESSES_PARAMETER_PATTERN = "^((?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}(,(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?:\\.(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}){0,3})?$";
/** Whether an address is in a range that is never a public internet address (private, loopback, link-local, carrier-grade NAT, multicast and reserved). */
export declare function isNonPublicIpv4(address: string): boolean;
/**
 * The addresses in the broker's variable, or undefined when anything is off (never a partial list: a customer who allows a short list would find Rovara blocked). Absent or empty is an
 * empty list. An address twice, more than EGRESS_ADDRESSES_MAX, a space, a non-address or a non-public address makes the whole value unusable.
 */
export declare function parseEgressAddresses(raw: string | undefined): string[] | undefined;
/** What the read answers. Strict: nothing else is accepted by a reader (Cloud's, the app's). */
export declare const CompanyEgressAddressesViewSchema: z.ZodObject<{
    addresses: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type CompanyEgressAddressesView = z.infer<typeof CompanyEgressAddressesViewSchema>;
export declare const COMPANY_EGRESS_ADDRESSES_PATH = "/v1/dev/company/egress-addresses";
/** A person who is not a live owner or admin of their company. Fixed words. */
export declare const EGRESS_ADDRESSES_ADMIN_ONLY = "Only a company owner or admin can see Rovara's outbound addresses.";
/** The install's value is malformed, so nothing is shown rather than part of it. Fixed words. */
export declare const EGRESS_ADDRESSES_UNAVAILABLE = "Rovara's outbound addresses could not be read just now; try again.";
