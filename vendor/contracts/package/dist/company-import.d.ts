import { z } from "zod";
/** The most members one import (or undo) reads and writes. More refuses the whole run, never a partial copy. */
export declare const COMPANY_IMPORT_MEMBERS_MAX = 200;
/** Why a person is left as they are. Each is shown with their id. */
export declare const CompanyImportSkipReasonSchema: z.ZodEnum<{
    merged: "merged";
    removed: "removed";
    already_member: "already_member";
    banned: "banned";
    sign_in_revoked: "sign_in_revoked";
    removed_in_code: "removed_in_code";
    changed_since_import: "changed_since_import";
}>;
/** Why the whole run is refused. Nothing is written. */
export declare const CompanyImportRefusalSchema: z.ZodEnum<{
    unknown_role: "unknown_role";
    member_of_another_company: "member_of_another_company";
    unreadable_record: "unreadable_record";
    no_longer_member: "no_longer_member";
}>;
export declare const CompanyImportPreviewSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        import: "import";
        undo: "undo";
    }>;
    companyId: z.ZodString;
    ready: z.ZodBoolean;
    refusal: z.ZodOptional<z.ZodEnum<{
        unreadable: "unreadable";
        no_open_company: "no_open_company";
        too_many_members: "too_many_members";
        no_owner: "no_owner";
        built_in_company: "built_in_company";
    }>>;
    company: z.ZodEnum<{
        write: "write";
        exists: "exists";
        delete: "delete";
        keep: "keep";
    }>;
    members: z.ZodArray<z.ZodObject<{
        personId: z.ZodString;
        role: z.ZodEnum<{
            member: "member";
            owner: "owner";
            admin: "admin";
        }>;
    }, z.core.$strict>>;
    skipped: z.ZodArray<z.ZodObject<{
        personId: z.ZodString;
        reason: z.ZodEnum<{
            merged: "merged";
            removed: "removed";
            already_member: "already_member";
            banned: "banned";
            sign_in_revoked: "sign_in_revoked";
            removed_in_code: "removed_in_code";
            changed_since_import: "changed_since_import";
        }>;
        survivorId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    refused: z.ZodArray<z.ZodObject<{
        personId: z.ZodString;
        reason: z.ZodEnum<{
            unknown_role: "unknown_role";
            member_of_another_company: "member_of_another_company";
            unreadable_record: "unreadable_record";
            no_longer_member: "no_longer_member";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type CompanyImportPreview = z.infer<typeof CompanyImportPreviewSchema>;
