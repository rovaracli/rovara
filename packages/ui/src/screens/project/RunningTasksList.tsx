import { useState } from "react";
import { Button, Stack } from "@mantine/core";
import type { ReadLiveTile } from "../../api/live.js";
import { SessionTile } from "../live/SessionTile.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const WAITING = new Set(["needs_person", "paused", "waiting"]);

/**
 * "Your running tasks", newest first, with a task that has waited for the person for more than a day set apart as older (a proof task left waiting for days should not
 * crowd out the work that is moving). Nothing is closed or hidden for good: the older ones are one press away.
 */
export function splitRunningTiles(tiles: readonly ReadLiveTile[], now: number): { recent: ReadLiveTile[]; older: ReadLiveTile[] } {
 const newestFirst = [...tiles].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || 0);
 const stale = (tile: ReadLiveTile) => WAITING.has(tile.status) && now - Date.parse(tile.updatedAt) > DAY_MS;
 return { recent: newestFirst.filter(tile => !stale(tile)), older: newestFirst.filter(stale) };
}

export function RunningTasksList({ tiles, onChanged, now }: { tiles: readonly ReadLiveTile[]; onChanged: () => Promise<unknown>; now?: number }) {
 const [open, setOpen] = useState(false), [loaded] = useState(() => Date.now()), { recent, older } = splitRunningTiles(tiles, now ?? loaded);
 const list = (items: readonly ReadLiveTile[]) => <Stack gap="sm">{items.map(tile => <SessionTile key={tile.sessionId} tile={tile} onChanged={onChanged} />)}</Stack>;
 return <Stack gap="sm">
  {recent.length > 0 && list(recent)}
  {older.length > 0 && <>
   <Button variant="subtle" size="compact-sm" aria-expanded={open} aria-controls="older-waiting-tasks" onClick={() => { setOpen(value => !value); }} data-testid="older-waiting-toggle">
    {open ? "Hide" : "Show"} {older.length === 1 ? "1 older task" : String(older.length) + " older tasks"} still waiting for you
   </Button>
   {open && <div id="older-waiting-tasks">{list(older)}</div>}
  </>}
 </Stack>;
}
