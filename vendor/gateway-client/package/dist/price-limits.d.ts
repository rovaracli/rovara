/** Two-rate money seam accepts at most $1,000 per million tokens. */
export declare const PRICE_MAX = 1000000000;
export declare const validRate: (v: unknown, max?: number) => v is number;
