import { useEffect, useRef, useState } from 'react';
import { productAiPath, readProductAi, usdToMicros, type ProductAiRead } from '../../api/admin-product-ai.js';
import { Button } from '../../design/Button.js';
import { TextField } from '../../design/TextField.js';
import { VisibleText } from '../../design/VisibleText.js';
import { Money } from '../../design/Money.js';
import { EvalApprovalSection, useProductAiSend } from '../admin/product-ai/ProductAiScreen.js';
import { ProjectProviders } from '../admin/product-ai/ProjectProviders.js';
import { useAdminRead } from '../admin/models/read.js';
import { ReadState } from './ReadState.js';
/**
 * The board's "Add a product AI key to <project>" card, for Add a key and Replace: the provider, the write-only key (or the Vertex AI setup) and the project's eval budget.
 * Every change goes through the same send as the live page (useProductAiSend): same paths, bodies, revision and refusal words. A typed key is sent once and never shown again.
 */
export function ProductAiKeyEditor({ project, onClose }: { project: string; onClose: () => void }) {
 const read = useAdminRead(`product-ai-${project}`, productAiPath(project), { parse: readProductAi }, { stable: true });
 return <ReadState read={read} label={`${project} key settings`} scope="section">{settings => <EditorBody settings={settings} reload={() => { void read.refetch(); }} onClose={onClose} />}</ReadState>;
}
function EditorBody({ settings, reload, onClose }: { settings: ProductAiRead; reload: () => void; onClose: () => void }) {
 const { busy, notice, send } = useProductAiSend(settings.project, settings.revision, reload);
 const path = productAiPath(settings.project), connected = settings.key.connected || settings.vertex.connected || settings.bedrock.connected || Object.values(settings.providers).some(p => p.connected);
 const [calls, setCalls] = useState(String(settings.evalBudget.calls)), [usd, setUsd] = useState(String(settings.evalBudget.costMicros / 1_000_000));
 const budgetMicros = usdToMicros(usd), callsOk = /^\d{1,6}$/u.test(calls) && Number(calls) >= 1;
 const title = connected ? `Replace the product AI key on ${settings.project}` : `Add a product AI key to ${settings.project}`;
 // The form opens far below the project list: bring it into view and put the cursor on its provider picker, so the press visibly did something.
 const card = useRef<HTMLElement>(null);
 useEffect(() => {
  card.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  card.current?.querySelector<HTMLElement>('select')?.focus({ preventScroll: true });
 }, []);
 return <section ref={card} className="g2-card g2-editor" aria-label={title}>
  <h2>{title}</h2>
  {notice !== undefined && <p className="g2-row-notice" role={notice.ok ? 'status' : 'alert'}><VisibleText text={notice.text} /></p>}
  <ProjectProviders settings={settings} busy={busy} send={send} path={path} removable={false} refusal={notice?.ok === false ? notice.reason : undefined} />
  <section className="g2-editor-budget" aria-label="Eval budget">
   <h3>Eval budget</h3>
   <p className="g2-note">Each eval stage may hold at most <strong>{settings.evalBudget.calls}</strong> calls and <strong><Money usd={settings.evalBudget.costMicros / 1_000_000} /></strong>.</p>
   <div className="g2-editor-fields">
    <TextField label="Calls per stage" inputMode="numeric" value={calls} onChange={event => { setCalls(event.target.value); }} {...(callsOk ? {} : { error: 'A whole number, 1 or more.' })} />
    <TextField label="Spend per stage (USD)" inputMode="decimal" value={usd} onChange={event => { setUsd(event.target.value); }} {...(budgetMicros !== undefined && budgetMicros > 0 ? {} : { error: 'An amount in dollars, above 0.' })} />
    <Button busy={busy} disabled={!callsOk || budgetMicros === undefined || budgetMicros === 0} onClick={() => { void send('PUT', `${path}/eval-budget`, { calls: Number(calls), costMicros: budgetMicros }, 'Eval budget saved.'); }}>Save eval budget</Button>
   </div>
  </section>
  <EvalApprovalSection settings={settings} busy={busy} send={send} />
  <div className="g2-editor-close"><Button onClick={onClose}>Close</Button></div>
 </section>;
}
