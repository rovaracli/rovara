import { z } from "zod";
/** What a company has until its owners or admins change it: people are recognised by their confirmed work email. */
export declare const DEFAULT_AUTO_LINK_BY_EMAIL = true;
/**
 * What `GET /v1/app/org/identity-linking` answers (a live company owner or admin only). `revision` is 0 while the company has never saved (the default shows: on); a save names the revision it opened.
 * `changedBy` and `changedAt` are absent until the first save.
 */
export declare const IdentityLinkingSettingViewSchema: z.ZodObject<{
    autoLinkByEmail: z.ZodBoolean;
    revision: z.ZodNumber;
    changedBy: z.ZodOptional<z.ZodString>;
    changedAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type IdentityLinkingSettingView = z.infer<typeof IdentityLinkingSettingViewSchema>;
/** `PUT /v1/app/org/identity-linking`: the one switch. A request id seen before changes nothing twice; a different `expectedRevision` than the stored one is `CHANGE_STALE`. */
export declare const IdentityLinkingSettingSaveRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    autoLinkByEmail: z.ZodBoolean;
}, z.core.$strict>;
export type IdentityLinkingSettingSaveRequest = z.infer<typeof IdentityLinkingSettingSaveRequestSchema>;
/** The words of the setting (design section 8) and the fixed refusals of its routes. Nothing a caller sent is echoed. */
export declare const IDENTITY_LINKING_SETTING_WORDS: {
    readonly label: "Recognise people by their work email";
    readonly help: "When someone asks Rovara for work from Slack or Linear, and their confirmed email there matches exactly one member of this company, Rovara treats them as that member. Owners and admins always confirm once. Turn this off to make everyone confirm once.";
    readonly offNote: "This doesn't unlink anyone. Remove links below.";
    readonly notAllowed: "Only a company owner or admin can see or change whether people are recognised by their work email.";
    readonly invalid: "Send whether to recognise people by their work email: { \"autoLinkByEmail\": true or false }, with the revision you opened.";
    readonly stale: "This changed since you opened it. Reload it and try again.";
    readonly unavailable: "Rovara couldn't read or save whether people are recognised by their work email just now. Nothing was changed. Try again in a moment.";
};
