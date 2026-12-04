import { useState, type ReactNode } from "react";

/** A quiet fold: its content is not read or drawn until it is opened. `open` and `onOpenChange` let a link elsewhere open it. */
export function Fold({ summary, children, id, open, onOpenChange }: { summary: string; children: ReactNode; id?: string; open?: boolean; onOpenChange?: (open: boolean) => void }) {
 const [own, setOwn] = useState(false), shown = open ?? own;
 return <details className="hww-fold" {...(id === undefined ? {} : { id })} open={shown} onToggle={event => { setOwn(event.currentTarget.open);onOpenChange?.(event.currentTarget.open); }}><summary>{summary}</summary>{shown && children}</details>;
}
