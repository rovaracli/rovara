import { z } from "zod";
/** How a repository's part of the run ended. */
export declare const SESSION_OUTCOMES: readonly ["ok", "limits", "needs_you", "failed"];
/** Why, in a closed list (never a message): what a client words from. */
export declare const SESSION_REASONS: readonly ["install_failed", "needs_code_change", "needs_token", "needs_secret", "needs_address", "needs_version", "needs_choice", "line_refused", "run_budget_used", "slow", "not_checked", "ai_not_set_up", "unreadable"];
/** How the run itself stands. */
export declare const SESSION_STATUSES: readonly ["none", "running", "done", "stopped", "failed"];
export declare const SESSION_TODO_STATES: readonly ["todo", "doing", "done", "skipped"];
export declare const SESSION_ASK_KINDS: readonly ["token", "secret", "address", "version", "choice"];
/** The asks a person answers on the Environment tab: every kind but an address, which the website card carries until NETWORK-B (ASK slice 1). */
export declare const SESSION_ASK_NEEDS: readonly ["token", "secret", "version", "choice"];
export type SessionAskNeed = (typeof SESSION_ASK_NEEDS)[number];
/** Where a repository's first lines came from: the saved record, an earlier run's draft that is newer than the record, the free scan, or nothing readable. */
export declare const SESSION_STARTED_FROM: readonly ["record", "draft", "scan", "none"];
/** How a repository's lines compare with what is saved: nothing saved yet, the same, or different. */
export declare const SESSION_CHANGES: readonly ["new", "same_as_saved", "differs_from_saved"];
export declare const SESSION_READINESS_KEYS: readonly ["ready", "works_with_limits", "needs_you", "failed", "getting_ready", "not_started"];
export type SessionReadinessKey = (typeof SESSION_READINESS_KEYS)[number];
/** The most the AI may spend: the whole run, and each repository (a cap, not a floor). Fixed numbers, not a setting. */
export declare const SESSION_BUDGET_CENTS: {
    readonly run: 300;
    readonly repo: 100;
};
/** Fixed words. "Checked on a clean copy" is what the run proves; it never says "fresh machine" (a task starting from a saved build is START's proof). */
export declare const SESSION_WORDS: {
    readonly ready: {
        readonly words: "Ready";
        readonly detail: "Every install line ran and passed on a clean copy of the code.";
    };
    readonly works_with_limits: {
        readonly words: "Works with limits";
        readonly detail: "The setup is a draft; it was not fully proved on a clean copy. Read the notes before you save.";
    };
    readonly needs_you: {
        readonly words: "Needs you";
        readonly detail: "Rovara needs something only a person can give before this repository is ready.";
    };
    readonly failed: {
        readonly words: "Could not get ready";
        readonly detail: "Rovara could not make the install lines work. Nothing was saved.";
    };
    readonly getting_ready: {
        readonly words: "Getting ready";
        readonly detail: "Rovara is working on this repository now.";
    };
    readonly not_started: {
        readonly words: "Not started";
        readonly detail: "Rovara has not looked at this repository in this run.";
    };
    readonly busy: "Rovara is already getting this project ready.";
    readonly none: "No run yet. Press Get ready to start one.";
};
/** The reason each ask kind needs, in plain words (names only; a value is never asked for here). */
export declare const SESSION_ASK_WORDS: Record<(typeof SESSION_ASK_KINDS)[number], string>;
/** How a repository's lines were found, in fixed words, for the sentence that says where a repository's setup came from. */
export declare const SESSION_SOURCE_WORDS: {
    readonly scan: "found in the repository's files";
    readonly ci: "from CI";
    readonly agent: "added by Rovara";
    readonly person: "saved earlier";
    readonly learned: "learned from a task";
    readonly unknown: "of unknown origin";
};
/** What a person can do about a repository that is not finished, in fixed words (Cloud draws them; it never words them). */
export declare const SESSION_FIX_KINDS: readonly ["ask", "update", "save", "code_change", "continue"];
export declare const SESSION_FIX_WORDS: {
    readonly update: "Press Update with Rovara to try again. You can add a note about what to try.";
    readonly save: "Review the setup Rovara found and save it.";
    readonly code_change: "The setup needs a change in the repository's own code, which Rovara does not make. Change it, then run Get ready again.";
    readonly continue: "Press Continue to run the repositories that are not finished.";
    readonly ai: "Rovara needs its AI for this repository and the AI is not available to this company yet. Set it up, then press Continue.";
};
/** The words of the headline, from counts only. */
export declare const SESSION_HEADLINES: {
    readonly none: "There are no repositories to get ready.";
    readonly all: (total: number) => string;
    readonly some: (ready: number, total: number) => string;
    /** Appended when repositories wait only for a package token: the run is finished for the rest, and tasks may start (those repositories are read and edited, never tested). */
    readonly needsToken: (count: number) => string;
};
declare const Ask: z.ZodObject<{
    kind: z.ZodCatch<z.ZodEnum<{
        version: "version";
        token: "token";
        secret: "secret";
        choice: "choice";
        address: "address";
    }>>;
    name: z.ZodOptional<z.ZodString>;
    host: z.ZodOptional<z.ZodString>;
    why: z.ZodOptional<z.ZodString>;
    scopes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        refused: "refused";
        missing: "missing";
        unused: "unused";
    }>>>;
}, z.core.$loose>;
export type SessionAsk = z.infer<typeof Ask>;
export declare const SessionReadinessSchema: z.ZodObject<{
    key: z.ZodCatch<z.ZodEnum<{
        failed: "failed";
        ready: "ready";
        not_started: "not_started";
        needs_you: "needs_you";
        works_with_limits: "works_with_limits";
        getting_ready: "getting_ready";
    }>>;
    words: z.ZodString;
    detail: z.ZodString;
}, z.core.$loose>;
export type SessionReadiness = z.infer<typeof SessionReadinessSchema>;
/** One repository's part of the run: what Rovara proposes (`draft`, the same shape as a saved revision's lines), whether it was proved, and what is open. */
export declare const SessionRepoSchema: z.ZodObject<{
    repo: z.ZodString;
    commit: z.ZodOptional<z.ZodString>;
    startedFrom: z.ZodCatch<z.ZodEnum<{
        record: "record";
        none: "none";
        draft: "draft";
        scan: "scan";
    }>>;
    readiness: z.ZodObject<{
        key: z.ZodCatch<z.ZodEnum<{
            failed: "failed";
            ready: "ready";
            not_started: "not_started";
            needs_you: "needs_you";
            works_with_limits: "works_with_limits";
            getting_ready: "getting_ready";
        }>>;
        words: z.ZodString;
        detail: z.ZodString;
    }, z.core.$loose>;
    outcome: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        ok: "ok";
        failed: "failed";
        limits: "limits";
        needs_you: "needs_you";
    }>>>;
    reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        unreadable: "unreadable";
        not_checked: "not_checked";
        install_failed: "install_failed";
        needs_code_change: "needs_code_change";
        needs_token: "needs_token";
        needs_secret: "needs_secret";
        needs_address: "needs_address";
        needs_version: "needs_version";
        needs_choice: "needs_choice";
        line_refused: "line_refused";
        run_budget_used: "run_budget_used";
        slow: "slow";
        ai_not_set_up: "ai_not_set_up";
    }>>>;
    draft: z.ZodOptional<z.ZodObject<{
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
    }, z.core.$loose>>;
    verified: z.ZodOptional<z.ZodBoolean>;
    baseRevision: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    change: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        new: "new";
        same_as_saved: "same_as_saved";
        differs_from_saved: "differs_from_saved";
    }>>>;
    carriedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    saved: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        revision: z.ZodNumber;
        via: z.ZodCatch<z.ZodEnum<{
            session: "session";
            auto_save: "auto_save";
        }>>;
        at: z.ZodString;
    }, z.core.$loose>>>;
    review: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        items: z.ZodArray<z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                changed: "changed";
                removed: "removed";
                added: "added";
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
    asks: z.ZodDefault<z.ZodArray<z.ZodObject<{
        kind: z.ZodCatch<z.ZodEnum<{
            version: "version";
            token: "token";
            secret: "secret";
            choice: "choice";
            address: "address";
        }>>;
        name: z.ZodOptional<z.ZodString>;
        host: z.ZodOptional<z.ZodString>;
        why: z.ZodOptional<z.ZodString>;
        scopes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            refused: "refused";
            missing: "missing";
            unused: "unused";
        }>>>;
    }, z.core.$loose>>>;
    pending: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
    }, z.core.$loose>>>;
    notes: z.ZodDefault<z.ZodArray<z.ZodString>>;
    aiCents: z.ZodDefault<z.ZodNumber>;
}, z.core.$loose>;
export type SessionRepo = z.infer<typeof SessionRepoSchema>;
export declare const SessionSummarySchema: z.ZodObject<{
    ready: z.ZodNumber;
    worksWithLimits: z.ZodNumber;
    needsYou: z.ZodNumber;
    failed: z.ZodNumber;
    notStarted: z.ZodNumber;
    gettingReady: z.ZodNumber;
    total: z.ZodNumber;
    headline: z.ZodString;
    needsToken: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
}, z.core.$loose>;
export type SessionSummary = z.infer<typeof SessionSummarySchema>;
/** One repository's proof, in numbers and fixed words: what ran, what passed, and whether it was checked on a clean copy ("checked on a clean copy", never "fresh machine"). */
export declare const SessionValidationSchema: z.ZodObject<{
    repo: z.ZodString;
    install: z.ZodCatch<z.ZodEnum<{
        failed: "failed";
        passed: "passed";
        not_run: "not_run";
        not_checked: "not_checked";
    }>>;
    checks: z.ZodObject<{
        passed: z.ZodNumber;
        failed: z.ZodNumber;
        slow: z.ZodNumber;
        notRun: z.ZodNumber;
        total: z.ZodNumber;
    }, z.core.$loose>;
    cleanCopy: z.ZodCatch<z.ZodEnum<{
        not_checked: "not_checked";
        checked: "checked";
    }>>;
    sources: z.ZodString;
}, z.core.$loose>;
export declare const SessionActionSchema: z.ZodObject<{
    repo: z.ZodString;
    fix: z.ZodCatch<z.ZodEnum<{
        continue: "continue";
        update: "update";
        ask: "ask";
        save: "save";
        code_change: "code_change";
    }>>;
    words: z.ZodString;
}, z.core.$loose>;
export declare const SessionReportSchema: z.ZodObject<{
    headline: z.ZodString;
    validation: z.ZodDefault<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        install: z.ZodCatch<z.ZodEnum<{
            failed: "failed";
            passed: "passed";
            not_run: "not_run";
            not_checked: "not_checked";
        }>>;
        checks: z.ZodObject<{
            passed: z.ZodNumber;
            failed: z.ZodNumber;
            slow: z.ZodNumber;
            notRun: z.ZodNumber;
            total: z.ZodNumber;
        }, z.core.$loose>;
        cleanCopy: z.ZodCatch<z.ZodEnum<{
            not_checked: "not_checked";
            checked: "checked";
        }>>;
        sources: z.ZodString;
    }, z.core.$loose>>>;
    actionRequired: z.ZodDefault<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        fix: z.ZodCatch<z.ZodEnum<{
            continue: "continue";
            update: "update";
            ask: "ask";
            save: "save";
            code_change: "code_change";
        }>>;
        words: z.ZodString;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type SessionReport = z.infer<typeof SessionReportSchema>;
/** A place the run found that decides what goes into every later task's prompt (a rules or knowledge folder) or a tool a repository names (an MCP server). Found, NOT saved: nothing here is ever written by the run. */
export declare const SESSION_LOCATION_KINDS: readonly ["rule", "skill", "spec", "runbook", "keyDoc", "mcp_server"];
export declare const PromptLocationSchema: z.ZodObject<{
    repo: z.ZodString;
    kind: z.ZodCatch<z.ZodEnum<{
        rule: "rule";
        spec: "spec";
        skill: "skill";
        runbook: "runbook";
        keyDoc: "keyDoc";
        mcp_server: "mcp_server";
    }>>;
    path: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export type PromptLocation = z.infer<typeof PromptLocationSchema>;
export declare const SessionTodoSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    state: z.ZodCatch<z.ZodEnum<{
        skipped: "skipped";
        done: "done";
        todo: "todo";
        doing: "doing";
    }>>;
}, z.core.$loose>;
export type SessionTodo = z.infer<typeof SessionTodoSchema>;
/**
 * A Get ready run that waits in line for an open-workspace place (owner decision 8, 2026-12-15): the same line and words as a queued task ("Queued (2nd in line). ..."). `position` 1 is next. `reason` says why it waits (`waiting`, `all_need_you`,
 * `some_running`, `company_full`); `holders` are the tasks that hold the person's places now (so a page can offer to open or close one). Absent on a run that is not waiting.
 */
export declare const SessionQueuedSchema: z.ZodObject<{
    position: z.ZodNumber;
    words: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
    holders: z.ZodDefault<z.ZodArray<z.ZodObject<{
        taskId: z.ZodString;
        sessionId: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        needsPerson: z.ZodBoolean;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type SessionQueued = z.infer<typeof SessionQueuedSchema>;
/** The ONE read of a run (`GET .../environment/session`). `status: "none"` when the project has never had one. A run that waits in line reads `running` with `queued` set: the page says where it stands instead of its progress. */
export declare const EnvironmentRunViewSchema: z.ZodObject<{
    status: z.ZodCatch<z.ZodEnum<{
        none: "none";
        failed: "failed";
        done: "done";
        stopped: "stopped";
        running: "running";
    }>>;
    sessionId: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
    startedAt: z.ZodOptional<z.ZodString>;
    queued: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        position: z.ZodNumber;
        words: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
        holders: z.ZodDefault<z.ZodArray<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            needsPerson: z.ZodBoolean;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        first: "first";
        again: "again";
    }>>>;
    stop: z.ZodOptional<z.ZodString>;
    failure: z.ZodOptional<z.ZodString>;
    todos: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        state: z.ZodCatch<z.ZodEnum<{
            skipped: "skipped";
            done: "done";
            todo: "todo";
            doing: "doing";
        }>>;
    }, z.core.$loose>>>;
    repos: z.ZodDefault<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        commit: z.ZodOptional<z.ZodString>;
        startedFrom: z.ZodCatch<z.ZodEnum<{
            record: "record";
            none: "none";
            draft: "draft";
            scan: "scan";
        }>>;
        readiness: z.ZodObject<{
            key: z.ZodCatch<z.ZodEnum<{
                failed: "failed";
                ready: "ready";
                not_started: "not_started";
                needs_you: "needs_you";
                works_with_limits: "works_with_limits";
                getting_ready: "getting_ready";
            }>>;
            words: z.ZodString;
            detail: z.ZodString;
        }, z.core.$loose>;
        outcome: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            ok: "ok";
            failed: "failed";
            limits: "limits";
            needs_you: "needs_you";
        }>>>;
        reason: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            unreadable: "unreadable";
            not_checked: "not_checked";
            install_failed: "install_failed";
            needs_code_change: "needs_code_change";
            needs_token: "needs_token";
            needs_secret: "needs_secret";
            needs_address: "needs_address";
            needs_version: "needs_version";
            needs_choice: "needs_choice";
            line_refused: "line_refused";
            run_budget_used: "run_budget_used";
            slow: "slow";
            ai_not_set_up: "ai_not_set_up";
        }>>>;
        draft: z.ZodOptional<z.ZodObject<{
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
        }, z.core.$loose>>;
        verified: z.ZodOptional<z.ZodBoolean>;
        baseRevision: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        change: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            new: "new";
            same_as_saved: "same_as_saved";
            differs_from_saved: "differs_from_saved";
        }>>>;
        carriedFrom: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        saved: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            revision: z.ZodNumber;
            via: z.ZodCatch<z.ZodEnum<{
                session: "session";
                auto_save: "auto_save";
            }>>;
            at: z.ZodString;
        }, z.core.$loose>>>;
        review: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            items: z.ZodArray<z.ZodObject<{
                kind: z.ZodCatch<z.ZodEnum<{
                    changed: "changed";
                    removed: "removed";
                    added: "added";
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
        asks: z.ZodDefault<z.ZodArray<z.ZodObject<{
            kind: z.ZodCatch<z.ZodEnum<{
                version: "version";
                token: "token";
                secret: "secret";
                choice: "choice";
                address: "address";
            }>>;
            name: z.ZodOptional<z.ZodString>;
            host: z.ZodOptional<z.ZodString>;
            why: z.ZodOptional<z.ZodString>;
            scopes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
            detail: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
                refused: "refused";
                missing: "missing";
                unused: "unused";
            }>>>;
        }, z.core.$loose>>>;
        pending: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
        }, z.core.$loose>>>;
        notes: z.ZodDefault<z.ZodArray<z.ZodString>>;
        aiCents: z.ZodDefault<z.ZodNumber>;
    }, z.core.$loose>>>;
    promptLocations: z.ZodDefault<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        kind: z.ZodCatch<z.ZodEnum<{
            rule: "rule";
            spec: "spec";
            skill: "skill";
            runbook: "runbook";
            keyDoc: "keyDoc";
            mcp_server: "mcp_server";
        }>>;
        path: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    summary: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        ready: z.ZodNumber;
        worksWithLimits: z.ZodNumber;
        needsYou: z.ZodNumber;
        failed: z.ZodNumber;
        notStarted: z.ZodNumber;
        gettingReady: z.ZodNumber;
        total: z.ZodNumber;
        headline: z.ZodString;
        needsToken: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    }, z.core.$loose>>>;
    report: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        headline: z.ZodString;
        validation: z.ZodDefault<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            install: z.ZodCatch<z.ZodEnum<{
                failed: "failed";
                passed: "passed";
                not_run: "not_run";
                not_checked: "not_checked";
            }>>;
            checks: z.ZodObject<{
                passed: z.ZodNumber;
                failed: z.ZodNumber;
                slow: z.ZodNumber;
                notRun: z.ZodNumber;
                total: z.ZodNumber;
            }, z.core.$loose>;
            cleanCopy: z.ZodCatch<z.ZodEnum<{
                not_checked: "not_checked";
                checked: "checked";
            }>>;
            sources: z.ZodString;
        }, z.core.$loose>>>;
        actionRequired: z.ZodDefault<z.ZodArray<z.ZodObject<{
            repo: z.ZodString;
            fix: z.ZodCatch<z.ZodEnum<{
                continue: "continue";
                update: "update";
                ask: "ask";
                save: "save";
                code_change: "code_change";
            }>>;
            words: z.ZodString;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
    continue: z.ZodDefault<z.ZodObject<{
        available: z.ZodBoolean;
        repos: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$loose>>;
    cost: z.ZodDefault<z.ZodObject<{
        aiCents: z.ZodNumber;
        earlierAiCents: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type EnvironmentRunView = z.infer<typeof EnvironmentRunViewSchema>;
/**
 * `continueOf`: the project's last run (ended): repositories that were proved there are kept, the others run (with `repos`: the named ones always run). `note`: what the person typed with the press (1 to 500 characters,
 * never text a program made); it reaches the AI as a framed message from the person. An older Code refuses both (the request is strict), so a client never starts a full run that it labels Continue.
 */
export declare const EnvironmentSessionStartRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    repos: z.ZodOptional<z.ZodArray<z.ZodString>>;
    continueOf: z.ZodOptional<z.ZodString>;
    note: z.ZodOptional<z.ZodString>;
    only: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type EnvironmentSessionStartRequest = z.infer<typeof EnvironmentSessionStartRequestSchema>;
export declare const EnvironmentSessionStartedSchema: z.ZodObject<{
    sessionId: z.ZodString;
    taskId: z.ZodString;
    repos: z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
        startedFrom: z.ZodCatch<z.ZodEnum<{
            record: "record";
            none: "none";
            draft: "draft";
            scan: "scan";
        }>>;
    }, z.core.$loose>>;
    carried: z.ZodOptional<z.ZodArray<z.ZodObject<{
        repo: z.ZodString;
    }, z.core.$loose>>>;
    queued: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        position: z.ZodNumber;
        words: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
        holders: z.ZodDefault<z.ZodArray<z.ZodObject<{
            taskId: z.ZodString;
            sessionId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            needsPerson: z.ZodBoolean;
        }, z.core.$loose>>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type EnvironmentSessionStarted = z.infer<typeof EnvironmentSessionStartedSchema>;
export declare const EnvironmentSessionStopRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
}, z.core.$strict>;
/** `POST .../environment/session/skip`: the person chose to go on without a package token for one repository (`skipped: true`) or took that back (`false`). Kept per project and repository, for the run whose row says the repository waits for a token: a later run's row replaces it. */
export declare const EnvironmentSessionSkipRequestSchema: z.ZodObject<{
    repo: z.ZodString;
    skipped: z.ZodBoolean;
}, z.core.$strict>;
export type EnvironmentSessionSkipRequest = z.infer<typeof EnvironmentSessionSkipRequestSchema>;
export declare const EnvironmentSessionSkippedSchema: z.ZodObject<{
    repo: z.ZodString;
    skipped: z.ZodBoolean;
}, z.core.$loose>;
/** The commands the run ran, in order (the read-only Terminal): redacted, each with the last 4 KiB of its output. */
export declare const EnvironmentSessionJournalSchema: z.ZodObject<{
    entries: z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        command: z.ZodString;
        exitCode: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tail: z.ZodOptional<z.ZodString>;
        repo: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
    hosts: z.ZodDefault<z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        state: z.ZodString;
    }, z.core.$loose>>>;
}, z.core.$loose>;
/** The detail of a repository whose install lines passed on a clean copy but whose check did not. */
export declare const SESSION_CHECK_FAILED_DETAIL = "The install lines passed on a clean copy of the code, but a check failed. Read the check before you save.";
/**
 * How a repository stands, from its row and the run. ONE function: the session read and (later) the Environment read use it. A row with `ok` that was proved on a clean copy is `ready`; an `ok` that was not,
 * or `limits`, is `works_with_limits`; open asks or `needs_you` is `needs_you`; no row is `getting_ready` while the run goes and `not_started` otherwise.
 */
export declare function repoReadiness(input: {
    row?: {
        outcome?: string | undefined;
        verified?: boolean | undefined;
        asks?: readonly unknown[] | undefined;
        checks?: readonly unknown[] | undefined;
    } | undefined;
    running: boolean;
}): SessionReadiness;
/** How many repositories stand how, and the headline, from the same readiness every repository's own words come from. ONE function: the run's read and the Environment's read both use it. */
export declare function summaryOf(repos: ReadonlyArray<{
    readiness: {
        key: string;
    };
    reason?: string | undefined;
}>): SessionSummary;
type ReportRepo = Pick<SessionRepo, "repo" | "readiness" | "outcome" | "reason" | "verified" | "asks" | "change"> & {
    draft?: {
        install?: ReadonlyArray<{
            source?: unknown;
        }>;
        checks?: ReadonlyArray<{
            source?: unknown;
            result?: {
                status?: string;
            } | undefined;
        }>;
    } | undefined;
};
/**
 * The end of a run, in fixed words only (no model-written prose): the headline, what each repository proved, and what a person does next. Undefined while the run is going or when there never was one. Cloud draws it; it
 * never words it.
 */
export declare function reportOf(input: {
    status: (typeof SESSION_STATUSES)[number];
    repos: readonly ReportRepo[];
}): SessionReport | undefined;
/**
 * The run's to-do list, derived from its state and rows (never stored, so a reload shows it). `repos` is in run order; `fixed` is true for a repository whose row spent the AI on a fix.
 * Ids: `scan`, then `install:<repo>`, `fix:<repo>` (only once a fix happened) and `verify:<repo>` per repository, then `report`.
 */
export declare function todosOf(input: {
    status: (typeof SESSION_STATUSES)[number];
    repos: ReadonlyArray<{
        repo: string;
        hasRow: boolean;
        fixed?: boolean;
        carried?: boolean;
    }>;
}): SessionTodo[];
/**
 * Whether pressing Continue would do anything, and for which repositories: a run that has ended (done, stopped or failed) and has a repository that is not `ready` (no row, or a row that was not proved). A run with
 * every repository ready shows no Continue; a run that is going shows none.
 */
export declare function continueFor(input: {
    status: (typeof SESSION_STATUSES)[number];
    repos: ReadonlyArray<{
        repo: string;
        row?: {
            outcome?: string | undefined;
            verified?: boolean | undefined;
            asks?: readonly unknown[] | undefined;
        } | undefined;
    }>;
}): {
    available: boolean;
    repos: string[];
};
export declare const ENVIRONMENT_SESSION_EXAMPLE: EnvironmentRunView;
export {};
