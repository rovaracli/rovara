/** The address stack OUTPUTS its origin (`https://<domain>`) under this name; the pipeline feeds exactly that value to every create and update of the control plane. */
export declare const PUBLIC_API_ORIGIN_OUTPUT = "PublicApiOrigin";
/** The legacy install's address stack name. */
export declare const LEGACY_ADDRESS_STACK_NAME = "AgentXApiAddress";
/** The address stack's name: the legacy install's (`env` undefined), or `agentx-<env>-address` in the named layout. Throws for an invalid environment name. */
export declare function publicApiAddressStackName(env: string | undefined): string;
/** The longest address-stack domain: the control plane's `PublicApiUrl` host limit (`https://` plus 64 characters is PUBLIC_API_URL_MAX_LENGTH, 72), so the origin the stack outputs is never one the pipeline refuses. */
export declare const API_ADDRESS_DOMAIN_MAX_LENGTH = 64;
