import { Fragment, type ReactNode } from "react";
import { BusyRead } from "../../design/BusyRead.js";
import { isAccessEnded, isBusyThrottle, servedReadState } from "../../api/served-read.js";
import { ErrorBlock } from "./parts.js";
import { isNotOffered, NOT_OFFERED_LINE } from "./not-offered.js";
import { StaleMark } from "./stale.js";
type Read<T> = { data: T | undefined; dataUpdatedAt: number; isPending: boolean; isFetching: boolean; isError: boolean; failureCount: number; error: unknown; failureReason?: unknown; refetch(): unknown };
/**
 * Shared display policy: transient failures retain facts; access loss removes them.
 * `unavailable`: what shows when this install does not offer the read. Leave it out for one calm line (no button); pass `null` to hide the section.
 */
export function ReadState<T>({ read, children, refName = "READ", scope = "section", safe, unavailable }: { read: Read<T>; children: (data: T) => ReactNode; refName?: string; scope?: "page" | "section"; safe?: string | undefined; unavailable?: ReactNode }) {
 const shown = servedReadState(read);
 if (shown.data !== undefined && shown.staleSince !== undefined) {
  // Stale: the last data stays; the page draws one quiet line (StaleSlot). Nothing says "error" and nothing is hidden.
  // Both branches wrap the children in the same keyed Fragment, so going fresh -> stale never remounts them (a write in flight keeps its lock and outcome).
  return <><StaleMark key="stale" at={shown.staleSince} /><Fragment key="read">{children(shown.data)}</Fragment></>;
 }
 if (read.isError || read.failureCount > 0) {
  // Checked before access loss: Code answers some "off" states with a 404, which is not the person losing access.
  if (isNotOffered(read.error)) return unavailable === null ? null : <p className="g4-held" data-kind="unknown">{unavailable ?? NOT_OFFERED_LINE}</p>;
  const denied = isAccessEnded(read.error) || isAccessEnded(read.failureReason);
  if (!denied && (isBusyThrottle(read.error) || isBusyThrottle(read.failureReason))) return <BusyRead busy={read.isFetching} onRetry={() => { void read.refetch(); }} />;
  return <ErrorBlock kind={denied ? "denied" : "failed"} scope={scope} refName={refName} retry={() => { void read.refetch(); }} {...(safe === undefined ? {} : { safe })} />;
 }
 // Kept facts stay on screen during a re-read: unmounting them would drop an in-flight write's outcome and its single-flight lock.
 if (read.data === undefined) return <div className="g4-loading"><p className="g4-state" role="status">Reading this section…</p><div className="g4-skeleton-rows" aria-hidden="true"><span className="rv-skeleton" /><span className="rv-skeleton" /><span className="rv-skeleton" /></div></div>;
 return <><Fragment key="read">{children(read.data)}</Fragment></>;
}
