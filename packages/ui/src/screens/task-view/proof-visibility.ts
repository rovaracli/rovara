import { useEffect, useRef } from "react";
import type { OneTaskView } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";

const tickets = new WeakMap<OneTaskView, Map<number, string>>();
const candidate = new WeakMap<OneTaskView, string>();
export function keepProofReceipts(view: OneTaskView, body: unknown, raw: unknown) {
 if (typeof raw !== "object" || !raw || !("checked" in raw)) return;
 const checked = raw.checked;
 if (!checked || typeof checked !== "object" || !("candidate" in checked) || typeof checked.candidate !== "string" || !/^[a-f0-9]{64}$/u.test(checked.candidate)) return;
 candidate.set(view, checked.candidate.slice(0, 12));
 if (!body || typeof body !== "object" || !("proofTickets" in body) || !Array.isArray(body.proofTickets) || body.proofTickets.length > 100) return;
 if (!("proof" in raw) || !raw.proof || typeof raw.proof !== "object" || !("checks" in raw.proof) || !Array.isArray(raw.proof.checks)) return;
 const receipts = new Map<number, string>();
 for (const item of body.proofTickets as Array<{ index?: unknown; ticket?: unknown } | null>) {
  if (typeof item?.index !== "number" || typeof item.ticket !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(item.ticket)) continue;
  const sent = raw.proof.checks[item.index] as { name?: unknown; result?: unknown } | undefined, shown = view.proof.checks[item.index];
  if (shown && sent?.name === shown.name && sent.result === shown.result) receipts.set(item.index, item.ticket);
 }
 tickets.set(view, receipts);
}
export function candidateOf(view: OneTaskView) { return candidate.get(view); }

// Require continuous visibility of the named row in an active tab. Closing a disclosure,
// switching tabs or moving away clears the timer. An explicit details open counts immediately.
export function observeProofRow(row: HTMLElement, emit: () => void) {
 let timer: ReturnType<typeof setTimeout> | undefined, intersecting = false, sent = false;
 const clear = () => { clearTimeout(timer); timer = undefined; };
 const visible = () => document.visibilityState === "visible" && document.hasFocus() && row.getClientRects().length > 0 && !row.closest("[hidden],[aria-hidden=true],details:not([open])");
 const send = () => { if (!sent && visible()) { sent = true;emit(); } };
 const update = () => {
  clear();
  if (!sent && intersecting && visible()) timer = setTimeout(send, 2000);
 };
 const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(entries => {
  intersecting = entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.6);update();
 }, { threshold: 0.6 });
 const opened = (event: Event) => { if (event.isTrusted && event.target instanceof HTMLDetailsElement && event.target.open) send(); };
 observer?.observe(row);
 row.addEventListener("toggle", opened, true);
 document.addEventListener("visibilitychange", update);
 window.addEventListener("focus", update);
 window.addEventListener("blur", clear);
 return () => {
  clear();observer?.disconnect();row.removeEventListener("toggle", opened, true);
  document.removeEventListener("visibilitychange", update);window.removeEventListener("focus", update);window.removeEventListener("blur", clear);
 };
}

export function useProofReceipts(view: OneTaskView, sessionId: string | undefined) {
 const host = useAppHost(), root = useRef<HTMLDivElement>(null);
 useEffect(() => {
  const items = tickets.get(view), element = root.current;
  if (!items?.size || !sessionId || !element) return;
  const pending: string[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const send = () => {
   timer = undefined;
   while (pending.length) void host.transport.request({ method: "POST", retry: "never", path: "/v1/app/sessions/" + encodeURIComponent(sessionId) + "/proof-viewed", body: { tickets: pending.splice(0, 12) } }).catch(() => undefined);
  };
  const remove = [...element.querySelectorAll<HTMLElement>("[data-proof-row]")].flatMap(row => {
   const ticket = items.get(Number(row.dataset.proofRow));
   if (!ticket) return [];
   return [observeProofRow(row, () => { pending.push(ticket);timer ??= setTimeout(send, 50); })];
  });
  return () => { remove.forEach(stop => stop());clearTimeout(timer);send(); };
 }, [view, sessionId, host]);
 return root;
}
