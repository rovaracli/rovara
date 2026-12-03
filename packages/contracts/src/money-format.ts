// Display only, not a policy range or permission check. Callers validate their domain limits.
// This exact formatter is pinned by a shared contract test. Screens do not call it: they use spentWords, limitWords and estimateWords below, the one wording every screen shares.
// BigInt/string arithmetic preserves every micro even at Number.MAX_SAFE_INTEGER.
export function formatUsdMicrodollars(value: number): string {
 if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("Expected a nonnegative safe integer amount.");
 const micros = BigInt(value), whole = (micros / 1_000_000n).toString();
 const fraction = (micros % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "").padEnd(2, "0");
 return "$" + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + fraction;
}

const MICROS_PER_CENT = 10_000;
/** Below this a spent or limit amount reads "under $0.01" (the same line `taskMoneyWords` has always drawn). */
export const UNDER_A_CENT = "under $0.01";
type Rounding = "nearest" | "up" | "down";

function wholeCents(micros: number, rounding: Rounding): number {
 if (!Number.isSafeInteger(micros) || micros < 0) throw new RangeError("Expected a nonnegative safe integer amount.");
 const rest = micros % MICROS_PER_CENT, cents = (micros - rest) / MICROS_PER_CENT;
 return rounding === "up" ? (rest > 0 ? cents + 1 : cents) : rounding === "nearest" && rest >= MICROS_PER_CENT / 2 ? cents + 1 : cents;
}
const dollarsOfCents = (cents: number): string => "$" + Math.floor(cents / 100).toLocaleString("en-US") + "." + String(cents % 100).padStart(2, "0");
const small = (micros: number): boolean => wholeCents(micros, "down") === 0 && micros > 0;

/** What was spent, to the nearest cent: "$1,234.57". Any positive amount under a cent reads "under $0.01", never "$0.00" or "$0.01". Display only. */
export function spentWords(micros: number): string {
 return small(micros) ? UNDER_A_CENT : dollarsOfCents(wholeCents(micros, "nearest"));
}

/** A limit or the room left under one, to the cent and never above what is really allowed (rounded down). Display only. */
export function limitWords(micros: number): string {
 return small(micros) ? UNDER_A_CENT : dollarsOfCents(wholeCents(micros, "down"));
}

/**
 * A cost estimate in the one wording every screen uses (Rovara Code's plan card and "what happens next" line say the same): "about $3.00" when both ends are the same amount, else "about $1.00 to $3.00".
 * Both ends are whole cents: the low end to the nearest cent, the high end rounded up, so the range never promises less than the estimate. Display only, like the functions above.
 */
export function estimateWords(lowMicros: number, highMicros: number): string {
 const high = wholeCents(highMicros, "up"), low = lowMicros >= highMicros ? high : Math.min(wholeCents(lowMicros, "nearest"), high);
 return low === high ? "about " + dollarsOfCents(high) : "about " + dollarsOfCents(low) + " to " + dollarsOfCents(high);
}

/** A dollar amount held as a number (a typed limit, a budget in dollars) as whole micro-dollars for the three functions above; NaN when it is not a usable amount. */
export const microsOfUsd = (usd: number): number => { const micros = Math.round(usd * 1_000_000); return Number.isSafeInteger(micros) && micros >= 0 ? micros : Number.NaN; };
