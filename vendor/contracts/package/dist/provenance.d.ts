import { z } from "zod";
/** Who last set a project setting. Absent means `person`: a project that predates origins was typed by a person, so nothing replaces it silently. */
export declare const SETTING_ORIGINS: readonly ["person", "agent", "file"];
export declare const SettingOriginSchema: z.ZodEnum<{
    file: "file";
    agent: "agent";
    person: "person";
}>;
export type SettingOrigin = z.infer<typeof SettingOriginSchema>;
/** Text with every hidden character removed. */
export declare function withoutHiddenCharacters(text: string): string;
export declare const PROVENANCE_KINDS: readonly ["file", "ci", "readme", "manifest", "connector", "inferred", "person"];
export type ProvenanceKind = (typeof PROVENANCE_KINDS)[number];
/** The kinds that name a place in a repository's files; the broker re-reads that place to check the citation. */
export declare const FILE_PROVENANCE_KINDS: readonly ProvenanceKind[];
export declare const PROVENANCE_QUOTE_MAX = 200;
export declare const PROVENANCE_NOTE_MAX = 500;
export declare const PROVENANCE_PER_ITEM_MAX = 8;
/**
 * One place a proposed value came from. A file citation names the repository, the commit and the path (and usually a line and a short quote), so the
 * broker can re-read `repo@commit:path` and confirm the quote is there. An `inferred` or `connector` citation has no place to re-read, so it must say
 * in `note` what the value was concluded from.
 */
export declare const ProvenanceSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        file: "file";
        manifest: "manifest";
        connector: "connector";
        person: "person";
        ci: "ci";
        readme: "readme";
        inferred: "inferred";
    }>;
    repo: z.ZodOptional<z.ZodString>;
    commit: z.ZodOptional<z.ZodString>;
    path: z.ZodOptional<z.ZodString>;
    line: z.ZodOptional<z.ZodNumber>;
    quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
    note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
}, z.core.$strict>;
export type Provenance = z.infer<typeof ProvenanceSchema>;
export declare const PROPOSAL_CONFIDENCE: readonly ["high", "medium", "low"];
export declare const ProposalConfidenceSchema: z.ZodEnum<{
    low: "low";
    medium: "medium";
    high: "high";
}>;
/**
 * How much a person's say matters for applying one proposed item:
 * `safe` a maintainer may apply it; `needs_admin` an admin (and a fresh sign-in) must; `needs_second_person` a second person must also approve;
 * `flagged` it is shown and never proposed as a value (for example a `curl ... | sh` line).
 */
export declare const PROPOSAL_RISKS: readonly ["safe", "needs_admin", "needs_second_person", "flagged"];
export declare const ProposalRiskSchema: z.ZodEnum<{
    flagged: "flagged";
    safe: "safe";
    needs_admin: "needs_admin";
    needs_second_person: "needs_second_person";
}>;
export type ProposalRisk = z.infer<typeof ProposalRiskSchema>;
/**
 * `Proposed<T>`: a value with the places it came from. At least one citation is required (the broker drops an item without one), so a model cannot
 * propose a value from nowhere.
 */
export declare function proposedSchema<Value extends z.ZodType>(value: Value): z.ZodObject<{
    id: z.ZodString;
    value: Value;
    from: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            file: "file";
            manifest: "manifest";
            connector: "connector";
            person: "person";
            ci: "ci";
            readme: "readme";
            inferred: "inferred";
        }>;
        repo: z.ZodOptional<z.ZodString>;
        commit: z.ZodOptional<z.ZodString>;
        path: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
        quote: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
        note: z.ZodOptional<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>>;
    }, z.core.$strict>>;
    confidence: z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>;
    risk: z.ZodEnum<{
        flagged: "flagged";
        safe: "safe";
        needs_admin: "needs_admin";
        needs_second_person: "needs_second_person";
    }>;
}, z.core.$strict>;
export type Proposed<Value> = {
    id: string;
    value: Value;
    from: Provenance[];
    confidence: z.infer<typeof ProposalConfidenceSchema>;
    risk: ProposalRisk;
};
