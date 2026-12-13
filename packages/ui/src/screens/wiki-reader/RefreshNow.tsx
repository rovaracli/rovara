import { useRef, useState } from "react";
import { Group, Text } from "@mantine/core";
import { useQueryClient } from "@tanstack/react-query";
import { fixedWikiSetupWords, useWikiSetupApi, wikiSetupKey } from "../../api/wiki-setup.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import type { WikiSetupBuild } from "./types.js";

/** "Refresh now": the pages that are marked, changed or missing are written again (the same call as the drawer's). Shown only to people Code says may manage the wiki. */
export function RefreshNow({ project, build, fresh }: { project: string; build: WikiSetupBuild; fresh: boolean }) {
  const api = useWikiSetupApi(), client = useQueryClient(), id = useRef<string | undefined>(undefined), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
  if (!build.canManage) return null;
  const running = build.status === "running", keyMissing = build.aiKey === "missing";
  const press = async () => {
    // Refused again at send time: the build read must still be current.
    if (!fresh) { setError("Rovara can't reach the wiki just now. Try again in a moment."); return; }
    setBusy(true); setError(undefined);
    id.current ??= crypto.randomUUID();
    try {
      const next = await api.refresh(project, id.current);
      id.current = undefined;
      client.setQueryData(wikiSetupKey(project, "build"), next);
      void client.invalidateQueries({ queryKey: ["wiki", project] });
    } catch (caught) { setError(fixedWikiSetupWords(caught, "The wiki could not be refreshed. Try again.")); void client.invalidateQueries({ queryKey: wikiSetupKey(project, "build") }); }
    finally { setBusy(false); }
  };
  return <Group gap="xs" wrap="wrap"><Button busy={busy} disabled={running || keyMissing} data-testid="wiki-refresh-now" onClick={() => { void press(); }}>Refresh now</Button>{error !== undefined && <Text span role="alert" size="sm" c="dimmed"><VisibleText text={error} /></Text>}</Group>;
}
