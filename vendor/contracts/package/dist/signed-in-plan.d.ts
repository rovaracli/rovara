import { z } from "zod";
import { type LedgerVerdictReason } from "./proof-ledger.js";
import { type PageAssertion } from "./page-checks.js";
import type { ScenarioProofResult } from "./scenario-proof.js";
import { type SignInMark } from "./sign-in-mark.js";
import { type SignedInReason, type SignedInRole, type SignedInRoleCheck } from "./signed-in-check.js";
/** Most signed-in checks a plan holds, and most units (requirements) a task runs: each unit starts the app on both sides. */
export declare const SIGNED_IN_CHECKS_MAX = 6;
export declare const SIGNED_IN_UNITS_MAX = 3;
export declare const SIGNED_IN_CHECK_ID: RegExp;
export declare const SIGNED_IN_ROLE_NAMES: readonly ["admin", "member"];
/** The plan's member: one page as one role, what that role must see (a positive) or must not (a negative), and the requirements it proves. */
export declare const SignedInCheckSchema: z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    role: z.ZodEnum<{
        member: "member";
        admin: "admin";
    }>;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    expect: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            text: "text";
            visible: "visible";
            hidden: "hidden";
        }>;
        by: z.ZodUnion<readonly [z.ZodObject<{
            role: z.ZodEnum<{
                code: "code";
                region: "region";
                time: "time";
                search: "search";
                link: "link";
                none: "none";
                status: "status";
                note: "note";
                table: "table";
                row: "row";
                list: "list";
                option: "option";
                form: "form";
                group: "group";
                heading: "heading";
                checkbox: "checkbox";
                button: "button";
                strong: "strong";
                banner: "banner";
                alert: "alert";
                document: "document";
                definition: "definition";
                application: "application";
                log: "log";
                directory: "directory";
                alertdialog: "alertdialog";
                article: "article";
                blockquote: "blockquote";
                caption: "caption";
                cell: "cell";
                columnheader: "columnheader";
                combobox: "combobox";
                complementary: "complementary";
                contentinfo: "contentinfo";
                deletion: "deletion";
                dialog: "dialog";
                emphasis: "emphasis";
                feed: "feed";
                figure: "figure";
                generic: "generic";
                grid: "grid";
                gridcell: "gridcell";
                img: "img";
                insertion: "insertion";
                listbox: "listbox";
                listitem: "listitem";
                main: "main";
                marquee: "marquee";
                math: "math";
                meter: "meter";
                menu: "menu";
                menubar: "menubar";
                menuitem: "menuitem";
                menuitemcheckbox: "menuitemcheckbox";
                menuitemradio: "menuitemradio";
                navigation: "navigation";
                paragraph: "paragraph";
                presentation: "presentation";
                progressbar: "progressbar";
                radio: "radio";
                radiogroup: "radiogroup";
                rowgroup: "rowgroup";
                rowheader: "rowheader";
                scrollbar: "scrollbar";
                searchbox: "searchbox";
                separator: "separator";
                slider: "slider";
                spinbutton: "spinbutton";
                subscript: "subscript";
                superscript: "superscript";
                switch: "switch";
                tab: "tab";
                tablist: "tablist";
                tabpanel: "tabpanel";
                term: "term";
                textbox: "textbox";
                timer: "timer";
                toolbar: "toolbar";
                tooltip: "tooltip";
                tree: "tree";
                treegrid: "treegrid";
                treeitem: "treeitem";
            }>;
            name: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
        }, z.core.$strict>]>;
        equals: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SignedInCheck = z.infer<typeof SignedInCheckSchema>;
export declare const SignedInChecksSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    role: z.ZodEnum<{
        member: "member";
        admin: "admin";
    }>;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    expect: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            text: "text";
            visible: "visible";
            hidden: "hidden";
        }>;
        by: z.ZodUnion<readonly [z.ZodObject<{
            role: z.ZodEnum<{
                code: "code";
                region: "region";
                time: "time";
                search: "search";
                link: "link";
                none: "none";
                status: "status";
                note: "note";
                table: "table";
                row: "row";
                list: "list";
                option: "option";
                form: "form";
                group: "group";
                heading: "heading";
                checkbox: "checkbox";
                button: "button";
                strong: "strong";
                banner: "banner";
                alert: "alert";
                document: "document";
                definition: "definition";
                application: "application";
                log: "log";
                directory: "directory";
                alertdialog: "alertdialog";
                article: "article";
                blockquote: "blockquote";
                caption: "caption";
                cell: "cell";
                columnheader: "columnheader";
                combobox: "combobox";
                complementary: "complementary";
                contentinfo: "contentinfo";
                deletion: "deletion";
                dialog: "dialog";
                emphasis: "emphasis";
                feed: "feed";
                figure: "figure";
                generic: "generic";
                grid: "grid";
                gridcell: "gridcell";
                img: "img";
                insertion: "insertion";
                listbox: "listbox";
                listitem: "listitem";
                main: "main";
                marquee: "marquee";
                math: "math";
                meter: "meter";
                menu: "menu";
                menubar: "menubar";
                menuitem: "menuitem";
                menuitemcheckbox: "menuitemcheckbox";
                menuitemradio: "menuitemradio";
                navigation: "navigation";
                paragraph: "paragraph";
                presentation: "presentation";
                progressbar: "progressbar";
                radio: "radio";
                radiogroup: "radiogroup";
                rowgroup: "rowgroup";
                rowheader: "rowheader";
                scrollbar: "scrollbar";
                searchbox: "searchbox";
                separator: "separator";
                slider: "slider";
                spinbutton: "spinbutton";
                subscript: "subscript";
                superscript: "superscript";
                switch: "switch";
                tab: "tab";
                tablist: "tablist";
                tabpanel: "tabpanel";
                term: "term";
                textbox: "textbox";
                timer: "timer";
                toolbar: "toolbar";
                tooltip: "tooltip";
                tree: "tree";
                treegrid: "treegrid";
                treeitem: "treeitem";
            }>;
            name: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
        }, z.core.$strict>]>;
        equals: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>>;
export type SignedInUnit = Readonly<{
    claimId: string;
    claimText: string;
    roles: SignedInRole[];
    assertions: PageAssertion[];
    roleChecks: SignedInRoleCheck[];
    checkIds: string[];
}>;
export type SignedInUnitEntry = Readonly<{
    claimId: string;
    claimText: string; /** Undefined when the checks linked to the requirement are not the shape the runner needs. */
    unit: SignedInUnit | undefined;
}>;
/** One entry per requirement a signed-in check is linked to, in the order of `claims`. A requirement no check is linked to has none. */
export declare function signedInUnitsOf(checks: readonly SignedInCheck[] | undefined, claims: ReadonlyArray<{
    claimId: string;
    text: string;
}>): SignedInUnitEntry[];
/** The verified app of the project's profile, as the host's signed-in runner reads it (the start Get ready proved, and the auth facts the scan read). Sent only for an app whose start was verified. */
export declare const SignedInDispatchAppSchema: z.ZodObject<{
    start: z.ZodString;
    port: z.ZodNumber;
    health: z.ZodString;
    pages: z.ZodArray<z.ZodString>;
    services: z.ZodArray<z.ZodString>;
    env: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<{
            person: "person";
            rovara_makes: "rovara_makes";
            safe_fake: "safe_fake";
        }>;
    }, z.core.$strict>>;
    framework: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const SignedInDispatchSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"signed-in-dispatch/v1">;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        proves: z.ZodArray<z.ZodString>;
        role: z.ZodEnum<{
            member: "member";
            admin: "admin";
        }>;
        route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        expect: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                text: "text";
                visible: "visible";
                hidden: "hidden";
            }>;
            by: z.ZodUnion<readonly [z.ZodObject<{
                role: z.ZodEnum<{
                    code: "code";
                    region: "region";
                    time: "time";
                    search: "search";
                    link: "link";
                    none: "none";
                    status: "status";
                    note: "note";
                    table: "table";
                    row: "row";
                    list: "list";
                    option: "option";
                    form: "form";
                    group: "group";
                    heading: "heading";
                    checkbox: "checkbox";
                    button: "button";
                    strong: "strong";
                    banner: "banner";
                    alert: "alert";
                    document: "document";
                    definition: "definition";
                    application: "application";
                    log: "log";
                    directory: "directory";
                    alertdialog: "alertdialog";
                    article: "article";
                    blockquote: "blockquote";
                    caption: "caption";
                    cell: "cell";
                    columnheader: "columnheader";
                    combobox: "combobox";
                    complementary: "complementary";
                    contentinfo: "contentinfo";
                    deletion: "deletion";
                    dialog: "dialog";
                    emphasis: "emphasis";
                    feed: "feed";
                    figure: "figure";
                    generic: "generic";
                    grid: "grid";
                    gridcell: "gridcell";
                    img: "img";
                    insertion: "insertion";
                    listbox: "listbox";
                    listitem: "listitem";
                    main: "main";
                    marquee: "marquee";
                    math: "math";
                    meter: "meter";
                    menu: "menu";
                    menubar: "menubar";
                    menuitem: "menuitem";
                    menuitemcheckbox: "menuitemcheckbox";
                    menuitemradio: "menuitemradio";
                    navigation: "navigation";
                    paragraph: "paragraph";
                    presentation: "presentation";
                    progressbar: "progressbar";
                    radio: "radio";
                    radiogroup: "radiogroup";
                    rowgroup: "rowgroup";
                    rowheader: "rowheader";
                    scrollbar: "scrollbar";
                    searchbox: "searchbox";
                    separator: "separator";
                    slider: "slider";
                    spinbutton: "spinbutton";
                    subscript: "subscript";
                    superscript: "superscript";
                    switch: "switch";
                    tab: "tab";
                    tablist: "tablist";
                    tabpanel: "tabpanel";
                    term: "term";
                    textbox: "textbox";
                    timer: "timer";
                    toolbar: "toolbar";
                    tooltip: "tooltip";
                    tree: "tree";
                    treegrid: "treegrid";
                    treeitem: "treeitem";
                }>;
                name: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
            }, z.core.$strict>]>;
            equals: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    claims: z.ZodArray<z.ZodObject<{
        claimId: z.ZodString;
        text: z.ZodString;
    }, z.core.$strict>>;
    app: z.ZodObject<{
        start: z.ZodString;
        port: z.ZodNumber;
        health: z.ZodString;
        pages: z.ZodArray<z.ZodString>;
        services: z.ZodArray<z.ZodString>;
        env: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<{
                person: "person";
                rovara_makes: "rovara_makes";
                safe_fake: "safe_fake";
            }>;
        }, z.core.$strict>>;
        framework: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    auth: z.ZodType<import("./project-profile.js").AuthFacts, unknown, z.core.$ZodTypeInternals<import("./project-profile.js").AuthFacts, unknown>>;
    signUp: z.ZodOptional<z.ZodObject<{
        roles: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            role: z.ZodEnum<{
                member: "member";
                admin: "admin";
            }>;
            how: z.ZodLiteral<"form">;
            path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            fields: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>>;
            confirmByEmail: z.ZodBoolean;
            setRole: z.ZodOptional<z.ZodObject<{
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            role: z.ZodEnum<{
                member: "member";
                admin: "admin";
            }>;
            how: z.ZodLiteral<"command">;
            command: z.ZodObject<{
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "how">>;
        mail: z.ZodOptional<z.ZodObject<{
            hostEnv: z.ZodOptional<z.ZodString>;
            portEnv: z.ZodOptional<z.ZodString>;
            urlEnv: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SignedInDispatch = z.infer<typeof SignedInDispatchSchema>;
/** What the broker reads from the profile for a dispatch: the verified app and its sign-in facts. */
export type SignedInDispatchApp = Pick<SignedInDispatch, "app" | "auth">;
/** The worker feature that runs a signed-in unit: sent only to a worker whose /ping lists it (an older worker's strict parse would refuse the field), and listed only while the host has a runner for it. */
export declare const BROWSER_EVIDENCE_SIGNED_IN_FEATURE: "task.browserEvidenceSignedIn.v1";
/**
 * The worker feature that says a REAL signed-in runner (`signedInUnitRunner`) is injected on that worker. `BROWSER_EVIDENCE_SIGNED_IN_FEATURE` only says the worker parses the checks and keeps a row for each (without a runner every row reads
 * "Couldn't check", and weakest-wins then holds back a requirement a plain test would have proved). So the planner is asked for `signedInChecks` only for a worker that lists THIS feature, which a worker advertises only while a runner is set.
 */
export declare const SIGNED_IN_RUNNER_FEATURE: "task.signedInRunner.v1";
/** The worker feature that says its signed-in runner also runs the plan's sign-up setup (path b): it parses `signUp` in the dispatch and the `signUpSetup` member of a plan. Without it the planner is not asked for the setup and the field is not sent. */
export declare const SIGNED_IN_SIGN_UP_FEATURE: "task.signedInSignUp.v1";
/** Why a unit has no verdicts: a reason of the runner that is a "couldn't check", or one of this wiring's own. */
export declare const SIGNED_IN_ROW_NOT_RUN_REASONS: readonly ["app_did_not_start", "sign_in_failed", "session_path_not_available", "assertion_not_run", "egress_attempted", "output_leak", "recipe_refused", "stand_in_unavailable", "stand_in_failed", "sandbox_services_missing", "no_session_path", "host_failed", "worker_cannot_run", "check_shape", "too_many_checks"];
export type SignedInRowNotRunReason = (typeof SIGNED_IN_ROW_NOT_RUN_REASONS)[number];
export declare const SignedInUnitRowSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    claimId: z.ZodString;
    status: z.ZodLiteral<"ran">;
    sessionPath: z.ZodEnum<{
        a: "a";
        b: "b";
        c: "c";
    }>;
    signIn: z.ZodObject<{
        by: z.ZodEnum<{
            app: "app";
            standin: "standin";
        }>;
        provider: z.ZodOptional<z.ZodEnum<{
            supabase: "supabase";
            firebase: "firebase";
            auth0: "auth0";
            clerk: "clerk";
        }>>;
    }, z.core.$strict>;
    sides: z.ZodObject<{
        base: z.ZodObject<{
            app: z.ZodEnum<{
                ready: "ready";
                app_did_not_start: "app_did_not_start";
                time_limit: "time_limit";
            }>;
            roles: z.ZodRecord<z.ZodString, z.ZodObject<{
                signIn: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                }>;
                assertions: z.ZodRecord<z.ZodString, z.ZodEnum<{
                    not_run: "not_run";
                    pass: "pass";
                    fail: "fail";
                }>>;
            }, z.core.$strict>>;
            egressAttempts: z.ZodNumber;
        }, z.core.$strict>;
        candidate: z.ZodObject<{
            app: z.ZodEnum<{
                ready: "ready";
                app_did_not_start: "app_did_not_start";
                time_limit: "time_limit";
            }>;
            roles: z.ZodRecord<z.ZodString, z.ZodObject<{
                signIn: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                }>;
                assertions: z.ZodRecord<z.ZodString, z.ZodEnum<{
                    not_run: "not_run";
                    pass: "pass";
                    fail: "fail";
                }>>;
            }, z.core.$strict>>;
            egressAttempts: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    claimId: z.ZodString;
    status: z.ZodLiteral<"not_run">;
    reason: z.ZodEnum<{
        app_did_not_start: "app_did_not_start";
        sign_in_failed: "sign_in_failed";
        worker_cannot_run: "worker_cannot_run";
        session_path_not_available: "session_path_not_available";
        assertion_not_run: "assertion_not_run";
        egress_attempted: "egress_attempted";
        output_leak: "output_leak";
        recipe_refused: "recipe_refused";
        stand_in_unavailable: "stand_in_unavailable";
        stand_in_failed: "stand_in_failed";
        sandbox_services_missing: "sandbox_services_missing";
        no_session_path: "no_session_path";
        host_failed: "host_failed";
        check_shape: "check_shape";
        too_many_checks: "too_many_checks";
    }>;
}, z.core.$strict>], "status">;
export type SignedInUnitRow = z.infer<typeof SignedInUnitRowSchema>;
export declare const SIGNED_IN_ROWS_MAX = 6;
export type SignedInProofReason = SignedInReason | "worker_cannot_run" | "check_shape" | "too_many_checks" | "no_verdict" | "no_check_planned" | LedgerVerdictReason;
export interface SignedInRequirementVerdict {
    claimId: string;
    result: ScenarioProofResult;
    reason: SignedInProofReason; /** How the check signed in; set for a stand-in, so that no surface words it as the real service. */
    signIn?: SignInMark;
}
/** The fixed sentence of a signed-in verdict; a "couldn't check" reads "Couldn't check: ..." like the other kinds. */
export declare function signedInProofWords(reason: SignedInProofReason): string;
export declare const SIGNED_IN_PROOF_LABEL = "Browser check as a test admin and a test member";
/**
 * One verdict per requirement a signed-in check is linked to, or that a signed-in scenario was planned for (`plannedClaimIds`: the requirements whose planned proof needs a signed-in browser check). `rows` are the worker's, already
 * read for exactly this code and exactly these checks (`undefined`: none were kept, and every unit reads "Couldn't check"). Pure.
 */
export declare function signedInRequirementProofOf(input: {
    checks: readonly SignedInCheck[] | undefined;
    claims: ReadonlyArray<{
        claimId: string;
        text: string;
    }>;
    plannedClaimIds?: readonly string[] | undefined;
    rows: readonly SignedInUnitRow[] | undefined;
}): SignedInRequirementVerdict[];
