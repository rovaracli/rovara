// ONE-PLAN 1210 (mocks 06 and 07, owner d1210-304 and d1210-310): the before and after pictures of a page, large by default, and the viewer that opens one full size over the page, side by side or one at a time, with what the browser logged
// and requested under it. Everything is drawn from the proof record's pictures. What Code does not send yet (who was signed in, the picture's size and time, the console and network lines themselves) is not drawn: the viewer keeps the counts
// the record has and adds the rest when the view carries it.
import { useState } from "react";
import type { ProofPicture } from "@agentx/contracts/web";
import { Anchor, AspectRatio, Box, Button, Center, Flex, Image, List, Modal, Stack, Text, UnstyledButton, VisuallyHidden } from "@mantine/core";
import { VisibleText } from "../../design/VisibleText.js";
import { RULE, gridCols, linkProps, tabular, useBelow, useSafeLink } from "./links.js";

type Side = "before" | "after";
const SIDE_WORDS: Record<Side, string> = { before: "Before", after: "After" };
const Kicker = ({ children }: { children: string }) => <Text span size="xs" fw={600} tt="uppercase" c="dimmed" style={{ letterSpacing: ".06em" }}>{children}</Text>;
const noPicture = (side: Side) => <Center bd="1px dashed var(--rv-border)" c="dimmed" fz="xs" style={{ borderRadius: "var(--rv-radius-md, 6px)" }}>No picture {side === "before" ? "before the change" : "after the change"}</Center>;

/** "Console errors 0 → 0. Failed requests 0 → 0." The record's two counts, before and after the change. */
export const pictureCountsWords = (picture: ProofPicture): string =>
 `Console errors ${String(picture.consoleErrors.before)} → ${String(picture.consoleErrors.after)}. Failed requests ${String(picture.failedRequests.before)} → ${String(picture.failedRequests.after)}.`;

/** One page's before and after, the same size side by side (stacked on a phone), the page and the counts under them, each picture opening full size. The text description is on every picture (7.11). */
export function PicturePair({ picture, taskId, index, onOpen, compact = false }: { picture: ProofPicture; taskId: string; index: number; onOpen: (index: number) => void; compact?: boolean }) {
 const link = useSafeLink(taskId), phone = useBelow(640), before = link(picture.before), after = link(picture.after);
 if (after === undefined && before === undefined) return null;
 const side = (label: Side, src: string | undefined) => <Stack gap={4} miw={0} data-side={label}>
  <Flex justify="space-between" align="baseline" gap={8}><Kicker>{SIDE_WORDS[label]}</Kicker>{src !== undefined && <Anchor component="button" type="button" mih={24} {...linkProps} onClick={() => { onOpen(index); }}>Open full size<VisuallyHidden>: {SIDE_WORDS[label]}, {picture.page}</VisuallyHidden></Anchor>}</Flex>
  <AspectRatio ratio={16 / 10}>{src === undefined ? noPicture(label)
   : <UnstyledButton bd={RULE} bg="var(--rv-bg-sunken)" onClick={() => { onOpen(index); }} aria-label={`${SIDE_WORDS[label]}: ${picture.page}, open full size`} style={{ borderRadius: "var(--rv-radius-md, 6px)", cursor: "zoom-in" }}><Image src={src} alt={`${SIDE_WORDS[label]} the change: the page ${picture.page}`} loading="lazy" h="100%" fit="cover" style={{ objectPosition: "top left" }} /></UnstyledButton>}</AspectRatio>
 </Stack>;
 return <Stack component="figure" gap={6} m={compact ? "0 0 4px" : "0 0 16px"} data-testid="task-view-pictures" data-compact={compact || undefined}>
  <Box style={{ ...gridCols(phone ? 1 : 2), gap: compact ? 12 : 16 }}>{side("before", before)}{side("after", after)}</Box>
  <Text component="figcaption" size="xs" c="dimmed" style={tabular}><Text component="strong" inherit fw={700} c="var(--rv-text)" ff="monospace" style={{ fontSize: "0.92em" }}><VisibleText text={picture.page} /></Text> {pictureCountsWords(picture)}</Text>
 </Stack>;
}

/** What the page printed and requested on one visit, as the browser run kept it (never invented: drawn only when the record carries a trace). */
function TraceLines({ side, trace }: { side: Side; trace: NonNullable<ProofPicture["trace"]>[Side] }) {
 if (trace.consoleLines.length === 0 && trace.requests.length === 0) return <Text inherit component="p" c="dimmed" data-testid="viewer-trace" data-side={side}>{SIDE_WORDS[side]}: nothing printed, no failed requests.</Text>;
 return <div data-testid="viewer-trace" data-side={side}>
  <strong>{SIDE_WORDS[side]}</strong>
  <List size="xs" withPadding ff="monospace">
   {trace.consoleLines.map((line, index) => <List.Item key={`c${String(index)}`}>{line.level}: <VisibleText text={line.text} />{line.count > 1 && <> ×{line.count}</>}</List.Item>)}
   {trace.requests.map((request, index) => <List.Item key={`r${String(index)}`}>{request.method} <VisibleText text={request.path} /> {request.status === 0 ? "no answer" : request.status}{request.count > 1 && <> ×{request.count}</>}</List.Item>)}
  </List>
  {trace.truncated && <Text inherit component="p" c="dimmed">More happened than the list holds.</Text>}
 </div>;
}

type View = "both" | Side;
/** The picture full size over the page: side by side, before only or after only; Previous and Next walk the record's pictures. The console and network counts sit under the picture. */
export function PictureViewer({ pictures, index, onIndex, onClose, taskId }: { pictures: readonly ProofPicture[]; index: number; onIndex: (index: number) => void; onClose: () => void; taskId: string }) {
 const link = useSafeLink(taskId), phone = useBelow(640), [view, setView] = useState<View>("both");
 const picture = pictures[index];
 if (picture === undefined) return null;
 const sources: Record<Side, string | undefined> = { before: link(picture.before), after: link(picture.after) };
 const sides: Side[] = view === "both" ? ["before", "after"] : [view];
 const choice = (active: boolean) => ({ variant: "default", size: "sm", ...(active ? { bg: "var(--rv-text)", c: "var(--rv-bg)" } : {}) }) as const;
 return <Modal opened onClose={onClose} title={picture.page} size="min(1360px, 96vw)" closeButtonProps={{ "aria-label": "Close" }}>
  <Text size="xs" c="dimmed">{`Picture ${String(index + 1)} of ${String(pictures.length)}`}</Text>
  <Flex wrap="wrap" justify="space-between" gap={8} m="8px 0 12px">
   <Button.Group aria-label="Which picture">
    {([["both", "Side by side"], ["before", "Before"], ["after", "After"]] as const).map(([value, label]) => <Button key={value} {...choice(view === value)} aria-pressed={view === value} onClick={() => { setView(value); }}>{label}</Button>)}
   </Button.Group>
   <Button.Group>
    <Button {...choice(false)} disabled={index === 0} onClick={() => { onIndex(index - 1); }}>{"‹"} Previous</Button>
    <Button {...choice(false)} disabled={index >= pictures.length - 1} onClick={() => { onIndex(index + 1); }}>Next {"›"}</Button>
   </Button.Group>
  </Flex>
  <Box style={{ ...gridCols(view === "both" && !phone ? 2 : 1), gap: 16 }} data-view={view} data-testid="task-view-viewer">
   {sides.map(side => <Stack key={side} gap={4} miw={0} data-side={side}>
    <Kicker>{SIDE_WORDS[side]}</Kicker>
    {sources[side] === undefined ? <AspectRatio ratio={16 / 10}>{noPicture(side)}</AspectRatio> : <Image src={sources[side]} alt={`${SIDE_WORDS[side]} the change: the page ${picture.page}`} bd={RULE} radius="md" />}
   </Stack>)}
  </Box>
  <Box mt={12} pt={12} fz="xs" style={{ ...gridCols(phone ? 1 : 2), gap: 16, borderTop: RULE }}>
   <Text component="p" inherit style={tabular}><strong>Console</strong> {picture.consoleErrors.before} errors before, {picture.consoleErrors.after} after</Text>
   <Text component="p" inherit style={tabular}><strong>Network</strong> {picture.failedRequests.before} failed before, {picture.failedRequests.after} after</Text>
   {picture.signedInAs !== undefined && <Text component="p" inherit c="dimmed" data-testid="viewer-signed-in-as">Seen as <VisibleText text={picture.signedInAs} /></Text>}
   {picture.capturedAt !== undefined && <Text component="p" inherit c="dimmed" data-testid="viewer-captured-at">Taken <time dateTime={picture.capturedAt}>{picture.capturedAt}</time></Text>}
   {sides.map(side => picture.trace === undefined ? null : <TraceLines key={side} side={side} trace={picture.trace[side]} />)}
  </Box>
 </Modal>;
}
