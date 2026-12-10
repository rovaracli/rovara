// Guided onboarding PR 9 (DEC 254k, 254n item 3): Project settings on the project's own page, reachable by the people Code lets change the project: company
// owners and admins AND the project's admins (the admin area is company admins only). "Also set up" (for those who may change the project), Archive and Restore (preview first), Slack and Linear, and
// the AI and spend limit. Code decides who may do each; every control shows only what Code offers this person.
import { useEffect } from "react";
import { useLocation } from "react-router";
import { Stack, Title } from "@mantine/core";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppProjectLifecycleSchema, PROJECT_LIFECYCLE_WORDS } from "@agentx/contracts/web";
import { useOnboardingApi } from "../../api/onboarding.js";
import { ApiError } from "../../api/errors.js";
import { Skeleton } from "../../design/Skeleton.js";
import { useDesktopControls } from "../../design/desktop-controls.js";
import { ProjectScopeContext, type AdminContext } from "../admin/admin-context.js";
import { useAdminRead } from "../admin/projects/read.js";
import { ArchiveProject } from "../admin/projects/ArchiveProject.js";
import { RestoreProject } from "../admin/projects/RestoreProject.js";
import { ProjectIntegrations } from "../connect/ProjectIntegrations.js";
import { ProjectSpendLimits } from "../setup/ProjectSpendLimits.js";
import { TicketUpdatesSettings } from "./TicketUpdatesSettings.js";
import { ProjectPeople } from "../admin/projects/ProjectPeople.js";
import { LocalToolsSetting } from "./LocalToolsSetting.js";
import { AlsoSetUp } from "./AlsoSetUp.js";
import { AiForAppCard } from "./AiForAppCard.js";
import { useWeeklySummary } from "../../api/lessons-extras.js";
import { useLessonMode } from "../../api/learned.js";
import { WeeklySummaryRow } from "./lessons/WeeklySummaryRow.js";

/** One titled section of the Settings page. The heading names the region; `id` is its address inside the page (`#people`). */
function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
 return <Stack component="section" gap="md" miw={0} aria-label={title} {...(id === undefined ? {} : { id })}><Title order={2} size="h3">{title}</Title>{children}</Stack>;
}

/** Notifications: the weekly summary of lessons in chat (it used to sit under What Rovara has learned). The same control and the same permissions; nothing is drawn where Code does not serve it. */
export function Notifications({ project }: { project: string }) {
 const summary = useWeeklySummary(project), mode = useLessonMode(project);
 if (!summary.isSuccess) return null;
 return <Section title="Notifications" id="notifications"><WeeklySummaryRow project={project} mode={mode.data?.effective ?? "off"} /></Section>;
}

const lifecycleReader = { parse(value: unknown) { return AppProjectLifecycleSchema.parse(value); } };

function Lifecycle({ project, scope }: { project: string; scope: AdminContext }) {
 const { Panel } = useDesktopControls();
 const lifecycle = useAdminRead("project-lifecycle", project, `/v1/app/projects/${encodeURIComponent(project)}/lifecycle`, lifecycleReader);
 const settled = !lifecycle.isFetching && !lifecycle.isError && !scope.checking;
 const notYet = lifecycle.error instanceof ApiError && lifecycle.error.code === "NOT_ON_CODE_YET";
 const status = lifecycle.data?.status;
 return <Panel className="rv-project-settings-card" aria-label="Archive or restore" data-testid="project-settings-lifecycle">
  <h2>Archive or restore</h2>
  {status === "archived" ? <p>This project is archived. New work stops. Running tasks stop at their next step.</p> : <p>Archiving stops new work in this project. Nothing is deleted, and it can be restored.</p>}
  {notYet && <p className="rv-muted">{PROJECT_LIFECYCLE_WORDS.notYet}</p>}
  {lifecycle.data !== undefined && lifecycle.data.actions.length === 0 && <p className="rv-muted" data-testid="project-settings-lifecycle-none">Only company owners and admins, or this project's admins, can archive or restore it.</p>}
  {status !== undefined && <>
   <ArchiveProject key={`${scope.orgId}:${scope.developerId}:${project}`} name={project} observedStatus={status} available={settled && status === "active" && lifecycle.data!.actions.includes("archive")} />
   <RestoreProject key={`restore:${scope.orgId}:${scope.developerId}:${project}`} name={project} observedStatus={status} available={settled && status === "archived" && lifecycle.data!.actions.includes("restore")} />
  </>}
 </Panel>;
}

export function ProjectSettingsTab({ project, canEdit, repositories = [] }: { project: string; canEdit: boolean; repositories?: ReadonlyArray<{ name?: string | undefined; fullName: string }> }) {
 const api = useOnboardingApi(), { hash } = useLocation();
 const me = useQuery({ queryKey: ["me"], queryFn: api.me });
 // `?tab=settings#people` (the old People address) opens at the people section once the page is drawn.
 useEffect(() => { if (me.data !== undefined && hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView?.(); }, [me.data, hash]);
 if (me.data === undefined) return me.isError ? <p role="alert">Couldn't load your account. Reload this page.</p> : <Skeleton label="Loading Project settings" />;
 const scope: AdminContext = { orgId: me.data.org.orgId, company: me.data.org.name, developerId: me.data.developer.id, role: me.data.developer.orgRole === "owner" || me.data.developer.orgRole === "admin" ? me.data.developer.orgRole : "member", checking: me.isFetching };
 // The order of the approved mock: General, Money, Where tasks can start, People, then the optional extras, and Archive last (a quiet section at the foot).
 return <ProjectScopeContext.Provider value={scope}><Stack gap="xl" className="rv-project-settings" data-testid="project-settings">
  <Section title="General">
   {canEdit && <AiForAppCard project={project} companyAdmin={scope.role !== "member"} />}
   <LocalToolsSetting key={`local-tools:${scope.orgId}:${scope.developerId}:${project}`} project={project} />
  </Section>
  <Section title="Money">
   {/* The company's "AI models for each step" link is in How we work, further down this same tab (one-plan C.3), for owners and admins only. */}<ProjectSpendLimits key={`spend:${scope.orgId}:${scope.developerId}:${project}`} project={project} developerId={scope.developerId} />
  </Section>
  <Section title="Where tasks can start">
   <ProjectIntegrations project={project} canEdit={canEdit} />
   <TicketUpdatesSettings project={project} />
  </Section>
  <Section title="People in this project" id="people">
   <ProjectPeople key={`people:${scope.orgId}:${scope.developerId}:${project}`} name={project} />
  </Section>
  <Notifications project={project} />
  {canEdit && <AlsoSetUp project={project} companyAdmin={scope.role !== "member"} repositories={repositories} />}
  <Lifecycle project={project} scope={scope} />
 </Stack></ProjectScopeContext.Provider>;
}
