import { Button } from "./Button.js";

/** The server's own words for a throttled call (code TOO_MANY_REQUESTS). */
export const BUSY_READ_WORDS = "Rovara is busy for a moment. Try again shortly.";
/** What every read screen shows when its read was only throttled (429): plain busy words and the way to try again. No failure text and no support reference: nothing failed. */
export function BusyRead({ busy, onRetry }: { busy: boolean; onRetry: () => void }) {
 return <section role="status" data-testid="read-busy" aria-busy={busy || undefined}>
  <p>{BUSY_READ_WORDS}</p>
  <Button variant="primary" busy={busy} onClick={onRetry}>Load again</Button>
 </section>;
}
