import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";
import { DECISION_FOCUS_PARAM } from "@agentx/contracts/web";

/** The card id the address names (`?decision=<card id>`), when it names one. */
export function useFocusedDecisionId(): string | undefined {
 return new URLSearchParams(useLocation().search).get(DECISION_FOCUS_PARAM) ?? undefined;
}
/**
 * Takes `?decision=<card id>` out of the address once that decision is settled, so a stale id is not left behind (it would outline and scroll to the card again if it came back).
 * It replaces the entry, never adds one, and keeps every other part of the address. Does nothing when the address names no card.
 */
export function useDropDecisionFocus(): () => void {
 const location = useLocation(), navigate = useNavigate();
 const { pathname, search, hash } = location;
 return useCallback(() => {
  const params = new URLSearchParams(search);
  if (!params.has(DECISION_FOCUS_PARAM)) return;
  params.delete(DECISION_FOCUS_PARAM);
  const rest = params.toString();
  void navigate({ pathname, search: rest === "" ? "" : "?" + rest, hash }, { replace: true });
 }, [navigate, pathname, search, hash]);
}
