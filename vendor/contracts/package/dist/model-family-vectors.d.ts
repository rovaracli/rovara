export declare const VECTOR_MAX_DIMENSIONS = 4096;
export declare const VECTOR_MAX_ITEMS = 2048;
/** A float32-exact vector of `dimensions` numbers in about [-1, 1], scaled so its length is near 1. `dimensions` is clamped to 1..4096. */
export declare function seededVector(seed: string, dimensions: number): number[];
/** The base64 of the vector as little-endian float32 (what a client asks for with `encoding_format: "base64"`). */
export declare function float32Base64(values: readonly number[]): string;
/** Integer codes for a vector: int8 (-128..127) or uint8 (0..255). */
export declare function quantized(values: readonly number[], kind: "int8" | "uint8"): number[];
