import { TextInput, type TextInputProps } from "@mantine/core";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** How long typing must pause before the search is written to the address (`?q=`), and so before the list narrows. */
export const WORK_SEARCH_PAUSE_MS = 250;

/**
 * The Work page's "Search work" box. It keeps what is typed in its own state, so every keystroke shows at once and none is lost; the address (`?q=`) follows a short pause later, and an address that
 * changes from outside (Clear filters, a link, Back) is shown in the box. The box used to be a mirror of the address itself: a key pressed before the address had caught up with the one before it
 * was written over it, so typing "1209d" quickly left "d" (beta 2026-12-09).
 */
export function WorkSearchField({ value, onCommit, narrow, labelProps }: { value: string; onCommit: (value: string) => void; narrow: boolean; labelProps: NonNullable<TextInputProps["labelProps"]> }) {
 const [text, setText] = useState(value);
 // What this box last wrote to the address (or last took from it): an address equal to it is this box's own echo, anything else is a change from outside.
 const sent = useRef(value), commit = useRef(onCommit);
 useEffect(() => { commit.current = onCommit; });
 useEffect(() => { if (value !== sent.current) { sent.current = value;setText(value); } }, [value]);
 useEffect(() => {
  if (text === sent.current) return undefined;
  const timer = window.setTimeout(() => { sent.current = text;commit.current(text); }, WORK_SEARCH_PAUSE_MS);
  return () => { window.clearTimeout(timer); };
 }, [text]);
 return <TextInput w={narrow ? "100%" : 220} mt={narrow ? "sm" : 0} type="search" label="Search work"
  labelProps={labelProps} placeholder="Search work" leftSection={<Search size={15} aria-hidden="true" />}
  value={text} onChange={event => { setText(event.currentTarget.value); }} />;
}
