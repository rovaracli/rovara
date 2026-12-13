// Batch WIKI-AUTO-SWITCH (owner 2026-12-13): the company's default for new projects' automatic wiki build, for owners and admins (the page that shows it decides who sees it; Code decides again). A project connected from now
// on takes this unless the person connecting it says otherwise; projects that already exist keep their own choice. Every sentence beside the switch is one of the fixed wiki sentences or Code's own line.
import { Stack, Text } from "@mantine/core";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fixedWikiSetupWords, useWikiSetupApi, wikiAutoDefaultKey, wikiSetupAbsent } from "../../../api/wiki-setup.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { Switch } from "../../../design/Switch.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { T } from "./wiki-setup-text.js";

export function CompanyWikiAuto() {
  const api = useWikiSetupApi(), query = useQueryClient();
  const read = useQuery({ queryKey: wikiAutoDefaultKey, queryFn: () => api.wikiAutoDefault(), retry: false, gcTime: 0, refetchOnWindowFocus: false });
  const [busy, setBusy] = useState(false), [error, setError] = useState<string>();
  const id = useRef<string | undefined>(undefined);
  const frame = (children: React.ReactNode) => <Stack gap="xs" data-testid="company-wiki-auto">{children}</Stack>;
  if (read.data === undefined && read.isPending) return frame(<Skeleton label="Loading the automatic wiki setting" />);
  if (read.data === undefined) return frame(<Text size="sm" c="dimmed" data-testid="company-wiki-auto-absent">{wikiSetupAbsent(read.error) ? T.AUTO_COMPANY_NOT_AVAILABLE : fixedWikiSetupWords(read.error, T.AUTO_COMPANY_UNREADABLE)}</Text>);
  const view = read.data;
  async function change(on: boolean) {
    setBusy(true); setError(undefined);
    const requestId = id.current ?? crypto.randomUUID();
    id.current = requestId;
    try {
      const answer = await api.setWikiAutoDefault(requestId, on);
      query.setQueryData(wikiAutoDefaultKey, answer);
      id.current = undefined;
    } catch (caught) { setError(fixedWikiSetupWords(caught, T.AUTO_FAILED)); void query.invalidateQueries({ queryKey: wikiAutoDefaultKey }); }
    finally { setBusy(false); }
  }
  return frame(<>
    <Switch label={T.AUTO_COMPANY_TITLE} checked={view.on} disabled={busy || !view.canManage} onCheckedChange={(on) => { void change(on); }} />
    <Text size="sm" c="dimmed" data-testid="company-wiki-auto-state">{view.on ? T.AUTO_COMPANY_ON : T.AUTO_COMPANY_OFF} {T.AUTO_COMPANY_EXISTING}</Text>
    <Text size="sm" c="dimmed" data-testid="company-wiki-auto-estimate"><VisibleText text={view.estimateLine} /></Text>
    {error !== undefined && <p role="alert" data-testid="company-wiki-auto-error"><VisibleText text={error} /></p>}
  </>);
}
