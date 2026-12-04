/**
 * A host as the proxy compares it: lower case, no trailing dot, plain DNS labels, at least two of them, and a last label that has a letter (so `127.1`, `0x7f.1`, `2130706433` and `1.2.3.4` are never names).
 * Undefined when the text is not such a name. An address of any spelling is not a name.
 */
export declare function proxyHostName(raw: string): string | undefined;
/** Whether the text is, or can be read as, an address: any IP spelling, a bracketed IPv6, a name with no letter in its last label, or a name with no dot (`localhost`). */
export declare function looksLikeAddress(raw: string): boolean;
/**
 * Whether an address is one a test account must never be reached at: loopback, private, link-local (the metadata address included), shared, multicast, reserved, unspecified. For IPv6, by prefix on the 16 bytes:
 * ::/96 (unspecified, loopback and IPv4-compatible), ::ffff:0:0/96 (every IPv4-mapped address, whatever its IPv4), 64:ff9b::/96 and 64:ff9b:1::/48 (translation), 100::/64, 2001::/32 (Teredo), 2001:db8::/32, 2002::/16 (6to4: it carries an
 * IPv4 address that could be anything), fc00::/7, fe80::/10, fec0::/10 (deprecated site-local) and ff00::/8. Anything that is not an address at all is forbidden.
 */
export declare function isForbiddenAddress(address: string): boolean;
export declare const MODEL_EGRESS_PORT = 443;
/** Domains no model call may go to, whatever a row or a company gateway says: AWS's own API and function-URL domains (an exit to anyone's account, and Lambda's own endpoints). Cloud adds Rovara's own domains through `options`. */
export declare const MODEL_EGRESS_DENIED_SUFFIXES: readonly ["amazonaws.com", "amazonaws.com.cn", "on.aws", "lambda-url.on.aws"];
export type ConnectPlan = {
    readonly ok: true;
    readonly address: string;
    readonly port: 443;
    readonly scheme: "https";
    readonly tlsServerName: string;
    readonly verifyCertificate: true;
    readonly followRedirects: false;
} | {
    readonly ok: false;
    readonly refusal: "ssrf";
};
/** The name to hand the resolver: the fully qualified form (a trailing dot), so the machine's search domains can never turn `api.example.com` into `api.example.com.internal`. Undefined for a host that is not a plain public name. */
export declare function lookupNameFor(host: string): string | undefined;
/**
 * The address to connect to and the TLS name to verify, from the resolver's whole answer for `host`. Run it on EVERY call, not only when a row or source is saved (an answer changes, and so does a host's owner). Refuses (`ssrf`) a host
 * that is not a plain public name, a host under a denied suffix, an empty answer, and an answer in which ANY address is forbidden (one private address among public ones is a rebinding or split-horizon attempt, not a choice
 * to make). The first address of the checked answer is used. The plan is https only, with the certificate verified against the host's name, and it never follows a redirect.
 */
export declare function planConnection(host: string, answers: readonly string[], options?: {
    readonly denySuffixes?: readonly string[];
}): ConnectPlan;
