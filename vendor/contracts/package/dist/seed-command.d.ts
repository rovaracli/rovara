import type { ProjectCommand } from "./project-node.js";
/** Whether a command fills or migrates a database (by the words of its program and arguments), so it must not run in SETUP. */
export declare function isDatabaseSeedCommand(command: Pick<ProjectCommand, "executable" | "args">): boolean;
