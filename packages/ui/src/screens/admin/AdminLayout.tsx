import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Box, Container, Flex, Group, NativeSelect, NavLink as MantineNavLink, ScrollArea, Stack, Tabs, Text, ThemeIcon } from "@mantine/core";
import { Building2 } from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppMeResponseReaderSchema } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createApiClient } from "../../api/client.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { paths } from "../../paths.js";
import { AGENT_DIRECTORY_OFFERED } from "../../shell/agent-directory-gate.js";
import { activeAdminTab, visibleAdminSections } from "./admin-nav.js";
import "./admin.css";
import { useAdminContext as scopedAdminContext, type AdminContext } from "./admin-context.js";
export function useAdminContext() { return scopedAdminContext(); }
const narrowViewport = () => false;
function OwnRoleReceipt({ initial }: { initial: boolean }) {
 const [show] = useState(initial), location = useLocation(), navigate = useNavigate();
 const state = location.state as { roleChange?: unknown } | null;
 useEffect(() => { if (show && state?.roleChange !== undefined) { void navigate(location.pathname + location.search + location.hash, { replace: true, state: null }); } }, [show, state, navigate, location.pathname, location.search, location.hash]);
 return show ? <p role="status">Your company role is now Member. Administration access has ended.</p> : null;
}

/** On a phone the side menu is one picker: the sections (and Agents) in a list, the section's own tabs scroll sideways below it. */
function PhoneMenu({ company, sections, current, directory }: { company: string; sections: ReturnType<typeof visibleAdminSections>; current: string | undefined; directory: boolean }) {
 const navigate = useNavigate(), others = sections.filter(section => section.id !== current).map(section => section.label);
 const options = [...(current === undefined ? [{ value: "", label: "Choose a page", disabled: true }] : []), ...sections.map(section => ({ value: section.id, label: section.label })), ...(directory ? [{ value: "agents", label: "Agents" }] : [])];
 return <Stack component="nav" aria-label="Administration" gap="xs" px="var(--rv-page-gutter, 16px)" pt="md" pb="sm" bg="var(--rv-bg-raised)" style={{ borderBottom: "1px solid var(--rv-border)" }} data-testid="admin-phone-menu">
  <Text size="sm" c="dimmed">Administration{" \u00b7 "}<VisibleText text={company} /></Text>
  <NativeSelect aria-label="Administration page" size="md" value={current ?? ""} data={options} onChange={event => { const id = event.currentTarget.value, section = sections.find(item => item.id === id); void navigate(section !== undefined ? section.tabs[0]!.to : paths.directory); }} />
  {others.length > 0 && <Text size="sm" c="dimmed">{others.join(", ")} {others.length === 1 ? "is" : "are"} in this picker.</Text>}
 </Stack>;
}

export function AdminLayout() {
 return <MantineDesktopArea><AdminView /></MantineDesktopArea>;
}

function AdminView() {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), query = useQueryClient();
 const viewport = useMemo(() => ({ subscribe: (listener: () => void) => host.viewport?.subscribe(listener) ?? (() => undefined), snapshot: () => (host.viewport?.width() ?? 0) >= 1024 }), [host]);
 const largeScreen = useSyncExternalStore(viewport.subscribe, viewport.snapshot, narrowViewport);
 const agentDirectoryOffered = AGENT_DIRECTORY_OFFERED;
 const location = useLocation(), navigate = useNavigate();
 const modelOnly = /^\/app\/admin\/(?:ai-spending|models(?:\/[^/]+)?|agent-ai|learning-ai|second-review)\/?$/u.test(location.pathname);
 const supported = host.kind === "web" && (host.features.admin || modelOnly);
 // A cached navigation role is not authority to open the directory. Recheck on entry and window focus.
 const identity = useQuery({ queryKey: ["admin", "identity"], queryFn: () => api.get("/v1/app/me", AppMeResponseReaderSchema), enabled: supported, staleTime: 0, gcTime: 0, refetchOnMount: "always" });
 const state = location.state as { roleChange?: { orgId?: string; developerId?: string; role?: string } } | null;
 const receipt = state?.roleChange;
 const ownReceipt = identity.isSuccess && receipt?.orgId === identity.data?.org.orgId && receipt?.developerId === identity.data?.developer.id && receipt?.role === identity.data?.developer.orgRole && receipt?.role === "member";
 const role = identity.data?.developer.orgRole;
 // Lane C: the permitted waiting queue is also available to ordinary members.
 const companyAdmin = role === "owner" || role === "admin";
 const waitingOnly = role === "member" && activeAdminTab(visibleAdminSections("member"), location.pathname)?.tab.members === true;
 const allowed = supported && identity.isSuccess && (companyAdmin || waitingOnly || (modelOnly && role === "member"));
 useEffect(() => {
  // Access lost (or not yet proven): drop the whole admin cache area, lane B project data included. Only the identity check that decides access is kept, or this purge would cancel the recheck itself.
  if (!allowed || (modelOnly && !companyAdmin)) { const adminData = { queryKey: ["admin"], predicate: (entry: { queryKey: readonly unknown[] }) => entry.queryKey[1] !== "identity" }; void query.cancelQueries(adminData); query.removeQueries(adminData); }
 }, [allowed, modelOnly, companyAdmin, query]);
 if (supported && identity.isPending) return <Box component="section" px="xl" py={40} aria-label="Administration access" aria-busy="true"><Skeleton label="Checking administration access" /></Box>;
 if (!allowed || identity.data === undefined) return <Box component="section" px="xl" py={40}><PageHeader focusOnMount title="Administration unavailable" /><p>Administration is available to company owners and admins in the web app.</p>{identity.isSuccess && role === "member" && <OwnRoleReceipt key={`${location.pathname}:${identity.data.org.orgId}:${identity.data.developer.id}`} initial={ownReceipt} />}<NavLink to="/app">Go to Today</NavLink>{supported && identity.isError && <><p role="alert">{identity.dataUpdatedAt > 0 ? "Couldn't re-check your administration access. Try again." : "Couldn't verify your administration access. Try again."}</p><Button onClick={() => { void identity.refetch(); }}>Try again</Button></>}</Box>;
 const outlet = <Outlet context={{ orgId: identity.data.org.orgId, company: identity.data.org.name, developerId: identity.data.developer.id, role, checking: identity.isFetching, phone: !largeScreen } satisfies AdminContext} />;
 // A member reaches only the read-only model card, without the admin menu; owners and admins keep the full layout.
 if (modelOnly && !companyAdmin) return <Container className="rv-admin-surface" size={1280} py="xl">{outlet}</Container>;
 const sections = visibleAdminSections(role === "owner" || role === "admin" ? role : "member"), here = activeAdminTab(sections, location.pathname), showTabs = here !== undefined && here.section.tabs.length > 1;
 // On a phone the same page keeps its place in the tree (the side menu becomes one picker, the tabs scroll sideways), so an open dialog, a picker or a half-typed form keeps its state when the window changes size.
 const phone = !largeScreen;
 return <Flex className="rv-admin" data-admin-phone={phone || undefined} direction={phone ? "column" : "row"} mih="100dvh" aria-busy={identity.isFetching}>
   {phone ? <PhoneMenu company={identity.data.org.name} sections={sections} current={here?.section.id} directory={agentDirectoryOffered && companyAdmin} /> : <Box component="nav" aria-label="Administration" w="clamp(200px, 15vw, 224px)" flex="0 0 auto" h="100dvh" pos="sticky" top={0} bg="var(--rv-bg-raised)" style={{ borderInlineEnd: "1px solid var(--rv-border)" }}>
    <ScrollArea h="100%" scrollbars="y" type="auto">
     <Stack gap="xs" p="sm" py="xl">
      <Group gap={9} wrap="nowrap" px={8} pb="sm">
       <ThemeIcon variant="light" size={32}><Building2 size={17} aria-hidden="true" /></ThemeIcon>
       <Box miw={0}><Text fw={600} size="sm">Administration</Text><Text size="xs" c="dimmed" truncate title={visibleText(identity.data.org.name)}><VisibleText text={identity.data.org.name} /></Text></Box>
      </Group>
      <Stack gap={2}>
       {sections.map(section => <MantineNavLink key={section.id} component={Link} to={section.tabs[0]!.to} label={section.label} active={here?.section.id === section.id} aria-current={here?.section.id === section.id ? "page" : undefined} />)}
       {agentDirectoryOffered && companyAdmin && <MantineNavLink component={Link} to={paths.directory} label="Agents" />}
      </Stack>
      <Text size="xs" c="dimmed" px={8} pt="sm">Each setting lives in one place. Other pages show it as &quot;Company policy&quot;.</Text>
     </Stack>
    </ScrollArea>
   </Box>}
   <Box className="rv-admin-surface" miw={0} flex={1}>
    <Container size={1360} px="var(--rv-page-gutter)" py="xl">
     {showTabs && !phone && <Stack gap={4} mb="md"><Text component="p" fz={26} fw={600} lh={1.2}>{here.section.label}</Text><Text c="dimmed" maw="85ch">{here.section.blurb}</Text></Stack>}
     {showTabs ? <Tabs activateTabWithKeyboard={false} value={here.tab.id} onChange={id => { const tab = here.section.tabs.find(item => item.id === id); if (tab !== undefined) void navigate(tab.to); }}>
      <Tabs.List aria-label={here.section.label} mb="lg" {...(phone ? { style: { flexWrap: "nowrap", overflowX: "auto" } } : {})}>{here.section.tabs.map(tab => <Tabs.Tab key={tab.id} value={tab.id} {...(phone ? { style: { flex: "none" } } : {})}>{tab.label}</Tabs.Tab>)}</Tabs.List>
      <Tabs.Panel value={here.tab.id} data-admin-tabbed="">{outlet}</Tabs.Panel>
     </Tabs> : outlet}
    </Container>
   </Box>
  </Flex>;
}
