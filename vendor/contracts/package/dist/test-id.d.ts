import { z } from "zod";
/** The longest id: the nightly result, the map, the marks and the evidence pack all hold up to this. */
export declare const TEST_ID_MAX = 500;
/** Whether an id may be listed, compared and marked (see the top of the file). */
export declare function isValidTestId(id: string): boolean;
/** Whether a valid id may be passed to a runner as one argument: not readable as an option (`-x`) or an argument file (`@file`). */
export declare function isRerunnableTestId(id: string): boolean;
/** A valid test id, as a schema. */
export declare const TestIdSchema: z.ZodString;
/** The id of a test a report names: `file::name`, or the name alone when the report names no file. Not rewritten and not checked: ask `isValidTestId`. */
export declare function testIdOf(test: {
    file?: string | undefined;
    name: string;
}): string;
