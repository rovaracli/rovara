import { z } from "zod";
export declare const COMPANY_DETAILS_PATH = "/v1/dev/company/details";
/** The rename: the company's new name, with the same rules as a new company's (1 to 80 characters, trimmed, no control or formatting characters). Nothing else is accepted. */
export declare const CompanyRenameBodySchema: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strict>;
export type CompanyRenameBody = z.infer<typeof CompanyRenameBodySchema>;
/**
 * What the read (and a rename) answers:
 *   companyId  the company's id;
 *   name       its name (null only where the company has no stored record);
 *   role       the caller's own role in it;
 *   members    how many people are in it now (removed people are not counted);
 *   membersAtLeast  true when there are more than the read counts (`members` is then a lower bound).
 */
export declare const CompanyDetailsViewSchema: z.ZodObject<{
    companyId: z.ZodString;
    name: z.ZodNullable<z.ZodString>;
    role: z.ZodEnum<{
        member: "member";
        owner: "owner";
        admin: "admin";
    }>;
    members: z.ZodNumber;
    membersAtLeast: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type CompanyDetailsView = z.infer<typeof CompanyDetailsViewSchema>;
