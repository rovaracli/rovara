import { z } from "zod";
/** The most lines and checks one repository's record holds, and the longest line (a save above them is refused; a stored record is read whatever its size). */
export declare const ENVIRONMENT_LIMITS: {
    readonly install: 64;
    readonly checks: 32;
    readonly lineChars: 1024;
    readonly labelChars: 80;
};
/** What all of a project's repositories may hold together: the worker takes at most 64 setup steps, and the workflow at most 32 required checks beside the project's own optional ones. A save that would go over is refused; a task that finds a project over (records saved before a limit) leaves out the repositories that do not fit and says so. */
export declare const ENVIRONMENT_PROJECT_LIMITS: {
    readonly install: 64;
    readonly checks: 32;
};
/** Where the Get ready session may say it looked for tests (fixed words; the contract's list). */
export declare const ENVIRONMENT_TEST_PLACES: readonly ["pytest_config", "tests_folder", "test_py_files", "conftest", "package_scripts", "js_test_files", "go_test_files", "java_src_test", "makefile", "ci_workflows", "readme"];
/** What a check is for (the contract's check kinds). A check with none is any command the project wants run. */
export declare const ENVIRONMENT_CHECK_KINDS: readonly ["test", "lint", "typecheck", "security", "migration", "build", "smoke", "other"];
/** Where a line came from. Only `person` is written today; the others are what a scan, a CI file, the Get ready session and a learned fix will write. */
export declare const ENVIRONMENT_SOURCE_KINDS: readonly ["scan", "ci", "agent", "person", "learned"];
/** Who or what saved a revision, and through which door. */
export declare const ENVIRONMENT_SAVED_VIA: readonly ["person", "auto_save", "session", "cli"];
/** How a repository stands for the person reading it. `address_changed` means the project's repository is now at another address than the record was made for: the record is not used. */
export declare const ENVIRONMENT_STATES: readonly ["set_up", "not_set_up", "unreadable", "address_changed", "too_large"];
export type EnvironmentState = (typeof ENVIRONMENT_STATES)[number];
/** The sentences the Environment says in fixed words (a task's pull request and a client's tab use these). */
export declare const ENVIRONMENT_WORDS: {
    readonly stale: "The Environment changed since you opened it. Reload it and try again.";
    readonly notSetUp: "No setup is saved for this repository yet. Run Get ready to save one.";
    readonly unreadable: "The saved setup for this repository could not be read.";
    readonly addressChanged: "This repository is at another address than the one its saved setup was made for.";
    readonly tooLarge: (field: string) => string;
    readonly projectGone: "The project is not active, so nothing was saved.";
    readonly pending: "Saved. It still waits for a package token or value you have not given yet, so it has not been checked on a clean copy.";
    readonly invalid: "The Environment is not valid.";
    readonly strictUnusable: (repos: readonly string[]) => string;
    readonly prNotSetUp: (repos: readonly string[]) => string;
    readonly prUnreadable: (repos: readonly string[]) => string;
    readonly prTooLarge: (repos: readonly string[]) => string;
    readonly prAddressChanged: (repos: readonly string[]) => string;
};
/** Where a line came from, read tolerantly: a kind this release does not know is `unknown` (never a failed read). */
export declare const EnvironmentSourceSchema: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
    kind: z.ZodLiteral<"scan">;
    detector: z.ZodOptional<z.ZodString>;
    file: z.ZodOptional<z.ZodString>;
    quote: z.ZodOptional<z.ZodString>;
}, z.core.$loose>, z.ZodObject<{
    kind: z.ZodLiteral<"ci">;
    file: z.ZodOptional<z.ZodString>;
    quote: z.ZodOptional<z.ZodString>;
}, z.core.$loose>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
}, z.core.$loose>, z.ZodObject<{
    kind: z.ZodLiteral<"person">;
}, z.core.$loose>, z.ZodObject<{
    kind: z.ZodLiteral<"learned">;
    taskId: z.ZodOptional<z.ZodString>;
}, z.core.$loose>, z.ZodObject<{
    kind: z.ZodLiteral<"unknown">;
}, z.core.$loose>]>>;
export type EnvironmentSource = z.infer<typeof EnvironmentSourceSchema>;
/** `secrets` (SECRETS): the names of the project secrets this line may be given as environment variables. Only a line whose `source` is `person` carries any; a reader that does not know the member passes it through. */
export declare const EnvironmentLineSchema: z.ZodObject<{
    text: z.ZodString;
    source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"scan">;
        detector: z.ZodOptional<z.ZodString>;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"ci">;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"person">;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"learned">;
        taskId: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"unknown">;
    }, z.core.$loose>]>>;
    secrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
}, z.core.$loose>;
export type EnvironmentLine = z.infer<typeof EnvironmentLineSchema>;
/** Each saved check's own time limit: what a check gets when none is stored, and the most a project administrator may give it (seconds). A reader that finds no `timeoutSeconds` uses the default. */
export declare const ENVIRONMENT_CHECK_TIMEOUT: {
    readonly defaultSeconds: 600;
    readonly maxSeconds: 1800;
};
/** The seconds a check may run: the one reader of a stored `timeoutSeconds` (CHECKS, PACKAGE-KEY-WIRING) must use this, never the stored value as it is. None or an unusable value gives the default; one above the ceiling gives the ceiling. */
export declare function checkTimeoutSeconds(check: {
    timeoutSeconds?: number | undefined;
}): number;
/**
 * What a person must look at before a draft is saved (SAVE, owner 2026-11-30): each edit the AI made against what the repository's files, the scan or the saved revision said. Bounded (`ENVIRONMENT_REVIEW_MAX` items, the rest
 * counted in `more`); `words` is the whole sentence in fixed words, built from the line or check text (already refused if it held a secret) and the AI's one-line reason, never from free text.
 */
export declare const ENVIRONMENT_REVIEW_MAX = 10;
export declare const ENVIRONMENT_REVIEW_KINDS: readonly ["added", "changed", "removed"];
export declare const ENVIRONMENT_REVIEW_AREAS: readonly ["install", "check", "claim"];
export declare const EnvironmentReviewItemSchema: z.ZodObject<{
    kind: z.ZodCatch<z.ZodEnum<{
        changed: "changed";
        added: "added";
        removed: "removed";
    }>>;
    area: z.ZodCatch<z.ZodEnum<{
        check: "check";
        install: "install";
        claim: "claim";
    }>>;
    text: z.ZodString;
    before: z.ZodOptional<z.ZodString>;
    from: z.ZodOptional<z.ZodObject<{
        kind: z.ZodString;
        file: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    why: z.ZodOptional<z.ZodString>;
    words: z.ZodString;
}, z.core.$loose>;
export type EnvironmentReviewItem = z.infer<typeof EnvironmentReviewItemSchema>;
export declare const EnvironmentReviewSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            changed: "changed";
            added: "added";
            removed: "removed";
        }>>;
        area: z.ZodCatch<z.ZodEnum<{
            check: "check";
            install: "install";
            claim: "claim";
        }>>;
        text: z.ZodString;
        before: z.ZodOptional<z.ZodString>;
        from: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            file: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        why: z.ZodOptional<z.ZodString>;
        words: z.ZodString;
    }, z.core.$loose>>;
    more: z.ZodCatch<z.ZodNumber>;
}, z.core.$loose>;
export type EnvironmentReview = z.infer<typeof EnvironmentReviewSchema>;
/** The fixed words of a review item. */
export declare const ENVIRONMENT_REVIEW_WORDS: {
    readonly added: (area: string, text: string, why?: string) => string;
    /** A line or check the saved version does not hold, found in the repository's own files (a person may have taken it out on purpose). */
    readonly addedFrom: (area: string, text: string, from: string, why?: string) => string;
    readonly reordered: "Changed: the order of the install lines";
    readonly reorderedChecks: "Changed: the order of the checks";
    readonly removed: (area: string, text: string, from: string, why?: string) => string;
    readonly changed: (text: string, before: string, from: string, why?: string) => string;
    readonly changedFields: (text: string, fields: string, from: string, why?: string) => string;
    readonly noTests: "AI said: no automated tests";
    readonly claim: "Rovara's AI says this repository has no automated tests";
    readonly more: (count: number) => string;
};
/** What a check did before any task touched the repository: `failing` means it was already broken, so a task is judged only on checks it newly breaks. Set by Code (the checks lane), never by a caller. */
export declare const EnvironmentBaselineSchema: z.ZodObject<{
    status: z.ZodEnum<{
        passing: "passing";
        failing: "failing";
    }>;
    at: z.ZodString;
}, z.core.$loose>;
export type EnvironmentBaseline = z.infer<typeof EnvironmentBaselineSchema>;
/** A package token or value the install needs that nobody gave yet (a name only, never a value). A repository with these is saved and reads as pending. */
export declare const EnvironmentPendingSchema: z.ZodObject<{
    kind: z.ZodCatch<z.ZodEnum<{
        token: "token";
        secret: "secret";
    }>>;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export declare const EnvironmentCheckSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    text: z.ZodString;
    kind: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        other: "other";
        build: "build";
        security: "security";
        test: "test";
        lint: "lint";
        typecheck: "typecheck";
        migration: "migration";
        smoke: "smoke";
    }>>>;
    reportPath: z.ZodOptional<z.ZodString>;
    coveragePath: z.ZodOptional<z.ZodString>;
    sarifPath: z.ZodOptional<z.ZodString>;
    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    timeoutSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    baseline: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        status: z.ZodEnum<{
            passing: "passing";
            failing: "failing";
        }>;
        at: z.ZodString;
    }, z.core.$loose>>>;
    source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
        kind: z.ZodLiteral<"scan">;
        detector: z.ZodOptional<z.ZodString>;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"ci">;
        file: z.ZodOptional<z.ZodString>;
        quote: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"agent">;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"person">;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"learned">;
        taskId: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>, z.ZodObject<{
        kind: z.ZodLiteral<"unknown">;
    }, z.core.$loose>]>>;
}, z.core.$loose>;
export type EnvironmentCheck = z.infer<typeof EnvironmentCheckSchema>;
/** "The project's code has no automated tests": where the Get ready session looked (fixed words). Means something only while the repository has no check. */
export declare const EnvironmentNoTestsSchema: z.ZodObject<{
    at: z.ZodString;
    looked: z.ZodArray<z.ZodString>;
}, z.core.$loose>;
/** One saved revision of one repository's Environment, as a client reads it. */
export declare const EnvironmentRevisionSchema: z.ZodObject<{
    repo: z.ZodString;
    revision: z.ZodNumber;
    parent: z.ZodNumber;
    repoUrl: z.ZodString;
    githubRepositoryId: z.ZodOptional<z.ZodNumber>;
    install: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"scan">;
            detector: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"ci">;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"person">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"learned">;
            taskId: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
        }, z.core.$loose>]>>;
        secrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    }, z.core.$loose>>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        text: z.ZodString;
        kind: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>>;
        reportPath: z.ZodOptional<z.ZodString>;
        coveragePath: z.ZodOptional<z.ZodString>;
        sarifPath: z.ZodOptional<z.ZodString>;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        timeoutSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        baseline: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            status: z.ZodEnum<{
                passing: "passing";
                failing: "failing";
            }>;
            at: z.ZodString;
        }, z.core.$loose>>>;
        source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
            kind: z.ZodLiteral<"scan">;
            detector: z.ZodOptional<z.ZodString>;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"ci">;
            file: z.ZodOptional<z.ZodString>;
            quote: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"agent">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"person">;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"learned">;
            taskId: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>, z.ZodObject<{
            kind: z.ZodLiteral<"unknown">;
        }, z.core.$loose>]>>;
    }, z.core.$loose>>;
    noAutomatedTests: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        looked: z.ZodArray<z.ZodString>;
    }, z.core.$loose>>;
    digest: z.ZodString;
    savedAt: z.ZodString;
    savedBy: z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>>;
        id: z.ZodString;
    }, z.core.$loose>;
    via: z.ZodCatch<z.ZodEnum<{
        person: "person";
        session: "session";
        cli: "cli";
        auto_save: "auto_save";
    }>>;
    restoredFrom: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    proved: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    pending: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            token: "token";
            secret: "secret";
        }>>;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export type EnvironmentRevision = z.infer<typeof EnvironmentRevisionSchema>;
/** How a repository stands on the Environment tab, in fixed words (Cloud draws them; it never words them). `ready`: proved on a clean copy; `works_with_limits`: saved, not proved; `needs_you`: the saved record cannot be used; `not_ready`: nothing saved. */
export declare const ENVIRONMENT_READINESS_KEYS: readonly ["ready", "works_with_limits", "needs_you", "not_ready"];
export declare const ENVIRONMENT_READINESS_WORDS: Record<(typeof ENVIRONMENT_READINESS_KEYS)[number], {
    words: string;
    detail: string;
}>;
export declare const EnvironmentReadinessSchema: z.ZodObject<{
    key: z.ZodCatch<z.ZodEnum<{
        not_ready: "not_ready";
        ready: "ready";
        works_with_limits: "works_with_limits";
        needs_you: "needs_you";
    }>>;
    words: z.ZodString;
    detail: z.ZodString;
}, z.core.$loose>;
export type EnvironmentReadiness = z.infer<typeof EnvironmentReadinessSchema>;
/** How a repository stands, from its state and whether its saved lines were proved. ONE function: Cloud draws the answer and never words it. */
export declare function environmentReadiness(input: {
    state: EnvironmentState;
    proved?: boolean | undefined;
    pending?: boolean | undefined;
}): EnvironmentReadiness;
/** The project's line: how many repositories are ready of all, and a headline. */
export declare const EnvironmentSummarySchema: z.ZodObject<{
    ready: z.ZodNumber;
    total: z.ZodNumber;
    headline: z.ZodString;
}, z.core.$loose>;
export type EnvironmentSummary = z.infer<typeof EnvironmentSummarySchema>;
export declare function environmentSummaryOf(repos: ReadonlyArray<{
    readiness: {
        key: string;
    };
}>): EnvironmentSummary;
/** One repository of the project, as `GET /v1/dev/projects/{project}/environment` shows it. `current` is present only for `set_up`. */
export declare const EnvironmentRepoViewSchema: z.ZodObject<{
    repo: z.ZodString;
    state: z.ZodCatch<z.ZodEnum<{
        too_large: "too_large";
        unreadable: "unreadable";
        set_up: "set_up";
        not_set_up: "not_set_up";
        address_changed: "address_changed";
    }>>;
    words: z.ZodOptional<z.ZodString>;
    current: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        revision: z.ZodNumber;
        parent: z.ZodNumber;
        repoUrl: z.ZodString;
        githubRepositoryId: z.ZodOptional<z.ZodNumber>;
        install: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"scan">;
                detector: z.ZodOptional<z.ZodString>;
                file: z.ZodOptional<z.ZodString>;
                quote: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"ci">;
                file: z.ZodOptional<z.ZodString>;
                quote: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"agent">;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"person">;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"learned">;
                taskId: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"unknown">;
            }, z.core.$loose>]>>;
            secrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        }, z.core.$loose>>;
        checks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            text: z.ZodString;
            kind: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>>>;
            reportPath: z.ZodOptional<z.ZodString>;
            coveragePath: z.ZodOptional<z.ZodString>;
            sarifPath: z.ZodOptional<z.ZodString>;
            selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
            timeoutSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            baseline: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                status: z.ZodEnum<{
                    passing: "passing";
                    failing: "failing";
                }>;
                at: z.ZodString;
            }, z.core.$loose>>>;
            source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
                kind: z.ZodLiteral<"scan">;
                detector: z.ZodOptional<z.ZodString>;
                file: z.ZodOptional<z.ZodString>;
                quote: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"ci">;
                file: z.ZodOptional<z.ZodString>;
                quote: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"agent">;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"person">;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"learned">;
                taskId: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>, z.ZodObject<{
                kind: z.ZodLiteral<"unknown">;
            }, z.core.$loose>]>>;
        }, z.core.$loose>>;
        noAutomatedTests: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            looked: z.ZodArray<z.ZodString>;
        }, z.core.$loose>>;
        digest: z.ZodString;
        savedAt: z.ZodString;
        savedBy: z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                system: "system";
                agent: "agent";
                person: "person";
            }>>;
            id: z.ZodString;
        }, z.core.$loose>;
        via: z.ZodCatch<z.ZodEnum<{
            person: "person";
            session: "session";
            cli: "cli";
            auto_save: "auto_save";
        }>>;
        restoredFrom: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        proved: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        pending: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                token: "token";
                secret: "secret";
            }>>;
            name: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>;
    revision: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    readiness: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        key: z.ZodCatch<z.ZodEnum<{
            not_ready: "not_ready";
            ready: "ready";
            works_with_limits: "works_with_limits";
            needs_you: "needs_you";
        }>>;
        words: z.ZodString;
        detail: z.ZodString;
    }, z.core.$loose>>>;
    review: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                changed: "changed";
                added: "added";
                removed: "removed";
            }>>;
            area: z.ZodCatch<z.ZodEnum<{
                check: "check";
                install: "install";
                claim: "claim";
            }>>;
            text: z.ZodString;
            before: z.ZodOptional<z.ZodString>;
            from: z.ZodOptional<z.ZodObject<{
                kind: z.ZodString;
                file: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
            why: z.ZodOptional<z.ZodString>;
            words: z.ZodString;
        }, z.core.$loose>>;
        more: z.ZodCatch<z.ZodNumber>;
    }, z.core.$loose>>>;
    pending: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            package_token: "package_token";
        }>>;
        host: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        scopes: z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodString>>>;
        detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            refused: "refused";
            missing: "missing";
            unused: "unused";
        }>>>;
        skipped: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
        words: z.ZodString;
    }, z.core.$loose>>>>;
}, z.core.$loose>;
export declare const EnvironmentViewSchema: z.ZodObject<{
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        state: z.ZodCatch<z.ZodEnum<{
            too_large: "too_large";
            unreadable: "unreadable";
            set_up: "set_up";
            not_set_up: "not_set_up";
            address_changed: "address_changed";
        }>>;
        words: z.ZodOptional<z.ZodString>;
        current: z.ZodOptional<z.ZodObject<{
            repo: z.ZodString;
            revision: z.ZodNumber;
            parent: z.ZodNumber;
            repoUrl: z.ZodString;
            githubRepositoryId: z.ZodOptional<z.ZodNumber>;
            install: z.ZodArray<z.ZodObject<{
                text: z.ZodString;
                source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"scan">;
                    detector: z.ZodOptional<z.ZodString>;
                    file: z.ZodOptional<z.ZodString>;
                    quote: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"ci">;
                    file: z.ZodOptional<z.ZodString>;
                    quote: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"agent">;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"person">;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"learned">;
                    taskId: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                }, z.core.$loose>]>>;
                secrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
            }, z.core.$loose>>;
            checks: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                text: z.ZodString;
                kind: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                    other: "other";
                    build: "build";
                    security: "security";
                    test: "test";
                    lint: "lint";
                    typecheck: "typecheck";
                    migration: "migration";
                    smoke: "smoke";
                }>>>;
                reportPath: z.ZodOptional<z.ZodString>;
                coveragePath: z.ZodOptional<z.ZodString>;
                sarifPath: z.ZodOptional<z.ZodString>;
                selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                timeoutSeconds: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
                baseline: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                    status: z.ZodEnum<{
                        passing: "passing";
                        failing: "failing";
                    }>;
                    at: z.ZodString;
                }, z.core.$loose>>>;
                source: z.ZodCatch<z.ZodUnion<readonly [z.ZodObject<{
                    kind: z.ZodLiteral<"scan">;
                    detector: z.ZodOptional<z.ZodString>;
                    file: z.ZodOptional<z.ZodString>;
                    quote: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"ci">;
                    file: z.ZodOptional<z.ZodString>;
                    quote: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"agent">;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"person">;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"learned">;
                    taskId: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>, z.ZodObject<{
                    kind: z.ZodLiteral<"unknown">;
                }, z.core.$loose>]>>;
            }, z.core.$loose>>;
            noAutomatedTests: z.ZodOptional<z.ZodObject<{
                at: z.ZodString;
                looked: z.ZodArray<z.ZodString>;
            }, z.core.$loose>>;
            digest: z.ZodString;
            savedAt: z.ZodString;
            savedBy: z.ZodObject<{
                kind: z.ZodCatch<z.ZodEnum<{
                    system: "system";
                    agent: "agent";
                    person: "person";
                }>>;
                id: z.ZodString;
            }, z.core.$loose>;
            via: z.ZodCatch<z.ZodEnum<{
                person: "person";
                session: "session";
                cli: "cli";
                auto_save: "auto_save";
            }>>;
            restoredFrom: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            proved: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            pending: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                kind: z.ZodCatch<z.ZodEnum<{
                    token: "token";
                    secret: "secret";
                }>>;
                name: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>>>;
        }, z.core.$loose>>;
        revision: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        readiness: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            key: z.ZodCatch<z.ZodEnum<{
                not_ready: "not_ready";
                ready: "ready";
                works_with_limits: "works_with_limits";
                needs_you: "needs_you";
            }>>;
            words: z.ZodString;
            detail: z.ZodString;
        }, z.core.$loose>>>;
        review: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                kind: z.ZodCatch<z.ZodEnum<{
                    changed: "changed";
                    added: "added";
                    removed: "removed";
                }>>;
                area: z.ZodCatch<z.ZodEnum<{
                    check: "check";
                    install: "install";
                    claim: "claim";
                }>>;
                text: z.ZodString;
                before: z.ZodOptional<z.ZodString>;
                from: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    file: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>;
                why: z.ZodOptional<z.ZodString>;
                words: z.ZodString;
            }, z.core.$loose>>;
            more: z.ZodCatch<z.ZodNumber>;
        }, z.core.$loose>>>;
        pending: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                package_token: "package_token";
            }>>;
            host: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            scopes: z.ZodCatch<z.ZodDefault<z.ZodArray<z.ZodString>>>;
            detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                refused: "refused";
                missing: "missing";
                unused: "unused";
            }>>>;
            skipped: z.ZodCatch<z.ZodDefault<z.ZodBoolean>>;
            words: z.ZodString;
        }, z.core.$loose>>>>;
    }, z.core.$loose>>;
    summary: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        ready: z.ZodNumber;
        total: z.ZodNumber;
        headline: z.ZodString;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type EnvironmentView = z.infer<typeof EnvironmentViewSchema>;
/** What the save answers. */
export declare const EnvironmentSavedSchema: z.ZodObject<{
    repo: z.ZodString;
    revision: z.ZodNumber;
    digest: z.ZodString;
}, z.core.$loose>;
export type EnvironmentSaved = z.infer<typeof EnvironmentSavedSchema>;
/**
 * The Environment a person saves for one repository. `expectedRevision` is the revision they opened (0 when none is saved yet); a different current revision refuses the save. Required, except with `draft`: Code then takes
 * it from the draft's own row (the revision the run was made against) and a different one sent is refused as stale. `checks` and `noAutomatedTests` left out mean "unchanged" (SAVE, G13): an edit of the install lines
 * does not have to send back every check field. A `draft` is the Get ready run whose row for this repository the lines were started from: lines equal to the row's keep the row's source, so a Save of Rovara's own
 * work still reads "added by Rovara".
 */
export declare const EnvironmentSaveRequestSchema: z.ZodObject<{
    expectedRevision: z.ZodOptional<z.ZodNumber>;
    install: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        secrets: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>;
    checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        text: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<{
            other: "other";
            build: "build";
            security: "security";
            test: "test";
            lint: "lint";
            typecheck: "typecheck";
            migration: "migration";
            smoke: "smoke";
        }>>;
        timeoutSeconds: z.ZodOptional<z.ZodNumber>;
        reportPath: z.ZodOptional<z.ZodString>;
        coveragePath: z.ZodOptional<z.ZodString>;
        sarifPath: z.ZodOptional<z.ZodString>;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>>>;
    noAutomatedTests: z.ZodOptional<z.ZodObject<{
        looked: z.ZodArray<z.ZodEnum<{
            readme: "readme";
            pytest_config: "pytest_config";
            tests_folder: "tests_folder";
            test_py_files: "test_py_files";
            conftest: "conftest";
            package_scripts: "package_scripts";
            js_test_files: "js_test_files";
            go_test_files: "go_test_files";
            java_src_test: "java_src_test";
            makefile: "makefile";
            ci_workflows: "ci_workflows";
        }>>;
    }, z.core.$strip>>;
    draft: z.ZodOptional<z.ZodObject<{
        taskId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strip>;
export type EnvironmentSaveRequest = z.infer<typeof EnvironmentSaveRequestSchema>;
/** One saved revision in a repository's history (no lines: a client opens a revision to read them). */
export declare const EnvironmentRevisionRowSchema: z.ZodObject<{
    revision: z.ZodNumber;
    parent: z.ZodNumber;
    digest: z.ZodString;
    savedAt: z.ZodString;
    savedBy: z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            system: "system";
            agent: "agent";
            person: "person";
        }>>;
        id: z.ZodString;
    }, z.core.$loose>;
    via: z.ZodCatch<z.ZodEnum<{
        person: "person";
        session: "session";
        cli: "cli";
        auto_save: "auto_save";
    }>>;
    restoredFrom: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    installLines: z.ZodNumber;
    checks: z.ZodNumber;
}, z.core.$loose>;
/** `GET .../environment/{repo}/revisions`: newest first, at most `ENVIRONMENT_REVISIONS_PAGE`; `current` is the revision the next task uses. */
export declare const ENVIRONMENT_REVISIONS_PAGE = 50;
export declare const EnvironmentRevisionsSchema: z.ZodObject<{
    repo: z.ZodString;
    current: z.ZodNumber;
    revisions: z.ZodArray<z.ZodObject<{
        revision: z.ZodNumber;
        parent: z.ZodNumber;
        digest: z.ZodString;
        savedAt: z.ZodString;
        savedBy: z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                system: "system";
                agent: "agent";
                person: "person";
            }>>;
            id: z.ZodString;
        }, z.core.$loose>;
        via: z.ZodCatch<z.ZodEnum<{
            person: "person";
            session: "session";
            cli: "cli";
            auto_save: "auto_save";
        }>>;
        restoredFrom: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        installLines: z.ZodNumber;
        checks: z.ZodNumber;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type EnvironmentRevisions = z.infer<typeof EnvironmentRevisionsSchema>;
/** Put an earlier revision back as a NEW revision (history only goes forward). `expectedRevision` is the revision the person is looking at, as for a save. */
export declare const EnvironmentRestoreRequestSchema: z.ZodObject<{
    revision: z.ZodNumber;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type EnvironmentRestoreRequest = z.infer<typeof EnvironmentRestoreRequestSchema>;
/** Why a build exists, in fixed words (the saved-image registry's own reasons). */
export declare const ENVIRONMENT_BUILD_REASONS: readonly ["no_image", "key_changed", "max_age", "stale", "reset"];
/** `ready` is a usable saved machine, `stale` one a task fell back from, `building` and `queued` a rebuild now, `failed` the last build that did not work (the good one, when there is one, stays in use). */
export declare const ENVIRONMENT_BUILD_RESULTS: readonly ["ready", "stale", "queued", "building", "failed"];
export declare const EnvironmentBuildSchema: z.ZodObject<{
    id: z.ZodString;
    reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        reset: "reset";
        stale: "stale";
        no_image: "no_image";
        key_changed: "key_changed";
        max_age: "max_age";
    }>>>;
    result: z.ZodCatch<z.ZodEnum<{
        failed: "failed";
        stale: "stale";
        queued: "queued";
        ready: "ready";
        building: "building";
    }>>;
    at: z.ZodOptional<z.ZodString>;
    inUse: z.ZodBoolean;
    failure: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type EnvironmentBuild = z.infer<typeof EnvironmentBuildSchema>;
export declare const EnvironmentBuildsSchema: z.ZodObject<{
    builds: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            reset: "reset";
            stale: "stale";
            no_image: "no_image";
            key_changed: "key_changed";
            max_age: "max_age";
        }>>>;
        result: z.ZodCatch<z.ZodEnum<{
            failed: "failed";
            stale: "stale";
            queued: "queued";
            ready: "ready";
            building: "building";
        }>>;
        at: z.ZodOptional<z.ZodString>;
        inUse: z.ZodBoolean;
        failure: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    canRebuild: z.ZodBoolean;
    enabled: z.ZodOptional<z.ZodBoolean>;
}, z.core.$loose>;
export type EnvironmentBuilds = z.infer<typeof EnvironmentBuildsSchema>;
export declare const EnvironmentBuildStartRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
/** `queued`: a rebuild now waits (also the answer to the same press sent again); `in_flight`: one already waits or runs; `cooldown`: pressed less than 15 minutes ago; `nothing_to_do`: nothing to build from yet. */
export declare const EnvironmentBuildStartedSchema: z.ZodObject<{
    status: z.ZodCatch<z.ZodEnum<{
        queued: "queued";
        in_flight: "in_flight";
        cooldown: "cooldown";
        nothing_to_do: "nothing_to_do";
    }>>;
    builds: z.ZodObject<{
        builds: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                reset: "reset";
                stale: "stale";
                no_image: "no_image";
                key_changed: "key_changed";
                max_age: "max_age";
            }>>>;
            result: z.ZodCatch<z.ZodEnum<{
                failed: "failed";
                stale: "stale";
                queued: "queued";
                ready: "ready";
                building: "building";
            }>>;
            at: z.ZodOptional<z.ZodString>;
            inUse: z.ZodBoolean;
            failure: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
        canRebuild: z.ZodBoolean;
        enabled: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$loose>;
}, z.core.$loose>;
export type EnvironmentBuildStarted = z.infer<typeof EnvironmentBuildStartedSchema>;
/** The sentence for each answer of Rebuild now. */
export declare const ENVIRONMENT_BUILD_WORDS: {
    readonly off: "Saved machines are off for this install.";
    readonly queued: "A rebuild is queued.";
    readonly in_flight: "A rebuild is already waiting or running.";
    readonly cooldown: "Rebuild now was pressed a few minutes ago. Try again later.";
    readonly nothing_to_do: "There is nothing to build from yet. Get ready first.";
};
export declare const ENVIRONMENT_EXAMPLE: EnvironmentView;
