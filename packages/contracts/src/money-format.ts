// Display only, not a policy range or permission check. Callers validate their domain limits.
// BigInt/string arithmetic preserves every micro even at Number.MAX_SAFE_INTEGER.
export function formatUsdMicrodollars(value: number): string {
 if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("Expected a nonnegative safe integer amount.");
 const micros = BigInt(value), whole = (micros / 1_000_000n).toString();
 const fraction = (micros % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "").padEnd(2, "0");
 return "$" + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + fraction;
}

/**
 * A cost estimate in the one wording every screen uses (Rovara Code's plan card and "what happens next" line say the same): "about $3.00" when both ends are the same amount, else "about $1.00 to $3.00".
 * Display only, like the function above.
 */
export function estimateWords(lowMicros: number, highMicros: number): string {
 return lowMicros === highMicros ? "about " + formatUsdMicrodollars(highMicros) : "about " + formatUsdMicrodollars(lowMicros) + " to " + formatUsdMicrodollars(highMicros);
}
