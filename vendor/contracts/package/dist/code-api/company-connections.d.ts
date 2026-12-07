import { z } from "zod";
export declare const CompanyPermissionGapSchema: z.ZodObject<{
    reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export type CompanyPermissionGap = z.infer<typeof CompanyPermissionGapSchema>;
/** The company's Slack workspace (null when none). */
export declare const CompanySlackReadSchema: z.ZodObject<{
    workspace: z.ZodNullable<z.ZodObject<{
        reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        teamId: z.ZodString;
        teamName: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        state: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            connected: "connected";
            disconnected: "disconnected";
        }>>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type CompanySlackRead = z.infer<typeof CompanySlackReadSchema>;
/** The company's Linear connection: its status, and the permission gap fields at the top. */
export declare const CompanyLinearReadSchema: z.ZodObject<{
    reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    status: z.ZodEnum<{
        connected: "connected";
        disconnected: "disconnected";
        needs_reconnect: "needs_reconnect";
    }>;
    workspace: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type CompanyLinearRead = z.infer<typeof CompanyLinearReadSchema>;
/** One GitHub installation. `installationId` and an operator's `connectedBy` are present only for a company owner or admin; `reapproveUrl` is present whenever `reapprove` is. */
export declare const CompanyGithubInstallationSchema: z.ZodObject<{
    reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    installationId: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    accountLogin: z.ZodString;
    status: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        active: "active";
        suspended: "suspended";
        uninstalled: "uninstalled";
    }>>>;
    accountType: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        User: "User";
        Organization: "Organization";
    }>>>;
    connectedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, z.core.$loose>;
/** The company's GitHub installations, and the first one that is missing permissions as the gap fields at the top. */
export declare const CompanyGithubReadSchema: z.ZodObject<{
    reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    installations: z.ZodArray<z.ZodObject<{
        reapprove: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        missing: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        reapproveUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        installationId: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        accountLogin: z.ZodString;
        status: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            active: "active";
            suspended: "suspended";
            uninstalled: "uninstalled";
        }>>>;
        accountType: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            User: "User";
            Organization: "Organization";
        }>>>;
        connectedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$loose>>;
}, z.core.$loose>;
export type CompanyGithubRead = z.infer<typeof CompanyGithubReadSchema>;
export declare const COMPANY_SLACK_EXAMPLE: CompanySlackRead;
export declare const COMPANY_LINEAR_EXAMPLE: CompanyLinearRead;
export declare const COMPANY_GITHUB_EXAMPLE: CompanyGithubRead;
