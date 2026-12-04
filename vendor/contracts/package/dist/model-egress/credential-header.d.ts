/** A header name as a lenient reader would compare it: whitespace, control characters and colons gone, lower case. A name with a fold (`authorization\r\n x`) reads as `authorization`. */
export declare function normalizeHeaderName(name: string): string;
/**
 * Whether an inbound header could carry a credential: a known credential header, `proxy-*`, any `x-amz-*` (except Bedrock feature headers) or `amz-sdk-*` (AWS signing and SDK headers), or any name that mentions authorization, an api key or a cookie (which covers
 * `x-authorization` and `x-amzn-bedrock-authorization`). Over-broad on purpose: a false positive drops a header nobody needs.
 */
export declare function isInboundCredentialHeader(name: string): boolean;
