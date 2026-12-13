import { z } from "zod";
export declare const SIGN_UP_SETUP_ROLES_MAX: 2;
export declare const SIGN_UP_FIELDS_MAX = 4;
export declare const SIGN_UP_COMMAND_ARGS_MAX = 12;
/** The most a command may be as the one line the record keeps, and the most one run of it may take. */
export declare const SIGN_UP_COMMAND_TEXT_MAX = 1000;
export declare const SIGN_UP_COMMAND_SECONDS = 60;
/** The placeholders a command may hold. Filled per run, never written in the plan. */
export declare const SIGN_UP_PLACEHOLDERS: readonly ["{{email}}", "{{password}}", "{{role}}"];
/** An address outside the sandbox: a URL scheme, a protocol-relative address, `www.`, or an `@` (a mail address or a user at a host) once the placeholders are taken out. */
export declare function namesOutsideAddress(value: string): boolean;
/** A text that redaction would change holds something shaped like a secret (a key, a token, a password in a flag). The placeholders are taken out first: they are not secrets. */
export declare function looksLikeSecret(value: string): boolean;
/** A short command of the app's own, in the shape of a check's command: a program and its arguments, run directly, in the app's own folder. */
export declare const SignUpCommandSchema: z.ZodObject<{
    executable: z.ZodString;
    args: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type SignUpCommand = z.infer<typeof SignUpCommandSchema>;
/** The command as the one line a person reads and the record keeps: placeholders unfilled. */
export declare const signUpCommandText: (command: Pick<SignUpCommand, "executable" | "args">) => string;
declare const FieldSchema: z.ZodObject<{
    label: z.ZodString;
    value: z.ZodString;
}, z.core.$strict>;
export type SignUpField = z.infer<typeof FieldSchema>;
/** The settings the app reads for its mail server, by NAME: Rovara sets them to its fake inbox in the sandbox. Either a host (and a port) or one URL. */
export declare const SignUpMailSchema: z.ZodObject<{
    hostEnv: z.ZodOptional<z.ZodString>;
    portEnv: z.ZodOptional<z.ZodString>;
    urlEnv: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SignUpMail = z.infer<typeof SignUpMailSchema>;
export declare const SignUpRoleSetupSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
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
}, z.core.$strict>], "how">;
export type SignUpRoleSetup = z.infer<typeof SignUpRoleSetupSchema>;
/** Why a setup is not usable, as fixed codes (never the planner's text): what the plan check and the planner's revision prompt name. */
export declare const SIGN_UP_SETUP_PROBLEMS: readonly ["role_missing", "roles_not_told_apart", "mail_missing", "mail_unused"];
export type SignUpSetupProblem = (typeof SIGN_UP_SETUP_PROBLEMS)[number];
/** The plan's member: one setup per role, and the mail settings when an account must be confirmed by mail. */
export declare const SignUpSetupSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type SignUpSetup = z.infer<typeof SignUpSetupSchema>;
/**
 * What is missing or wrong in a setup that read, for the roles the plan's signed-in checks use. Fixed codes, in a fixed order. `roles_not_told_apart`: two roles that both sign up through the form and neither has a command that sets
 * its role (a fresh sign-up has the app's default role, so the admin and the member would be the same person); `mail_missing` and `mail_unused`: a confirmation by email and the mail settings do not go together. The worker runs none of these (a setup
 * with a problem is "couldn't check"), and the plan check sends the plan back once for them. Pure.
 */
export declare function signUpSetupProblems(setup: SignUpSetup | undefined, rolesUsed: readonly string[]): SignUpSetupProblem[];
/** One line per role. The same lines are the card's drawer and the plan's Markdown copy, which the coding agent and the reviewers read. */
export declare function signUpSetupLines(setup: SignUpSetup): string[];
/** The words under the section on the plan card: what approving does and does not do. */
export declare const SIGN_UP_SETUP_CARD_WORDS = "Approving this plan lets Rovara make these test accounts and run these commands inside its own sandbox, for this task only. The email and password of each account are made fresh for every run and are never in the plan. Nothing runs against your live site.";
/** What the coding agent reads under the section in the plan's Markdown copy. */
export declare const SIGN_UP_SETUP_AGENT_WORDS = "Do not edit this setup. It is frozen with the plan, and a command or a sign-up page that is not listed here is never run.";
/** The title of the group the decision card's drawer shows. */
export declare const SIGN_UP_SETUP_TITLE = "Sign-up setup for the signed-in checks";
export {};
