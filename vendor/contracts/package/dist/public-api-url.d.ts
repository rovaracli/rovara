export declare const PUBLIC_API_URL_PARAMETER = "PublicApiUrl";
/** What the broker reads: the origin (`https://<host>`), unpacked from the host AGENTX_SETTINGS holds (BROKER_SETTINGS.publicApiUrl, httpsOrigin). */
export declare const PUBLIC_API_URL_VARIABLE = "ROVARA_PUBLIC_API_URL";
/**
 * Empty, or `https://` and a lowercase host of at least two DNS labels: no port (an API Gateway custom domain is served on 443 only), path, query, fragment, credentials or trailing
 * slash. A port would also be one more thing the DNS firewall's allow list (which names a host, never a port) would have to cut off.
 */
export declare const PUBLIC_API_URL_PATTERN = "^(https://[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+)?$";
/** `https://` and a host of at most 64 characters: what the broker's 4 KB has room for, and under the 127 characters a packed setting may hold. */
export declare const PUBLIC_API_URL_MAX_LENGTH = 72;
/**
 * The address stack (a separate, long-lived stack that holds the certificate, the API Gateway custom domain and the mapping onto the API, deployed by hand once per environment and
 * never rebuilt with the control plane) OUTPUTS its origin under `PUBLIC_API_ORIGIN_OUTPUT`. The pipeline feeds exactly that value to every create and every update of the control plane
 * (`resolvePublicApiUrl`), so a rebuild can never fall back to the raw host and re-key Cloud. The address stack's shared names (`PUBLIC_API_ORIGIN_OUTPUT`, `LEGACY_ADDRESS_STACK_NAME`,
 * `publicApiAddressStackName`) and its 64-character host limit live in ./api-address.ts only; the contracts index exports them from there (this file imports, it does not re-export:
 * `export *` of both files would be a duplicate export).
 */
/**
 * The control plane's base URL (an origin) from its stack outputs, for what the CLI records and prints: the settings' control plane URL (what `agentx login` names), and the sign-in
 * callbacks an operator registers in Slack and the company identity provider. The `DeveloperSignInIssuer` output (`<base>/v1/auth`) follows PublicApiUrl, so its origin is the permanent
 * address where the install has one; the raw `ApiEndpoint` otherwise (an install with no address, or a release before that output): exactly what the CLI always recorded.
 */
export declare function controlPlaneBase(outputs: Readonly<Record<string, string | undefined>>): string | undefined;
/** Whether `value` is a well-formed PublicApiUrl, empty included. */
export declare function isPublicApiUrl(value: string): boolean;
/** The host of a non-empty PublicApiUrl, as the firewall's allow list names it and the broker's packed setting holds it. */
export declare function publicApiHost(value: string): string;
/**
 * The rebuild guard (DEC 254zzz505, rev 9.2). "Carry the previous value" works only on an UPDATE: a brand-new control plane stack gets the empty default and would silently use the
 * raw host. So where an address stack exists, its `PublicApiOrigin` output is the only value a create or an update may carry.
 *  - `addressOrigin` undefined: this install has no address stack (nothing to enforce, unless `required`): the parameter is left as the caller has it (`proposed`, or not sent).
 *  - `addressOrigin` defined: it must be well formed and non-empty; `proposed` (what the pipeline was about to send) must be absent or equal to it. Empty and different are refused.
 *  - `required`: no address stack is itself a refusal (the install is declared to have one).
 * Returns the value to send, or undefined to send nothing. Never echoes more than the two origins, which are public addresses.
 */
export declare function resolvePublicApiUrl(input: {
    addressOrigin: string | undefined;
    proposed?: string | undefined;
    required?: boolean;
}): string | undefined;
/**
 * Changing the public address of an install that already runs is an ISSUER change: the issuer follows it (Cloud's sealed company AI keys, spend meters and Bedrock external ids are keyed
 * on the issuer). `current` is the running stack's value (undefined: no stack yet, a fresh install, which sets it once). Returns the refusal text, or undefined when the change needs
 * no confirmation (nothing changes, or a fresh install).
 */
export declare function publicApiUrlChangeWarning(current: string | undefined, proposed: string | undefined): string | undefined;
