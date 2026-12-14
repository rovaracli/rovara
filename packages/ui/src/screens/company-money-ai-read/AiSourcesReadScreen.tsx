import { useEffect, useMemo } from 'react';
import { Text } from '@mantine/core';
import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { servedReadState } from '../../api/served-read.js';
import { useLocation } from 'react-router';
import { PageHeader } from '../../design/PageHeader.js';
import { accessWords, modelSourceHeading, type AgentModelsRead } from '../../api/agent-models.js';
import { useAdminContext } from '../admin/admin-context.js';
import { ReadState, ReadSurface } from './ReadState.js';
import { Card, FactChip, HeldLine, Row, RowList, Section, Unknown, modelName, readTime } from './Parts.js';
import { EmptyOrderLine, sourceStatus } from './SourceOrderRows.js';
import { SourcesBody, SourcesCard, sourceCountWords } from './SourcesCard.js';
import { StepModelRows } from '../admin/models/StepModelRows.js';
import { useModelScope } from '../setup/model-scope.js';
import { accessLost, freshFacts, sourcesReader, stepModelsReader, STEP_MODELS_PATH, useMoneyAiRead } from './read-model.js';
import { AiSpendStep } from '../setup/AiSpendStep.js';
import { ModelNames } from '../setup/model-scope.js';
import { SourceOrderEditor } from '../admin/models/SourceOrderEditor.js';
import { Button } from '../../design/Button.js';
import { Dialog } from '../../design/Dialog.js';
import { ApiError } from '../../api/errors.js';
import { ConnectAi, SpendingSection, agentAiReader } from './SpendingParts.js';
import { AGENT_AI_PATH } from '../../api/admin-agent-ai.js';
import { STEP_NAMES } from "../../text/step-names.js";
import { ENGINE_MODEL_PATH, readEngineModel } from '../../api/ai-spend.js';
import { AllowanceLine } from '../../shell/AllowanceBanner.js';
import { useAppHost } from '../../host.js';
import { createApiClient } from '../../api/client.js';
/** The board's "Change a model": one dialog with the company model, each step's model and the learning model. Same handlers and refusals as the live page; the choices read as model names. */
function ChangeModel({ orgId, developerId, role, company, label = 'Change a model' }: { orgId: string; developerId: string; role: 'owner' | 'admin' | 'member'; company: string; label?: string }) {
 return <Dialog title="Change a model" description="Choose a model for the company, for one step or for learning, then save it. A running task keeps its model until its next AI call." trigger={<Button>{label}</Button>}>
  <ModelNames.Provider value={modelName}><AiSpendStep compact {...{ orgId, developerId, role, company }} /></ModelNames.Provider>
 </Dialog>;
}
/** Said under the flat list when the company saved more than one source and the gateway cannot say which source offers which model: the list is every source in the order, not only the first. */
export const MODELS_FROM_ALL_SOURCES = "This list includes the models of every source in your order. A call goes to the first source that offers its model, so a model from a later source is used only when the earlier sources cannot run it.";
const countText = (count: number) => `${String(count)} ${count === 1 ? 'model' : 'models'}`;
/** A model's name, and after it what the catalog says when the company's account cannot call it ("no access" or "no quota"): such a model is listed so the verdict is seen, and is never offered in a picker. */
function modelNames(data: Pick<AgentModelsRead, 'facts'>, ids: readonly string[]): React.ReactNode {
 if (!ids.some(id => data.facts?.[id]?.access !== undefined)) return ids.map(modelName).join(', ');
 return ids.map((id, index) => {
  const access = data.facts?.[id]?.access;
  return <span key={id}>{modelName(id)}{access === undefined ? null : <> <span data-testid={`model-access-${id}`} style={{ color: 'var(--rv-text-muted)' }}>({accessWords(access)})</span></>}{index === ids.length - 1 ? '' : ', '}</span>;
 });
}
/** The models by source: a heading and a count for each source in the company's order, then its model names. */
function ModelsBySource({ groups, data }: { groups: NonNullable<AgentModelsRead['sources']>; data: Pick<AgentModelsRead, 'facts'> }) {
 return <RowList label="Models by source">{groups.map(group => <Row key={group.source} title={modelSourceHeading(group.source)} end={countText(group.models.length)} meta={<span title={group.models.join(', ')}>{modelNames(data, group.models)}</span>} />)}</RowList>;
}
/**
 * The models on offer to the company (GET /org/agent-models offered[] and, from a gateway that says it, sources[]: which source offers which model). With the groups the models are listed by source in the
 * company's saved order, each under the source that would run and pay for it, with a count per source; the title then makes no per-source claim. Without them (a gateway older than the groups) the one flat list is
 * shown, and the title names Rovara's AI only when the models have been read and the served effective source (the same read as "Who pays", same key) is Rovara's AI; otherwise, and while either read is pending or
 * failed, it makes no per-source claim (so the title never says Rovara's AI and then changes when the groups arrive). Mounted only with the page's facts, so a refused composition leaves no agent-ai read behind.
 */
function ModelsOffered({ models, sourceCount }: { models: UseQueryResult<AgentModelsRead>; sourceCount: number }) {
 const agentAi = useMoneyAiRead('agent-ai', AGENT_AI_PATH, agentAiReader), served = freshFacts(agentAi), read = freshFacts(models);
 const rovaraTitle = served !== undefined && (served.source ?? served.effectiveSource) === 'rovara' && read !== undefined && read.sources === undefined;
 return <Section title={rovaraTitle ? "Models offered through Rovara's AI" : 'Models you can use'} label="Models">
  <ReadState read={models} label="Models" scope="section">{data => data.sources !== undefined ? <ModelsBySource groups={data.sources} data={data} /> : <><RowList><Row title={<span title={data.listed.join(', ')}>{modelNames(data, data.listed)}</span>} /></RowList>{sourceCount > 1 && <p className="g2-note" data-testid="models-from-all-sources">{MODELS_FROM_ALL_SOURCES}</p>}</>}</ReadState>
 </Section>;
}
/** The board's "AI": the sources in the order Rovara tries them, the models on offer, and the model each step uses now. */
export function AiSourcesReadScreen() {
 const allowanceHost = useAppHost(), allowanceApi = useMemo(() => createApiClient(allowanceHost), [allowanceHost]);
 const { orgId, developerId, role, company, phone = false } = useAdminContext(), client = useQueryClient(), stepScope = useModelScope('step-models-page', orgId, developerId, role);
 const sources = useMoneyAiRead('sources', '/v1/app/org/model-sources', sourcesReader(orgId, developerId));
 const models = useMoneyAiRead('models', STEP_MODELS_PATH, stepModelsReader);
 // When the company chose no model and its sources cannot run Rovara's default, Code runs the best offered model instead and says so (`defaultNotOffered`).
 const engine = freshFacts(useMoneyAiRead('engine-model', ENGINE_MODEL_PATH, { parse: readEngineModel }));
 // A refused read removes every AI fact; when both reads failed one block says so once.
 const refused = accessLost(sources) || accessLost(models);
 useEffect(() => {
  if (!refused) return;
  const scope = ['company-money-ai-read', orgId, developerId, role];
  const predicate = (query: { queryKey: readonly unknown[] }) => ['sources', 'models', 'engine-model'].includes(query.queryKey[4] as string);
  // The composition is refused as a whole: cancel late siblings and erase both private projections.
  void client.cancelQueries({ queryKey: scope, predicate }, { revert: false });
  for (const query of client.getQueryCache().findAll({ queryKey: scope, predicate })) query.setState({ data: undefined });
 }, [client, orgId, developerId, role, refused, sources.data, models.data]);
 // A legacy address (/admin/agent-ai, /admin/models ...) arrives here with the section it moved to in the hash: focus it once the page has loaded.
 const { hash } = useLocation(), pageLoaded = freshFacts(sources) !== undefined && (freshFacts(models) !== undefined || models.isError);
 useEffect(() => {
  if (!hash || !pageLoaded) return;
  const target = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (target === null) return;
  target.tabIndex = -1; target.focus(); target.scrollIntoView?.({ block: 'start' });
 }, [hash, pageLoaded]);
 // The step-models route is wired per deployment (Code: the model-choice switch); where it is not served, the company and learning model stay changeable (their own routes), never hidden.
 const modelsNotServed = models.error instanceof ApiError && models.error.status === 501 && models.error.code === 'NOT_ON_CODE_YET';
 // Served and not allowed to change = no button. Anything not yet answered (a first read, or the re-read after a save) keeps it mounted: unmounting an open dialog would lose its saved line.
 const stepModelsAllow = freshFacts(models) === undefined || freshFacts(models)?.canChange === true;
 const blocked = refused || (sources.isError && models.isError && freshFacts(sources) === undefined && freshFacts(models) === undefined);
 const crumbs = [{ label: 'Company', href: '/app/admin' }, { label: 'Connections', href: '/app/admin/connections' }];
 const plain = <PageHeader title="AI and spending" breadcrumbs={crumbs} focusOnMount />;
 if (blocked) return <>{plain}<ReadState<unknown> read={{
  ...(accessLost(models) && !accessLost(sources) ? models : sources),
  // The error block represents both reads, including the successful sibling whose data was purged.
  refetch: async options => {
   const [result] = await Promise.all([sources.refetch(options), models.refetch(options)]);
   return result;
  },
 }} label="AI">{() => null}</ReadState></>;
 const loaded = freshFacts(sources), status = loaded === undefined ? undefined : sourceStatus(loaded), counts = loaded === undefined ? undefined : sourceCountWords(loaded), readAt = servedReadState(sources).staleSince === undefined && servedReadState(models).staleSince === undefined ? `Read from Rovara ${readTime(sources.dataUpdatedAt)}` : '';
 return <>
  {/* The source count is said once, on the AI sources card; the header chip names the status only when the card has no count to show. */}
  {loaded === undefined || status === undefined ? plain : <PageHeader title="AI and spending" breadcrumbs={crumbs} meta={<span className="g2-inline">{counts === undefined && <><span>Status</span>{status.chip === null ? <Unknown /> : <FactChip icon="tick">{status.chip}</FactChip>}</>}<span>{counts !== undefined ? readAt : `${status.summary}${readAt === '' ? '' : ` · ${readAt}`}`}</span></span>} focusOnMount />}
  <ReadSurface reads={[sources, models]}>
  <div id="ai-connections">
   {/* AI-ALLOWANCE 1214: the allowance figures are an owner's or admin's (a member gets none from the read), so a member's page never asks for them. */}
   {role !== 'member' && <AllowanceLine get={(path, reader) => allowanceApi.get(path, reader)} />}
   <SourcesCard snapshot={loaded} actions={<><ConnectAi />{loaded === undefined || sources.isError ? undefined : phone ? <Text size="sm" c="dimmed" role="note" p="sm" style={{ border: "1px dashed var(--rv-border-medium)", borderRadius: "var(--rv-radius-sm)" }} data-testid="needs-larger-sources">Changing the order of AI sources needs a larger screen: you check the new order against the old one side by side.</Text> : <SourceOrderEditor label="Change order" available={!sources.isFetching && loaded.revision !== undefined && loaded.revision < Number.MAX_SAFE_INTEGER && loaded.sources.some(item => item.available)} />}</>}>
    <ReadState read={sources} label="AI sources" scope="section">{data => <>
     <SourcesBody snapshot={data} />
     {data.order.length === 0 && <EmptyOrderLine status={sourceStatus(data)} sources={data.sources} unservedText="No source order was served." />}
    </>}</ReadState>
   </SourcesCard>
  </div>
  {(freshFacts(models) !== undefined || !models.isError || modelsNotServed) && <div id="ai-models"><Card title="Model for each step" label="Effective step models" sub={`${STEP_NAMES.join(", ")}: the same names on every page.`} actions={!sources.isError && (modelsNotServed || (!models.isError && stepModelsAllow)) ? <ChangeModel {...{ orgId, developerId, role, company }} /> : undefined}>
   {engine?.defaultNotOffered !== undefined && engine.model !== null && <HeldLine role="status">{`Rovara is using ${modelName(engine.model)} because your sources can't run ${modelName(engine.defaultNotOffered)}.`}</HeldLine>}
   <ReadState read={models} label="Step models" scope="section">{data => <>
    {/* A step refused: Code says no offered model can run it (the company model, or a step's own, is not one the sources in the order serve). Said once, above the rows. */}
    {data.steps.some(step => step.refused) && <HeldLine role="status"><strong>{`Your AI sources can't run the current models${data.steps.every(step => step.refused) ? '' : ' for some steps'}. Pick models they can run.`}</strong></HeldLine>}
    {data.steps.length > 0 && <ModelNames.Provider value={modelName}><StepModelRows data={data} scope={stepScope} fallbackModel={engine?.model} reload={() => { void models.refetch(); }} /></ModelNames.Provider>}
    {data.steps.length === 0 && <div className="g2-held-row"><Unknown /><HeldLine role="status">No step models were served.</HeldLine></div>}
    <p className="g2-note">A running task keeps its model until its next AI call.</p>
   </>}</ReadState>
  </Card></div>}
  <SpendingSection {...{ orgId, developerId, role, company }} />
  <ModelsOffered models={models} sourceCount={freshFacts(sources)?.order.length ?? 0} />
  </ReadSurface>
 </>;
}
