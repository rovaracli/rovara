// The two-rate money seam's rate check: a rate is a whole number of micros per million tokens, above zero and at most PRICE_MAX ($1,000 per
// million tokens). One definition for the gateway's price code (price.ts, price-constants.ts) and the sealed endpoint connection's typed prices.
import { whole } from "./model-gateway-token.js";
/** Two-rate money seam accepts at most $1,000 per million tokens. */
export const PRICE_MAX = 1_000_000_000;
export const validRate = (v, max = PRICE_MAX) => whole(v) && v > 0 && v <= max;
