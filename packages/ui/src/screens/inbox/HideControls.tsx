import { Button, Group, Menu, Text } from "@mantine/core";
import { snoozeChoices, whenWords, type HideActions, type HideTarget } from "../../api/inbox-hide.js";

/**
 * Dismiss and Snooze for one Inbox row (Batch 1204AD), each only as far as Code allows that row (`allowed`: a limit stop neither, a row that still waits for the person Snooze only, a notice both). Dismiss hides it until
 * something new happens; Snooze opens "Later today", "Tomorrow" and "Next week", each with its time, in the person's own clock. Both hide it for this person only (the task and pull request never change, and what still waits for
 * the person is still counted), so the row leaves the Updates list at once and a toast offers Undo. The menu's open state lives with the caller.
 */
export function HideControls({ target, allowed, actions, menuOpen, onMenuOpen, onHide }: { target: HideTarget; allowed: { dismiss: boolean; snooze: boolean }; actions: HideActions; menuOpen: boolean; onMenuOpen: (open: boolean) => void; /** Called as the item is hidden, so the screen can let go of it (close its preview). */ onHide?: () => void }) {
 const choices = menuOpen ? snoozeChoices(new Date()) : [];
 if (!allowed.dismiss && !allowed.snooze) return null;
 return <Group gap={4} wrap="nowrap" data-testid="hide-controls">
  {allowed.dismiss && <Button type="button" size="compact-sm" variant="subtle" onClick={() => { onHide?.();void actions.hide(target, "dismiss"); }}>Dismiss</Button>}
  {allowed.snooze && <Menu opened={menuOpen} onChange={onMenuOpen} position="bottom-end">
   <Menu.Target><Button type="button" size="compact-sm" variant="subtle">Snooze</Button></Menu.Target>
   <Menu.Dropdown aria-label="Snooze until">
    {choices.map(choice => <Menu.Item key={choice.key} rightSection={<Text component="span" size="sm" c="dimmed" ml="md">{choice.time}</Text>} onClick={() => { onHide?.();void actions.hide(target, "snooze", { until: choice.until, words: whenWords(choice.until, new Date()) }); }}>{choice.label}</Menu.Item>)}
   </Menu.Dropdown>
  </Menu>}
 </Group>;
}
