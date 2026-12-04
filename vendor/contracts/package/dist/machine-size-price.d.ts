import type { Cost } from "./ports/json.js";
export declare const MACHINE_PRICES_CHECKED = "2026-11-17 (AWS on-demand list prices; the 16 vCPU and 32 vCPU rows read from a public AWS price listing; re-check on staging before switch-on)";
/** The regions whose list price for these types is the one below. */
export declare const MACHINE_PRICE_REGIONS: readonly string[];
/** Added on top of the list price, in percent, so an estimate is never below what AWS charges. */
export declare const MACHINE_PRICE_MARGIN_PERCENT = 10;
/** US dollars per hour, on-demand Linux, per instance type. */
export declare const MACHINE_HOURLY_USD: Readonly<Record<string, number>>;
/** The cautious cost of `minutes` (a whole number, 1 to 10,080) on one machine of `rowId` in `region`. Undefined for anything not in the table. */
export declare function machineCost(rowId: unknown, region: unknown, minutes: number): Cost | undefined;
/**
 * The cost impact of a size in fixed words, for the setup screen: how many times the standard size's hourly price it is, and about what an hour costs (cautious estimate, rounded up to whole cents).
 * Undefined for anything not in the table. It says what the size would cost to run; it is not a charge.
 */
export declare function machineCostWords(rowId: unknown): string | undefined;
