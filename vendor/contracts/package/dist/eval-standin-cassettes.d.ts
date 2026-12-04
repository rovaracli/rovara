import type { EvalStandInRecorded } from "./eval-standin-set.js";
export interface EvalStandInCassetteRead {
    readonly recorded: readonly EvalStandInRecorded[];
    readonly skipped: number;
}
/** A parsed cassette value (JSON or YAML) into recorded answers. `defaultHost`: the one host a host-less mapping belongs to. Never throws. */
export declare function evalStandInRecordedFromValue(value: unknown, defaultHost: string | undefined): EvalStandInCassetteRead;
