// The Hidden fold at the foot of Today (C2 of the 12-13 design): one quiet line, only when the person hid something ("Hidden for you: 2 snoozed · 1 dismissed", Show). Opened in place, each hidden item is one line: its title
// (it opens the task), how it is hidden ("Snoozed until Tomorrow 9:00 AM" or "Dismissed"), "still needs you" while it waits, and Restore. No tab, no page, no filters. Hiding is for the person only.
import { useState } from "react";
import { Link } from "react-router";
import { Anchor, Box, Group, Text, UnstyledButton } from "@mantine/core";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { whenWords, type HideActions, type HiddenEntry } from "../../api/inbox-hide.js";

export const HIDDEN_WORDS = Object.freeze({ title: "Hidden for you", show: "Show", hide: "Hide", restore: "Restore", stillNeedsYou: "still needs you", dismissed: "Dismissed", snoozed: "Snoozed" });

/** How an item is hidden, in words: "Snoozed until Tomorrow 9:00 AM" or "Dismissed". */
export const hiddenHow = (entry: HiddenEntry, now: Date): string => entry.hidden.mode === "snooze" ? (entry.hidden.until === undefined ? HIDDEN_WORDS.snoozed : `${HIDDEN_WORDS.snoozed} until ${whenWords(new Date(entry.hidden.until), now)}`) : HIDDEN_WORDS.dismissed;
/** "2 snoozed · 1 dismissed", a kind with none left out. */
export const hiddenSummary = (items: readonly HiddenEntry[]): string => {
 const snoozed = items.filter(entry => entry.hidden.mode === "snooze").length, dismissed = items.length - snoozed;
 return [snoozed > 0 ? `${String(snoozed)} snoozed` : "", dismissed > 0 ? `${String(dismissed)} dismissed` : ""].filter(part => part !== "").join(" · ");
};

export function HiddenFold({ items, actions, onOpen }: { items: readonly HiddenEntry[]; actions: HideActions; /** An unread item opened from here: opening it is reading it (a snooze never reads). */ onOpen?: (id: string) => void }) {
 const [open, setOpen] = useState(false);
 if (items.length === 0) return null;
 return <Box component="section" aria-labelledby="today-hidden" data-testid="today-hidden">
  <Group gap="xs" align="baseline" m={0} fz="sm" style={{ borderTop: "1px solid var(--rv-border)" }} py="xs" px={4}>
   <Text component="h2" id="today-hidden" m={0} fz="sm" fw={500} c="dimmed">{HIDDEN_WORDS.title}: <span data-testid="today-hidden-summary">{hiddenSummary(items)}</span></Text>
   <UnstyledButton fz="sm" c="var(--rv-accent-text)" aria-expanded={open} aria-controls="today-hidden-list" onClick={() => { setOpen(value => !value); }}>{open ? HIDDEN_WORDS.hide : HIDDEN_WORDS.show}</UnstyledButton>
  </Group>
  {open && <ol id="today-hidden-list" aria-label={HIDDEN_WORDS.title} style={{ listStyle: "none", margin: 0, padding: 0 }} data-testid="hidden-list">
   {items.map(entry => <Box component="li" key={entry.id} data-testid="hidden-row" data-mode={entry.hidden.mode} py="xs" px={4} style={{ borderTop: "1px solid var(--rv-border)" }}>
    <Group justify="space-between" align="center" gap="md" wrap="wrap">
     <Box miw={0} flex="1 1 16rem">
      <Anchor component={Link} to={entry.open} fw={500} c="var(--rv-text)" underline="hover" onClick={() => { if (!entry.read) onOpen?.(entry.id); }}><VisibleText text={entry.title} /></Anchor>
      <Text size="sm" c="dimmed">{hiddenHow(entry, new Date())}{entry.hidden.mode === "snooze" && entry.kind !== "done" ? ` · ${HIDDEN_WORDS.stillNeedsYou}` : ""}</Text>
     </Box>
     <Button aria-label={`${HIDDEN_WORDS.restore}: ${entry.title}`} onClick={() => { void actions.restore(entry); }}>{HIDDEN_WORDS.restore}</Button>
    </Group>
   </Box>)}
  </ol>}
 </Box>;
}
