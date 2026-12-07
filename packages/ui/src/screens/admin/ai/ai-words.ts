// Admin > AI (model system slice 7): the fixed words of the page, and the small pure helpers that turn the gateway's facts about a model into plain sentences.
import type { ModelCatalogFacts, ModelJobRating, RatingJob } from "../../../api/agent-models.js";
import type { PinJob, PolicyDraft, PolicyPin, PolicyRules, Tier } from "../../../api/model-policy.js";

export const AI_WORDS = Object.freeze({
 picksTitle: "How Rovara picks",
 picksIntro: "Rovara picks the models for each task from what the task touches. You set limits and rules. Each task shows what was picked and why.",
 picksSmall: "Small changes: a lower-cost model builds; a rated model checks.",
 picksStandard: "Most changes: a rated model builds; a stronger, different model checks.",
 picksRisky: "Auth, money, infrastructure: the strongest rated checkers.",
 modelsTitle: "Models Rovara can use",
 modelsIntro: "Every model offered to your company, from every connected source. Rovara's AI is always there and always works.",
 modelsNone: "No models were listed.",
 modelsNoFacts: "Ratings, makers and dates are not available yet on this Rovara. The models are listed without them.",
 rulesTitle: "Rules",
 pinsTitle: "Pinned jobs",
 pinsIntro: "Leave a job on \"Rovara picks\" unless you have a reason.",
 noticesTitle: "Notices",
 noNotices: "Nothing to tell you right now.",
 testTitle: "Test a model",
 testIntro: "Tries one model on your own key with one small request. It never runs by itself: you see the most it can cost first, then you decide.",
 notYet: "Not available yet on this Rovara.",
 readOnly: "You can read these settings. Only a company owner or admin can change them.",
 sourcesLabel: "Sources Rovara may use",
 rovaraAiLabel: "If your own key cannot do a job",
 rovaraAiFallback: "Use Rovara's AI, and say so on the task",
 rovaraAiNever: "Never. Only our own keys",
 makersLabel: "Model makers allowed",
 makersNone: "The makers of the models are not available yet on this Rovara, so this rule cannot be changed here.",
 tierLabel: "Checks on small changes",
 tierSmall: "Small changes may get lighter checks (default)",
 tierStandard: "Never lighter than a standard change",
 tierRisky: "Always use the strongest checks, even for small changes",
 rovaraPicks: "Rovara picks",
 letRovaraPick: "Let Rovara pick",
 pinModel: "Pin a model",
 acceptLabel: "Let it block anyway (owners only)",
 acceptWords: "I accept that this model may miss problems and may block correct changes. Recorded with your name and today's date. Shown on every task.",
 acceptOwnersOnly: "Only an owner can let a model below Rovara's bar block.",
 notRatedNotes: "This model is not rated for this job. The job will give notes only and cannot block. Every task and pull request will say so.",
 quickTitle: "Quick answers, summaries and lessons",
 saveBarTitle: "You are changing",
 previewing: "Checking what this changes",
 previewFailed: "Couldn't check what this changes. Try again before saving.",
 discard: "Discard",
 save: "Save",
 saved: "Saved. Each change is recorded in the company audit.",
 saveFailed: "Couldn't save that. Try again.",
 stale: "The AI settings changed since this page was opened. The page was reloaded: check your change and save again.",
 migrates: "These settings were set in several places before. The first Save writes them into one record: jobs you set earlier become pins.",
 lessSafe: "This change makes a check weaker or sends data to another AI company.",
} as const);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
/** "11 Dec 2026" (UTC) from a date or a time. */
export function dayWords(iso: string): string {
 const date = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
 return Number.isNaN(date.getTime()) ? iso : `${String(date.getUTCDate())} ${MONTHS[date.getUTCMonth()]!} ${String(date.getUTCFullYear())}`;
}
/** The day the provider stops serving a model, from a dated retirement or the lifecycle's end of life; undefined when none is known. */
export function retiringOn(facts: ModelCatalogFacts | undefined): string | undefined {
 if (facts?.retiring !== undefined) return facts.retiring.on;
 return facts?.lifecycle?.state === "retiring" ? facts.lifecycle.endOfLifeAt : undefined;
}
export const retiringWords = (facts: ModelCatalogFacts | undefined): string | undefined => {
 const on = retiringOn(facts);
 return on === undefined ? undefined : `Retiring on ${dayWords(on)}`;
};

export const RATING_JOB_WORDS: Readonly<Record<RatingJob, string>> = { plan_check: "Plan check", code_review: "Code review", security_review: "Security review", build: "Build", quick: "Quick answers" };
const BAND_WORDS = { full: "rated", light: "light", none: "not rated" } as const;
/** One job's rating in plain words: "Code review: rated, caught 9 of 10, 1 wrong block". */
export function ratingWords(job: RatingJob, rating: ModelJobRating): string {
 const score = rating.score === undefined ? "" : `, caught ${rating.score.caught} of ${rating.score.of}, ${rating.score.wrongBlocks} wrong block${rating.score.wrongBlocks === 1 ? "" : "s"}`;
 return `${RATING_JOB_WORDS[job]}: ${BAND_WORDS[rating.band]}${score}`;
}
/** What the model's check says: works, waiting for its check, or failed. undefined when the server said nothing. */
export function statusWords(facts: ModelCatalogFacts | undefined): string | undefined {
 const s = facts?.status;
 return s === undefined ? undefined : s.state === "ok" ? "Works" : s.state === "waiting_for_check" ? "Waiting for check" : `Failed its check (${s.reason.replace(/_/gu, " ")})`;
}
/** Whether the gateway rates this model "full" for the job (only a rated model may block a check on its own). */
export function ratedFor(facts: ModelCatalogFacts | undefined, job: string): boolean {
 const rating = facts?.ratings?.[job as RatingJob];
 return rating?.band === "full";
}

/** The model a gateway name runs on when tried with a company's own key: undefined for Rovara's own AI (Bedrock), which is always checked by Rovara and needs no test. */
export function testProviderOf(model: string): "openai" | "anthropic" | "openrouter" | undefined {
 if (model.includes("/")) return "openrouter";
 if (model.startsWith("claude-")) return "anthropic";
 return /^(?:gpt-[0-9]|o[1-9])[a-z0-9.-]*$/u.test(model) ? "openai" : undefined;
}
export const TEST_REFUSAL_WORDS: Readonly<Record<string, string>> = {
 no_key: "No key is connected for this provider. Connect your key first.",
 unpriced: "Rovara has no exact price for this model, so it can't show a cost first.",
 not_offered: "This model isn't offered to your company.",
 not_testable: "This model can't be tested with one small request.",
 too_dear: "The most this test could cost is above what a test may cost.",
 bad_request: "That test request isn't one Rovara can run.",
 already_used: "That cost was already used. Show the cost again.",
 confirm_used_or_expired: "That cost has expired or was already used. Show the cost again.",
};
export const usdWords = (usd: number): string => usd === 0 ? "$0" : usd < 0.01 ? "under 1 cent" : `$${usd.toFixed(2)}`;

export const SOURCE_NAMES: readonly string[] = ["rovara", "anthropic_key", "bedrock_byo", "openai_key", "openrouter_key", "custom_endpoint"];
export const TIER_WORDS: Readonly<Record<Tier, string>> = { small: AI_WORDS.tierSmall, standard: AI_WORDS.tierStandard, risky: AI_WORDS.tierRisky };

const sameList = (a: "all" | string[], b: "all" | string[]) => a === "all" || b === "all" ? a === b : a.length === b.length && a.every(x => b.includes(x));
export const sameRules = (a: PolicyRules, b: PolicyRules) => sameList(a.sources, b.sources) && sameList(a.makersAllowed, b.makersAllowed) && a.rovaraAi === b.rovaraAi && a.minimumTier === b.minimumTier;

/** What the person has edited, as the draft Code merges onto the record: only what differs from the record read. */
export type PinEdit = null | { model: string; accept?: true };
export function draftOf(revision: number, record: { rules: PolicyRules; pins: Partial<Record<string, PolicyPin>> }, rules: PolicyRules, pinEdits: Partial<Record<PinJob, PinEdit>>): PolicyDraft | undefined {
 const pins: PolicyDraft["pins"] = {};
 for (const [job, edit] of Object.entries(pinEdits) as [PinJob, PinEdit][]) {
  const now = record.pins[job];
  if (edit === null) { if (now !== undefined) pins[job] = null; continue; }
  if (now === undefined || now.model !== edit.model || (edit.accept === true && now.accept === undefined)) pins[job] = { model: edit.model, ...(edit.accept === true ? { accept: true as const } : {}) };
 }
 const rulesChanged = !sameRules(rules, record.rules);
 if (!rulesChanged && Object.keys(pins).length === 0) return undefined;
 return { expectedRevision: revision, ...(rulesChanged ? { rules } : {}), pins };
}
