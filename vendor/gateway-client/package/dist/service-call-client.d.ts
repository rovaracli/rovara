import type { BedrockCheck, VertexCheck } from "./product-keys.js";
import { type BedrockSetup, type MacSigner } from "./service-call-wire.js";
export interface GatewayVertexCheckOptions {
    /** The gateway's address (https://host, no path). */
    address: string;
    /** The Code install's token issuer the key rows are bound to (the gateway refuses another). */
    issuer: string;
    kms: MacSigner;
    macKeyId: string;
    fetch?: typeof fetch;
    now?: () => number;
}
/**
 * The settings side: the store's VertexCheck, answered by the gateway. Only a federation setup is sent (a key file never leaves the settings service
 * this way); anything the gateway does not answer with one of the four results is "unavailable" (nothing is saved).
 */
export declare function gatewayVertexCheck(options: GatewayVertexCheckOptions): VertexCheck;
/** The settings side: the company's external id and Rovara's broker role, from the gateway. Undefined when it can't answer. */
export declare function gatewayBedrockSetup(options: GatewayVertexCheckOptions): (cid: string) => Promise<BedrockSetup | undefined>;
/** The settings side: the store's BedrockCheck, answered by the gateway. Anything but a well-formed answer is "unavailable" (nothing saved). */
export declare function gatewayBedrockCheck(options: GatewayVertexCheckOptions): BedrockCheck;
