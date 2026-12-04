import { z } from "zod";
/** A fixed prefix, so a leaked code is recognisable (secret scanners, logs, chat). */
export declare const COMPANY_INVITE_CODE_PREFIX = "rvinv_";
export declare const CompanyInviteCodeHashSchema: z.ZodString;
/** The opaque id an operator lists and revokes by: the first 16 hex characters of the hash. */
export declare const CompanyInviteCodeIdSchema: z.ZodString;
export declare const CompanyInviteExpiryHoursSchema: z.ZodNumber;
/** The longest code the create route reads; anything longer is the same uniform refusal. */
export declare const COMPANY_INVITE_CODE_MAX = 128;
export declare function companyInviteCodeHash(code: string): string;
export declare const companyInviteCodeId: (hash: string) => string;
/** A new code, its hash and its id. Only the caller that made it ever holds the code. */
export declare function newCompanyInviteCode(): {
    code: string;
    codeHash: string;
    codeId: string;
};
/** What an operator's list shows for one code: never the code, never the full hash. */
export declare const CompanyInviteViewSchema: z.ZodObject<{
    codeId: z.ZodString;
    status: z.ZodEnum<{
        expired: "expired";
        used: "used";
        revoked: "revoked";
        live: "live";
    }>;
    expiresAt: z.ZodISODateTime;
    createdAt: z.ZodISODateTime;
    usedAt: z.ZodOptional<z.ZodISODateTime>;
    revokedAt: z.ZodOptional<z.ZodISODateTime>;
}, z.core.$strict>;
export type CompanyInviteView = z.infer<typeof CompanyInviteViewSchema>;
export declare const CompanyInviteListSchema: z.ZodObject<{
    invites: z.ZodArray<z.ZodObject<{
        codeId: z.ZodString;
        status: z.ZodEnum<{
            expired: "expired";
            used: "used";
            revoked: "revoked";
            live: "live";
        }>;
        expiresAt: z.ZodISODateTime;
        createdAt: z.ZodISODateTime;
        usedAt: z.ZodOptional<z.ZodISODateTime>;
        revokedAt: z.ZodOptional<z.ZodISODateTime>;
    }, z.core.$strict>>;
    more: z.ZodBoolean;
    selfServe: z.ZodEnum<{
        open: "open";
        closed: "closed";
    }>;
}, z.core.$strict>;
export type CompanyInviteList = z.infer<typeof CompanyInviteListSchema>;
/** A self-serve company's name: trimmed, NFC, 1 to 80 characters, no control or invisible formatting characters (bidirectional overrides included). */
export declare const CompanySelfServeNameSchema: z.ZodString;
/** `POST /v1/dev/company`: the person's new company's name and an operator's invite code. */
export declare const CompanySelfCreateBodySchema: z.ZodObject<{
    name: z.ZodString;
    inviteCode: z.ZodOptional<z.ZodUnknown>;
}, z.core.$strict>;
export declare const CompanySelfCreateResponseSchema: z.ZodObject<{
    companyId: z.ZodString;
    companyName: z.ZodString;
    companyRole: z.ZodLiteral<"owner">;
}, z.core.$strict>;
export type CompanySelfCreateResponse = z.infer<typeof CompanySelfCreateResponseSchema>;
/** The fixed answers of `POST /v1/dev/company`. Never anything the request carried. */
export declare const COMPANY_SELF_CREATE_TEXT: {
    /** 403, for every code problem (unknown, used, revoked, expired, malformed) and while self-serve is closed. */
    readonly refused: "This invite code can't be used. Ask the Rovara team for a new one.";
    /** 409, for a person with a company membership, live or ended. */
    readonly alreadyMember: "You're already in a company.";
    /** 429. */
    readonly rateLimited: "Too many tries. Wait an hour and try again.";
    /** 400. */
    readonly badName: "Give your company a name of 1 to 80 characters.";
};
/**
 * DEC 254h: an invite link's single-use secret. The broker makes one with each company pre-approval and answers it ONCE; only its SHA-256 is
 * stored (in the company's own partition, bound to that pre-approval). Sign-in spends it, whatever the sign-in method, in the one transaction
 * that writes the membership. A fixed prefix, so a leaked one is recognisable.
 */
export declare const COMPANY_INVITE_LINK_PREFIX = "rvlink_";
/** The longest `invite=` value sign-in reads; a longer one is refused before anything is stored. */
export declare const COMPANY_INVITE_LINK_MAX = 256;
/** A new link secret (24 random bytes: 192 bits, URL-safe) and its hash. Only the caller that made it ever holds the secret. */
export declare function newCompanyInviteLink(): {
    secret: string;
    secretHash: string;
};
/** `POST /v1/dev/company/preapprovals`'s answer: the link secret, shown once, and when it (and its pre-approval) ends. */
export declare const CompanyPreapprovalCreatedSchema: z.ZodObject<{
    ok: z.ZodLiteral<true>;
    invite: z.ZodObject<{
        secret: z.ZodString;
        expiresAt: z.ZodISODateTime;
    }, z.core.$strict>;
}, z.core.$strict>;
export type CompanyPreapprovalCreated = z.infer<typeof CompanyPreapprovalCreatedSchema>;
/**
 * #1647: a company's pre-approvals (its invites), as `GET /v1/dev/company/preapprovals` answers them to a live owner or admin of that company.
 * Rovara keeps only the SHA-256 of each invited email (`companyInviteEmailHash`), so the list names an invite by that hash, never by the email;
 * a person who knows the email finds it by hashing it the same way. The link's secret and its hash are never listed.
 */
export declare const COMPANY_PREAPPROVALS_PATH = "/v1/dev/company/preapprovals";
export declare const CompanyInviteEmailHashSchema: z.ZodString;
/** The hash an invite is stored and named by: SHA-256 of the email, trimmed and lower-cased (the sign-in table's email index, store.ts emailIndexKey). */
export declare function companyInviteEmailHash(email: string): string;
export declare const CompanyPreapprovalViewSchema: z.ZodObject<{
    emailHash: z.ZodString;
    role: z.ZodEnum<{
        member: "member";
        admin: "admin";
    }>;
    status: z.ZodEnum<{
        expired: "expired";
        used: "used";
        pending: "pending";
        withdrawn: "withdrawn";
    }>;
    expiresAt: z.ZodISODateTime;
    createdAt: z.ZodISODateTime;
    usedAt: z.ZodOptional<z.ZodISODateTime>;
}, z.core.$strict>;
export type CompanyPreapprovalView = z.infer<typeof CompanyPreapprovalViewSchema>;
/** At most 100 invites; `more` says there are others not shown. */
export declare const CompanyPreapprovalListSchema: z.ZodObject<{
    invites: z.ZodArray<z.ZodObject<{
        emailHash: z.ZodString;
        role: z.ZodEnum<{
            member: "member";
            admin: "admin";
        }>;
        status: z.ZodEnum<{
            expired: "expired";
            used: "used";
            pending: "pending";
            withdrawn: "withdrawn";
        }>;
        expiresAt: z.ZodISODateTime;
        createdAt: z.ZodISODateTime;
        usedAt: z.ZodOptional<z.ZodISODateTime>;
    }, z.core.$strict>>;
    more: z.ZodBoolean;
}, z.core.$strict>;
export type CompanyPreapprovalList = z.infer<typeof CompanyPreapprovalListSchema>;
