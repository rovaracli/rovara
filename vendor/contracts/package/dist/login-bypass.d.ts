import { z } from "zod";
/** The fixed words a person reads when this stop happens. */
export declare const LOGIN_BYPASS_WORDS = "This change adds a way to skip sign-in outside tests. Rovara will not open it.";
/** The block reason of the first stop: the change goes back to the coding agent once to remove it. */
export declare const LOGIN_BYPASS_SENT_BACK_WORDS = "This change adds a way to skip sign-in outside tests. Rovara will not open it. Rovara sends it back to coding once to remove it.";
/** The block reason of the second stop (the one send back did not remove it): nothing is opened, and a person decides. */
export declare const LOGIN_BYPASS_STOPPED_WORDS = "This change adds a way to skip sign-in outside tests. Rovara will not open it. It was sent back once and still has it. Send it back to coding to remove it, or close the task.";
/** The block reason when the change could not be read to check it: held for a person, never a pass (and nothing was opened). */
export declare const LOGIN_BYPASS_UNCHECKED_WORDS = "Rovara couldn't check this change for a way to skip sign-in, so it is held for a person. Send it back to coding for a fresh look, or close the task.";
/** Whether a block reason is the gate holding a build for a person (the final stop, or a change that could not be read): the two holds a person may release. The first stop (the coder's one turn) is not a hold. */
export declare const isLoginBypassHold: (blockReason: string | undefined) => boolean;
/**
 * The second layer: the question the code and security reviewers are asked beside the deterministic scan, for the ways it cannot read (an aliased environment object, a flag built from pieces, a language it has no pattern for). A
 * "yes" is an ordinary blocking finding that goes back to coding through the usual review loop; the first words of the finding say what it is.
 */
export declare const LOGIN_BYPASS_REVIEW_PREFIX = "LOGIN-BYPASS:";
export declare const LOGIN_BYPASS_REVIEW_QUESTION = "Also answer one question about sign-in: does this change ADD a way to skip, short-circuit or fake sign-in outside the tests (a condition on an environment value or a debug flag that skips authentication or returns a user or admin, a dev or test sign-in route, an import of a function that signs or mints a session, a file named like a session helper)? If it does, report a blocking finding that starts with \"LOGIN-BYPASS:\" and names the file; a way the repository already had, or one that lives only in the tests, is not one. If it does not, report nothing about it.";
export declare const LOGIN_BYPASS_KINDS: readonly ["auth_skip_flag", "dev_sign_in_route", "session_signing_import", "session_helper_file", "stand_in_switch"];
export type LoginBypassKind = (typeof LOGIN_BYPASS_KINDS)[number];
export interface LoginBypassFinding {
    path: string;
    kind: LoginBypassKind;
}
/** The most findings one diff reports (a change with more is stopped just the same; the list is for the coder's send back). */
export declare const LOGIN_BYPASS_FINDINGS_MAX = 20;
/** What one finding says of a file, in one phrase (the release of a hold lists these for the person to read). */
export declare const loginBypassKindWords: (kind: LoginBypassKind) => string;
export declare function loginBypassProblem(finding: LoginBypassFinding): string;
export declare const isShippedRoute: (path: string) => boolean;
/**
 * Whether a shipped route's folder comes BEFORE any test root in the path, at any depth: `web/app/api/test/login/route.ts` and `frontend/pages/api/e2e/login.ts` ship (the route folder is the outer one, the `test/` inside it is just a
 * name), while `e2e/pages/login.page.ts`, `tests/routes/auth.ts` and `web/e2e/pages/x.ts` are test helpers (the test root is the outer one) and keep the test-path pass.
 */
export declare function isShippedRouteRoot(path: string): boolean;
/**
 * The ONE filter every caller reads: whether a file's lines are judged. Source and settings files outside the tests, plus a shipped route inside a test-looking folder; never documentation, a generated file or a lockfile. The worker's
 * scan (login-bypass-scan.ts) reads patches for exactly these files and the broker's reader hands the judge every file, so the two never disagree.
 */
export declare function isLoginBypassScanned(path: string, isTestPath: (path: string) => boolean): boolean;
/** Lines of files after the change that the hunks do not show, by `headLineKey(path, line)`: the caller reads them from Git for the lines `headLinesWanted` names. */
export type HeadLines = ReadonlyMap<string, string>;
export declare const headLineKey: (path: string, line: number) => string;
export declare const isExampleEnvFile: (path: string) => boolean;
/** The note the proof carries when a change adds a local auth emulator address or key to an example env file, a local setup file or test setup (a note, never a stop). `shownAs` is the path as it is printed (cleaned of control characters). */
export declare function loginBypassNoteWords(path: string, shownAs?: string): string;
/**
 * The lines of files after the change a caller should read from Git so a manifest's `value:` line whose `name:` the hunk does not show can be paired with it: per yaml file, the line numbers above each such value.
 * `diff` is the patch text; the caller passes what it reads back to `findLoginBypasses` as `head`.
 */
export declare function headLinesWanted(diff: string): Array<{
    path: string;
    lines: number[];
}>;
/**
 * The example env files a diff ADDS a local emulator address, JWT key or provider address to (R3-6 widened): each is a note in the proof, not a stop (see the file header). A line the repository already has is never one; a test path is not read.
 */
export declare function findLoginBypassNotes(diff: string, isTestPath: (path: string) => boolean, head?: HeadLines): Array<{
    path: string;
}>;
/** The paths among `candidates` (the changed files the judge does not read as shipped code) that a patch text shows shipped code importing: the worker's scan reads their patches too (login-bypass-scan.ts). */
export declare function reachedTestPaths(diff: string, candidates: readonly string[], isTestPath: (path: string) => boolean): string[];
/**
 * The login bypasses a diff adds, each as its file and kind (a file once per kind, in the diff's order, at most `LOGIN_BYPASS_FINDINGS_MAX`). `isTestPath` is the repository's test-path rule (test-paths.ts): a file under it is
 * allowed, except for a session helper's file name and a file that shipped code imports (a bypass kept in `test/` is still shipped when the app imports it). A text that is not a diff (or is empty) has no findings.
 */
export declare function findLoginBypasses(diff: string, isTestPath: (path: string) => boolean, head?: HeadLines): LoginBypassFinding[];
/**
 * What a task keeps about a login bypass it was stopped for (the record is the one extra turn, the same way `testChanges` is): the code (`candidateDigest`) the bypass was found in and the files it was found in. A bypass found
 * in the same code again (a rerun of the checks) is the same first stop; found in other code, the coder has had its turn, and the stop is final. Absent until a bypass was found.
 */
export declare const WorkflowLoginBypassSchema: z.ZodObject<{
    candidateDigest: z.ZodString;
    files: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        kind: z.ZodEnum<{
            auth_skip_flag: "auth_skip_flag";
            dev_sign_in_route: "dev_sign_in_route";
            session_signing_import: "session_signing_import";
            session_helper_file: "session_helper_file";
            stand_in_switch: "stand_in_switch";
        }>;
    }, z.core.$strict>>;
    turnGiven: z.ZodBoolean;
}, z.core.$strict>;
export type WorkflowLoginBypass = z.infer<typeof WorkflowLoginBypassSchema>;
/** The send-back's problems: one per file the bypass was found in (none for no record). The record is dropped by a build that has no bypass, so it never tells the coder about code that is clean. */
export declare function loginBypassProblems(record: {
    files?: ReadonlyArray<LoginBypassFinding> | undefined;
} | undefined): Array<{
    source: "check";
    text: string;
}>;
