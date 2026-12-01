import http from "node:http";
/**
 * A small AWS JSON-protocol client on node: built-ins only (the gateway image holds no node_modules, see
 * environments/model-gateway/Dockerfile): Signature Version 4, credentials from the ECS task role (or the environment for a
 * local run), one POST per call. It never logs, and its errors carry a fixed message and the AWS error name only, never the
 * service's message text, a request body or a credential.
 */
export interface AwsCredentials {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string;
    expiresAt?: number;
}
export type CredentialSource = () => Promise<AwsCredentials>;
export interface WireRequest {
    url: string;
    headers: Readonly<Record<string, string>>;
    body: Buffer;
    timeoutMs: number;
    maxBytes: number;
    signal?: AbortSignal;
}
export interface WireResponse {
    status: number;
    body: Buffer;
}
/** The HTTP exchange, injectable so tests answer at the wire (signed headers and JSON bytes) with no socket. */
export type WireTransport = (request: WireRequest) => Promise<WireResponse>;
/** The service answered with an error: nothing was applied (DynamoDB and Secrets Manager apply a call whole or not at all). */
export declare class AwsError extends Error {
    readonly code: string;
    readonly status: number;
    readonly reasons: readonly string[];
    constructor(code: string, status: number, reasons?: readonly string[]);
}
/** The outcome is not known: the request may or may not have been applied (timeout, cut connection, 5xx). */
export declare class AwsUnknownError extends Error {
    constructor();
}
/** Not sent: no credentials, a bad endpoint, or the caller stopped before the request left. */
export declare class AwsNotSentError extends Error {
    constructor();
}
export declare const AWS_CALL_TIMEOUT_MS = 5000;
export declare const AWS_MAX_RESPONSE_BYTES: number;
/**
 * AWS Signature Version 4 for a POST to "/" (every JSON-protocol call has no query string). `query`, when given, must already
 * be canonical (sorted, encoded): the Vertex subject token signs `Action=GetCallerIdentity&Version=2011-06-15`. `path`, when
 * given, is the request path exactly as sent (already URI-encoded, e.g. a Bedrock model id's ":" as %3A); as for every service
 * but S3, each segment is encoded once more in the canonical path (the SDK signers' uriEscapePath). Returns the headers to send.
 */
export declare function signRequest(input: {
    method: "POST";
    host: string;
    region: string;
    service: string;
    headers: Readonly<Record<string, string>>;
    body: Buffer;
    credentials: AwsCredentials;
    now: Date;
    query?: string;
    path?: string;
}): Record<string, string>;
/** One bounded GET to the ECS agent's link-local credentials address. No redirects, no retries here. */
export type CredentialsFetch = (path: string, timeoutMs: number) => Promise<{
    status: number;
    body: Buffer;
}>;
export declare const ecsCredentialsFetch: (request?: typeof http.request) => CredentialsFetch;
/**
 * The task role's credentials (AWS_CONTAINER_CREDENTIALS_RELATIVE_URI, set by ECS), refreshed five minutes before they
 * expire and fetched once at a time; or, for a local run only, the static AWS_ACCESS_KEY_ID pair from the environment.
 */
export declare function credentialsFromEnvironment(env: Readonly<Record<string, string | undefined>>, options?: {
    fetch?: CredentialsFetch;
    now?: () => number;
}): CredentialSource;
/** The production transport: TLS (or plain HTTP to a loopback endpoint, for DynamoDB Local), one attempt, bounded body and time. */
export declare function nodeWireTransport(): WireTransport;
export interface AwsJsonClientOptions {
    region: string;
    service: "dynamodb" | "secretsmanager" | "kms";
    targetPrefix: string;
    contentType: string;
    credentials: CredentialSource;
    transport?: WireTransport;
    endpoint?: string;
    now?: () => number;
}
export interface AwsCallOptions {
    signal?: AbortSignal;
    timeoutMs?: number;
    maxBytes?: number;
}
/** One service, one region. A call returns the parsed JSON answer or throws AwsError / AwsUnknownError / AwsNotSentError. */
export declare class AwsJsonClient {
    #private;
    constructor(options: AwsJsonClientOptions);
    call(operation: string, input: unknown, options?: AwsCallOptions): Promise<Record<string, unknown>>;
}
/** Retryable without changing the result: throttling and capacity refusals apply nothing. */
export declare function throttled(error: unknown): boolean;
