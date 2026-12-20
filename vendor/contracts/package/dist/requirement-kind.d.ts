export declare const REQUIREMENT_KINDS: readonly ["behaviour", "keep", "detail", "file-text", "run-inclusion", "placement"];
export type RequirementKind = (typeof REQUIREMENT_KINDS)[number];
/** The most characters a kind's reason holds: one short line. */
export declare const REQUIREMENT_KIND_REASON_MAX_CHARS = 160;
/** The kind a planner wrote, read tolerantly (`behavior`, `File_Text`, `KEEP`); undefined for anything that is not one of the kinds, so an unknown value leaves the row untagged (the word reading), never refuses the plan. */
export declare function requirementKindOf(value: unknown): RequirementKind | undefined;
