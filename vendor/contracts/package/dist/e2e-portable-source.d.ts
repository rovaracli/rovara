export type E2EPortableExportKind = "callable" | "data" | "unresolved";
export type E2EPortableSourceInspection = Readonly<{
    parseable: boolean;
    exports: readonly Readonly<{
        name: string;
        kind: E2EPortableExportKind;
    }>[];
}>;
/** Bounded AST-only capability classification; it never loads or evaluates candidate code. */
export declare function inspectE2EPortableSource(source: string, path: string): E2EPortableSourceInspection;
