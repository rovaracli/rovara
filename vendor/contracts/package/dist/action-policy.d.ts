import { z } from "zod";
/** A tool name in which `*` stands for any run of characters, such as `delete_*`. At most 4 `*`,
 * so a pattern's segments stay few enough to match in a bounded number of scans. */
export declare const ToolPatternSchema: z.ZodString;
