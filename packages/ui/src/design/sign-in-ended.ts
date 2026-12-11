// Mocks 12-11 frame 05 (Triage #7): what every page knows when the person's sign-in has ended. The shell (shell/SessionEnded.tsx) provides it; a shared design part (Button) reads it, so Approve, Merge,
// Send and every other action locks with its reason beside it without each page knowing. The page stays readable. A network drop is not this state: only the session-ended signal (api/session-ended.ts) sets it.
import { createContext, useCallback, useContext, useState } from "react";
import { useAppHost } from "../host.js";

export interface SignInEndedState {
 ended: boolean;
 /** When the page last read something (ms), so the bar can say "stopped updating at 3:42 pm". */
 endedAt: number | undefined;
}
export const SignInEndedContext = createContext<SignInEndedState>({ ended: false, endedAt: undefined });
export const useSignInEnded = (): SignInEndedState => useContext(SignInEndedContext);
/** The reason beside a locked action. */
export const SIGN_IN_AGAIN_TO_DECIDE = "Sign in again to decide.";
/** A button that stays usable while the sign-in has ended: only one marked `data-sign-in-ended="allow"` (Sign in again). Every other button locks, quiet ones too (Request changes is one), because a button that reads nothing without a sign-in is no use; links still work. */
export const keepsWorkingWhenEnded = (props: { "data-sign-in-ended"?: unknown }): boolean => props["data-sign-in-ended"] === "allow";

/** The pages that show money or secrets: the sign-in ended there is a blocking dialog, not only the bar (owner decision, mocks 12-11 no. 5). `where` is the path with its query. */
export function showsMoneyOrSecrets(where: string): boolean {
 const [path = "", query = ""] = where.split("?", 2), params = new URLSearchParams(query);
 if (/^\/app\/admin\/(money|ai-spending|waiting|connections|product-ai|sources|github)(\/|$)/u.test(path)) return true;
 if (/^\/app\/projects\/[^/]+\/?$/u.test(path)) return ["setup", "environment", "secrets"].includes(params.get("tab") ?? "");
 return /^\/app\/projects\/[^/]+\/(setup|environment|secrets)(\/|$)/u.test(path);
}

const DRAFT_PREFIX = "rovara.draft.";
/**
 * A typed draft kept on this device, keyed by what it is for (for example the task's address), so it is still there after the sign-in ended and the person came back. A box that wants it reads `draft`,
 * calls `keep` on each change and `drop` once the text was sent. A blocked store keeps nothing and never throws.
 */
export function useDeviceDraft(key: string): { draft: string; keep: (text: string) => void; drop: () => void } {
 const host = useAppHost(), name = DRAFT_PREFIX + key;
 const [draft, setDraft] = useState(() => { try { return host.storage.get(name) ?? ""; } catch { return ""; } });
 const keep = useCallback((text: string) => { setDraft(text);try { host.storage.set(name, text); } catch { /* A blocked store keeps nothing; typing still works. */ } }, [host, name]);
 const drop = useCallback(() => { keep(""); }, [keep]);
 return { draft, keep, drop };
}
