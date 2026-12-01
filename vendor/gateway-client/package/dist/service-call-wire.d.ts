import type { VertexCredential } from "./product-vertex-credential.js";
export declare const SERVICE_CALL_PURPOSE = "rovara-gateway-service-call/v1";
export declare const VERTEX_CHECK_PATH = "/v1/service/vertex-check";
export declare const BEDROCK_SETUP_PATH = "/v1/service/bedrock-setup";
export declare const BEDROCK_CHECK_PATH = "/v1/service/bedrock-check";
export declare const SERVICE_CALL_AT_HEADER = "x-rovara-call-at";
export declare const SERVICE_CALL_MAC_HEADER = "x-rovara-call-mac";
export declare const SERVICE_CALL_SKEW_MS = 60000;
export declare const SERVICE_CALL_BODY_MAX = 4096;
/** The caller's wait for the gateway's answer (the probe makes up to four Google/AWS calls of 5 s each). */
export declare const SERVICE_CALL_TIMEOUT_MS = 25000;
export interface MacSigner {
    generateMac(input: {
        KeyId: string;
        Message: Uint8Array;
    }): Promise<{
        Mac?: Uint8Array;
    }>;
}
export interface MacVerifier {
    verifyMac(input: {
        KeyId: string;
        Message: Uint8Array;
        Mac: Uint8Array;
    }): Promise<boolean>;
}
/** What the MAC covers: sha256 of [purpose, path, time, sha256(body)]. 32 bytes, under KMS's 4,096-byte message limit. */
export declare function serviceCallMessage(path: string, at: number, body: Buffer): Uint8Array;
/** The body of a Vertex check: the install, the company, and the federation setup the customer typed. */
export interface VertexCheckBody {
    iss: string;
    cid: string;
    credential: Extract<VertexCredential, {
        scheme: "federation";
    }>;
}
/** What the gateway answers to a Bedrock setup call: the company's external id and Rovara's broker role. */
export interface BedrockSetup {
    externalId: string;
    brokerRoleArn: string;
}
