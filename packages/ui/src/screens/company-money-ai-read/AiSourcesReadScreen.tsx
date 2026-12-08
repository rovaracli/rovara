import { useEffect } from 'react';
import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { servedReadState } from '../../api/served-read.js';
import { useLocation } from 'react-router';
import { PageHeader } from '../../design/PageHeader.js';
import { DataTable } from '../../design/DataTable.js';
import { ALSO_USED_FOR, STEP_GROUPS, modelSourceHeading, priceText, type AgentModelsRead } from '../../api/agent-models.js';
import { useAdminContext } from '../admin/admin-context.js';
import { ReadState, ReadSurface } from './ReadState.js';
import { FactChip, HeldLine, ModelText, Row, RowList, Section, TitleCell, Unknown, modelName, readTime } from './Parts.js';
import { EmptyOrderLine, SourceOrderRows, sourceStatus } from './SourceOrderRows.js';
import { accessLost, freshFacts, sourcesReader, stepModelsReader, STEP_MODELS_PATH, useMoneyAiRead } from './read-model.js';
import { AiSpendStep } from '../setup/AiSpendStep.js';
import { ModelNames } from '../setup/model-scope.js';
import { SourceOrderEditor } from '../admin/models/SourceOrderEditor.js';
import { Button } from '../../design/Button.js';
import { Dialog } from '../../design/Dialog.js';
import { ApiError } from '../../api/errors.js';
import { ConnectAi, SpendingSection, agentAiReader } from './SpendingParts.js';
import { AGENT_AI_PATH } from '../../api/admin-agent-ai.js';
import { ENGINE_MODEL_PATH, readEngineModel } from '../../api/ai-spend.js';
/** The step names of the project's How we work page (Understand, Plan, Plan check, Build, Review), with the two reviews told apart. */
const STEP_LABELS: Record<string, string> = { understand: 'Understand', plan: 'Plan', plan_check: 'Plan check', build: 'Build', code_review: 'Code review', security_review: 'Security review', pull_request: 'Pull request feedback' };
const stepLabel = (stage: string) => STEP_LABELS[stage] ?? STEP_GROUPS.find(group => group.stage === stage)?.label ?? stage;
const UNAVAILABLE = 'Unavailable: no model your AI source offers can run this step';
/** The board's "Change a model": one dialog with the company model, each step's model and the learning model. Same handlers and refusals as the live page; the choices read as model names. */
function ChangeModel({ orgId, developerId, role, company, label = 'Change a model' }: { orgId: string; developerId: string; role: 'owner' | 'admin' | 'member'; company: string; label?: string }) {
 return <Dialog title="Change a model" description="Choose a model for the company, for one step or for learning, then save it. A running task keeps its model until its next AI call." trigger={<Button>{label}</Button>}>
  <ModelNames.Provider value={modelName}><AiSpendStep compact {...{ orgId, developerId, role, company }} /></ModelNames.Provider>
 </Dialog>;
}
/** Said under the flat list when the company saved more than one source and the gateway cannot say which source offers which model: the list is every source in the order, not only the first. */
export const MODELS_FROM_ALL_SOURCES = "This list includes the models of every source in your order. A call goes to the first source that offers its model, so a model from a later source is used only when the earlier sources cannot run it.";
const countText = (count: number) => `${String(count)} ${count === 1 ? 'model' : 'models'}`;
/** The models by source: a heading and a count for each source in the company's order, then its model names. */
function ModelsBySource({ groups }: { groups: NonNullable<AgentModelsRead['sources']> }) {
 return <RowList label="Models by source">{groups.map(group => <Row key={group.source} title={modelSourceHeading(group.source)} end={countText(group.models.length)} meta={<span title={group.models.join(', ')}>{group.models.map(modelName).join(', ')}</span>} />)}</RowList>;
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
  <ReadState read={models} label="Models" scope="section">{data => data.sources !== undefined ? <ModelsBySource groups={data.sources} /> : <><RowList><Row title={<span title={data.offered.join(', ')}>{data.offered.map(modelName).join(', ')}</span>} /></RowList>{sourceCount > 1 && <p className="g2-note" data-testid="models-from-all-sources">{MODELS_FROM_ALL_SOURCES}</p>}</>}</ReadState>
 </Section>;
}
/** The board's "AI": the sources in the order Rovara tries them, the models on offer, and the model each step uses now. */
export function AiSourcesReadScreen() {
 const { orgId, developerId, role, company } = useAdminContext(), client = useQueryClient();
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
 const loaded = freshFacts(sources), status = loaded === undefined ? undefined : sourceStatus(loaded);
 return <>
  {loaded === undefined || status === undefined ? plain : <PageHeader title="AI and spending" breadcrumbs={crumbs} meta={<span className="g2-inline"><span>Status</span>{status.chip === null ? <Unknown /> : <FactChip icon="tick">{status.chip}</FactChip>}<span>{`${status.summary}${servedReadState(sources).staleSince === undefined && servedReadState(models).staleSince === undefined ? ` · Read from Rovara ${readTime(sources.dataUpdatedAt)}` : ''}`}</span></span>} focusOnMount />}
  <ReadSurface reads={[sources, models]}>
  <p className="g2-lede">Who pays for the AI and the company&apos;s monthly limit, the providers you connect, the order Rovara tries them in, and the model each step uses are all managed here.</p>
  <SpendingSection {...{ orgId, developerId, role, company }} />
  <Section id="ai-connections" title="Sources, in the order Rovara tries them" label="Source inventory" actions={<><ConnectAi />{loaded === undefined || sources.isError ? undefined : <SourceOrderEditor label="Change order" available={!sources.isFetching && loaded.revision !== undefined && loaded.revision < Number.MAX_SAFE_INTEGER && loaded.sources.some(item => item.available)} />}</>}>
   <ReadState read={sources} label="AI sources" scope="section">{data => data.order.length === 0 ? <EmptyOrderLine status={sourceStatus(data)} sources={data.sources} unservedText="No source order was served." /> : <SourceOrderRows order={data.order} sources={data.sources} />}</ReadState>
  </Section>
  <ModelsOffered models={models} sourceCount={freshFacts(sources)?.order.length ?? 0} />
  {(freshFacts(models) !== undefined || !models.isError || modelsNotServed) && <Section id="ai-models" title="The model each step uses now" label="Effective step models" actions={!sources.isError && (modelsNotServed || (!models.isError && stepModelsAllow)) ? <ChangeModel {...{ orgId, developerId, role, company }} /> : undefined}>
   {engine?.defaultNotOffered !== undefined && engine.model !== null && <HeldLine role="status">{`Rovara is using ${modelName(engine.model)} because your sources can't run ${modelName(engine.defaultNotOffered)}.`}</HeldLine>}
   <ReadState read={models} label="Step models" scope="section">{data => <>
    {/* A step refused: Code says no offered model can run it (the company model, or a step's own, is not one the sources in the order serve). Said once, above the rows, beside "Change a model". */}
    {data.steps.some(step => step.refused) && <HeldLine role="status"><strong>{`Your AI sources can't run the current models${data.steps.every(step => step.refused) ? '' : ' for some steps'}. Pick models they can run.`}</strong></HeldLine>}
    {data.steps.length > 0 && <DataTable caption="Effective step models" rows={data.steps} rowKey={step => step.stage} columns={[
     { key: 'step', title: 'Step', render: step => <TitleCell title={stepLabel(step.stage)} {...(ALSO_USED_FOR[step.stage] === undefined ? {} : { sub: `Also used for ${ALSO_USED_FOR[step.stage]}` })} summary={`${step.refused ? UNAVAILABLE : step.effective === null ? 'Model not read' : modelName(step.effective.model)} · ${step.setting === null ? 'Company default' : 'Set for this step'}`} /> },
     { key: 'model', title: 'Model in effect', render: step => step.refused ? <>{UNAVAILABLE}{!sources.isError && (modelsNotServed || (!models.isError && stepModelsAllow)) && <> <ChangeModel label="Choose a model" {...{ orgId, developerId, role, company }} /></>}</> : step.effective === null ? <Unknown /> : <><ModelText id={step.effective.model} />{priceText(step.effective.priceUsdPerMillion) !== undefined && <small>{priceText(step.effective.priceUsdPerMillion)}</small>}</> },
     { key: 'chosen', title: 'Chosen in', render: step => step.setting === null ? 'Company default' : 'Set for this step' },
    ]} />}
    {data.steps.length === 0 && <div className="g2-held-row"><Unknown /><HeldLine role="status">No step models were served.</HeldLine></div>}
    <p className="g2-note">A running task keeps its model until its next AI call.</p>
   </>}</ReadState>
  </Section>}
  </ReadSurface>
 </>;
}
