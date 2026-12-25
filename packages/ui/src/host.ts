import { createContext, createElement, useContext, type ReactNode } from "react";
import type { RealtimeTokenResponse } from "@agentx/contracts/web";
export type ApiMethod = "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE";
export interface ApiRequest { method: ApiMethod; path: string; body?: unknown; headers?: Record<string, string>; retry?: "never" }
export interface ApiResponse { status: number; body: unknown }
export interface ApiTransport { request(input: ApiRequest): Promise<ApiResponse> }
export interface RealtimeSocket {
 onOpen(listener: () => void): () => void;
 onMessage(listener: (data: unknown) => void): () => void;
 onClose(listener: () => void): () => void;
 onError(listener: () => void): () => void;
 send(data: string): void;
 close(): void;
}
export interface AppHost {
 viewport?: { width(): number; subscribe(listener: () => void): () => void };
 kind: "web" | "desktop";origin: string;transport: ApiTransport;
 realtimeToken(): Promise<RealtimeTokenResponse>;
 // RULING Q14: routing and socket construction stay in the platform bridge, including desktop hosts.
 currentPath(): string;
 // RULING Q29: optional platform title bridge; shared screens never read document.title.
 setTitle?(title: string): void;
 // Lane A: explicit clipboard delivery of an in-memory private invite link.
 copyText?(text: string): Promise<void>;
 openSocket(url: string, protocols: string[]): RealtimeSocket;
 openExternal(this: void, url: string): void;navigate(url: string): void;
 saveFile(name: string, data: Blob): void;
 signIn(this: void, returnPath: string, options?: { /** The app moved to sign in by itself (a first visit, an ended session): it opens the app's own sign-in page with the reason, never a provider. */ automatic?: boolean; /** "Sign in to join": the invite the join page looked up (lookUpInvite) picks the company, on Cloud's server. */ join?: boolean; /** L4-SIGNIN: the sign-in page's own button for one method ("Sign in with Slack" / "Sign in with GitHub"). */ method?: "slack" | "github"; /** L4-SIGNIN: "Use a different workspace": sign in with no remembered Slack workspace, and forget it. */ differentWorkspace?: boolean; /** With `method: "github"`: GitHub shows its account chooser (after "Use another sign-in method"). */ chooseAccount?: boolean }): void;
 /** #26: sign in again in a small window, so the page stays as it is. Resolves "signed-in" when the window finished a sign-in, "cancelled" when it was closed first, "blocked" when the browser would not open it. Absent: the app moves to the sign-in page instead. */
 signInInPlace?(this: void): Promise<"signed-in" | "cancelled" | "blocked">;
 /** Ends this sign-in and goes to the sign-in page. `next: "switch"`: the page says to choose another way; `next: "github"`: it then starts Sign in with GitHub. */
 signOut(this: void, options?: { next?: "switch" | "github" }): Promise<void>;
 /** The sign-in the last sign-out asked for (read once; "github" after "Sign in with GitHub instead"), or undefined. Absent on a host with one way to sign in. */
 pendingSignIn?(this: void): "github" | undefined;
 /** S3 "Have an invite?": opens the join page for an invite token the person pasted (already checked by the page), the same page the invite link opens. Absent on a host without invite links. */
 openInviteLink?(this: void, token: string): void;
 /** S10: the provider ("slack" or "github") the sign-in that just ended used, read once, so the signed-out page can say that provider stays signed in in this browser. Absent: no note. */
 signedOutFrom?(this: void): "slack" | "github" | undefined;
 /** S6: what Code refused in the last sign-in of this browser's join, kept on its join ticket by Cloud's server: the company, the invited address masked, and the verified address that signed in (named on a wrong-email refusal only). Undefined: nothing kept, so the page has its fixed words. */
 joinProblem?(this: void): Promise<{ kind: "mismatch" | "unverified" | "elsewhere"; companyName: string; invitedEmail: string; signedInEmail?: string } | undefined>;
 /** Where this page runs: a label for a non-production environment ("Beta"; none on production), whether the `/rovara link` Slack command is installed here, and the address of the "Request access" form when this deployment sets its own. Absent: no label, no command, the default form. */
 environment?(this: void): { label?: string; slackLinkCommand?: boolean; requestAccessUrl?: string; publicEntry?: boolean; publicHelp?: boolean };
 /** Whether the server now serves a newer build of this app than the page loaded (its small `/app/version` answer, a few minutes apart). Absent on a host with no such server (desktop). Never throws: any failure is "no". */
 newerAppAvailable?(this: void): Promise<boolean>;
 /** L4-SIGNIN: which sign-in buttons Code offers (Slack, GitHub); undefined when that cannot be read, and the page then shows its one plain Sign in button. Absent on a host with one button. */
 signInOffer?(this: void): Promise<{ slack: boolean; github: boolean } | undefined>;
 /** L4-SIGNIN: the Slack workspace id this browser last signed in with (a non-sensitive id kept only here), or undefined. */
 lastWorkspace?(this: void): string | undefined;
 /** L4-SIGNIN: once signed in, keeps the Slack workspace of this sign-in as the browser's last workspace. Never throws. */
 rememberSignInWorkspace?(this: void): Promise<void>;
 /** The join page (DEC 253z): looks up the invite link this page was opened with, on Cloud's server. Undefined when the link can't be used. Absent on a host without invite links. */
 lookUpInvite?(this: void): Promise<{ companyName: string } | undefined>;
 storage: { get(key: string): string | undefined;set(key: string, value: string): void };
 features: { admin: boolean };
}
const Context = createContext<AppHost | undefined>(undefined);
export function AppHostProvider({ host, children }: { host: AppHost; children: ReactNode }) { return createElement(Context.Provider, { value: host }, children); }
export function useAppHost(): AppHost { const host = useContext(Context);if (host === undefined) throw new Error("Rovara's host is unavailable.");return host; }
