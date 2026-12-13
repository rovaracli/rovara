// Batch WIKI-AUTO-SWITCH (owner 2026-12-13): "Build and keep this project's wiki up to date automatically", on the wiki settings drawer. The choice, who may change it and the estimate are Code's one read of the wiki's
// settings; the change is the project's own build row (`wiki-build/auto`), so Code decides who may and writes the audit record before the row. A person who may not change it sees the choice and the line saying who can.
import { Stack, Text } from "@mantine/core";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { fixedWikiSetupWords, useWikiSetupApi, wikiSetupKey } from "../../api/wiki-setup.js";
import { Switch } from "../../design/Switch.js";
import { VisibleText } from "../../design/VisibleText.js";
import { Notice } from "../wiki-skills-read/parts.js";
import { T } from "../setup/wiki/wiki-setup-text.js";
import type { WikiSettingsResponse } from "./types.js";

export function AutoSwitch({ project, autoSwitch, canManage, estimateLine }: { project: string; autoSwitch: NonNullable<WikiSettingsResponse["autoSwitch"]>; canManage: boolean; estimateLine: string }) {
  const api = useWikiSetupApi(), query = useQueryClient();
  const [busy, setBusy] = useState(false), [error, setError] = useState<string>();
  // One request id per change until it succeeds: a retry after a failure repeats the same id, which Code answers and never does twice.
  const id = useRef<string | undefined>(undefined);
  async function change(on: boolean) {
    setBusy(true); setError(undefined);
    const requestId = id.current ?? crypto.randomUUID();
    id.current = requestId;
    try {
      const next = await api.autoSwitch(project, requestId, on);
      id.current = undefined;
      query.setQueryData(wikiSetupKey(project, "build"), next);
      // The drawer reads the wiki's settings (the switch, the automatic build's state and the freshness line): they must not show the old answer.
      void query.invalidateQueries({ queryKey: ["wiki", project] });
    } catch (caught) {
      setError(fixedWikiSetupWords(caught, T.AUTO_FAILED));
      void query.invalidateQueries({ queryKey: ["wiki", project] });
    } finally { setBusy(false); }
  }
  return <Stack gap="xs" data-testid="wiki-auto-switch">
    <Switch label={autoSwitch.label} checked={autoSwitch.on} disabled={busy || !canManage} onCheckedChange={(on) => { void change(on); }} />
    <Text size="sm" c="dimmed" data-testid="wiki-auto-state">{autoSwitch.on ? T.AUTO_ON : T.AUTO_OFF}</Text>
    <Text size="sm" c="dimmed" data-testid="wiki-auto-estimate"><VisibleText text={estimateLine} /></Text>
    <Text size="sm" c="dimmed" data-testid="wiki-auto-who"><VisibleText text={autoSwitch.who} /></Text>
    {error !== undefined && <Notice role="alert"><VisibleText text={error} /></Notice>}
  </Stack>;
}
