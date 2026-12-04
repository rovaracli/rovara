import { useId, useRef, useState } from "react";
import { Box, Button, Flex } from "@mantine/core";
import { SessionTile } from "../live/SessionTile.js";
import type { ReadLiveTile } from "../../api/live.js";

/** How many task cards a group shows before "Show all". A group of this many or fewer has no button, so nothing jumps. */
export const TILE_GROUP_VISIBLE = 6;

/**
 * A group of task cards, two to a row where there is room (Mantine's SimpleGrid writes a style tag as HTML, which Cloud's content security policy blocks, so this is a wrapping row of boxes). A long group shows its first
 * `TILE_GROUP_VISIBLE` cards and a "Show all N" button that opens the rest in place; "Show fewer" folds it back. The button stays the one element (its words change), so keyboard focus stays on it, and folding scrolls it back
 * into view when the page got shorter under it.
 */
export function CollapsibleTiles({ tiles, onChanged, onClosed }: { tiles: ReadLiveTile[]; onChanged: () => Promise<unknown>; onClosed?: (sessionId: string) => void }) {
 const [open, setOpen] = useState(false), list = useId(), toggle = useRef<HTMLButtonElement>(null);
 const long = tiles.length > TILE_GROUP_VISIBLE, shown = long && !open ? tiles.slice(0, TILE_GROUP_VISIBLE) : tiles;
 const flip = () => {
  const next = !open;
  setOpen(next);
  if (!next) requestAnimationFrame(() => toggle.current?.scrollIntoView({ block: "nearest" }));
 };
 return <>
  <Flex id={list} gap="lg" wrap="wrap">{shown.map((tile) => <Box key={tile.sessionId} style={{ flex: "0 1 calc(50% - var(--mantine-spacing-lg) / 2)", minWidth: 220 }}><SessionTile tile={tile} onChanged={onChanged} {...(onClosed === undefined ? {} : { onClosed })} projectCard /></Box>)}</Flex>
  {long && <Button ref={toggle} variant="subtle" mt="sm" aria-expanded={open} aria-controls={list} data-testid="tiles-toggle" onClick={flip}>{open ? "Show fewer" : `Show all ${String(tiles.length)}`}</Button>}
 </>;
}
