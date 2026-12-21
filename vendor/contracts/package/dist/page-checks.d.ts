import { z } from "zod";
import { type LedgerVerdictReason } from "./proof-ledger.js";
import { type BrowserEvidenceAssertionResult } from "./browser-evidence.js";
/** Checks a plan may carry, expectations in one check, and assertions in one run (the executor's plan holds the same most). */
export declare const PAGE_CHECKS_MAX = 10;
export declare const PAGE_EXPECTATIONS_MAX = 5;
export declare const PAGE_ASSERTIONS_MAX = 20;
/** The most characters of a role name, a text or an `equals`. */
export declare const PAGE_TEXT_MAX = 120;
/** The roles `getByRole` takes. A fixed list, so a role is never a string the executor passes on unchecked. */
export declare const PAGE_CHECK_ROLES: readonly ["alert", "alertdialog", "application", "article", "banner", "blockquote", "button", "caption", "cell", "checkbox", "code", "columnheader", "combobox", "complementary", "contentinfo", "definition", "deletion", "dialog", "directory", "document", "emphasis", "feed", "figure", "form", "generic", "grid", "gridcell", "group", "heading", "img", "insertion", "link", "list", "listbox", "listitem", "log", "main", "marquee", "math", "meter", "menu", "menubar", "menuitem", "menuitemcheckbox", "menuitemradio", "navigation", "none", "note", "option", "paragraph", "presentation", "progressbar", "radio", "radiogroup", "region", "row", "rowgroup", "rowheader", "scrollbar", "search", "searchbox", "separator", "slider", "spinbutton", "status", "strong", "subscript", "superscript", "switch", "tab", "table", "tablist", "tabpanel", "term", "textbox", "time", "timer", "toolbar", "tooltip", "tree", "treegrid", "treeitem"];
export type PageCheckRole = (typeof PAGE_CHECK_ROLES)[number];
/**
 * Deep check 12-20, issue 7: the roles whose accessible name always comes from their content (WAI-ARIA 1.2 "Name From: contents"; the list Playwright's `getByRole` uses, which the kit's axe-core agrees with for all of them). Every other
 * role takes a name only from its author (`aria-label`, `aria-labelledby`, a `<label>`), so `<p role="alert">Name is required</p>` has the name "" and a plan's `{ role: "alert", name: "Name is required" }` would never find it: a
 * false "fails on the change" on correct code. A role locator therefore reads (`pageRoleMatchesByText`): an element of the role whose accessible name meets `name`, or, for a role NOT on this list, an element of the role that has no
 * accessible name at all and whose text meets `name` (the same case rule, on its text content). An element its author named is matched by that name only, as ARIA says; an unnamed one is known by what it shows.
 */
export declare const PAGE_ROLES_NAMED_FROM_CONTENT: readonly ["button", "cell", "checkbox", "columnheader", "gridcell", "heading", "link", "menuitem", "menuitemcheckbox", "menuitemradio", "option", "radio", "row", "rowheader", "switch", "tab", "tooltip", "treeitem"];
/** Whether a role locator also matches an UNNAMED element of the role by its text (issue 7): true for every role whose name never comes from its content (`alert`, `status`, `dialog`, `region`, `log`, ...). */
export declare const pageRoleMatchesByText: (role: string) => boolean;
export declare const PagePlainTextSchema: z.ZodString;
/** Where an assertion looks: an element by its role and name (`getByRole(role, { name })`), or any element by its text (`getByText(text)`), with the letter-case rule above. */
export declare const PageLocatorSchema: z.ZodUnion<readonly [z.ZodObject<{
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
export type PageLocator = z.infer<typeof PageLocatorSchema>;
export declare const PAGE_EXPECTATION_KINDS: readonly ["visible", "hidden", "text"];
export type PageExpectationKind = (typeof PAGE_EXPECTATION_KINDS)[number];
/** One thing a page must show: `visible` (an element is shown), `hidden` (no such element is shown), or `text` (a shown element's text is exactly `equals`, spaces folded). `equals` goes with `text` and only with it. */
export declare const PageExpectationSchema: z.ZodObject<{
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
export type PageExpectation = z.infer<typeof PageExpectationSchema>;
/** A check's id in a plan: `pc1`, `pc2`... An assertion's id is the check's, a dot and its place: `pc1.1`. */
export declare const PAGE_CHECK_ID: RegExp;
export declare const PAGE_ASSERTION_ID: RegExp;
/** The plan's member: one page, what it must show, and the requirements it proves. */
export declare const PageCheckSchema: z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    expect: z.ZodArray<z.ZodObject<{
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
}, z.core.$strict>;
export type PageCheck = z.infer<typeof PageCheckSchema>;
/** The plan's `pageChecks`. At most `PAGE_CHECKS_MAX` checks on at most `BROWSER_EVIDENCE_ROUTES_MAX` pages, `PAGE_ASSERTIONS_MAX` expectations in all, each check once. */
export declare const PageChecksSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    expect: z.ZodArray<z.ZodObject<{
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
}, z.core.$strict>>;
/** One assertion as the executor takes it: a check's expectation with its own id and its page. */
export declare const PageAssertionSchema: z.ZodObject<{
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
export type PageAssertion = z.infer<typeof PageAssertionSchema>;
/** The assertions of a plan's checks, flat, each with its own id (`pc1.1`) and its check's page. A check with more than nine expectations cannot be told apart by id; the schema allows five. */
export declare function pageAssertionsOf(checks: readonly PageCheck[]): PageAssertion[];
/** The pages the assertions look at, each once, in the order the assertions name them. */
export declare function pageAssertionRoutes(assertions: readonly PageAssertion[]): string[];
/** The member of a run's outcome for these rows (a copy: ids and verdicts, nothing else), or nothing when the run was asked none. */
export declare const assertionRowsField: (rows: readonly PageAssertionOutcome[] | undefined) => {
    assertions?: PageAssertionOutcome[];
};
/** A positive assertion says something IS there (`visible`, `text`). A negative one (`hidden`) says it is not. */
export declare const isPositivePageExpectation: (kind: PageExpectationKind) => boolean;
/**
 * Words that say nothing of the thing a requirement names: stop-words, and the words a requirement uses of any control or page. The same job as the generic-word lists of the other naming rules (`GENERIC_WORDS` of the test rule,
 * `GENERIC_TARGET_WORDS` of the scenario rule), kept here because this module is pure and imports neither. A name made only of these (`getByText("the")`, `getByRole("button", { name: "Add" })` for "adds a button") names nothing.
 */
export declare const PAGE_NAME_GENERIC_WORDS: ReadonlySet<string>;
/**
 * Whether a set of assertions names what the requirement names (G8): some positive assertion's role name, text or `equals` (three characters or more, with a meaningful word in it) appears in the requirement's own words, any case. When the
 * requirement quotes a text, each quoted text must also be named, exactly, by a positive assertion: a requirement that says `"Export CSV"` is not met by a check of "Download". `route` is the page the assertions look at: its own words never name.
 */
export declare function pageAssertionsNameTheClaim(assertions: ReadonlyArray<Pick<PageAssertion, "kind" | "by" | "equals"> & {
    route?: string | undefined;
}>, claimText: string, route?: string): boolean;
/** The plan's checks that do not name the requirement they prove: the plan check can ask for a sharper requirement or a sharper check (the rule above would not count them). */
export declare function pageChecksNotNamingTheirClaims(checks: readonly PageCheck[], claims: ReadonlyArray<{
    claimId: string;
    text: string;
}>): string[];
export declare const PAGE_CHECK_PROOF_RESULTS: readonly ["proven", "checked_not_proven", "failed", "could_not_check"];
export type PageCheckProofResult = (typeof PAGE_CHECK_PROOF_RESULTS)[number];
/** Why a requirement has its result: a fixed code, so a sentence is never built from a page's, a check's or a requirement's own words. These are the scenario rule's codes (`SCENARIO_PROOF_REASONS`) that a page check can reach. */
export declare const PAGE_CHECK_PROOF_REASONS: readonly ["failed_before_passes_now", "candidate_failed", "candidate_not_run", "passes_without_change", "negative_only", "does_not_name_requirement", "base_not_run", "needs_sign_in", "app_not_started", "no_page_to_open"];
export type PageCheckProofReason = (typeof PAGE_CHECK_PROOF_REASONS)[number] | LedgerVerdictReason;
/** The fixed sentences: the same words the scenario rule uses for the same reasons. */
export declare const PAGE_CHECK_PROOF_WORDS: Readonly<Record<PageCheckProofReason, string>>;
/** What the executor said of one assertion on each side of the run. A missing row is `not_run`. */
export interface PageAssertionOutcome {
    id: string;
    before: BrowserEvidenceAssertionResult;
    after: BrowserEvidenceAssertionResult;
}
export interface PageCheckClaim {
    claimId: string;
    text: string;
}
export interface PageCheckProofInput {
    /** The approved plan's checks. */
    checks: readonly PageCheck[];
    claims: readonly PageCheckClaim[];
    /** The run's results, or undefined when no run took them. */
    results: readonly PageAssertionOutcome[] | undefined;
    /** Why no run took them, when the pack says so in a fixed reason that is about the check never being asked for: said beside each requirement instead of "did not run on the change". Used only when `results` is undefined. */
    notRun?: "app_not_started" | "no_page_to_open" | undefined;
}
export interface PageCheckProofVerdict {
    claimId: string;
    result: PageCheckProofResult;
    reason: PageCheckProofReason;
    /** The checks that carry the verdict: the ones that failed before and pass now for `proven`, every linked check otherwise. */
    checkIds: string[];
}
/** One verdict per claim that has at least one linked check, in the order of `claims`. A claim no check is linked to has no verdict here (a check of another kind carries it). */
export declare function pageCheckProofOf(input: PageCheckProofInput): PageCheckProofVerdict[];
