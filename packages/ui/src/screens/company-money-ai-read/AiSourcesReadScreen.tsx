import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { servedReadState } from '../../api/served-read.js';
import { useLocation } from 'react-router';
import { PageHeader } from '../../design/PageHeader.js';
import { useAdminContext } from '../admin/admin-context.js';
import { ReadState, ReadSurface } from './ReadState.js';
import { FactChip, Section, Unknown, readTime } from './Parts.js';
import { EmptyOrderLine, SourceOrderRows, sourceStatus } from './SourceOrderRows.js';
import { accessLost, freshFacts, sourcesReader, useMoneyAiRead } from './read-model.js';
import { ModelPolicySections } from '../admin/ai/ModelPolicy.js';
import { SourceOrderEditor } from '../admin/models/SourceOrderEditor.js';
import { ConnectAi, SpendingSection } from './SpendingParts.js';
/** The board's "AI": who pays and the monthly limit, the sources in the order Rovara tries them, then the model system's own sections (how Rovara picks, the models, rules, pinned jobs, notices and the test). */
export function AiSourcesReadScreen() {
 const { orgId, developerId, role, company } = useAdminContext(), client = useQueryClient();
 const sources = useMoneyAiRead('sources', '/v1/app/org/model-sources', sourcesReader(orgId, developerId));
 // A refused read removes every AI fact.
 const refused = accessLost(sources);
 useEffect(() => {
  if (!refused) return;
  const scope = ['company-money-ai-read', orgId, developerId, role];
  const predicate = (query: { queryKey: readonly unknown[] }) => ['sources'].includes(query.queryKey[4] as string);
  void client.cancelQueries({ queryKey: scope, predicate }, { revert: false });
  for (const query of client.getQueryCache().findAll({ queryKey: scope, predicate })) query.setState({ data: undefined });
 }, [client, orgId, developerId, role, refused, sources.data]);
 // A legacy address (/admin/agent-ai, /admin/models ...) arrives here with the section it moved to in the hash: focus it once the page has loaded.
 const { hash } = useLocation(), pageLoaded = freshFacts(sources) !== undefined;
 useEffect(() => {
  if (!hash || !pageLoaded) return;
  const target = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (target === null) return;
  target.tabIndex = -1; target.focus(); target.scrollIntoView?.({ block: 'start' });
 }, [hash, pageLoaded]);
 const blocked = refused;
 const crumbs = [{ label: 'Company', href: '/app/admin' }, { label: 'Connections', href: '/app/admin/connections' }];
 const plain = <PageHeader title="AI and spending" breadcrumbs={crumbs} focusOnMount />;
 if (blocked) return <>{plain}<ReadState<unknown> read={sources} label="AI">{() => null}</ReadState></>;
 const loaded = freshFacts(sources), status = loaded === undefined ? undefined : sourceStatus(loaded);
 return <>
  {loaded === undefined || status === undefined ? plain : <PageHeader title="AI and spending" breadcrumbs={crumbs} meta={<span className="g2-inline"><span>Status</span>{status.chip === null ? <Unknown /> : <FactChip icon="tick">{status.chip}</FactChip>}<span>{`${status.summary}${servedReadState(sources).staleSince === undefined ? ` · Read from Rovara ${readTime(sources.dataUpdatedAt)}` : ''}`}</span></span>} focusOnMount />}
  <ReadSurface reads={[sources]}>
  <p className="g2-lede">Who pays for the AI and the company&apos;s monthly limit, the providers you connect, the order Rovara tries them in, the models, the rules and the jobs you pin are all managed here.</p>
  <SpendingSection {...{ orgId, developerId, role, company }} />
  <Section id="ai-connections" title="Sources, in the order Rovara tries them" label="Source inventory" actions={<><ConnectAi />{loaded === undefined || sources.isError ? undefined : <SourceOrderEditor label="Change order" available={!sources.isFetching && loaded.revision !== undefined && loaded.revision < Number.MAX_SAFE_INTEGER && loaded.sources.some(item => item.available)} />}</>}>
   <ReadState read={sources} label="AI sources" scope="section">{data => data.order.length === 0 ? <EmptyOrderLine status={sourceStatus(data)} sources={data.sources} unservedText="No source order was served." /> : <SourceOrderRows order={data.order} sources={data.sources} />}</ReadState>
  </Section>
  <ModelPolicySections {...{ orgId, developerId, role }} />
  </ReadSurface>
 </>;
}
