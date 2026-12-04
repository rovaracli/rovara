import type { EvalCommand, EvalReportPath } from "./eval-plan-record.js";
import { evalWrapperPathOf, type EvalOutputShape, type EvalWrapperLanguage } from "./eval-wrapper.js";
export interface EvalWrapperFile {
    path: ReturnType<typeof evalWrapperPathOf>;
    content: string;
    language: EvalWrapperLanguage;
}
/**
 * The wrapper for a suite whose output needs one, or undefined for an output Rovara reads as it is. A `rows` wrapper is made here from the suite's own command, report and row description; a `custom` one is the
 * setup agent's text, as written, under a header that says so.
 */
export declare function evalWrapperFor(suite: {
    command: EvalCommand;
    report: EvalReportPath;
    output?: EvalOutputShape | undefined;
}): EvalWrapperFile | undefined;
