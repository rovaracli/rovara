import { z } from "zod";
import { type SignInMark } from "./sign-in-mark.js";
import type { ProvenBy } from "./proof-record.js";
import { assertionsNameTheClaimLike, type SignedInAssertionResult, type SignedInPageAssertion } from "./signed-in-check-reconcile.js";
export declare const SESSION_PATHS: readonly ["a", "b", "c"];
export declare const SessionPathSchema: z.ZodEnum<{
    a: "a";
    b: "b";
    c: "c";
}>;
export type SessionPath = z.infer<typeof SessionPathSchema>;
/** The most roles a signed-in recipe has, and the most assertions its run evaluates (rung 2's `PAGE_ASSERTIONS_MAX`). */
export declare const SIGNED_IN_ROLES_MAX = 4;
export declare const SIGNED_IN_ASSERTIONS_MAX = 20;
/** One synthetic account of the run: made per run, with a random password, in the app's own seed (`rovara-accounts-file/v1`). */
export declare const SignedInRoleSchema: z.ZodObject<{
    profileId: z.ZodString;
    roleRef: z.ZodString;
    tenantRef: z.ZodString;
}, z.core.$strict>;
export type SignedInRole = z.infer<typeof SignedInRoleSchema>;
/** The app's own sign-in form, found by the label a person reads and the name of its button: never a test id, never a selector. */
export declare const SignedInFormSchema: z.ZodObject<{
    path: z.ZodString;
    emailLabel: z.ZodString;
    passwordLabel: z.ZodString;
    submitName: z.ZodString;
}, z.core.$strict>;
export type SignedInForm = z.infer<typeof SignedInFormSchema>;
/**
 * What shows a person IS signed in, by the page it is on: a link or button a signed-in person sees (its role and name, or its text), on a plain path (default `/`). Without one, the run looks for a sign-out control (a link or
 * button named "Sign out", "Log out"). A sign-in the page does not confirm this way is "couldn't check": a form that merely moved the person off the sign-in path is not a sign-in (FABLE-E2E-REVIEW-1211 2.7).
 */
export declare const SignedInMarkerSchema: z.ZodObject<{
    path: z.ZodOptional<z.ZodString>;
    by: z.ZodUnion<readonly [z.ZodObject<{
        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        exact: z.ZodOptional<z.ZodLiteral<true>>;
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
        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        exact: z.ZodOptional<z.ZodLiteral<true>>;
        text: z.ZodString;
    }, z.core.$strict>]>;
}, z.core.$strict>;
export type SignedInMarker = z.infer<typeof SignedInMarkerSchema>;
/**
 * The recipe Rovara derives from the verified project profile. `origin` is "project-profile" and nothing else: a recipe read from the customer's repo is not this recipe, and a key that names a repo file (a contract path, a
 * login script, a `.env` file) is refused by the strict shape. The network is the run's internal one and nothing leaves it: both are literals so that no recipe can ask for less. (That is the e2e host's own network; the hosted worker's sandbox sits behind the gateway allow-list instead, and its results say so: `SIGNED_IN_NETWORK_NOTE`.)
 */
export declare const SignedInRecipeSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"signed-in-recipe/v1">;
    origin: z.ZodLiteral<"project-profile">;
    seedProfileId: z.ZodLiteral<"rovara-accounts-file/v1">;
    sessionPath: z.ZodEnum<{
        a: "a";
        b: "b";
        c: "c";
    }>;
    secretEnv: z.ZodOptional<z.ZodString>;
    sessionCookieName: z.ZodOptional<z.ZodString>;
    form: z.ZodOptional<z.ZodObject<{
        path: z.ZodString;
        emailLabel: z.ZodString;
        passwordLabel: z.ZodString;
        submitName: z.ZodString;
    }, z.core.$strict>>;
    signedInMarker: z.ZodOptional<z.ZodObject<{
        path: z.ZodOptional<z.ZodString>;
        by: z.ZodUnion<readonly [z.ZodObject<{
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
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
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            text: z.ZodString;
        }, z.core.$strict>]>;
    }, z.core.$strict>>;
    hostedSession: z.ZodOptional<z.ZodLiteral<true>>;
    roles: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        roleRef: z.ZodString;
        tenantRef: z.ZodString;
    }, z.core.$strict>>;
    network: z.ZodLiteral<"internal">;
    egress: z.ZodLiteral<"none">;
}, z.core.$strict>;
export type SignedInRecipe = z.infer<typeof SignedInRecipeSchema>;
/** The most positive assertions one role has (BV6: "more than one positive per role"). */
export declare const SIGNED_IN_ROLE_POSITIVES_MAX = 4;
/**
 * One role's assertions, by the ids of the plan's page assertions: `positive` (the first), `morePositives` (BV6: the rest, absent when there is one) and the one `negative`. An executor or worker built before BV6 refuses
 * `morePositives` (the schema is strict), which reads as "couldn't check", never as a pass.
 */
export declare const SignedInRoleCheckSchema: z.ZodObject<{
    profileId: z.ZodString;
    positive: z.ZodString;
    morePositives: z.ZodOptional<z.ZodArray<z.ZodString>>;
    negative: z.ZodString;
}, z.core.$strict>;
export type SignedInRoleCheck = z.infer<typeof SignedInRoleCheckSchema>;
/** Every positive assertion id of one role, the first one first. */
export declare const signedInRolePositivesOf: (check: Pick<SignedInRoleCheck, "positive" | "morePositives">) => string[];
/** Every assertion id of one role: its positives, then its negative (the order a role's page is read in: a "hidden" is read after the positives of its page had their time). */
export declare const signedInRoleAssertionIdsOf: (check: Pick<SignedInRoleCheck, "positive" | "morePositives" | "negative">) => string[];
/** Plain-English problems in a run's roles, role checks and assertions: one or more positives and one negative per role, on a page each, and no assertion that is not a role's. */
export declare function signedInRoleCheckIssues(recipe: Pick<SignedInRecipe, "roles">, roleChecks: readonly SignedInRoleCheck[], assertions: readonly SignedInPageAssertion[]): string[];
/** What one role's session did on one side: the sign-in, and one verdict per assertion of that role. */
export type SignedInRoleSide = Readonly<{
    signIn: "ok" | "failed";
    assertions: Readonly<Record<string, SignedInAssertionResult>>;
}>;
/** One side of the run (base or candidate), from the same run. Verdicts only: no page text, no cookie, no locator echoed back. */
export type SignedInSide = Readonly<{
    app: "ready" | "app_did_not_start" | "time_limit";
    roles: Readonly<Record<string, SignedInRoleSide>>;
    /** Connections the app's own process tried to open outside the run's network, counted by the host. */
    egressAttempts: number;
}>;
export declare const SIGNED_IN_STATUSES: readonly ["proven", "not_proven", "couldnt_check"];
export type SignedInStatus = (typeof SIGNED_IN_STATUSES)[number];
export declare const SIGNED_IN_REASONS: readonly ["proven", "app_did_not_start", "sign_in_failed", "session_path_not_available", "assertion_not_run", "egress_attempted", "output_leak", "recipe_refused", "stand_in_unavailable", "stand_in_failed", "sandbox_services_missing", "no_session_path", "issued_not_registered", "candidate_fails", "passes_without_the_change", "test_does_not_name_it", "no_role_contrast", "host_failed"];
export type SignedInReason = (typeof SIGNED_IN_REASONS)[number];
/**
 * What every signed-in result that ran says about the network (owner 2026-12-12, "option A": signed-in checks run without shutting the app off from the network). On the hosted worker the sandbox sits behind the gateway's
 * allow-list: outside traffic is limited, not blocked and not counted. The proof table puts this beside the verdict, a "Proven" included; it is the one fixed phrase, so every surface words it the same.
 */
export declare const SIGNED_IN_NETWORK_NOTE = "network limited by allow-list, not blocked";
/** The sentences the proof record shows (rung 4's words: "Couldn't check", "Checked, not proven", "Not proven"). Fixed text: no page text, no account, no value of the run is in one. */
export declare const SIGNED_IN_WORDS: Readonly<Record<SignedInReason, string>>;
/** The sentence of a result. A proven result that signed in through a stand-in says so, from the mark (data), and never says it signed in with accounts of the app's own sign-in. */
export declare function signedInSentenceOf(reason: SignedInReason, signIn?: SignInMark): string;
/** How a proven signed-in check is recorded on the proof record: a stand-in sign-in is the weaker `browser-signed-in-standin`. */
export declare const signedInProvenBy: (signIn?: SignInMark) => Extract<ProvenBy, "browser-signed-in" | "browser-signed-in-standin">;
export type SignedInProof = Readonly<{
    status: SignedInStatus;
    reason: SignedInReason;
    sentence: string;
}>;
export type SignedInProofInput = Readonly<{
    /** The requirement's own words (the plan's claim text). */
    claimText: string;
    recipe: Pick<SignedInRecipe, "roles">;
    /** The approved plan's assertions, frozen with its digest. */
    assertions: readonly SignedInPageAssertion[];
    roleChecks: readonly SignedInRoleCheck[];
    base: SignedInSide;
    candidate: SignedInSide;
    /** Rung 2's naming rule; the lane's copy until the two are one. */
    namesTheClaim?: typeof assertionsNameTheClaimLike;
}>;
/** The proof of one requirement from the two sides of one signed-in run. Pure. See the top of this file for the six rules. */
export declare function signedInProofOf(input: SignedInProofInput): SignedInProof;
export declare const SignedInSideSchema: z.ZodObject<{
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
export declare const SignedInRecordSchema: z.ZodObject<{
    roleCommands: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        roleRef: z.ZodString;
        text: z.ZodString;
        exitCode: z.ZodNumber;
    }, z.core.$strict>>;
    mail: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        kind: z.ZodEnum<{
            none: "none";
            dir: "dir";
            stdout: "stdout";
            mailpit: "mailpit";
        }>;
        confirmed: z.ZodBoolean;
    }, z.core.$strict>>;
    grants: z.ZodDefault<z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        label: z.ZodString;
    }, z.core.$strict>>>;
    repoLogin: z.ZodArray<z.ZodObject<{
        side: z.ZodEnum<{
            base: "base";
            candidate: "candidate";
        }>;
        kind: z.ZodEnum<{
            seed: "seed";
            playwright_setup: "playwright_setup";
        }>;
        command: z.ZodString;
        exitCode: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SignedInRecord = z.infer<typeof SignedInRecordSchema>;
export declare const SignedInRunOutputSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"signed-in-run/v1">;
    status: z.ZodEnum<{
        proven: "proven";
        not_proven: "not_proven";
        couldnt_check: "couldnt_check";
    }>;
    reason: z.ZodEnum<{
        proven: "proven";
        app_did_not_start: "app_did_not_start";
        sign_in_failed: "sign_in_failed";
        session_path_not_available: "session_path_not_available";
        assertion_not_run: "assertion_not_run";
        egress_attempted: "egress_attempted";
        output_leak: "output_leak";
        recipe_refused: "recipe_refused";
        stand_in_unavailable: "stand_in_unavailable";
        stand_in_failed: "stand_in_failed";
        sandbox_services_missing: "sandbox_services_missing";
        no_session_path: "no_session_path";
        issued_not_registered: "issued_not_registered";
        candidate_fails: "candidate_fails";
        passes_without_the_change: "passes_without_the_change";
        test_does_not_name_it: "test_does_not_name_it";
        no_role_contrast: "no_role_contrast";
        host_failed: "host_failed";
    }>;
    sentence: z.ZodString;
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
    sides: z.ZodOptional<z.ZodObject<{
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
    }, z.core.$strict>>;
    blockedBrowserRequests: z.ZodNumber;
    egressAttempts: z.ZodNumber;
    sessionPathWords: z.ZodString;
    record: z.ZodOptional<z.ZodObject<{
        roleCommands: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            roleRef: z.ZodString;
            text: z.ZodString;
            exitCode: z.ZodNumber;
        }, z.core.$strict>>;
        mail: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            kind: z.ZodEnum<{
                none: "none";
                dir: "dir";
                stdout: "stdout";
                mailpit: "mailpit";
            }>;
            confirmed: z.ZodBoolean;
        }, z.core.$strict>>;
        grants: z.ZodDefault<z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            label: z.ZodString;
        }, z.core.$strict>>>;
        repoLogin: z.ZodArray<z.ZodObject<{
            side: z.ZodEnum<{
                base: "base";
                candidate: "candidate";
            }>;
            kind: z.ZodEnum<{
                seed: "seed";
                playwright_setup: "playwright_setup";
            }>;
            command: z.ZodString;
            exitCode: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SignedInRunOutput = z.infer<typeof SignedInRunOutputSchema>;
export declare const SIGNED_IN_PATH_WORDS: Readonly<Record<SessionPath, string>>;
/** One assertion of the plan as the executor takes it: rung 2's own schema. */
export declare const SignedInPageAssertionSchema: z.ZodObject<{
    id: z.ZodString;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    kind: z.ZodEnum<{
        text: "text";
        visible: "visible";
        hidden: "hidden";
    }>;
    by: z.ZodUnion<readonly [z.ZodObject<{
        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        exact: z.ZodOptional<z.ZodLiteral<true>>;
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
        caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        exact: z.ZodOptional<z.ZodLiteral<true>>;
        text: z.ZodString;
    }, z.core.$strict>]>;
    equals: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * What the host mounts read-only into the executor for a signed-in run (the e2e host's own plan mount). It holds the credentials of the run, so it is read once and never copied into any file the executor writes. The recipe is the
 * derived one; the plan holds nothing that names a file of the customer's repo.
 */
export declare const SignedInExecutorPlanSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"signed-in-executor-plan/v1">;
    runId: z.ZodString;
    recipe: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"signed-in-recipe/v1">;
        origin: z.ZodLiteral<"project-profile">;
        seedProfileId: z.ZodLiteral<"rovara-accounts-file/v1">;
        sessionPath: z.ZodEnum<{
            a: "a";
            b: "b";
            c: "c";
        }>;
        secretEnv: z.ZodOptional<z.ZodString>;
        sessionCookieName: z.ZodOptional<z.ZodString>;
        form: z.ZodOptional<z.ZodObject<{
            path: z.ZodString;
            emailLabel: z.ZodString;
            passwordLabel: z.ZodString;
            submitName: z.ZodString;
        }, z.core.$strict>>;
        signedInMarker: z.ZodOptional<z.ZodObject<{
            path: z.ZodOptional<z.ZodString>;
            by: z.ZodUnion<readonly [z.ZodObject<{
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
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
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                text: z.ZodString;
            }, z.core.$strict>]>;
        }, z.core.$strict>>;
        hostedSession: z.ZodOptional<z.ZodLiteral<true>>;
        roles: z.ZodArray<z.ZodObject<{
            profileId: z.ZodString;
            roleRef: z.ZodString;
            tenantRef: z.ZodString;
        }, z.core.$strict>>;
        network: z.ZodLiteral<"internal">;
        egress: z.ZodLiteral<"none">;
    }, z.core.$strict>;
    assertions: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        kind: z.ZodEnum<{
            text: "text";
            visible: "visible";
            hidden: "hidden";
        }>;
        by: z.ZodUnion<readonly [z.ZodObject<{
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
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
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            text: z.ZodString;
        }, z.core.$strict>]>;
        equals: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    roleChecks: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        positive: z.ZodString;
        morePositives: z.ZodOptional<z.ZodArray<z.ZodString>>;
        negative: z.ZodString;
    }, z.core.$strict>>;
    claimText: z.ZodString;
    app: z.ZodObject<{
        origin: z.ZodLiteral<"http://app:4317">;
    }, z.core.$strict>;
    accounts: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        email: z.ZodString;
        password: z.ZodString;
        login: z.ZodOptional<z.ZodObject<{
            kind: z.ZodLiteral<"form">;
            path: z.ZodString;
            usernameTestId: z.ZodString;
            passwordTestId: z.ZodString;
            submitTestId: z.ZodString;
            successTestId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    signingSecret: z.ZodOptional<z.ZodString>;
    deadlineAt: z.ZodNumber;
}, z.core.$strict>;
export type SignedInExecutorPlan = z.infer<typeof SignedInExecutorPlanSchema>;
