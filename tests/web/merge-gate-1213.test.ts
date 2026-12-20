// @vitest-environment jsdom
// Code's merge gate (owner 2026-12-13): the merge ask table says "Review needed" in three cases that also need the one accept tick ("no requirements were written for this change", "a check gave no result", "Rovara has no proof record for this change"),
// and Merge is refused while a test review is still being asked ("Rovara is still checking the tests; try again in a minute."; the table's state is "checking" and the card offers no Merge). Code's `mergeApproval` carries the tick and Code's refusal is
// the server's; this page draws Code's form, and for an older Code that sends none, `MergeRules` reads the same cases from the proof with Code's own `mergeProofStandingOf` (never a count of its own), so its tick and its words match.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { MERGE_PROOF_STATES, MergeAskSchema, TEST_REQUIREMENT_WORDS, parseTaskView, type OneTaskView } from "@agentx/contracts/web";
import { AppHostProvider } from "../../packages/ui/src/host.js";
import { MantineDesktopArea } from "../../packages/ui/src/design/MantineDesktopArea.js";
import { createQueryClient } from "../../packages/ui/src/api/query.js";
import { TaskViewPage } from "../../packages/ui/src/screens/task-view/TaskViewPage.js";
import { VIEWS } from "./support/task-view-fixtures.js";
import { fakeHost } from "./support/fake-host.js";
import { renderUi } from "./support/render.js";
import { h } from "./support/h.js";

afterEach(cleanup);
const SESSION = "ses_" + "a".repeat(20);
const view = (over: Record<string, unknown> = {}): OneTaskView => { const read = parseTaskView({ ...VIEWS["mock-06-ready-to-merge"], ...over });if (read === undefined) throw new Error("does not read");return read; };
function draw(shown: OneTaskView) {
 const fake = fakeHost(async () => ({ status: 200, body: {} })), client = createQueryClient();
 renderUi(h(AppHostProvider, { host: fake.host, children: undefined }, h(QueryClientProvider, { client }, h(MantineDesktopArea, null, h(TaskViewPage, { view: shown, sessionId: SESSION, visible: true, behind: false, onRefresh: () => undefined, now: new Date("2026-12-13T20:00:00.000Z") } as never)))));
 return fake;
}
const posts = (fake: ReturnType<typeof fakeHost>) => fake.request.mock.calls.map(([request]) => request).filter(request => request.method === "POST");
const actionPosts = (fake: ReturnType<typeof fakeHost>) => posts(fake).filter(request => request.path.includes("/actions"));
const PROVEN = { id: "1", text: "It works", status: "proven", state: "proven", provenBy: "test", evidence: [{ kind: "check", label: "unit test", link: "" }] };
const PENDING = { id: "2", text: "It keeps working", status: "not_checked", state: "could_not_check", evidence: [], reason: TEST_REQUIREMENT_WORDS.review_not_asked };
const NO_RESULT = { name: "The test suite", result: "could_not_run", reason: "missing DATABASE_URL", link: "" };
const proofOf = (requirements: unknown[], checks: unknown[] = []) => ({ level: requirements.length > 0 && requirements.every(entry => (entry as { status: string }).status === "proven") ? "proven" : "not_proven", requirements, checks, pictures: [], notChecked: [] });
const MERGE = { id: "task.merge", label: "Merge", allowed: true, kind: "secondary", confirm: "Merging puts the code in main. It does not deploy it." };
const ASK = { state: "none", ask: "Review before merging", oneTap: false, openLabel: "Review and merge" };

const GAPS = [
 { name: "the plan names no requirement", proof: proofOf([]), words: "no requirements were written for this change" },
 { name: "every requirement is proven but a check gave no result", proof: proofOf([PROVEN], [NO_RESULT]), words: "a check gave no result" },
] as const;

describe("the three cases ask the one tick (the older-Code mirror reads Code's own standing)", () => {
 for (const gap of GAPS) it(`${gap.name}: no mergeApproval from Code, the page draws the tick in Code's words and presses only after it`, async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: gap.proof, mergeApproval: undefined }));
  const box = within(screen.getByTestId("merge-accept-unchecked"));
  expect(box.getByRole("checkbox")).toBeTruthy();
  expect(screen.getByTestId("merge-accept-unchecked").textContent).toContain(`I accept that ${gap.words}`);
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(`Tick the box to accept that ${gap.words}, then merge.`);
  expect(actionPosts(fake)).toHaveLength(0);
  fireEvent.click(box.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(actionPosts(fake).some(request => JSON.stringify(request.body).includes("accept_unchecked"))).toBe(true); });
  expect(JSON.stringify(actionPosts(fake).at(-1)!.body)).toMatch(/"accept_unchecked":"1"/u);
 });

 it("a fully proven proof draws no tick and presses at once, as before", async () => {
  const fake = draw(view({ action: { ...MERGE, kind: "primary" }, mergeAsk: { state: "proven", ask: "Merge the pull request", oneTap: true, openLabel: "Merge" }, proof: proofOf([PROVEN], [{ name: "Lint", result: "pass", link: "" }]), mergeApproval: undefined }));
  expect(screen.queryByTestId("merge-accept-unchecked")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(actionPosts(fake)).toHaveLength(1); });
  expect(JSON.stringify(actionPosts(fake)[0]!.body)).not.toContain("accept_unchecked");
 });

 for (const gap of [...GAPS, { name: "the task has no proof record", proof: undefined, words: "Rovara has no proof record for this change" }]) it(`${gap.name}: Code's form (mergeApproval) is drawn as sent, and the press waits for the tick`, async () => {
  const label = `I accept that ${gap.words}`;
  const tick = { id: "accept_unchecked", kind: "tick", label, required: true, value: "1" };
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, ...(gap.proof === undefined ? {} : { proof: gap.proof }), mergeApproval: { couldNotCheck: 0, failed: 0, fields: [tick], form: [tick] } }));
  expect(within(screen.getByTestId("merge-field-accept_unchecked")).getByRole("checkbox")).toBeTruthy();
  expect(screen.getByTestId("merge-field-accept_unchecked").textContent).toContain(label);
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(`Answer first: ${label}`);
  expect(actionPosts(fake)).toHaveLength(0);
  fireEvent.click(within(screen.getByTestId("merge-field-accept_unchecked")).getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  fireEvent.click(await screen.findByTestId("task-view-confirm"));
  await waitFor(() => { expect(actionPosts(fake).some(request => JSON.stringify(request.body).includes("accept_unchecked"))).toBe(true); });
 });
});

describe("a pending test review: no Merge from Code, and the older-Code mirror refuses the same words", () => {
 const WORDS = "Rovara is still checking the tests; try again in a minute.";
 it("Code's table state \"checking\": the card says so and offers no Merge, no tick and no press", () => {
  const checking = { state: "checking", ask: "Checking the tests…", oneTap: false, openLabel: "Open the task" };
  const tick = { id: "accept_unchecked", kind: "tick", label: "I accept that a check gave no result", required: true, value: "1" };
  draw(view({ action: undefined, headline: `Checking: ${WORDS}`, mergeAsk: checking, proof: proofOf([PROVEN, PENDING]), mergeApproval: { couldNotCheck: 0, failed: 0, fields: [tick], form: [tick] } }));
  expect(screen.getByTestId("task-view-kicker").textContent).toBe("Checking the tests…");
  expect(screen.getByText(`Checking: ${WORDS}`)).toBeTruthy();
  expect(screen.queryByRole("button", { name: /^Merge/u })).toBeNull();
  expect(screen.queryByTestId("merge-field-accept_unchecked")).toBeNull();
  expect(screen.queryByText(/Ready to merge/u)).toBeNull();
 });

 it("an older Code that does not know the state: a Merge press is refused with the words and nothing is sent", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, PENDING]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(WORDS);
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // Kills: the mirror matching the pending review by its words only. Code marks the requirement (`reviewPending`), so a reworded reason still refuses.
 it("a pending requirement Code marks with the flag refuses whatever its reason says", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, { ...PENDING, reason: "an independent reviewer is reading Rovara's test", reviewPending: true }]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(WORDS);
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // BV9P (Code #2295): a row held only on the picture check carries `picturePending` beside `reviewPending`; Code's `mergePendingWordsOf` words it, and the page says the same as Code's refusal.
 const PICTURE_WORDS = "Rovara is still checking the screenshots; try again in a few minutes.";
 const PICTURE_ROW = { ...PENDING, reason: "Not proven yet: the picture check hasn't finished", reviewPending: true, picturePending: true };
 it("a row held only on the picture check: the mirror refuses with the screenshots' words and nothing is sent", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, PICTURE_ROW]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(PICTURE_WORDS);
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // Kills: the picture words winning whenever any row is picture-held. A test review still pending beside it is named too (BV9W: each kind a standing waits on), never dropped.
 it("a test review pending beside a picture-held row names the tests and the screenshots", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, { ...PENDING, reviewPending: true }, PICTURE_ROW]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe("Rovara is still checking the tests and screenshots; try again in a few minutes.");
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // An older Code never sends `picturePending`: the row reads as a test review, and the tests' words stay.
 it("a held row without the picture mark (an older Code) keeps the tests' words", async () => {
  draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, { ...PICTURE_ROW, picturePending: undefined }]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(WORDS);
 });

 // BV9W (Code #2303): a row held only on the independent review of its browser checks carries `measurePending` beside `reviewPending`; `mergePendingWordsOf` words it.
 const MEASURE_WORDS = "Rovara is still checking the browser checks; try again in a few minutes.";
 const MEASURE_ROW = { ...PENDING, reason: "Not proven yet: the browser check's review hasn't finished", reviewPending: true, measurePending: true };
 it("a row held only on the review of its browser checks: the mirror refuses with the browser checks' words and nothing is sent", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, MEASURE_ROW]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(MEASURE_WORDS);
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // Screenshots and browser checks pending together name both, in Code's order; neither kind's words win alone.
 it("screenshots and browser checks held together: the mirror names both", async () => {
  const fake = draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, PICTURE_ROW, { ...MEASURE_ROW, id: "3" }]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe("Rovara is still checking the screenshots and browser checks; try again in a few minutes.");
  expect(actionPosts(fake)).toHaveLength(0);
 });

 // An older Code sends neither `measurePending` nor `pendingKinds`: the held row reads as a test review and the tests' words stay.
 it("a held row with no kind marks at all (an older Code) falls back to the tests' words", async () => {
  draw(view({ action: MERGE, mergeAsk: ASK, proof: proofOf([PROVEN, { ...MEASURE_ROW, measurePending: undefined, picturePending: undefined }]), mergeApproval: undefined }));
  fireEvent.click(screen.getByRole("button", { name: /^Merge/u }));
  expect((await screen.findByRole("alert")).textContent).toBe(WORDS);
 });

 // The new-Code path: `mergeApproval` is present, so the mirror above is not drawn and Code's headline and refusal carry the words. Code's table ask stays "Checking the tests…" whatever is pending; the card's kicker names what the proof says is pending.
 describe("the new-Code card (mergeApproval present) names what it waits on in the kicker", () => {
  const checking = { state: "checking", ask: "Checking the tests…", oneTap: false, openLabel: "Open the task" };
  const tick = { id: "accept_unchecked", kind: "tick", label: "I accept that a check gave no result", required: true, value: "1" };
  const drawChecking = (rows: unknown[], words: string) => draw(view({ action: undefined, headline: `Checking: ${words}`, mergeAsk: checking, proof: proofOf(rows), mergeApproval: { couldNotCheck: 0, failed: 0, fields: [tick], form: [tick] } }));
  const cases = [
   { name: "browser checks", rows: [PROVEN, MEASURE_ROW], kicker: "Checking the browser checks…", words: MEASURE_WORDS },
   { name: "screenshots", rows: [PROVEN, PICTURE_ROW], kicker: "Checking the screenshots…", words: PICTURE_WORDS },
   { name: "screenshots and browser checks", rows: [PROVEN, PICTURE_ROW, { ...MEASURE_ROW, id: "3" }], kicker: "Checking the screenshots and browser checks…", words: "Rovara is still checking the screenshots and browser checks; try again in a few minutes." },
   { name: "tests beside browser checks", rows: [PROVEN, { ...PENDING, reviewPending: true }, { ...MEASURE_ROW, id: "3" }], kicker: "Checking the tests and browser checks…", words: "Rovara is still checking the tests and browser checks; try again in a few minutes." },
  ] as const;
  for (const entry of cases) it(`${entry.name}: the kicker and Code's headline say the same, with no Merge and no tick`, () => {
   drawChecking([...entry.rows], entry.words);
   expect(screen.getByTestId("task-view-kicker").textContent).toBe(entry.kicker);
   expect(screen.getByText(`Checking: ${entry.words}`)).toBeTruthy();
   expect(screen.queryByRole("button", { name: /^Merge/u })).toBeNull();
   expect(screen.queryByTestId("merge-field-accept_unchecked")).toBeNull();
  });

  // Kills: the kicker naming a kind the proof does not mark. No marks (an older Code's proof) keeps Code's ask exactly.
  it("a proof with no kind marks keeps Code's own ask", () => {
   drawChecking([PROVEN, { ...PENDING, reviewPending: true }], "Rovara is still checking the tests; try again in a minute.");
   expect(screen.getByTestId("task-view-kicker").textContent).toBe("Checking the tests…");
  });
 });

 it("the state reads, and is never a one-press merge", () => {
  expect(MERGE_PROOF_STATES).toContain("checking");
  expect(MergeAskSchema.parse({ state: "checking", ask: "Checking the tests…", oneTap: true, openLabel: "Open the task" })).toMatchObject({ state: "checking", oneTap: false });
 });
});
