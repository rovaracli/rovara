import { Drawer, Stack } from "@mantine/core";
import { servedReadState } from "../../api/served-read.js";
import { useWikiSettings } from "../../api/wiki.js";
import { Money } from "../../design/Money.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { WikiChecklistRow } from "../setup/wiki/WikiChecklistRow.js";
import { Card, Fact, Facts, Notice, dayTime } from "../wiki-skills-read/parts.js";
import { ApiError } from "../../api/errors.js";
import { AutoSwitch } from "./AutoSwitch.js";
import type { WikiSettingsResponse } from "./types.js";

const plural = (n: number, one: string, many: string) => String(n) + " " + (n === 1 ? one : many);
/** What the last build did and cost, in one line: "Dec 10, 3:10 PM · 45 pages · $13.20 · 212 sentences kept, 18 dropped". */
function LastBuild({ settings }: { settings: WikiSettingsResponse }) {
  const last = settings.lastBuild;
  if (last === undefined) return <>No build yet.</>;
  const when = dayTime(last.startedAt);
  return <><time dateTime={last.startedAt}>{when}</time> · {plural(last.pagesWritten, "page", "pages")} · {last.spentCents === undefined ? "cost not recorded" : <Money usd={last.spentCents / 100} />} · {plural(last.report.claimsKept, "sentence", "sentences")} kept, {last.report.claimsDropped} dropped</>;
}

/** The settings drawer: scope, build, cost, the give-to-agents switch and upkeep. The facts on top are Code's one read of the wiki's settings; the controls below are the build row's own (one build size: the whole wiki). */
export function SettingsDrawer({ project, companyAdmin, opened, onClose }: { project: string; companyAdmin: boolean; opened: boolean; onClose: () => void }) {
  const read = useWikiSettings(project, opened), settings = servedReadState(read).data;
  const notServed = read.isError && read.error instanceof ApiError && (read.error.status === 501 || read.error.status === 404);
  return <Drawer opened={opened} onClose={onClose} position="right" size="lg" title="Wiki settings" closeButtonProps={{ "aria-label": "Close the wiki settings" }}>
    <Stack gap="md" data-testid="wiki-settings">
      {read.isPending ? <Skeleton label="Loading the wiki settings" /> : settings !== undefined ? <>
        <Card title="Cost" level={3}>
          <Facts>
            <Fact label="Estimate"><span data-testid="wiki-estimate"><VisibleText text={settings.estimate.line} /></span></Fact>
            <Fact label="Last build"><span data-testid="wiki-last-build"><LastBuild settings={settings} /></span></Fact>
          </Facts>
        </Card>
        {settings.autoSwitch !== undefined && <Card title="Automatic upkeep" level={3}><AutoSwitch project={project} autoSwitch={settings.autoSwitch} canManage={settings.canManage} estimateLine={settings.estimate.line} /></Card>}
        <Card title="Freshness" level={3}>
          <Facts>
            <Fact label="Wiki"><VisibleText text={settings.freshness.line} /></Fact>
            <Fact label="Nightly upkeep">{settings.upkeep.on ? (settings.upkeep.ran ? "On" : "On, not running") : "Off"}{settings.upkeep.reason !== undefined && <> · <VisibleText text={settings.upkeep.reason} /></>}</Fact>
            {settings.auto.state !== "not_applicable" && <Fact label="Automatic build">{settings.auto.state === "started" ? "Started" : settings.auto.state === "waiting" ? "Waiting" : settings.auto.state === "deleted" ? "Not rebuilt (the wiki was deleted)" : "Not started"}{settings.auto.reason !== undefined && <> · <VisibleText text={settings.auto.reason} /></>}</Fact>}
            <Fact label="Who can read"><VisibleText text={settings.readers} /></Fact>
          </Facts>
        </Card>
      </> : notServed ? null : <Notice role="status">The wiki settings could not be read just now.</Notice>}
      <Card title="Build and upkeep" level={3}><WikiChecklistRow project={project} companyAdmin={companyAdmin} bare startOpen {...(settings === undefined ? {} : { estimateLine: settings.estimate.line })} /></Card>
    </Stack>
  </Drawer>;
}
