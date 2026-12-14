// One-plan 6.2 and 7.8: "What Rovara can check here". Five independent capabilities per repository (Read, Build, Test, Run the app, CI), each Works, Not checked or Not needed, and for each
// gap the reason and the one action that closes it. A missing capability (a secret Rovara does not have, say) is "Not checked", never a red stop: tasks still run, with less proof (P7).
import type { CapabilityName, CapabilityState, ProjectProfile, RunView, UnitProfile } from "@agentx/contracts/web";
import { CAPABILITY_NAMES } from "@agentx/contracts/web";
import { profileAbsent, useProjectProfile } from "../../../api/project-profile.js";
import { useEnvironmentRun } from "../../../api/environment.js";
import { ApiError } from "../../../api/errors.js";
import { Button } from "../../../design/Button.js";
import { RelativeTime } from "../../../design/RelativeTime.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { Anchor, Box, Group, Paper, Stack, Text, Title } from "@mantine/core";

export const CAPABILITY_LABELS: Readonly<Record<CapabilityName, string>> = Object.freeze({ read: "Read", build: "Build", test: "Test", app: "Run the app", ci: "CI" });
/** A capability's word. "Not checked" covers both a gap Rovara found and one it has not looked at yet. */
export const CAPABILITY_STATE_WORDS: Readonly<Record<CapabilityState | "unknown", string>> = Object.freeze({ verified: "Works", missing: "Not checked", not_needed: "Not needed", unknown: "Not checked yet" });
export const CAPABILITIES_WORDS = Object.freeze({
 title: "What Rovara can check here",
 never: "Rovara checks these when it gets the project ready, which starts when the project is created. Nothing here stops a task: what is not checked is listed on the task's proof.",
 needsLead: "Needs a value from you:",
 addIt: "Add it",
 gapsLead: "To check more:",
 failed: "Couldn't read what Rovara can check here.",
});

/**
 * Get ready's own result for the tests, when it is newer than the profile and clean: the run finished, every repository it read is ready (or ready with limits), and each one's test check passed with no failure.
 * The profile's Test row is built from a saved baseline of failing tests, which Get ready does not write, so after a clean Get ready the profile still said "Not checked" right under an Environment block that said
 * "Check Tests ... passed" (beta 12-14). A passing run has no failing tests to baseline, so the card reads the run's result instead of contradicting it. Undefined when there is no such run.
 */
export function getReadyTestResult(run: RunView | undefined, profileAt: string): { command: string | undefined } | undefined {
 if (run === undefined || run.status !== "done" || run.startedAt === undefined || run.repos.length === 0) return undefined;
 const started = Date.parse(run.startedAt), profiled = Date.parse(profileAt);
 if (!Number.isFinite(started) || (Number.isFinite(profiled) && started <= profiled)) return undefined;
 let command: string | undefined;
 for (const repo of run.repos) {
  if (repo.readiness.key !== "ready" && repo.readiness.key !== "works_with_limits") return undefined;
  const check = repo.draft?.checks.find(one => one.kind === "test" && one.result?.status === "passed");
  const report = run.report?.validation.find(one => one.repo === repo.repo);
  const proved = check !== undefined || (report !== undefined && report.checks.passed >= 1 && report.checks.failed === 0 && report.checks.slow === 0);
  if (!proved) return undefined;
  command ??= check?.text;
 }
 return { command };
}

/** A test run that passed on a clean copy with no countable report has no baseline and no count (`baselineRef` empty): it reads "Ran clean", never "0 tests". */
export const testDetailOf = (value: { command: string; tests: number; baselineRef: string }): string => `${value.command} · ${value.baselineRef === "" ? "Ran clean" : `${String(value.tests)} tests`}`;

type Mark = { name: CapabilityName; state: CapabilityState | "unknown"; detail?: string | undefined };
function marksOf(unit: UnitProfile | undefined, getReady?: { command: string | undefined }): Mark[] {
 return CAPABILITY_NAMES.map(name => {
  const capability = unit?.[name];
  // Get ready's clean test result stands in for a Test row the profile has not proven (missing): the card and the Environment block read the same result.
  if (name === "test" && getReady !== undefined && unit !== undefined && capability?.state === "missing") return { name, state: "verified" as const, detail: getReady.command === undefined ? "passed in Get ready" : `${getReady.command} · passed in Get ready` };
  if (capability === undefined) return { name, state: "unknown" };
  let detail: string | undefined;
  if (name === "test" && unit?.test?.value !== undefined) detail = testDetailOf(unit.test.value);
  if (name === "app" && unit?.app?.value !== undefined) detail = `${unit.app.value.start} on port ${String(unit.app.value.port)}`;
  if (name === "ci" && unit?.ci?.value !== undefined && unit.ci.value.required.length > 0) detail = `${String(unit.ci.value.required.length)} required`;
  return { name, state: capability.stale === true && capability.state === "verified" ? "unknown" : capability.state, detail };
 });
}
const SYMBOL: Readonly<Record<Mark["state"], string>> = { verified: "✓", missing: "○", not_needed: "–", unknown: "○" };

function Marks({ marks }: { marks: readonly Mark[] }) {
 // Not SimpleGrid: its responsive columns write a style tag by innerHTML, which Cloud's page policy (Trusted Types) blocks. A wrapping row of equal boxes: five across, fewer on a narrow screen.
 return <Group component="ul" gap="xs" align="stretch" m={0} p={0} style={{ listStyle: "none" }}>{marks.map(mark => <Paper component="li" key={mark.name} withBorder radius="md" px="sm" py="xs" style={{ flex: "1 1 9rem", minWidth: "9rem" }} data-state={mark.state} data-testid={"capability-" + mark.name}>
  <Group gap={8} wrap="nowrap" align="baseline">
   <Text span aria-hidden="true" c={mark.state === "verified" ? "var(--rv-status-done)" : "dimmed"}>{SYMBOL[mark.state]}</Text>
   <Box miw={0}><Text size="sm" fw={600}>{CAPABILITY_LABELS[mark.name]}</Text>
    <Text size="sm" c="dimmed" style={{ fontVariantNumeric: "tabular-nums" }}>{CAPABILITY_STATE_WORDS[mark.state]}{mark.detail === undefined ? null : <> · <VisibleText text={mark.detail} /></>}</Text></Box>
  </Group>
 </Paper>)}</Group>;
}

/** The gaps of one unit, each with its reason and its one action. The action goes to the project's secrets, on this tab below (`#project-secrets`, set in EnvironmentTab), where a missing secret such as DATABASE_URL is added. */
function Gaps({ unit, canEdit, getReady }: { unit: UnitProfile; canEdit: boolean; getReady?: { command: string | undefined } | undefined }) {
 const gaps = CAPABILITY_NAMES.flatMap(name => { const gap = unit[name]?.state === "missing" && !(name === "test" && getReady !== undefined) ? unit[name]?.gap : undefined;return gap === undefined ? [] : [{ name, gap }]; });
 if (gaps.length === 0) return null;
 return <Box mt="sm"><Text size="sm" c="dimmed" mb="xs">{CAPABILITIES_WORDS.gapsLead}</Text><Stack component="ul" gap="xs" m={0} p={0} style={{ listStyle: "none" }}>{gaps.map(({ name, gap }) => <Group component="li" key={name} justify="space-between" wrap="wrap" gap="sm" fz="sm" data-testid={"capability-gap-" + name}>
  <span><strong>{CAPABILITY_LABELS[name]}:</strong> <VisibleText text={gap.why} /></span>
  {canEdit && gap.fix.allowed ? <Anchor href="#project-secrets" fz="sm" fw={600}>{gap.fix.label}</Anchor> : gap.fix.whyNot !== undefined ? <Text span size="sm" c="dimmed"><VisibleText text={gap.fix.whyNot} /></Text> : null}
 </Group>)}</Stack></Box>;
}

/** The environment variables the app needs a person to supply (the profile's `person` kind), each with one link to where a secret is added on this tab. Rovara-made and safe-fake values are not asked of anyone. */
export function personEnvOf(unit: UnitProfile): string[] { return (unit.app?.value?.env ?? []).filter(entry => entry.kind === "person").map(entry => entry.name); }
function NeedsFromYou({ unit, canEdit }: { unit: UnitProfile; canEdit: boolean }) {
 const names = personEnvOf(unit);
 if (names.length === 0) return null;
 return <Box mt="sm"><Text size="sm" c="dimmed" mb="xs">{CAPABILITIES_WORDS.needsLead}</Text><Stack component="ul" gap="xs" m={0} p={0} style={{ listStyle: "none" }}>{names.map(name => <Group component="li" key={name} justify="space-between" wrap="wrap" gap="sm" fz="sm" data-testid={"capability-env-" + name}>
  <code><VisibleText text={name} /></code>
  {canEdit && <Anchor href="#project-secrets" fz="sm" fw={600} aria-label={`${CAPABILITIES_WORDS.addIt}: ${name}`}>{CAPABILITIES_WORDS.addIt}</Anchor>}
 </Group>)}</Stack></Box>;
}

export function Capabilities({ project, canEdit }: { project: string; canEdit: boolean }) {
 const read = useProjectProfile(project), run = useEnvironmentRun(project);
 const profile: ProjectProfile | undefined = read.data;
 const getReady = profile === undefined ? undefined : getReadyTestResult(run.data, profile.updatedAt);
 return <Paper component="section" withBorder radius="lg" p="lg" aria-labelledby="capabilities-title" data-testid="capabilities">
  <Group justify="space-between" align="baseline" wrap="wrap" mb="sm"><Title order={2} fz="md" id="capabilities-title">{CAPABILITIES_WORDS.title}</Title>
   {profile !== undefined && <Text span size="sm" c="dimmed">Checked <RelativeTime at={profile.updatedAt} /></Text>}
  </Group>
  {read.isPending && <Skeleton label="Loading what Rovara can check" />}
  {read.isError && !profileAbsent(read.error) && <div role="alert"><Text mb="xs"><VisibleText text={read.error instanceof ApiError ? read.error.message : CAPABILITIES_WORDS.failed} /></Text><Button onClick={() => { void read.refetch(); }}>Try again</Button></div>}
  {(read.isError && profileAbsent(read.error) || profile !== undefined && profile.units.length === 0) && <>
   <Marks marks={marksOf(undefined)} /><Text size="sm" c="dimmed" mt="sm" data-testid="capabilities-never">{CAPABILITIES_WORDS.never}</Text>
  </>}
  {profile !== undefined && <Stack gap="lg">{profile.units.map(unit => <Box key={unit.path} data-testid="capabilities-unit">
   {profile.units.length > 1 || unit.path !== "." ? <Title order={3} fz="sm" mb="xs"><VisibleText text={unit.path} />{unit.language.length > 0 && <Text span c="dimmed" fz="sm" fw={400}> · <VisibleText text={unit.language.join(", ")} /></Text>}</Title> : unit.language.length > 0 ? <Text size="sm" c="dimmed" mb="xs"><VisibleText text={unit.language.join(", ")} /></Text> : null}
   <Marks marks={marksOf(unit, getReady)} />
   <Gaps unit={unit} canEdit={canEdit} getReady={getReady} />
   <NeedsFromYou unit={unit} canEdit={canEdit} />
  </Box>)}</Stack>}
 </Paper>;
}
