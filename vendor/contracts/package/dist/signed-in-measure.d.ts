import { z } from "zod";
import { type PageMeasurePolicy } from "./page-measure-policy.js";
import { type PageMeasureReviewInput, type PageMeasureReviewVerdict } from "./page-measure-proof.js";
import { PageMeasureStepSchema, PageViewportRefSchema, type PageMeasureExpectation, type PageMeasureLocator } from "./page-measures.js";
import { type SignedInMeasureCheck, type SignedInRowNotRunReason, type SignedInUnit } from "./signed-in-plan.js";
import { type SignInMark } from "./sign-in-mark.js";
import type { ScenarioProofResult } from "./scenario-proof.js";
import type { LedgerVerdictReason } from "./proof-ledger.js";
/** The worker feature that says its signed-in step program reads measure checks after the sign-in. The planner is asked for signed-in measure checks only for a worker that lists it (an older step refuses the plan's field). */
export declare const SIGNED_IN_MEASURES_FEATURE: "task.signedInMeasures.v1";
/** The id of one assertion of a signed-in measure check: `sm1.1`, `sm2.3`. */
export declare const SIGNED_IN_MEASURE_ASSERTION_ID: RegExp;
/** Most measure assertions one role's step reads. */
export declare const SIGNED_IN_STEP_MEASURES_MAX = 10;
/** One assertion as the step program takes it: a signed-in measure check's expectation with its own id, its page, its screen size and its check's steps (the steps run AFTER the sign-in, before the reads). */
export declare const SignedInMeasureAssertionSchema: z.ZodObject<{
    id: z.ZodString;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    viewport: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        preset: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        width: z.ZodNumber;
    }, z.core.$strict>]>>;
    steps: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        do: z.ZodLiteral<"click">;
        target: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
    }, z.core.$strict>, z.ZodObject<{
        do: z.ZodLiteral<"hover">;
        target: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
    }, z.core.$strict>, z.ZodObject<{
        do: z.ZodLiteral<"focus">;
        target: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
    }, z.core.$strict>, z.ZodObject<{
        do: z.ZodLiteral<"fill">;
        target: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        value: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        do: z.ZodLiteral<"press">;
        key: z.ZodEnum<{
            Enter: "Enter";
            Tab: "Tab";
            Escape: "Escape";
            ArrowUp: "ArrowUp";
            ArrowDown: "ArrowDown";
            ArrowLeft: "ArrowLeft";
            ArrowRight: "ArrowRight";
            Home: "Home";
            End: "End";
            PageUp: "PageUp";
            PageDown: "PageDown";
            Space: "Space";
            "Shift+Tab": "Shift+Tab";
        }>;
        times: z.ZodOptional<z.ZodNumber>;
        target: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>>;
    }, z.core.$strict>], "do">>;
    expectation: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"visible">;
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"hidden">;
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"text">;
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        equals: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"style">;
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        property: z.ZodEnum<{
            cursor: "cursor";
            display: "display";
            color: "color";
            "background-color": "background-color";
            "border-top-color": "border-top-color";
            "border-right-color": "border-right-color";
            "border-bottom-color": "border-bottom-color";
            "border-left-color": "border-left-color";
            "outline-color": "outline-color";
            "font-size": "font-size";
            "font-weight": "font-weight";
            opacity: "opacity";
            "border-top-width": "border-top-width";
            "border-top-left-radius": "border-top-left-radius";
            "text-transform": "text-transform";
            "text-decoration-line": "text-decoration-line";
            "font-style": "font-style";
            visibility: "visibility";
        }>;
        test: z.ZodDiscriminatedUnion<[z.ZodObject<{
            op: z.ZodLiteral<"colourIs">;
            colour: z.ZodUnion<readonly [z.ZodObject<{
                hex: z.ZodString;
            }, z.core.$strict>, z.ZodObject<{
                family: z.ZodString;
            }, z.core.$strict>]>;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"colourDiffersFrom">;
            from: z.ZodUnion<readonly [z.ZodObject<{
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"equalsKeyword">;
            keyword: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"atLeast">;
            value: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"atMost">;
            value: z.ZodNumber;
        }, z.core.$strict>], "op">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"layout">;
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        test: z.ZodDiscriminatedUnion<[z.ZodObject<{
            op: z.ZodEnum<{
                inside: "inside";
                rightOf: "rightOf";
                leftOf: "leftOf";
                above: "above";
                below: "below";
                noOverlap: "noOverlap";
            }>;
            of: z.ZodUnion<readonly [z.ZodObject<{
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"alignedWith">;
            of: z.ZodUnion<readonly [z.ZodObject<{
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
            edge: z.ZodEnum<{
                left: "left";
                right: "right";
                top: "top";
                bottom: "bottom";
                centreX: "centreX";
                centreY: "centreY";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"inViewportHalf">;
            half: z.ZodEnum<{
                left: "left";
                right: "right";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodEnum<{
                widthAtMost: "widthAtMost";
                widthAtLeast: "widthAtLeast";
                heightAtMost: "heightAtMost";
                heightAtLeast: "heightAtLeast";
            }>;
            px: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"notCovered">;
        }, z.core.$strict>], "op">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fits">;
        inside: z.ZodOptional<z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"state">;
        test: z.ZodDiscriminatedUnion<[z.ZodObject<{
            op: z.ZodEnum<{
                disabled: "disabled";
                selected: "selected";
                checked: "checked";
                expanded: "expanded";
                pressed: "pressed";
                focused: "focused";
                focusWithin: "focusWithin";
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
            value: z.ZodBoolean;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"urlIs">;
            path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        }, z.core.$strict>], "op">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"accessible">;
        test: z.ZodDiscriminatedUnion<[z.ZodObject<{
            op: z.ZodLiteral<"hasName">;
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
            name: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"hasRole">;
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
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
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"contrastAtLeast">;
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
            ratio: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"targetAtLeast">;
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>;
            px: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            op: z.ZodLiteral<"axeRulePasses">;
            rule: z.ZodEnum<{
                label: "label";
                list: "list";
                listitem: "listitem";
                "button-name": "button-name";
                "link-name": "link-name";
                "image-alt": "image-alt";
                "input-image-alt": "input-image-alt";
                "input-button-name": "input-button-name";
                "select-name": "select-name";
                "color-contrast": "color-contrast";
                "aria-allowed-attr": "aria-allowed-attr";
                "aria-required-attr": "aria-required-attr";
                "aria-required-children": "aria-required-children";
                "aria-required-parent": "aria-required-parent";
                "aria-roles": "aria-roles";
                "aria-valid-attr": "aria-valid-attr";
                "aria-valid-attr-value": "aria-valid-attr-value";
                "aria-hidden-focus": "aria-hidden-focus";
                "aria-input-field-name": "aria-input-field-name";
                "aria-toggle-field-name": "aria-toggle-field-name";
                "frame-title": "frame-title";
                "html-has-lang": "html-has-lang";
                "html-lang-valid": "html-lang-valid";
                "document-title": "document-title";
                "nested-interactive": "nested-interactive";
                "scrollable-region-focusable": "scrollable-region-focusable";
                "target-size": "target-size";
            }>;
            within: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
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
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>, z.ZodObject<{
                text: z.ZodString;
                exact: z.ZodOptional<z.ZodLiteral<true>>;
                caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
            }, z.core.$strict>]>>;
        }, z.core.$strict>], "op">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"focusTrap">;
        dialog: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        opener: z.ZodUnion<readonly [z.ZodObject<{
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
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>, z.ZodObject<{
            text: z.ZodString;
            exact: z.ZodOptional<z.ZodLiteral<true>>;
            caseSensitive: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>]>;
        tabs: z.ZodNumber;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>;
export type SignedInMeasureAssertion = Readonly<{
    id: string;
    route: string;
    viewport: z.infer<typeof PageViewportRefSchema> | undefined;
    steps: z.infer<typeof PageMeasureStepSchema>[];
    expectation: PageMeasureExpectation;
}>;
/** A role's assertion, with the role. */
export type SignedInRoleMeasureAssertion = SignedInMeasureAssertion & Readonly<{
    role: string;
    checkId: string;
}>;
/** The assertions of a plan's signed-in measure checks, flat, each with its own id (`sm1.2`) and its role. */
export declare function signedInMeasureAssertionsOf(checks: readonly SignedInMeasureCheck[]): SignedInRoleMeasureAssertion[];
/** One assertion on one side as one role, at the screen size it was read at. The canary is the change's side only. */
export declare const SignedInMeasureReadSchema: z.ZodObject<{
    viewport: z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strict>;
    side: z.ZodDiscriminatedUnion<[z.ZodObject<{
        result: z.ZodLiteral<"pass">;
        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"absent">;
            what: z.ZodEnum<{
                element: "element";
                page: "page";
                step_target: "step_target";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"flag">;
            value: z.ZodBoolean;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"colour">;
            colour: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"colourPair">;
            subject: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
            other: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"contrast">;
            foreground: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
            background: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"number">;
            value: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"keyword">;
            value: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"boxes">;
            subject: z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
            other: z.ZodOptional<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"overflow">;
            scrollWidth: z.ZodNumber;
            clientWidth: z.ZodNumber;
            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"axe">;
            violations: z.ZodNumber;
            incomplete: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"focusTrap">;
            stayedInside: z.ZodBoolean;
            wrapped: z.ZodBoolean;
            escapeClosed: z.ZodBoolean;
            focusReturned: z.ZodBoolean;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>, z.ZodObject<{
        result: z.ZodLiteral<"fail">;
        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"absent">;
            what: z.ZodEnum<{
                element: "element";
                page: "page";
                step_target: "step_target";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"flag">;
            value: z.ZodBoolean;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"colour">;
            colour: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"colourPair">;
            subject: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
            other: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"contrast">;
            foreground: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
            background: z.ZodObject<{
                r: z.ZodNumber;
                g: z.ZodNumber;
                b: z.ZodNumber;
                alpha: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"number">;
            value: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"keyword">;
            value: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"boxes">;
            subject: z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
            other: z.ZodOptional<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>>;
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"overflow">;
            scrollWidth: z.ZodNumber;
            clientWidth: z.ZodNumber;
            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                x: z.ZodNumber;
                y: z.ZodNumber;
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"axe">;
            violations: z.ZodNumber;
            incomplete: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"focusTrap">;
            stayedInside: z.ZodBoolean;
            wrapped: z.ZodBoolean;
            escapeClosed: z.ZodBoolean;
            focusReturned: z.ZodBoolean;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>, z.ZodObject<{
        result: z.ZodLiteral<"could_not_check">;
        reason: z.ZodEnum<{
            not_run: "not_run";
            needs_sign_in: "needs_sign_in";
            app_not_started: "app_not_started";
            page_not_painted: "page_not_painted";
            unstable_read: "unstable_read";
            animation_running: "animation_running";
            fonts_not_loaded: "fonts_not_loaded";
            matches_differ: "matches_differ";
            no_single_colour: "no_single_colour";
            not_opaque: "not_opaque";
            step_not_actionable: "step_not_actionable";
            out_of_time: "out_of_time";
            unparsed_value: "unparsed_value";
            canvas_content: "canvas_content";
        }>;
    }, z.core.$strict>], "result">;
    canary: z.ZodOptional<z.ZodEnum<{
        not_run: "not_run";
        caught: "caught";
        not_caught: "not_caught";
    }>>;
}, z.core.$strict>;
export type SignedInMeasureRead = z.infer<typeof SignedInMeasureReadSchema>;
/** One side (base or candidate) of a signed-in measure run: the app, each role's sign-in and reads, the policy the step measured under, and the attempted connections out. */
export declare const SignedInMeasureSideSchema: z.ZodObject<{
    app: z.ZodEnum<{
        ready: "ready";
        app_did_not_start: "app_did_not_start";
        time_limit: "time_limit";
    }>;
    policyId: z.ZodOptional<z.ZodString>;
    roles: z.ZodRecord<z.ZodString, z.ZodObject<{
        signIn: z.ZodEnum<{
            ok: "ok";
            failed: "failed";
        }>;
        measures: z.ZodRecord<z.ZodString, z.ZodObject<{
            viewport: z.ZodObject<{
                width: z.ZodNumber;
                height: z.ZodNumber;
            }, z.core.$strict>;
            side: z.ZodDiscriminatedUnion<[z.ZodObject<{
                result: z.ZodLiteral<"pass">;
                reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"absent">;
                    what: z.ZodEnum<{
                        element: "element";
                        page: "page";
                        step_target: "step_target";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"flag">;
                    value: z.ZodBoolean;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"colour">;
                    colour: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"colourPair">;
                    subject: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                    other: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"contrast">;
                    foreground: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                    background: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"number">;
                    value: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"keyword">;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"boxes">;
                    subject: z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                    other: z.ZodOptional<z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>>;
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"overflow">;
                    scrollWidth: z.ZodNumber;
                    clientWidth: z.ZodNumber;
                    inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>>>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"axe">;
                    violations: z.ZodNumber;
                    incomplete: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"focusTrap">;
                    stayedInside: z.ZodBoolean;
                    wrapped: z.ZodBoolean;
                    escapeClosed: z.ZodBoolean;
                    focusReturned: z.ZodBoolean;
                }, z.core.$strict>], "type">>;
            }, z.core.$strict>, z.ZodObject<{
                result: z.ZodLiteral<"fail">;
                reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"absent">;
                    what: z.ZodEnum<{
                        element: "element";
                        page: "page";
                        step_target: "step_target";
                    }>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"flag">;
                    value: z.ZodBoolean;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"colour">;
                    colour: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"colourPair">;
                    subject: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                    other: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"contrast">;
                    foreground: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                    background: z.ZodObject<{
                        r: z.ZodNumber;
                        g: z.ZodNumber;
                        b: z.ZodNumber;
                        alpha: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"number">;
                    value: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"keyword">;
                    value: z.ZodString;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"boxes">;
                    subject: z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                    other: z.ZodOptional<z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>>;
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"overflow">;
                    scrollWidth: z.ZodNumber;
                    clientWidth: z.ZodNumber;
                    inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                        x: z.ZodNumber;
                        y: z.ZodNumber;
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>>>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"axe">;
                    violations: z.ZodNumber;
                    incomplete: z.ZodNumber;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"focusTrap">;
                    stayedInside: z.ZodBoolean;
                    wrapped: z.ZodBoolean;
                    escapeClosed: z.ZodBoolean;
                    focusReturned: z.ZodBoolean;
                }, z.core.$strict>], "type">>;
            }, z.core.$strict>, z.ZodObject<{
                result: z.ZodLiteral<"could_not_check">;
                reason: z.ZodEnum<{
                    not_run: "not_run";
                    needs_sign_in: "needs_sign_in";
                    app_not_started: "app_not_started";
                    page_not_painted: "page_not_painted";
                    unstable_read: "unstable_read";
                    animation_running: "animation_running";
                    fonts_not_loaded: "fonts_not_loaded";
                    matches_differ: "matches_differ";
                    no_single_colour: "no_single_colour";
                    not_opaque: "not_opaque";
                    step_not_actionable: "step_not_actionable";
                    out_of_time: "out_of_time";
                    unparsed_value: "unparsed_value";
                    canvas_content: "canvas_content";
                }>;
            }, z.core.$strict>], "result">;
            canary: z.ZodOptional<z.ZodEnum<{
                not_run: "not_run";
                caught: "caught";
                not_caught: "not_caught";
            }>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    egressAttempts: z.ZodNumber;
}, z.core.$strict>;
export type SignedInMeasureSide = z.infer<typeof SignedInMeasureSideSchema>;
export type SignedInMeasureUnit = Readonly<{
    claimId: string;
    claimText: string;
    roles: string[];
    assertions: SignedInRoleMeasureAssertion[];
    checkIds: string[];
}>;
export type SignedInMeasureUnitEntry = Readonly<{
    claimId: string;
    claimText: string;
    unit: SignedInMeasureUnit | undefined;
}>;
/** One entry per requirement a signed-in measure check is linked to, in the order of `claims`. */
export declare function signedInMeasureUnitsOf(checks: readonly SignedInMeasureCheck[] | undefined, claims: ReadonlyArray<{
    claimId: string;
    text: string;
}>): SignedInMeasureUnitEntry[];
/** The element an expectation is about, when it has one (a `fits` check and `urlIs` are about the page; `axeRulePasses` about a region at most). */
export declare function measureSubjectOf(expectation: PageMeasureExpectation): PageMeasureLocator | undefined;
export declare const SIGNED_IN_MEASURE_REASONS: readonly ["proven", "check_shape", "app_did_not_start", "egress_attempted", "sign_in_failed", "policy_mismatch", "unknown_policy_term", "needs_sign_in", "assertion_not_run", "candidate_fails", "passes_without_the_change", "canary_not_caught", "canary_not_run", "no_role_contrast", "review_disagrees", "review_not_asked", "review_not_set_up", "review_gave_up"];
export type SignedInMeasureReason = (typeof SIGNED_IN_MEASURE_REASONS)[number];
export type SignedInMeasureStatus = "proven" | "not_proven" | "couldnt_check";
/** The fixed sentences: rung 3's where the reason is rung 3's, BV1's where it is a measure rule's. No page text, account or value of the run is in one. */
export declare const SIGNED_IN_MEASURE_WORDS: Readonly<Record<SignedInMeasureReason, string>>;
export type SignedInMeasureProof = Readonly<{
    status: SignedInMeasureStatus;
    reason: SignedInMeasureReason;
    sentence: string; /** The checks of the witnesses, for a proven result. */
    checkIds?: string[];
}>;
export type SignedInMeasureProofInput = Readonly<{
    /** The unit of the approved plan's frozen checks, or undefined when they are not the shape the rule needs. */
    unit: SignedInMeasureUnit | undefined;
    /** The plan's checks the unit was made of (for the policy's terms: a colour word or a screen-size name it does not define). */
    checks: readonly SignedInMeasureCheck[];
    base: SignedInMeasureSide;
    candidate: SignedInMeasureSide;
    reviews: readonly PageMeasureReviewVerdict[] | undefined;
    /** The builder's and the planner's model-call ids: their word never counts as a review. */
    notReviewers: readonly string[];
    policy: PageMeasurePolicy;
}>;
/** The proof of one requirement from the two sides of one signed-in measure run. Pure. See the top of this file for the seven rules. */
export declare function signedInMeasureProofOf(input: SignedInMeasureProofInput): SignedInMeasureProof;
/** What lane BV4's reviewer is sent for a signed-in measure unit: BV1's review input, each check and each read with its role. Numbers, enums and the plan's own words only. */
export declare function signedInMeasureReviewInputOf(input: {
    unit: SignedInMeasureUnit;
    checks: readonly SignedInMeasureCheck[];
    base: SignedInMeasureSide;
    candidate: SignedInMeasureSide;
    policy: PageMeasurePolicy;
}): PageMeasureReviewInput;
/**
 * One row per signed-in measure unit, as the worker's runner kept it: both sides (numbers, booleans and enums per role; never page text), or the fixed reason the unit could not run. Read back only through this schema, and only for
 * the measure checks the broker sent (`signedInMeasuresFor`). `signIn` is REQUIRED on a "ran" row, as on a page unit's row: a stand-in run never reads as the app's own sign-in.
 */
export declare const SignedInMeasureUnitRowSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
            policyId: z.ZodOptional<z.ZodString>;
            roles: z.ZodRecord<z.ZodString, z.ZodObject<{
                signIn: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                }>;
                measures: z.ZodRecord<z.ZodString, z.ZodObject<{
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                    side: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        result: z.ZodLiteral<"pass">;
                        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            type: z.ZodLiteral<"absent">;
                            what: z.ZodEnum<{
                                element: "element";
                                page: "page";
                                step_target: "step_target";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"flag">;
                            value: z.ZodBoolean;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colour">;
                            colour: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colourPair">;
                            subject: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"contrast">;
                            foreground: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            background: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"number">;
                            value: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"keyword">;
                            value: z.ZodString;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"boxes">;
                            subject: z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodOptional<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>;
                            viewport: z.ZodObject<{
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"overflow">;
                            scrollWidth: z.ZodNumber;
                            clientWidth: z.ZodNumber;
                            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"axe">;
                            violations: z.ZodNumber;
                            incomplete: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"focusTrap">;
                            stayedInside: z.ZodBoolean;
                            wrapped: z.ZodBoolean;
                            escapeClosed: z.ZodBoolean;
                            focusReturned: z.ZodBoolean;
                        }, z.core.$strict>], "type">>;
                    }, z.core.$strict>, z.ZodObject<{
                        result: z.ZodLiteral<"fail">;
                        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            type: z.ZodLiteral<"absent">;
                            what: z.ZodEnum<{
                                element: "element";
                                page: "page";
                                step_target: "step_target";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"flag">;
                            value: z.ZodBoolean;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colour">;
                            colour: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colourPair">;
                            subject: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"contrast">;
                            foreground: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            background: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"number">;
                            value: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"keyword">;
                            value: z.ZodString;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"boxes">;
                            subject: z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodOptional<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>;
                            viewport: z.ZodObject<{
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"overflow">;
                            scrollWidth: z.ZodNumber;
                            clientWidth: z.ZodNumber;
                            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"axe">;
                            violations: z.ZodNumber;
                            incomplete: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"focusTrap">;
                            stayedInside: z.ZodBoolean;
                            wrapped: z.ZodBoolean;
                            escapeClosed: z.ZodBoolean;
                            focusReturned: z.ZodBoolean;
                        }, z.core.$strict>], "type">>;
                    }, z.core.$strict>, z.ZodObject<{
                        result: z.ZodLiteral<"could_not_check">;
                        reason: z.ZodEnum<{
                            not_run: "not_run";
                            needs_sign_in: "needs_sign_in";
                            app_not_started: "app_not_started";
                            page_not_painted: "page_not_painted";
                            unstable_read: "unstable_read";
                            animation_running: "animation_running";
                            fonts_not_loaded: "fonts_not_loaded";
                            matches_differ: "matches_differ";
                            no_single_colour: "no_single_colour";
                            not_opaque: "not_opaque";
                            step_not_actionable: "step_not_actionable";
                            out_of_time: "out_of_time";
                            unparsed_value: "unparsed_value";
                            canvas_content: "canvas_content";
                        }>;
                    }, z.core.$strict>], "result">;
                    canary: z.ZodOptional<z.ZodEnum<{
                        not_run: "not_run";
                        caught: "caught";
                        not_caught: "not_caught";
                    }>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            egressAttempts: z.ZodNumber;
        }, z.core.$strict>;
        candidate: z.ZodObject<{
            app: z.ZodEnum<{
                ready: "ready";
                app_did_not_start: "app_did_not_start";
                time_limit: "time_limit";
            }>;
            policyId: z.ZodOptional<z.ZodString>;
            roles: z.ZodRecord<z.ZodString, z.ZodObject<{
                signIn: z.ZodEnum<{
                    ok: "ok";
                    failed: "failed";
                }>;
                measures: z.ZodRecord<z.ZodString, z.ZodObject<{
                    viewport: z.ZodObject<{
                        width: z.ZodNumber;
                        height: z.ZodNumber;
                    }, z.core.$strict>;
                    side: z.ZodDiscriminatedUnion<[z.ZodObject<{
                        result: z.ZodLiteral<"pass">;
                        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            type: z.ZodLiteral<"absent">;
                            what: z.ZodEnum<{
                                element: "element";
                                page: "page";
                                step_target: "step_target";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"flag">;
                            value: z.ZodBoolean;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colour">;
                            colour: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colourPair">;
                            subject: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"contrast">;
                            foreground: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            background: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"number">;
                            value: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"keyword">;
                            value: z.ZodString;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"boxes">;
                            subject: z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodOptional<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>;
                            viewport: z.ZodObject<{
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"overflow">;
                            scrollWidth: z.ZodNumber;
                            clientWidth: z.ZodNumber;
                            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"axe">;
                            violations: z.ZodNumber;
                            incomplete: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"focusTrap">;
                            stayedInside: z.ZodBoolean;
                            wrapped: z.ZodBoolean;
                            escapeClosed: z.ZodBoolean;
                            focusReturned: z.ZodBoolean;
                        }, z.core.$strict>], "type">>;
                    }, z.core.$strict>, z.ZodObject<{
                        result: z.ZodLiteral<"fail">;
                        reads: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                            type: z.ZodLiteral<"absent">;
                            what: z.ZodEnum<{
                                element: "element";
                                page: "page";
                                step_target: "step_target";
                            }>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"flag">;
                            value: z.ZodBoolean;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colour">;
                            colour: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"colourPair">;
                            subject: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"contrast">;
                            foreground: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                            background: z.ZodObject<{
                                r: z.ZodNumber;
                                g: z.ZodNumber;
                                b: z.ZodNumber;
                                alpha: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"number">;
                            value: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"keyword">;
                            value: z.ZodString;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"boxes">;
                            subject: z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                            other: z.ZodOptional<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>;
                            viewport: z.ZodObject<{
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"overflow">;
                            scrollWidth: z.ZodNumber;
                            clientWidth: z.ZodNumber;
                            inside: z.ZodArray<z.ZodNullable<z.ZodObject<{
                                x: z.ZodNumber;
                                y: z.ZodNumber;
                                width: z.ZodNumber;
                                height: z.ZodNumber;
                            }, z.core.$strict>>>;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"axe">;
                            violations: z.ZodNumber;
                            incomplete: z.ZodNumber;
                        }, z.core.$strict>, z.ZodObject<{
                            type: z.ZodLiteral<"focusTrap">;
                            stayedInside: z.ZodBoolean;
                            wrapped: z.ZodBoolean;
                            escapeClosed: z.ZodBoolean;
                            focusReturned: z.ZodBoolean;
                        }, z.core.$strict>], "type">>;
                    }, z.core.$strict>, z.ZodObject<{
                        result: z.ZodLiteral<"could_not_check">;
                        reason: z.ZodEnum<{
                            not_run: "not_run";
                            needs_sign_in: "needs_sign_in";
                            app_not_started: "app_not_started";
                            page_not_painted: "page_not_painted";
                            unstable_read: "unstable_read";
                            animation_running: "animation_running";
                            fonts_not_loaded: "fonts_not_loaded";
                            matches_differ: "matches_differ";
                            no_single_colour: "no_single_colour";
                            not_opaque: "not_opaque";
                            step_not_actionable: "step_not_actionable";
                            out_of_time: "out_of_time";
                            unparsed_value: "unparsed_value";
                            canvas_content: "canvas_content";
                        }>;
                    }, z.core.$strict>], "result">;
                    canary: z.ZodOptional<z.ZodEnum<{
                        not_run: "not_run";
                        caught: "caught";
                        not_caught: "not_caught";
                    }>>;
                }, z.core.$strict>>;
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
export type SignedInMeasureUnitRow = z.infer<typeof SignedInMeasureUnitRowSchema>;
/**
 * The index a signed-in measure unit is counted at against `SIGNED_IN_UNITS_MAX`: AFTER the page units (each unit starts the app on both sides, and one task runs at most that many, page and measure units together). The worker and
 * the proof count the same way, so a unit the worker did not run for the cap reads `too_many_checks` on both.
 */
export declare const signedInMeasureUnitIndexOf: (pageUnits: number, index: number) => number;
/** Why a requirement's signed-in measure verdict reads as it does: the rule's own reason, a row's not-run reason, or this wiring's. Two of the rule's reasons share a name with rung 3's and not its words, so they are renamed here. */
export type SignedInMeasureRequirementReason = Exclude<SignedInMeasureReason, "check_shape" | "assertion_not_run"> | "measure_check_shape" | "measure_not_run" | "measure_too_many" | "measure_no_verdict" | `measure_row_${SignedInRowNotRunReason}`;
/** `reason` may also be the ledger's (P1: a unit no run took says why), whose words are rung 3's (`signedInProofWords`). */
export interface SignedInMeasureRequirementVerdict {
    claimId: string;
    result: ScenarioProofResult;
    reason: SignedInMeasureRequirementReason | LedgerVerdictReason; /** The checks of the witnesses, for a proven verdict. */
    checkIds?: string[];
    signIn?: SignInMark;
}
/** Whether a reason is one of a signed-in measure verdict's ONLY (the rule's measure reasons, and this wiring's); a reason rung 3 has too (`sign_in_failed`, `candidate_fails`) is rung 3's, with the same words. */
export declare const isSignedInMeasureRequirementReason: (reason: string) => reason is SignedInMeasureRequirementReason;
/** The fixed sentence of a signed-in measure verdict. No page text, account or value of the run is in one. */
export declare function signedInMeasureProofWords(reason: SignedInMeasureRequirementReason): string;
export interface SignedInMeasureRequirementInput {
    /** The approved plan's signed-in measure checks (frozen with its digest). */
    checks: readonly SignedInMeasureCheck[] | undefined;
    claims: ReadonlyArray<{
        claimId: string;
        text: string;
    }>;
    /** How many page units (rung 3's `signedInUnitsOf`) the plan has: they are run first, and count against the same cap. */
    pageUnits: number;
    /** The worker's rows, already read for exactly this code and exactly these checks; undefined: none were kept (every unit reads "Couldn't check"). */
    rows: readonly SignedInMeasureUnitRow[] | undefined;
    reviews: readonly PageMeasureReviewVerdict[] | undefined;
    notReviewers: readonly string[];
    policy: PageMeasurePolicy;
}
/** BVW2: a measure unit as the signed-in runner takes it (a `SignedInUnit` with no page assertions or role checks, and the unit's measure assertions): one run of the runner per unit, every role signed in on both sides. */
export declare function signedInMeasureRunUnitOf(unit: SignedInMeasureUnit): SignedInUnit;
/**
 * One verdict per requirement a signed-in measure check is linked to, in the order of `claims`. A unit of the wrong shape, past the cap (counted after the page units), with no row, or with a row that did not run reads "Couldn't
 * check" with its reason; Proven only through `signedInMeasureProofOf` (both sides measured, the role contrast on the same route after the same steps, every canary caught, an agreeing independent review). Pure.
 */
export declare function signedInMeasureRequirementProofOf(input: SignedInMeasureRequirementInput): SignedInMeasureRequirementVerdict[];
/** The review input of every requirement whose verdict waits on the review alone (the rule reads it `review_not_asked` with no review), in the order of `claims`. Pure. */
export declare function signedInMeasureReviewInputsOf(input: Omit<SignedInMeasureRequirementInput, "reviews" | "notReviewers">): PageMeasureReviewInput[];
