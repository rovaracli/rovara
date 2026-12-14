// The "..." menu at the right end of a Today row (C2 of the 12-13 design): Snooze until (Later today, Tomorrow, Next week, each with its time in the person's own clock), Dismiss, Copy link. It offers only what Code allows
// on this row (`allowed`, per row, read from the update Code keeps about the task): a spending-limit stop offers neither and says so, and a row Code has no update for says it is not available right now. Hiding is for the
// person only: the task and its pull request never change. On a phone the same choices open as a sheet from the bottom, with large rows.
import { useState } from "react";
import { ActionIcon, Button as MButton, Drawer, Menu, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { Ellipsis } from "lucide-react";
import { INBOX_HIDE_NOT_AVAILABLE_TEXT } from "@agentx/contracts/web";
import type { TodayRow } from "../../api/today.js";
import type { HideState, RowInbox } from "../../api/today-attention.js";
import { snoozeChoices, whenWords, type HideActions } from "../../api/inbox-hide.js";
import { useAppHost } from "../../host.js";

export const ROW_MENU_WORDS = Object.freeze({
 snooze: "Snooze until",
 dismiss: "Dismiss",
 copy: "Copy link",
 copied: "Link copied.",
 paused: "A spending-limit stop can't be hidden.",
 checking: "Checking...",
 unavailable: "Not available right now.",
});

type Choice = { key: string; label: string; detail?: string; run: () => void; disabled?: boolean };

export function RowMenu({ row, inbox, state, hide, onHide }: { row: TodayRow; inbox: RowInbox | undefined; state: HideState; hide: HideActions; /** Called as the row is hidden, so the page can move focus on. */ onHide: (rowId: string) => void }) {
 const host = useAppHost(), phone = useMediaQuery("(max-width: 767px)", false, { getInitialValueInEffect: false }), [open, setOpen] = useState(false), [copied, setCopied] = useState(false);
 const copy = () => { void navigator.clipboard?.writeText(host.origin + row.to).then(() => { setCopied(true);setTimeout(() => { setCopied(false); }, 2_000); }, () => undefined); };
 // What the menu says about hiding: a sentence when there is nothing to offer, else the choices.
 const note = state === "unavailable" ? INBOX_HIDE_NOT_AVAILABLE_TEXT : inbox?.paused === true ? ROW_MENU_WORDS.paused : state === "ready" && (inbox === undefined || (!inbox.allowed.snooze && !inbox.allowed.dismiss)) ? ROW_MENU_WORDS.unavailable : undefined;
 const choices: Choice[] = state === "checking" ? [{ key: "checking", label: ROW_MENU_WORDS.snooze + " " + ROW_MENU_WORDS.checking, run: () => undefined, disabled: true }] : [];
 const snoozes = note !== undefined || state === "checking" || inbox === undefined || !inbox.allowed.snooze ? [] : snoozeChoices(new Date());
 const act = (run: () => void) => () => { setOpen(false);onHide(row.id);run(); };
 const dismiss = inbox !== undefined && note === undefined && state === "ready" && inbox.allowed.dismiss ? act(() => { void hide.hide(inbox.target, "dismiss"); }) : undefined;
 const snooze = (choice: ReturnType<typeof snoozeChoices>[number]) => act(() => { void hide.hide(inbox!.target, "snooze", { until: choice.until, words: whenWords(choice.until, new Date()) }); });
 const label = "More for: " + row.title;
 const trigger = <ActionIcon variant="subtle" color="gray" size={phone ? 44 : 32} aria-label={label} aria-haspopup="menu" aria-expanded={open} data-testid="row-menu" {...(phone ? { onClick: () => { setOpen(true); } } : {})}><Ellipsis size={18} aria-hidden="true" /></ActionIcon>;
 if (phone) return <>
  {trigger}
  <Drawer opened={open} onClose={() => { setOpen(false); }} position="bottom" size="auto" title={label} data-testid="row-menu-sheet">
   <Stack gap="xs">
    {note !== undefined && <Text size="sm" c="dimmed">{note}</Text>}
    {choices.map(one => <MButton key={one.key} variant="default" size="lg" fullWidth disabled={one.disabled === true} onClick={one.run}>{one.label}</MButton>)}
    {snoozes.length > 0 && <Text size="sm" fw={600}>{ROW_MENU_WORDS.snooze}</Text>}
    {snoozes.map(one => <MButton key={one.key} variant="default" size="lg" fullWidth justify="space-between" rightSection={<Text span size="sm" c="dimmed">{one.time}</Text>} onClick={snooze(one)}>{one.label}</MButton>)}
    {dismiss !== undefined && <MButton variant="default" size="lg" fullWidth onClick={dismiss}>{ROW_MENU_WORDS.dismiss}</MButton>}
    <MButton variant="default" size="lg" fullWidth onClick={() => { copy();setOpen(false); }}>{ROW_MENU_WORDS.copy}</MButton>
   </Stack>
  </Drawer>
 </>;
 return <Menu opened={open} onChange={setOpen} position="bottom-end" withinPortal>
  <Menu.Target>{trigger}</Menu.Target>
  <Menu.Dropdown aria-label={label}>
   {note !== undefined && <Menu.Label>{note}</Menu.Label>}
   {choices.map(one => <Menu.Item key={one.key} disabled={one.disabled === true} onClick={one.run}>{one.label}</Menu.Item>)}
   {snoozes.length > 0 && <Menu.Label>{ROW_MENU_WORDS.snooze}</Menu.Label>}
   {snoozes.map(one => <Menu.Item key={one.key} rightSection={<Text component="span" size="sm" c="dimmed" ml="md">{one.time}</Text>} onClick={snooze(one)}>{one.label}</Menu.Item>)}
   {dismiss !== undefined && <Menu.Item onClick={dismiss}>{ROW_MENU_WORDS.dismiss}</Menu.Item>}
   {(note !== undefined || snoozes.length > 0 || dismiss !== undefined) && <Menu.Divider />}
   <Menu.Item onClick={copy}>{copied ? ROW_MENU_WORDS.copied : ROW_MENU_WORDS.copy}</Menu.Item>
  </Menu.Dropdown>
 </Menu>;
}
