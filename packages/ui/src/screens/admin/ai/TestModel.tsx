// "Test a model" (model system slice 7, design 4.3): one small request on the company's own key. It never runs by itself: a click shows the most it can cost, and only a second click runs it.
// Rovara's own AI needs no test (it is always checked by Rovara), so only models on the company's OpenAI, Anthropic or OpenRouter key are listed.
import { useState } from "react";
import { TEST_MODEL_PATH, readTestModel, type TestModelRead } from "../../../api/model-policy.js";
import type { AgentModelsRead } from "../../../api/agent-models.js";
import { ApiError } from "../../../api/errors.js";
import { Button } from "../../../design/Button.js";
import { Select } from "../../../design/Select.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { HeldLine, Section, modelName } from "../../company-money-ai-read/Parts.js";
import type { useModelScope } from "../../setup/model-scope.js";
import { AI_WORDS, TEST_REFUSAL_WORDS, testProviderOf, usdWords } from "./ai-words.js";

type Props = { who: { orgId: string; developerId: string; role: "owner" | "admin" | "member" }; models: AgentModelsRead | undefined; scope: ReturnType<typeof useModelScope> };
type Stage = { kind: "idle" } | { kind: "busy" } | { kind: "shown"; read: Extract<TestModelRead, { state: "preview" }> } | { kind: "final"; read: TestModelRead } | { kind: "error"; text: string };

export function TestModel({ who, models, scope }: Props) {
 const { api, active } = scope, admin = who.role !== "member";
 const testable = (models?.offered ?? []).filter(id => testProviderOf(id) !== undefined);
 const [picked, setPicked] = useState(""), [stage, setStage] = useState<Stage>({ kind: "idle" });
 const model = picked !== "" && testable.includes(picked) ? picked : "";
 const provider = model === "" ? undefined : testProviderOf(model);

 async function ask(body: unknown) {
  setStage({ kind: "busy" });
  try {
   const read = await api.sendAnswer("POST", TEST_MODEL_PATH, body, { parse: readTestModel }, { retry: "never" });
   if (!active()) return;
   setStage(read.state === "preview" ? { kind: "shown", read } : { kind: "final", read });
  } catch (error) {
   if (!active()) return;
   setStage({ kind: "error", text: error instanceof ApiError ? (error.status === 501 ? AI_WORDS.notYet : error.message) : "The test couldn't be run just now. Nothing was spent unless a result says so. Try again." });
  }
 }
 return <Section id="ai-test" title={AI_WORDS.testTitle}>
  <p className="g2-note">{AI_WORDS.testIntro}</p>
  {!admin ? <HeldLine role="status">Only a company owner or admin can test a model.</HeldLine>
   : models === undefined ? <HeldLine role="status">{AI_WORDS.notYet}</HeldLine>
   : testable.length === 0 ? <HeldLine role="status">No model on your own OpenAI, Anthropic or OpenRouter key is listed. Rovara's AI needs no test.</HeldLine>
   : <>
    <Select label="Model to test" value={model} options={[{ value: "", label: "Choose a model" }, ...testable.map(id => ({ value: id, label: modelName(id) }))]} onValueChange={value => { setPicked(value); setStage({ kind: "idle" }); }} />
    <Button disabled={provider === undefined || stage.kind === "busy"} onClick={() => { if (provider !== undefined) void ask({ provider, model }); }}>Show the cost</Button>
    {stage.kind === "busy" && <p role="status">Working…</p>}
    {stage.kind === "shown" && <div role="status" data-testid="ai-test-cost">
     <p>{`The most this test can cost is ${usdWords(stage.read.maxCostUsd)}. It is one small request on your own key, charged by your provider.`}</p>
     <p className="g2-note"><VisibleText text={stage.read.note} /></p>
     <Button variant="primary" onClick={() => { void ask({ confirm: stage.read.confirmId }); }}>{`Run the test (up to ${usdWords(stage.read.maxCostUsd)})`}</Button>
    </div>}
    {stage.kind === "final" && <p role="status" data-testid="ai-test-result">{stage.read.state === "done" ? `${modelName(stage.read.model)} ${stage.read.passed ? "passed" : "did not pass"} the test (${stage.read.result.replace(/_/gu, " ")}). It cost ${usdWords(stage.read.costUsd)}.`
     : stage.read.state === "refused" ? TEST_REFUSAL_WORDS[stage.read.reason] ?? "Rovara could not run this test. Nothing was spent."
     : stage.read.state === "price_changed" ? `The price changed. The most this test can cost is now ${usdWords(stage.read.maxCostUsd)}. Nothing was spent: show the cost again to continue.` : "Rovara could not run this test. Nothing was spent."}</p>}
    {stage.kind === "error" && <p role="alert">{stage.text}</p>}
   </>}
 </Section>;
}
