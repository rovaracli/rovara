import { z } from "zod";
import { EVAL_WRAPPER_NODE_PATH, EVAL_WRAPPER_PYTHON_PATH } from "./plugins/code-host.js";
/** How a row says it passed: a field that equals one value (`passed` is `true`, `verdict` is `"pass"`), or a score at or above a line (taken from the project's own gate). */
export declare const EvalRowPassSchema: z.ZodUnion<readonly [z.ZodObject<{
    field: z.ZodString;
    equals: z.ZodUnion<readonly [z.ZodBoolean, z.ZodString, z.ZodNumber]>;
}, z.core.$strict>, z.ZodObject<{
    field: z.ZodString;
    atLeast: z.ZodNumber;
}, z.core.$strict>]>;
export type EvalRowPass = z.infer<typeof EvalRowPassSchema>;
export declare const EVAL_WRAPPER_LANGUAGES: readonly ["python", "node"];
export declare const EvalWrapperLanguageSchema: z.ZodEnum<{
    node: "node";
    python: "python";
}>;
export type EvalWrapperLanguage = z.infer<typeof EvalWrapperLanguageSchema>;
/** The largest wrapper the setup agent may write itself (UTF-8 bytes). */
export declare const EVAL_WRAPPER_CUSTOM_MAX_BYTES = 12000;
export declare const EvalOutputShapeSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"junit">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"promptfoo">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"measures">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"rows">;
    format: z.ZodEnum<{
        json: "json";
        csv: "csv";
        jsonl: "jsonl";
    }>;
    language: z.ZodEnum<{
        node: "node";
        python: "python";
    }>;
    idField: z.ZodString;
    pass: z.ZodUnion<readonly [z.ZodObject<{
        field: z.ZodString;
        equals: z.ZodUnion<readonly [z.ZodBoolean, z.ZodString, z.ZodNumber]>;
    }, z.core.$strict>, z.ZodObject<{
        field: z.ZodString;
        atLeast: z.ZodNumber;
    }, z.core.$strict>]>;
    rowsKey: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"custom">;
    language: z.ZodEnum<{
        node: "node";
        python: "python";
    }>;
    summary: z.ZodString;
    source: z.ZodString;
}, z.core.$strict>], "kind">;
export type EvalOutputShape = z.infer<typeof EvalOutputShapeSchema>;
/** Whether Rovara cannot read the eval's output as it is: only a `rows` or `custom` output needs a wrapper. Absent (a report from before this) reads as readable, exactly as before. */
export declare function evalOutputNeedsWrapper(output: EvalOutputShape | undefined): output is Extract<EvalOutputShape, {
    kind: "rows" | "custom";
}>;
/** The fixed words on the setup card and the refusals. A found file is how it becomes readable: there is no "run setup again". */
export declare const EVAL_OUTPUT_UNREADABLE_MESSAGE = "Rovara can't read this eval's results yet. It needs a small file in your repository. Add it yourself or let Rovara open a pull request for it; once the file is on your default branch, approve a test run.";
/** DEC 254zzz43: the one line a pull request carries while the project's eval card was set aside ("Not now") or its file is not there yet. */
export declare const EVAL_NOT_READ_LINE = "Eval not read: setup needed";
/** The card's title: "Rovara can't read the results of <eval> yet". The eval's name is the repository's own text and is shown as data. */
export declare const evalWrapperTitleOf: (selection: string) => string;
/** The version a wrapper file made by Rovara's templates says it is (a line `rovara-eval-wrapper-template: N` in its first lines). Raised when a template changes; a found file with a lower number is out of date. */
export declare const EVAL_WRAPPER_TEMPLATE_VERSION = 1;
/** The template version a file says it is, or undefined (a file Rovara did not make, or one that lost the line). Reads only the first 8 lines. */
export declare function evalWrapperTemplateVersionOf(content: string): number | undefined;
/**
 * DEC 254zzz43: a person's act on the card. `open_pull_request` (the template wrapper only; names the suite), `dismiss` ("Not now", per project), `reopen` (undo Not now) and `check` ("Check now": look for the file on the default
 * branch again). The first three need a company owner, admin or project maintainer; `check` is a read any member may ask.
 */
export declare const EVAL_WRAPPER_ACTIONS: readonly ["open_pull_request", "dismiss", "reopen", "check"];
export declare const EvalWrapperActionBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    action: z.ZodEnum<{
        check: "check";
        reopen: "reopen";
        dismiss: "dismiss";
        open_pull_request: "open_pull_request";
    }>;
    selection: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type EvalWrapperActionBody = z.infer<typeof EvalWrapperActionBodySchema>;
/** Where the wrapper stands for one eval (the card's one word; the line says it in a sentence). */
export declare const EVAL_WRAPPER_STEPS: readonly ["needs_file", "pull_request_open", "file_found", "file_outdated", "test_approved", "readable", "unreadable", "not_offered", "dismissed"];
export type EvalWrapperStep = (typeof EVAL_WRAPPER_STEPS)[number];
/** Why a person can only copy the file, never have Rovara open a pull request for it. */
export declare const EVAL_WRAPPER_COPY_REASONS: readonly ["custom", "another_eval", "cannot_write", "file_exists", "closed", "not_checked"];
export type EvalWrapperCopyReason = (typeof EVAL_WRAPPER_COPY_REASONS)[number];
export declare const EvalWrapperCardSchema: z.ZodObject<{
    selection: z.ZodString;
    repository: z.ZodOptional<z.ZodString>;
    language: z.ZodEnum<{
        node: "node";
        python: "python";
    }>;
    kind: z.ZodEnum<{
        custom: "custom";
        template: "template";
    }>;
    path: z.ZodString;
    content: z.ZodString;
    summary: z.ZodOptional<z.ZodString>;
    title: z.ZodString;
    step: z.ZodEnum<{
        unreadable: "unreadable";
        not_offered: "not_offered";
        dismissed: "dismissed";
        needs_file: "needs_file";
        pull_request_open: "pull_request_open";
        file_found: "file_found";
        file_outdated: "file_outdated";
        test_approved: "test_approved";
        readable: "readable";
    }>;
    line: z.ZodString;
    offered: z.ZodBoolean;
    canOpenPullRequest: z.ZodBoolean;
    copyOnly: z.ZodOptional<z.ZodObject<{
        reason: z.ZodEnum<{
            custom: "custom";
            not_checked: "not_checked";
            closed: "closed";
            another_eval: "another_eval";
            cannot_write: "cannot_write";
            file_exists: "file_exists";
        }>;
        text: z.ZodString;
    }, z.core.$strict>>;
    pullRequest: z.ZodOptional<z.ZodObject<{
        number: z.ZodOptional<z.ZodString>;
        url: z.ZodOptional<z.ZodString>;
        state: z.ZodEnum<{
            failed: "failed";
            open: "open";
            merged: "merged";
            closed: "closed";
            opening: "opening";
        }>;
    }, z.core.$strict>>;
    fileStatus: z.ZodOptional<z.ZodEnum<{
        outdated: "outdated";
        edited: "edited";
        same: "same";
    }>>;
    dismissed: z.ZodBoolean;
    checkedAt: z.ZodOptional<z.ZodISODateTime>;
}, z.core.$strict>;
export type EvalWrapperCard = z.infer<typeof EvalWrapperCardSchema>;
/** Where a wrapper of this language lives in the repository (one of the two fixed paths). */
export declare const evalWrapperPathOf: (language: EvalWrapperLanguage) => typeof EVAL_WRAPPER_PYTHON_PATH | typeof EVAL_WRAPPER_NODE_PATH;
/** The JUnit report the wrapper writes, a fixed path in the repository (the re-discovered suite's report). */
export declare const EVAL_WRAPPER_REPORT_PATH = "rovara/eval-wrapper-results.xml";
/** The command a repository's re-discovered suite runs once the wrapper is merged. */
export declare const evalWrapperCommandOf: (language: EvalWrapperLanguage) => {
    executable: string;
    args: string[];
    cwd: ".";
};
/** The digest of what a wrapper is made from: the shape and the command and report it wraps. The same suite and shape give the same digest, so the same proposal is made once. */
export declare function evalWrapperDigestOf(input: {
    output: EvalOutputShape;
    command: unknown;
    report: unknown;
}): string;
