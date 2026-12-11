import { z } from "zod";
/** The hosted sign-in services Rovara has a stand-in for (the verifier's `HOSTED_PROVIDER_IDS` is this list). */
export declare const HOSTED_SIGN_IN_PROVIDERS: readonly ["supabase", "firebase", "auth0", "clerk"];
export type HostedSignInProvider = (typeof HOSTED_SIGN_IN_PROVIDERS)[number];
/** `by: "app"` is the app's own sign-in (its form, its session library, a session Rovara made with the app's own key). `by: "standin"` is a Rovara stand-in for a hosted service, and names it. */
export declare const SignInMarkSchema: z.ZodObject<{
    by: z.ZodEnum<{
        app: "app";
        standin: "standin";
    }>;
    provider: z.ZodOptional<z.ZodEnum<{
        supabase: "supabase";
        firebase: "firebase";
        auth0: "auth0";
        clerk: "clerk";
    }>>;
}, z.core.$strict>;
export type SignInMark = z.infer<typeof SignInMarkSchema>;
export declare const APP_SIGN_IN: SignInMark;
export declare const signInProviderName: (provider: HostedSignInProvider) => string;
/** The sentence of a proven signed-in check that signed in through a stand-in: it says so, and never that the real service was signed in to. */
export declare function signedInStandInWords(provider: HostedSignInProvider): string;
/** The words beside "Proven: signed-in browser check" for a stand-in sign-in: `(Rovara stand-in for Auth0)`, or for no named service `(Rovara stand-in for the sign-in service)`. */
export declare const standInProvenByNote: (provider: HostedSignInProvider | undefined) => string;
