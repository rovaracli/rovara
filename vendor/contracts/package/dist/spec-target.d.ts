import { z } from "zod";
/** The formats Rovara ships a renderer for. A project's `format` is any registered id; these are the ones registered by default. */
export declare const BUILT_IN_SPEC_FORMATS: readonly ["kiro", "speckit", "team_template", "rovara"];
export declare const SPEC_WHERES: readonly ["meta_repo", "code_repo", "pr_description"];
export declare const SPEC_WHENS: readonly ["always", "features", "medium_and_large", "on_request"];
export declare const SPEC_LINK_STYLES: readonly ["together", "spec_first"];
export declare const SPEC_KINDS: readonly ["feature", "bugfix"];
export type SpecWhere = (typeof SPEC_WHERES)[number];
export type SpecWhen = (typeof SPEC_WHENS)[number];
export type SpecLinkStyle = (typeof SPEC_LINK_STYLES)[number];
export type SpecKind = (typeof SPEC_KINDS)[number];
export declare const SPEC_PATH_MAX = 200;
export declare const SPEC_FILE_MAX_BYTES: number;
export declare const SPEC_FILES_MAX = 12;
export declare const SPEC_REQUIREMENTS_MAX = 20;
export declare const SPEC_CRITERIA_MAX = 12;
export declare const SPEC_TASKS_MAX = 60;
export declare const SPEC_LINE_MAX = 400;
export declare const SPEC_DESIGN_MAX = 12000;
export declare const SPEC_CHECKLIST_MAX = 7;
/** The tokens a path template may hold. */
export declare const SPEC_PATH_TOKENS: readonly ["slug", "taskKey", "ticket", "n"];
/** The text a Markdown escape stands for: `\[` is `[`. */
export declare function unescapeMarkdown(text: string): string;
/**
 * Model text made inert on GitHub by escaping, not by looking for patterns: every character that can start Markdown syntax is written as a backslash escape, so the text can never form a link, an image,
 * a raw HTML tag or comment, a reference definition or a heading, however it is split over lines or nested; what the model wrote is what a reader sees. Bare URLs and `www.` are broken with a zero-width joiner so
 * GitHub does not link them, and `@` and `#<digit>` so nothing mentions anyone or cross-references an issue. Text that is already escaped is unescaped first, so applying it twice gives the same text.
 */
export declare function inertSpecText(text: string): string;
/**
 * Untrusted text as one visible line: secrets redacted, hidden and control characters (line breaks included) gone, white space collapsed, a leading list or heading marker
 * dropped, cut to `max` characters, and escaped (see inertSpecText). A line made this way cannot start a heading, a list item or a code fence in a file that holds it, nor render a link, image or tag.
 */
export declare function specLine(text: string, max?: number): string;
/** A code fence line: its character and length, or undefined. A backtick fence's info string has no backtick (CommonMark). */
export declare function markdownFenceOf(line: string): {
    char: "`" | "~";
    length: number;
    rest: string;
} | undefined;
/** Follows fences the CommonMark way: an open fence closes only on the same character, at least as long, with nothing after it but white space. */
export declare function nextFenceState(open: {
    char: "`" | "~";
    length: number;
} | undefined, line: string): {
    char: "`" | "~";
    length: number;
} | undefined;
/**
 * Untrusted multi-line markdown (a design section) made safe to sit inside one section of a spec. The model never decides where a fence opens or closes: a code block it writes at column 0 (a run of three or
 * more backticks or tildes, closed by a run of the same character at least as long) is taken apart and written again by us, its content inside a backtick fence we generate at column 0 that is longer than any
 * backtick run in the content, closed even if the model did not close it. Anything that merely looks like a fence anywhere else (indented, in a list item, in a block quote) is ordinary text. Every other line is escaped
 * (see inertSpecText), headings become bold lines, hidden characters are gone, and the result is bounded by whole blocks. Applying it twice gives the same text.
 */
export declare function specMarkdown(text: string, max?: number): string;
/** Text with hidden and control characters removed (new lines and tabs stay), line endings made `\n`. For text that is kept as written (a team's template), where `specMarkdown` would rewrite headings. */
export declare function specStripHidden(text: string): string;
/** The URL-safe slug of a title: lower case, letters, digits and single hyphens, at most 48 characters. Never empty. */
export declare function specSlug(title: string): string;
/**
 * Why a path (or path template) is not one a spec may be written to, or undefined. A path is relative to the repository, uses `/`, has no `.`/`..`/empty/hidden-git segment,
 * holds only letters, digits, `.`, `_`, `-` and the tokens `{slug}`, `{taskKey}`, `{ticket}`, `{n}`, and never touches `.git`. (A dot folder such as `.kiro` is fine.)
 */
export declare function specPathProblem(path: string, options?: {
    tokens?: boolean;
}): string | undefined;
/** Folders a spec is never written into: Rovara's own config, the places teams keep rules, steering, skills and hooks for their tools, and the repository's automation. Compared by prefix, any case. */
export declare const SPEC_FORBIDDEN_FOLDERS: readonly string[];
/** File names that are rules, steering, skills or ownership for some tool whatever folder they sit in: a spec never contains one. Compared by base name, any case. */
export declare const SPEC_FORBIDDEN_FILE_NAMES: readonly string[];
/**
 * Why a folder (no tokens left in it) is not one a spec may be written to, or undefined. `extra` are the project's own knowledge folders (steering, skills, runbooks, key docs). The repository root
 * is refused: a spec has a folder of its own, and the first folder is named by the project, never by a token.
 */
export declare function specFolderProblem(folder: string, extra?: readonly string[]): string | undefined;
/** Why a spec file's name is refused (see SPEC_FORBIDDEN_FILE_NAMES), or undefined. */
export declare function specFileNameProblem(path: string): string | undefined;
/** The team's answers to the setup questions about how they write specs. Names are short keys, answers are one line. */
export declare const TeamChecklistAnswersSchema: z.ZodRecord<z.ZodString, z.ZodString>;
export type TeamChecklistAnswers = z.infer<typeof TeamChecklistAnswersSchema>;
export declare const SpecTargetSchema: z.ZodObject<{
    where: z.ZodDefault<z.ZodEnum<{
        meta_repo: "meta_repo";
        code_repo: "code_repo";
        pr_description: "pr_description";
    }>>;
    pathTemplate: z.ZodOptional<z.ZodString>;
    format: z.ZodDefault<z.ZodString>;
    templatePath: z.ZodOptional<z.ZodString>;
    when: z.ZodDefault<z.ZodEnum<{
        always: "always";
        features: "features";
        medium_and_large: "medium_and_large";
        on_request: "on_request";
    }>>;
    linkStyle: z.ZodDefault<z.ZodEnum<{
        together: "together";
        spec_first: "spec_first";
    }>>;
    checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strict>;
export type SpecTarget = z.infer<typeof SpecTargetSchema>;
/** The spec target a project has when it names none: nothing is written (`when` "on_request" is the only way to ask, and only the owner can). */
export declare function defaultSpecTarget(): SpecTarget;
/** One EARS statement: `WHEN <when> THE SYSTEM SHALL <shall>`; without `when`, `THE SYSTEM SHALL <shall>`. The words WHEN and SHALL are added by the renderer. */
export declare const SpecCriterionSchema: z.ZodObject<{
    when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
    shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
}, z.core.$strict>;
export type SpecCriterion = z.infer<typeof SpecCriterionSchema>;
export declare const SpecRequirementSchema: z.ZodObject<{
    title: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    userStory: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
    criteria: z.ZodArray<z.ZodObject<{
        when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
        shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SpecRequirement = z.infer<typeof SpecRequirementSchema>;
export declare const SpecBugfixSchema: z.ZodObject<{
    current: z.ZodArray<z.ZodObject<{
        when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
        shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    }, z.core.$strict>>;
    expected: z.ZodArray<z.ZodObject<{
        when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
        shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    }, z.core.$strict>>;
    unchanged: z.ZodArray<z.ZodObject<{
        when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
        shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SpecBugfix = z.infer<typeof SpecBugfixSchema>;
export declare const SpecTaskSchema: z.ZodObject<{
    title: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    covers: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type SpecTask = z.infer<typeof SpecTaskSchema>;
export declare const SpecDraftSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    kind: z.ZodEnum<{
        feature: "feature";
        bugfix: "bugfix";
    }>;
    title: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    summary: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    requirements: z.ZodDefault<z.ZodArray<z.ZodObject<{
        title: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        userStory: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
        criteria: z.ZodArray<z.ZodObject<{
            when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
            shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    bugfix: z.ZodOptional<z.ZodObject<{
        current: z.ZodArray<z.ZodObject<{
            when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
            shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        }, z.core.$strict>>;
        expected: z.ZodArray<z.ZodObject<{
            when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
            shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        }, z.core.$strict>>;
        unchanged: z.ZodArray<z.ZodObject<{
            when: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>, z.ZodTransform<string | undefined, string>>>;
            shall: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    design: z.ZodDefault<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
    tasks: z.ZodDefault<z.ZodArray<z.ZodObject<{
        title: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        covers: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>>;
    planDigest: z.ZodString;
}, z.core.$strict>;
export type SpecDraft = z.infer<typeof SpecDraftSchema>;
/** What a SPEC_WRITE run is told besides its prompt: the format it writes for, and the approved plan's digest it must echo in its draft. */
export declare const SpecWriteBindingSchema: z.ZodObject<{
    format: z.ZodString;
    kind: z.ZodEnum<{
        feature: "feature";
        bugfix: "bugfix";
    }>;
    planDigest: z.ZodString;
}, z.core.$strict>;
export type SpecWriteBinding = z.infer<typeof SpecWriteBindingSchema>;
export declare const SpecFileSchema: z.ZodObject<{
    path: z.ZodString;
    content: z.ZodString;
}, z.core.$strict>;
export type SpecFile = z.infer<typeof SpecFileSchema>;
/** One checkable statement of a spec. `id` is the label as the spec shows it (`1.2`, `FR-001`); review answers by it, and W4's requirement-to-evidence table keys on `(specPath, id)`. */
export declare const SpecRequirementRefSchema: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodString;
    kind: z.ZodEnum<{
        requirement: "requirement";
        defect: "defect";
    }>;
    path: z.ZodString;
}, z.core.$strict>;
export type SpecRequirementRef = z.infer<typeof SpecRequirementRefSchema>;
/** The most requirements one review walks. A spec with more is walked up to this many and said so. */
export declare const SPEC_REVIEW_REQUIREMENTS_MAX = 80;
/**
 * The EARS words for one criterion. A `when` that already starts with WHEN, and a `shall` that already starts with THE SYSTEM SHALL, are not doubled.
 * `verb: "observed"` writes a defect (what the system does now) without a promise: `WHEN <when> THE SYSTEM <what happens>`.
 */
export declare function earsLine(criterion: SpecCriterion, options?: {
    verb?: "SHALL" | "SHALL CONTINUE TO" | "observed";
}): string;
/** The requirement labels a draft has, in order, as the format-independent `n.m` numbers (a bug's three sections are 1.x defect, 2.x expected, 3.x unchanged, as Kiro numbers them). */
export declare function specDraftStatements(draft: SpecDraft): Array<{
    id: string;
    text: string;
    kind: "requirement" | "defect";
}>;
export declare const SPEC_VERDICTS: readonly ["met", "not_met", "not_applicable"];
export type SpecVerdict = (typeof SPEC_VERDICTS)[number];
/** One requirement's verdict, as the review reports it and W4's requirement-to-evidence table reads it. `evidence` names code (diff lines or a test) the verdict rests on; it is text, never a command. */
export declare const SpecRequirementVerdictSchema: z.ZodObject<{
    id: z.ZodString;
    verdict: z.ZodEnum<{
        not_applicable: "not_applicable";
        met: "met";
        not_met: "not_met";
    }>;
    reason: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
    evidence: z.ZodDefault<z.ZodArray<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>>;
}, z.core.$strict>;
export type SpecRequirementVerdict = z.infer<typeof SpecRequirementVerdictSchema>;
/** The review's walk of one spec: the commit it was read at, and one verdict per requirement the review was given. */
export declare const SpecReviewResultSchema: z.ZodObject<{
    specPath: z.ZodString;
    specCommit: z.ZodString;
    verdicts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        verdict: z.ZodEnum<{
            not_applicable: "not_applicable";
            met: "met";
            not_met: "not_met";
        }>;
        reason: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
        evidence: z.ZodDefault<z.ZodArray<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>>;
    }, z.core.$strict>>;
    unanswered: z.ZodDefault<z.ZodArray<z.ZodString>>;
    truncated: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export type SpecReviewResult = z.infer<typeof SpecReviewResultSchema>;
/** The label of the fenced block the spec write answers in. */
export declare const SPEC_WRITE_INFO_STRING = "rovara-spec";
/** The most bytes of an answer that is read. */
export declare const SPEC_WRITE_ANSWER_MAX_BYTES: number;
/** The JSON in the LAST block fenced with the spec label of a model's final message; undefined when there is none, it is not JSON or it is too large. Text outside the block is chat. */
export declare function specWriteAnswerOf(text: string): unknown;
export type SpecDraftRead = {
    ok: true;
    draft: SpecDraft;
} | {
    ok: false;
    errors: string[];
};
/**
 * A model's answer read as a draft for one binding. The digest is the binding's, never the model's; the kind must be the binding's; and the answer must fit `SpecDraftSchema`. The problems named are the
 * reader's own words (paths and fixed phrases), never the model's text.
 */
export declare function readSpecDraft(answer: unknown, binding: SpecWriteBinding): SpecDraftRead;
/** What a review operation is given about the spec: the requirements as the spec shows them at the recorded commit. The text is the team's (and its editors'), so the review treats it as data. */
export declare const SpecReviewInputSchema: z.ZodObject<{
    specPath: z.ZodString;
    specCommit: z.ZodString;
    requirements: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        path: z.ZodString;
        kind: z.ZodLiteral<"requirement">;
    }, z.core.$strict>>;
    truncated: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strict>;
export type SpecReviewInput = z.infer<typeof SpecReviewInputSchema>;
/**
 * A review's answer about a spec, read against the requirements it was given. Fail closed: only labels that were asked about count (a made-up label is dropped); a label answered twice keeps its first answer;
 * `met` needs a stated reason AND at least one piece of evidence that `evidenceOk` accepts (a file in the change or at the head, a line inside it), or it stands as unanswered; every label not answered counts as not met. The result is bounded by the input.
 */
export declare function readSpecVerdicts(answer: unknown, input: SpecReviewInput, options?: {
    evidenceOk?: (entry: string) => boolean;
}): SpecReviewResult;
/** The review findings a spec walk adds: one for each requirement not met and each left unanswered (which counts as not met). Fixed words around a one-line cleaned reason. */
export declare function specReviewFindings(result: SpecReviewResult): Array<{
    text: string;
    origin: "INTRODUCED";
    severity: "MEDIUM";
}>;
/** The rows W4's requirement-to-evidence table reads: one for each requirement the review walked, keyed by the spec path and the label as the spec shows it. */
export declare function specRequirementRows(result: SpecReviewResult): Array<{
    specPath: string;
    specCommit: string;
    id: string;
    verdict: SpecVerdict | "unanswered";
    reason: string;
    evidence: string[];
}>;
