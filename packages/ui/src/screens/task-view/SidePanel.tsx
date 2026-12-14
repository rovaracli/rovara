// ONE-PLAN 1213 (TODAY-AND-TASK-UX-1213 section 4.1, C4): the task page's two quiet header controls, "People" (an avatar stack) and "Ask", and the ONE floating side panel they open. The panel is a dialog 380 px wide over the page (it never
// squeezes the decision card), with two real tabs, People and Ask. It closes with Esc, its close button or a press outside, and focus returns to the control that opened it. On a phone it is a full-screen sheet with "Done" at the top left.
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { Box, Drawer, Group, Text } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { MessageCircle } from "lucide-react";
import type { OneTaskView } from "@agentx/contracts/web";
import { Button } from "../../design/Button.js";
import { Tabs } from "../../design/Tabs.js";

import { AskTab, type AskEntry } from "./AskTab.js";
import { Initials, PeopleTab } from "./PeopleTab.js";
import { PANEL_WORDS, starterQuestions } from "./side-panel-words.js";

export type PanelTab = "people" | "ask";
/** Who is on the task, as far as the header knows: names (denied people left out), or none while the read is out or Code does not serve it. */
export interface PeopleSummary { names: readonly string[] }

/**
 * Whether Ask is on for this reader: only when Code's view says so (`canAsk` true, K2). A Code that does not say, or says false, gets no Ask button: hosted Code answered no Ask (POST /ask was a 501 and every question read "Not available yet.", BETA 12-14 C-2),
 * and a button that can only refuse is never shown.
 */
export const offersAsk = (view: object): boolean => (view as Record<string, unknown>)["canAsk"] === true;

/** The header's two controls. The People button is one button named "People, 4 on this task" (just "People" until the list is read). */
export function HeaderTools({ summary, phone, ask, onOpen }: { summary: PeopleSummary | undefined; phone: boolean; ask: boolean; onOpen: (tab: PanelTab) => void }) {
 const count = summary?.names.length, shown = summary?.names.slice(0, phone ? 1 : 3) ?? [];
 const name = count === undefined ? PANEL_WORDS.peopleButton : `${PANEL_WORDS.peopleButton}, ${String(count)} on this task`;
 return <Group gap={8} wrap="nowrap" data-testid="task-view-tools">
  <Button variant="quiet" aria-label={name} aria-haspopup="dialog" data-testid="task-view-people-button" onClick={() => { onOpen("people"); }}>
   <Group component="span" gap={6} wrap="nowrap" align="center">
    {count !== undefined && count > 0 && <Box component="span" display="inline-flex" aria-hidden="true">{shown.map((person, index) => <Box component="span" key={index} ml={index === 0 ? 0 : -6} display="inline-flex"><Initials name={person} size={22} /></Box>)}</Box>}
    {count !== undefined && count > shown.length && <Text component="span" size="xs" c="dimmed" aria-hidden="true">{phone ? String(count) : `+${String(count - shown.length)}`}</Text>}
    {!phone && <span>{PANEL_WORDS.peopleButton}</span>}
   </Group>
  </Button>
  {ask && <Button variant="secondary" aria-haspopup="dialog" aria-label={phone ? "Ask about this task" : undefined} data-testid="task-view-ask-button" onClick={() => { onOpen("ask"); }}>{phone ? <MessageCircle aria-hidden="true" size={16} /> : PANEL_WORDS.askButton}</Button>}
 </Group>;
}

/** The side panel. Mounted by the page for good; it draws nothing until a tab is chosen. */
export function SidePanel({ tab, onTab, onClose, sessionId, view, phone, asks, setAsks, canAsk }: { tab: PanelTab | undefined; onTab: (tab: PanelTab) => void; onClose: () => void; sessionId: string; view: OneTaskView; phone: boolean; asks: AskEntry[]; setAsks: Dispatch<SetStateAction<AskEntry[]>>; canAsk: boolean }) {
 const still = useReducedMotion();
 const items: Array<{ value: PanelTab; label: string; content: ReactNode }> = [
  { value: "people", label: PANEL_WORDS.peopleTab, content: tab === "people" ? <PeopleTab id={sessionId} deciders={view.deciders} /> : null },
  ...(canAsk ? [{ value: "ask" as const, label: PANEL_WORDS.askTab, content: tab === "ask" ? <AskTab sessionId={sessionId} entries={asks} setEntries={setAsks} starters={starterQuestions(view)} /> : null }] : []),
 ];
 return <Drawer opened={tab !== undefined} onClose={onClose} position="right" size={phone ? "100%" : 380} withCloseButton={!phone} closeButtonProps={{ "aria-label": "Close" }}
  title="This task" transitionProps={{ duration: still ? 0 : 150 }} data-testid="task-view-panel">
  {phone && <Box mb={8}><Button variant="quiet" onClick={onClose} data-testid="task-view-panel-done">Done</Button></Box>}
  {tab !== undefined && <Tabs label={PANEL_WORDS.tabsLabel} value={tab} onValueChange={value => { if (value === "people" || value === "ask") onTab(value); }} items={items} />}
 </Drawer>;
}
