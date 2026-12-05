import { Button, Group, Menu, Text } from "@mantine/core";
import { snoozeChoices, whenWords, type HideActions, type HideTarget } from "../../api/inbox-hide.js";

/**
 * Dismiss and Snooze for one Inbox update (Batch 1204AD; a finished-work notice only, never work that still waits for the person). Dismiss hides it until something new happens; Snooze opens "Later today", "Tomorrow" and "Next week", each with its time, in the person's own clock.
 * Both hide it for this person only (the task and pull request never change), so the row leaves the list at once and a toast offers Undo. The menu's open state lives with the caller, so the S key can open it.
 */
export function HideControls({ target, actions, menuOpen, onMenuOpen, onHide }: { target: HideTarget; actions: HideActions; menuOpen: boolean; onMenuOpen: (open: boolean) => void; /** Called as the item is hidden, so the screen can let go of it (close its preview). */ onHide?: () => void }) {
 const choices = menuOpen ? snoozeChoices(new Date()) : [];
 return <Group gap={4} wrap="nowrap" data-testid="hide-controls">
  <Button type="button" size="compact-sm" variant="subtle" onClick={() => { onHide?.();void actions.hide(target, "dismiss"); }}>Dismiss</Button>
  <Menu opened={menuOpen} onChange={onMenuOpen} position="bottom-end">
   <Menu.Target><Button type="button" size="compact-sm" variant="subtle">Snooze</Button></Menu.Target>
   <Menu.Dropdown aria-label="Snooze until">
    {choices.map(choice => <Menu.Item key={choice.key} rightSection={<Text component="span" size="sm" c="dimmed" ml="md">{choice.time}</Text>} onClick={() => { onHide?.();void actions.hide(target, "snooze", { until: choice.until, words: whenWords(choice.until, new Date()) }); }}>{choice.label}</Menu.Item>)}
   </Menu.Dropdown>
  </Menu>
 </Group>;
}
