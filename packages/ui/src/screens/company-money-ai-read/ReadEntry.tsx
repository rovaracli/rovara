import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { AppHostProvider, useAppHost } from '../../host.js';
import { OutcomeNotConfirmed } from '../../design/OutcomeNotConfirmed.js';
import { MantineAppearance } from '../../design/MantineAppearance.js';
import { PageHeader } from '../../design/PageHeader.js';
import { ModelPolicySections } from '../admin/ai/ModelPolicy.js';
import { useAdminContext, type AdminContext } from '../admin/admin-context.js';
import { UnfencedHostContext } from '../admin/ai-spending/UnfencedHost.js';
import { moneyAiActionHost } from './action-host.js';
import { FactChip, HeldLine } from './Parts.js';
import './company-money-ai-read.css';
export function ReadEntry({ children }: { children: ReactNode }) {
 const scope = useAdminContext(), location = useLocation();
 return <MantineAppearance><section className="rv-company-money-ai-read">
  {scope.checking ? <HeldLine role="status">Checking your company access…</HeldLine>
   : scope.role === 'member' && location.pathname === '/app/admin/ai-spending' ? <MemberAi scope={scope} />
   : scope.role !== 'owner' && scope.role !== 'admin' ? <HeldLine role="alert">Only company owners and admins can read this.</HeldLine>
   : <ActionEntry key={`${scope.orgId}:${scope.developerId}:${scope.role}`} scope={scope}>{children}</ActionEntry>}
 </section></MantineAppearance>;
}
/** A member's AI page: the models, rules, pinned jobs and notices, read only. A legacy address (/admin/agent-ai, /admin/models ...) arrives with the section it moved to in the hash: it is focused once the page has drawn. */
function MemberAi({ scope }: { scope: AdminContext }) {
 const { hash } = useLocation();
 useEffect(() => {
  if (!hash) return;
  const timer = setTimeout(() => {
   const target = document.getElementById(decodeURIComponent(hash.slice(1)));
   if (target === null) return;
   target.tabIndex = -1; target.focus(); target.scrollIntoView?.({ block: 'start' });
  }, 0);
  return () => clearTimeout(timer);
 }, [hash]);
 return <>
  <PageHeader focusOnMount title="AI and spending" breadcrumbs={[{ label: 'Company' }, { label: 'AI' }]} meta={<span className="g2-inline"><span>Access</span><FactChip>Read only</FactChip></span>} />
  <p className="g2-lede">Which models Rovara can use, and the company's AI rules and pinned jobs. Only a company owner or admin can change them.</p>
  <section id="ai-connections" aria-label="AI connections"><h2>AI connections</h2><p>Only a company owner or admin can see and change the AI connections. Ask one of them.</p></section>
  <ModelPolicySections orgId={scope.orgId} developerId={scope.developerId} role="member" />
 </>;
}
function ActionEntry({ scope, children }: { scope: AdminContext; children: ReactNode }) {
 const host = useAppHost(), client = useQueryClient(), live = useRef(false);
 const [, refresh] = useState(0);
 useEffect(() => {
  live.current = true;
  const update = () => refresh(value => value + 1);
  window.addEventListener('storage', update);
  return () => { live.current = false; window.removeEventListener('storage', update); };
 }, []);
 const { orgId, developerId, role, checking, company } = scope;
 // The factory captures callbacks; only async transport calls invoke them, never render.
 // eslint-disable-next-line react-hooks/refs
 const actions = useMemo(() => moneyAiActionHost(host, client, { orgId, developerId, role, checking, company }, () => live.current, () => { if (live.current) refresh(value => value + 1); }), [host, client, orgId, developerId, role, checking, company]);
 return <AppHostProvider host={actions.host}>
  <div>
  {actions.pending().length > 0 && <OutcomeNotConfirmed title="Action outcome not confirmed" happened="A change may still be in progress or its answer was lost." safe="The same action stays locked. Checking sends no change." next="Check the current state before making another change." check={{ label: 'Check action outcome', onCheck: () => { void actions.check(); } }} refCode="G2-ACTION-UNCONFIRMED" />}
  <UnfencedHostContext.Provider value={host}>{children}</UnfencedHostContext.Provider>
  </div>
 </AppHostProvider>;
}
