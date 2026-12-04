import { z } from "zod";
import { type ActorRef } from "./conversation.js";
import type { HostAccount } from "./plugins/common.js";
import type { ExternalAccountRef } from "./ports/policy.js";
/** An adapter's id for an outside system, such as a chat tool, a code host or a sign-in provider: lower case, digits and hyphens. */
export declare const OutsideProviderIdSchema: z.ZodString;
/** `tenant` is empty text when the system has no workspace or organisation. */
export declare const ExternalAccountRefSchema: z.ZodObject<{
    provider: z.ZodString;
    tenant: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
    accountId: z.ZodString;
}, z.core.$strict>;
type SameShape<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;
export declare const EXTERNAL_ACCOUNT_SHAPES_MATCH: SameShape<z.infer<typeof ExternalAccountRefSchema>, ExternalAccountRef>;
/** A sign-in method's id. Open: an identity adapter names its own. The built-in list is `BUILT_IN_SIGN_IN_METHODS`. */
export declare const SignInMethodIdSchema: z.ZodString;
export type SignInMethodId = z.infer<typeof SignInMethodIdSchema>;
/** The methods the hosted sign-in server has built in (`DeveloperSignInMethodSchema`). Not a limit: any id that passes `SignInMethodIdSchema` is a method. */
export declare const BUILT_IN_SIGN_IN_METHODS: readonly ["slack", "oidc", "cloud", "github", "saml"];
export declare function externalAccountOfActor(actor: ActorRef): ExternalAccountRef;
export declare function actorOfExternalAccount(account: ExternalAccountRef): ActorRef;
/** A code host login as an outside account, or undefined when the host gave no stable id (a login can be renamed, so it is not an account id). */
export declare function externalAccountOfHostAccount(provider: string, tenant: string, account: HostAccount): ExternalAccountRef | undefined;
export declare function sameExternalAccount(a: ExternalAccountRef, b: ExternalAccountRef): boolean;
/** One text for an account, for a key or a map. The parts cannot contain a NUL, so two different accounts never share one. */
export declare function externalAccountKey(account: ExternalAccountRef): string;
/** The provider the old `slackUserId` fields meant. */
export declare const LEGACY_USER_ID_PROVIDER = "slack";
/**
 * The account a shape names. The neutral `account` field wins; a shape that has only the legacy `slackUserId` is read as an account of the `slack` provider (in the workspace `legacyTenant` names, else none).
 * When both are present they must agree, else the answer is undefined: a caller never has to guess which of two different accounts was meant.
 */
export declare function readExternalAccount(fields: {
    account?: ExternalAccountRef | undefined;
    slackUserId?: string | undefined;
}, legacyTenant?: string): ExternalAccountRef | undefined;
export {};
