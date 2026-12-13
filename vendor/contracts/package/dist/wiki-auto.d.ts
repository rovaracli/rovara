import { z } from "zod";
/** The label of the switch, on a project's wiki settings and on the new-project step. */
export declare const WIKI_AUTO_SWITCH_LABEL: "Build and keep this project's wiki up to date automatically";
/** Who may change a project's switch, as the settings show it. */
export declare const WIKI_AUTO_WHO_LINE: "Company owners and admins, and this project's admins, can change this.";
/** The question asked when a project is connected. */
export declare const WIKI_AUTO_CONNECT_QUESTION: "Build the wiki automatically?";
/** The company's default for new projects, as the company's settings show it. */
export declare const WIKI_AUTO_DEFAULT_LABEL: "Build the wiki automatically for new projects";
/** The company-level route (the app calls it as `/v1/app/company/wiki-auto`; Code serves the same path). A company owner or admin only. */
export declare const WIKI_AUTO_DEFAULT_PATH: "/v1/app/company/wiki-auto";
/** The audit actions. The record is written BEFORE the change; an act whose record cannot be written is not done. */
export declare const WIKI_AUTO_SWITCH_AUDIT: "wiki_build.auto_switched";
export declare const WIKI_AUTO_DEFAULT_AUDIT: "company.wiki_auto_default_set";
/** `POST /v1/app/projects/{project}/wiki-build/auto`: the project's switch. */
export declare const WikiAutoSwitchBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    on: z.ZodBoolean;
}, z.core.$strict>;
export type WikiAutoSwitchBody = z.infer<typeof WikiAutoSwitchBodySchema>;
/** `PUT /v1/app/company/wiki-auto`: the company's default for new projects. */
export declare const WikiAutoDefaultBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    on: z.ZodBoolean;
}, z.core.$strict>;
export type WikiAutoDefaultBody = z.infer<typeof WikiAutoDefaultBodySchema>;
/** The project's switch as the settings and the controls show it. */
export declare const WikiAutoSwitchViewSchema: z.ZodObject<{
    on: z.ZodBoolean;
    label: z.ZodLiteral<"Build and keep this project's wiki up to date automatically">;
    who: z.ZodLiteral<"Company owners and admins, and this project's admins, can change this.">;
}, z.core.$strict>;
export type WikiAutoSwitchView = z.infer<typeof WikiAutoSwitchViewSchema>;
export declare const WIKI_AUTO_WORDS: {
    readonly notAllowed: "Only company owners and admins, or this project's admins, can change whether the wiki is built and kept up to date automatically.";
    readonly companyNotAllowed: "Only company owners and admins can change whether new projects build their wiki automatically.";
    readonly unreadable: "The automatic wiki setting could not be read. Try again.";
    readonly auditUnavailable: "That could not be recorded, so nothing was changed. Try again.";
    readonly off: "Automatic wiki upkeep is off for this project, so nothing is built or rewritten by itself.";
};
