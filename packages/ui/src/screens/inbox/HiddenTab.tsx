import { Anchor, Box, Group, Paper, Stack, Text } from "@mantine/core";
import { Link } from "react-router";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { stillWaits, whenWords, type HideActions, type HiddenEntry } from "../../api/inbox-hide.js";
import { QueueEmpty } from "../work/queue-preview.js";
import { withoutKindWord } from "../../text/engine-words.js";

/** How an item is hidden, in words: "Snoozed until Tomorrow 9:00 AM" or "Dismissed". */
export const hiddenWords = (entry: HiddenEntry, now: Date): string => (entry.hidden.mode === "snooze" && entry.hidden.until !== undefined ? `Snoozed until ${whenWords(new Date(entry.hidden.until), now)}` : entry.hidden.mode === "snooze" ? "Snoozed" : "Dismissed") + (stillWaits(entry) ? ". It still waits for you" : "");

/** The Hidden tab (Batch 1204AD): what this person hid, how, and a Restore for each. A money or safety stop (a spending limit) says it is still blocking when Code says so. */
export function HiddenTab({ items, actions, now, onOpen }: { items: readonly HiddenEntry[]; actions: HideActions; now: number; /** Called with the id of an UNREAD item the person opens from here: a snooze never reads it, opening it does. */ onOpen?: (id: string) => void }) {
 if (items.length === 0) return <QueueEmpty title="Nothing is hidden" testId="hidden-empty">Items you dismiss or snooze wait here. Hidden for you only: the task and pull request don't change.</QueueEmpty>;
 return <Stack component="ol" gap="sm" m={0} p={0} style={{ listStyle: "none" }} aria-label="Hidden for you" data-testid="hidden-list">
  {items.map(entry => <Paper component="li" key={entry.id} withBorder p="md" data-testid="hidden-row" data-mode={entry.hidden.mode}>
   <Group justify="space-between" align="center" gap="md" wrap="wrap">
    <Box miw={0} flex="1 1 16rem">
     <Anchor component={Link} to={entry.open} fw={600} onClick={() => { if (!entry.read) onOpen?.(entry.id); }}><VisibleText text={entry.title} /></Anchor>
     <Text size="sm" c="dimmed">{hiddenWords(entry, new Date(now))} · <VisibleText text={withoutKindWord("Needs you", entry.status)} /></Text>
    </Box>
    <Button aria-label={`Restore: ${entry.title}`} onClick={() => { void actions.restore(entry); }}>Restore</Button>
   </Group>
  </Paper>)}
 </Stack>;
}
