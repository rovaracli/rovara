import { createContext, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { Box, Button, Code, Group, Stack, Text } from "@mantine/core";
import type { SessionActivityItem } from "@agentx/contracts/web";
import { VisibleText } from "../../../design/VisibleText.js";
import { internalFailureWords, isNotFoundMiss, isNothingFound, NOTHING_FOUND_WORDS, TECHNICAL_DETAIL, TOOL_MISUSE_WORDS, toolMisuse } from "./critic-text.js";
import { failureLine, NO_REPOS, repoNamesOf, toolSummary, type RepoNames } from "./rail-words.js";

/** The repositories the session's task works in, so a path in a tool call reads relative to its repository. */
export const RepoNamesContext = createContext<RepoNames>(NO_REPOS);
export function RepoNamesProvider({ repositories, children }: { repositories: readonly (string | undefined)[]; children: ReactNode }) {
 const key = repositories.join("\u0000"), names = useMemo(() => repoNamesOf(key.split("\u0000")), [key]);
 return <RepoNamesContext.Provider value={names}>{children}</RepoNamesContext.Provider>;
}

/** A "Details" toggle: what is inside stays out of the page (and out of reach of a reader scanning it) until it is pressed. */
export function DetailsToggle({ label = "Details", children }: { label?: string; children: ReactNode }) {
 const [open, setOpen] = useState(false), id = useId();
 return <Box>
  <Button variant="subtle" size="compact-xs" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => { setOpen(value => !value); }}>{label}</Button>
  {open && <Stack id={id} gap={4} mt={4}>{children}</Stack>}
 </Box>;
}

const took = (ms: number | undefined): string => (ms === undefined ? "" : ms < 1_000 ? `${String(Math.round(ms))} ms` : `${(ms / 1_000).toFixed(1)} s`);

/** One tool call as a person reads it: a plain line (what it did, and how long or whether it failed, with a failure's own words under it), with its arguments and result behind Details. */
export function ToolCallLine({ item, retried = false, stepFailed = false, times = 1 }: { item: Extract<SessionActivityItem, { kind: "tool" }>; retried?: boolean; stepFailed?: boolean; /** How many times the same slip (a tool that is not available, a call that was not accepted) happened in this step: the one line says so. */ times?: number }) {
 const repos = useContext(RepoNamesContext);
 // An exploration miss (nothing there), a failed try the agent later repeated successfully, or a misused tool (a name that does not exist here, arguments the tool did not accept) is not a task error: it reads grey and says what it was, with its text still there.
 // A misused tool in a step that itself failed stays as a failure.
 const miss = item.status === "failed" && item.result !== undefined && isNotFoundMiss(item.name, item.result, item.args), nothing = miss && isNothingFound(item.name, item.result ?? "", item.args);
 const misuse = item.status === "failed" && item.result !== undefined && !stepFailed ? toolMisuse(item.result) : undefined, muted = miss || misuse !== undefined || (item.status === "failed" && retried);
 const status = item.status === "failed" ? (nothing ? NOTHING_FOUND_WORDS : miss ? "Not found" : misuse !== undefined ? "Not used" : retried ? "Failed, then retried" : "Failed") : item.status === "running" ? "Running" : "", meta = [status, took(item.durationMs)].filter(part => part !== "").join(" · ");
 const slip = item.status === "failed" && item.result !== undefined ? internalFailureWords(item.result) ?? (misuse === undefined ? undefined : TOOL_MISUSE_WORDS[misuse]) : undefined, internal = slip !== undefined && misuse !== undefined && times > 1 ? slip + " (" + String(times) + " times)" : slip;
 const hasDetails = item.args !== "" || (item.result !== undefined && item.result !== "");
 return <Stack gap={2}>
  <Group gap="xs" wrap="wrap" align="baseline">
   <Text size="sm" component="span"><VisibleText text={toolSummary(item.name, item.args, repos)} /></Text>
   {meta !== "" && <Text size="xs" c="dimmed" component="span">{meta}</Text>}
  </Group>
  {item.status === "failed" && !nothing && item.result !== undefined && item.result !== "" && <Text size="xs" c={muted ? "dimmed" : "red"}><VisibleText text={internal ?? failureLine(item.result)} /></Text>}
  {hasDetails && <DetailsToggle label={internal === undefined ? "Details" : TECHNICAL_DETAIL}>
   {item.args !== "" && <><Text size="xs" c="dimmed">Arguments</Text><Code block><VisibleText text={item.args} /></Code></>}
   {item.result !== undefined && item.result !== "" && <><Text size="xs" c="dimmed">{item.status === "failed" && !nothing ? "Error" : "Result"}</Text><Code block><VisibleText text={item.result} /></Code></>}
  </DetailsToggle>}
 </Stack>;
}
