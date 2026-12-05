// Guided onboarding PR 11 (design 3d): "Connect Linear" and what Linear's return came back with (`linear=<word>`; the outcome is kept by Cloud's server).
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { useAppHost } from "../../host.js";
import { isLinearAuthorizeUrl } from "../../text/links.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { ConnectStepError } from "./ConnectStepError.js";
import "./connect.css";

/** Cloud's fixed sentence for each landing word (linear-connect.ts LINEAR_OUTCOMES). */
export const LINEAR_REFUSALS: Readonly<Record<string, string>> = Object.freeze({
 cancelled: "Linear wasn't connected. You can connect it any time.",
 start_again: "Start again from Rovara.",
 taken: "This Linear workspace is already connected to a different Rovara company.",
 other_workspace: "This company is already connected to another Linear workspace. A company owner can disconnect it first, then connect again.",
 unavailable: "Linear could not be connected just now. Start again from Rovara.",
 not_set_up: "Connecting Linear isn't set up on this Rovara yet. Ask the Rovara team.",
 not_available: "Connecting Linear isn't available yet.",
});

/** Starts Connect Linear: Cloud's server asks Code for a state, binds it to this browser, and answers Linear's consent page. Linear comes back to this page. */
export function useLinearConnect() {
 const api = useIntegrationsApi(), host = useAppHost(), [busy, setBusy] = useState(false), [error, setError] = useState<unknown>();
 async function start() {
  setBusy(true);setError(undefined);
  try { const { authorizeUrl } = await api.linearConnect();if (!isLinearAuthorizeUrl(authorizeUrl, host.origin)) throw new Error("Rovara returned an invalid Linear link.");host.navigate(authorizeUrl); }
  catch (e) { setError(e);setBusy(false); }
 }
 return { busy, error: error instanceof Error ? error.message : undefined, errorValue: error, start };
}

export function LinearConnectButton({ label = "Connect Linear", variant = "primary" }: { label?: string; variant?: "primary" | "secondary" }) {
 const connect = useLinearConnect(), host = useAppHost();
 return <><Button variant={variant} busy={connect.busy} data-testid="linear-connect" onClick={() => { void connect.start(); }}>{label}</Button>{connect.errorValue !== undefined && <ConnectStepError error={connect.errorValue} fallback="Couldn't connect Linear." testId="linear-connect-error" onSignIn={() => host.signIn(host.currentPath())} />}</>;
}

/** This sign-in's kept outcome of Linear's round trip, read once (one key, so every reader shares the one answer). A connected answer re-reads Linear's state. */
export function useLinearConnectResult(enabled: boolean) {
 const api = useIntegrationsApi(), query = useQueryClient();
 return useQuery({ queryKey: ["linear", "connect-result"], enabled, queryFn: async () => { const value = await api.linearResult();if (value.status === "connected") void query.invalidateQueries({ queryKey: ["linear"], predicate: item => item.queryKey[1] !== "connect-result" });return value; }, retry: false, staleTime: Infinity, gcTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false });
}

export function LinearConnectResult({ outcome }: { outcome: string }) {
 // Own words only: a crafted `?…=toString` must not find Object.prototype's members.
 const refusal = Object.hasOwn(LINEAR_REFUSALS, outcome) ? LINEAR_REFUSALS[outcome] : undefined;
 const result = useLinearConnectResult(outcome === "result");
 if (refusal !== undefined) return <section className="rv-connect-result" aria-label="Linear connection" data-testid="linear-refused"><p role={outcome === "cancelled" ? "status" : "alert"} data-testid="linear-refused-message"><VisibleText text={refusal} /></p>{outcome !== "not_set_up" && outcome !== "not_available" && <LinearConnectButton label="Try again" />}</section>;
 if (outcome !== "result" || result.isPending || result.isError || result.data.status === "none") return null;
 return <section className="rv-connect-result" aria-label="Linear connection"><p role="status" data-testid="linear-connected">Connected to Linear workspace <strong><VisibleText text={result.data.workspaceName} /></strong>.{result.data.reconnected ? " Reconnected." : ""}</p></section>;
}
