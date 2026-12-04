/** One strong reason is enough to offer Full. */
export declare const QUICK_SIZE_STRONG_CODES: readonly ["data_change", "infra_change", "many_files", "new_service", "design_reading"];
/** Two different medium reasons together offer Full; one alone never does. */
export declare const QUICK_SIZE_MEDIUM_CODES: readonly ["mid_size", "sensitive_area", "interface_file"];
/** Lines shown under an offer something else caused. They never count, alone or together. */
export declare const QUICK_SIZE_DISPLAY_CODES: readonly ["build_file", "env_file", "git_settings_file", "package_source_setting", "setup_small", "instruction_file", "hook_file"];
export declare const QUICK_SIZE_CODES: readonly ["data_change", "infra_change", "many_files", "new_service", "design_reading", "mid_size", "sensitive_area", "interface_file", "build_file", "env_file", "git_settings_file", "package_source_setting", "setup_small", "instruction_file", "hook_file"];
export type QuickSizeCode = (typeof QUICK_SIZE_CODES)[number];
export declare const isQuickSizeCode: (value: unknown) => value is QuickSizeCode;
/** What made the plan an offer: one strong reason, a pair of different medium reasons, or nothing. */
export declare const QUICK_SIZE_CLASSES: readonly ["strong", "pair", "none"];
export type QuickSizeClass = (typeof QUICK_SIZE_CLASSES)[number];
/** The version the first build writes: recorded, never offers. */
export declare const QUICK_SIZE_RECORDING_VERSION = 0;
/** The first version that offers (written when the buttons ship). */
export declare const QUICK_SIZE_OFFERING_VERSION = 1;
export declare const QUICK_SIZE_REASONS_MAX = 16;
/** Paths (or names) kept with one reason; `total` says how many there were. */
export declare const QUICK_SIZE_ITEMS_MAX = 3;
export declare const QUICK_SIZE_TEXT_MAX = 200;
export interface QuickSizeReason {
    code: string;
    /** Up to `QUICK_SIZE_ITEMS_MAX` planned paths that caused the reason (plan text, flattened to one line). */
    paths?: string[];
    /** Names that complete the sentence: the outside services of `new_service`, the design reason codes of `design_reading`. */
    names?: string[];
    /** How many paths or names there were in all, when more than were kept. */
    total?: number;
}
export interface QuickSizeCounts {
    /** Code files counted (no documents, locks, vendored or generated files, tests). */
    counted: number;
    /** Distinct paths the plan names, counted or not. */
    named: number;
    /** Modules of the counted files. */
    modules: number;
    /** Counted paths only claim evidence names (the plan may only READ them as proof): the check before the rules are frozen. */
    citedOnly?: number;
    /** Counted paths only the plan's prose names, which the plan's file list does not hold: the other check before the freeze. */
    textOnly?: number;
    /** Planned CI and code-owner files (`.github/workflows`, `CODEOWNERS`, ...): in no list, so they neither offer nor show; counted here so the owner can decide with data. */
    ciFiles?: number;
}
/** What a person's "Keep Quick" left on the record (written by the action, SF-2): the codes it was kept against. A revised plan's record carries it over, so a later plan write cannot erase it. */
export interface QuickSizeKept {
    codes: string[];
    by: string;
    at: string;
    requestId: string;
}
export interface QuickSizeRecord {
    rulesVersion: number;
    /** The digest of the plan this was worked out for (the waiting document's digest). */
    planDigest: string;
    /** The workflow revision the plan was committed at, when readable. */
    workflowRevision?: number;
    at: string;
    class: QuickSizeClass;
    triggered: boolean;
    /** The plan's files could not be read: no offer, and this says why. */
    unread?: true;
    /** Design review could not run for this task (the project's setting is `never`, or the company has it off): `design_reading` is then a line, not a reason. */
    designReviewOff?: true;
    /** The project's design review setting could not be read when the plan was written (a read failed or ran out of time): `design_reading` is a line this time, and this says the setting was not seen, which is not the same as `never`. */
    settingUnread?: true;
    counts: QuickSizeCounts;
    /** A person kept Quick against these codes. Only the Keep action writes it; the plan write only carries it. */
    kept?: QuickSizeKept;
    /** Strong, then medium, then display-only. */
    reasons: QuickSizeReason[];
}
/**
 * The record a task row holds under `quickSize`, or undefined (no record: absent, not an object, no known class, no plan digest). Members are read one by one: an unreadable count is zero, an unreadable reason is dropped,
 * a code this release does not know is kept (a newer release's reason is shown with the one generic sentence), and anything else in the record is ignored. Never throws.
 */
export declare function readQuickSize(value: unknown): QuickSizeRecord | undefined;
/**
 * The sentence for one stored reason. A code the table does not know, or a sentence that cannot be completed (a path-less line for a code that needs paths), is the one generic sentence: a card never shows a hole.
 * The paths and names were flattened to one line when they were stored; a surface still draws them as inert text.
 */
export declare function quickSizeSentence(reason: QuickSizeReason, counts: Pick<QuickSizeCounts, "counted">): string;
