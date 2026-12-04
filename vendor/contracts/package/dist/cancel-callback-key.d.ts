/**
 * #201: the cancel-result child key. The root is the existing UTF-8 parameter text, not decoded
 * base64url. Transport the returned bytes as base64url, then decode before signing or verifying.
 */
export declare function deriveCancelCallbackKey(root: string): Buffer;
