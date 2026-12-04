/**
 * F1 lane L0: the never-loosen rule as ONE function, not per lane.
 *
 * A lane that turns a stored, enforced value into a constant, or merges it into another row, must not loosen a limit somebody set. `effective` gives the STRICTER of the stored
 * value and the constant for a row that loosens; a row that loosens nothing takes the stored value, else the constant. A lane that would change a stored value must also run the
 * read-only count of stored values stricter than the constant and stop for the owner when it is above zero (never silently drop).
 *
 * Inverse rule for learning: nothing may turn learning OFF for a company that has it on, so its row has no `loosens` and the lane only ever makes it more on.
 */
import type { SettingLoosens } from "./types.js";
export declare function effective(row: {
    readonly loosens?: SettingLoosens;
}, stored: number | undefined, constant: number): number;
export declare function effective(row: {
    readonly loosens?: SettingLoosens;
}, stored: boolean | undefined, constant: boolean): boolean;
