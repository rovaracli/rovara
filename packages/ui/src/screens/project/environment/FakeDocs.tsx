// "Fakes of outside services" on the Environment tab (JOURNEY-CLOUD 1213; owner decision 12-13: any API can get a drafted fake, still approved by a person): the outside services Rovara saw in the project's code, and the documentation
// address a project administrator names for a service Rovara has no built-in source for. The next start or Get ready drafts the fake from that page; it stays pending until a person approves it (on Today and on the plan card). The form is
// the page's one generic form (`FormFields`); Code decides who may save and which addresses it takes.
import { useState } from "react";
import { Alert, Button, Paper, Stack, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../../api/errors.js";
import { fakeDocsKey, useFakeDocsApi } from "../../../api/fake-docs.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { checkForm, type FormAnswers, type FormField } from "../../task-view/form-spec.js";
import { FormFields } from "../../task-view/FormFields.js";

export const FAKE_DOCS_WORDS = {
 title: "Fakes of outside services",
 about: "When your code calls a service Rovara has no built-in answers for, name one page of that service's API documentation. Rovara drafts a fake from it for the checks. A person approves it before any task uses it.",
 loading: "Reading the fake settings", readFailed: "Couldn't read the fake settings. Try again.", retry: "Try again",
 seen: "Outside services Rovara saw in this project's code", none: "Rovara has not seen an outside service in this project's code yet.",
 named: "Documentation pages named so far", noneNamed: "No documentation page is named yet.",
 readOnly: "Only a company owner or admin, or this project's administrator, can name a documentation page.",
 save: "Save the address", saving: "Saving", saved: "Saved. The next start or Get ready drafts the fake from this page.", failed: "Couldn't save the address. Nothing was changed. Try again.",
 notYet: "Fakes drafted from documentation aren't available on this Rovara yet.",
} as const;
/** The form is Cloud's two lines of words (Code's route takes exactly `{ host, url }`); there is no field for Code to describe, so it is built here and drawn by the one generic form. */
const FIELDS: FormField[] = [
 { kind: "text", id: "host", label: "The service's API host (for example api.example.com)", required: true, max: 200, lines: [] },
 { kind: "text", id: "url", label: "One https page of its API documentation", required: true, max: 300, lines: [] },
];

export function FakeDocs({ project }: { project: string }) {
 const api = useFakeDocsApi(), client = useQueryClient(), read = useQuery({ queryKey: fakeDocsKey(project), queryFn: () => api.read(project), retry: false });
 const [answers, setAnswers] = useState<FormAnswers>({}), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [said, setSaid] = useState<string>();
 if (read.isPending) return <Skeleton label={FAKE_DOCS_WORDS.loading} />;
 if (read.isError) {
  const notYet = read.error instanceof ApiError && (read.error.status === 501 || read.error.status === 404);
  return <Paper withBorder p="md" data-testid="fake-docs"><Title order={3} size="h4">{FAKE_DOCS_WORDS.title}</Title>
   <Text size="sm" mt="xs" role="status">{notYet ? FAKE_DOCS_WORDS.notYet : FAKE_DOCS_WORDS.readFailed}</Text>
   {!notYet && <Button size="xs" variant="default" mt="xs" onClick={() => { void read.refetch(); }}>{FAKE_DOCS_WORDS.retry}</Button>}</Paper>;
 }
 const view = read.data;
 async function save() {
  const checked = checkForm(FIELDS, answers);
  if ("missing" in checked) { setProblem(checked.missing);return; }
  setBusy(true);setProblem(undefined);setSaid(undefined);
  try {
   const next = await api.save(project, { host: String(checked.values["host"]), url: String(checked.values["url"]) });
   client.setQueryData(fakeDocsKey(project), next);setAnswers({});setSaid(FAKE_DOCS_WORDS.saved);
  } catch (failure) { setProblem(failure instanceof ApiError && failure.message !== "" ? failure.message : FAKE_DOCS_WORDS.failed); }
  finally { setBusy(false); }
 }
 return <Paper withBorder p="md" data-testid="fake-docs"><Stack gap="sm">
  <Title order={3} size="h4">{FAKE_DOCS_WORDS.title}</Title>
  <Text size="sm" c="dimmed">{FAKE_DOCS_WORDS.about}</Text>
  <div><Text size="sm" fw={600}>{FAKE_DOCS_WORDS.seen}</Text>
   {view.services.length === 0 ? <Text size="sm" c="dimmed">{FAKE_DOCS_WORDS.none}</Text> : <ul data-testid="fake-docs-services">{view.services.map(service => <li key={service.host}><VisibleText text={service.name} /> <Text span c="dimmed" size="sm">(<VisibleText text={service.host} />)</Text></li>)}</ul>}</div>
  <div><Text size="sm" fw={600}>{FAKE_DOCS_WORDS.named}</Text>
   {view.docs.length === 0 ? <Text size="sm" c="dimmed">{FAKE_DOCS_WORDS.noneNamed}</Text> : <ul data-testid="fake-docs-named">{view.docs.map(doc => <li key={doc.host}><VisibleText text={doc.host} />: <VisibleText text={doc.url} /></li>)}</ul>}</div>
  {view.canEdit
   ? <Stack gap="xs" data-testid="fake-docs-form">
    <FormFields fields={FIELDS} answers={answers} onChange={(id, value) => { setAnswers(previous => ({ ...previous, [id]: value })); }} testId={id => `fake-docs-field-${id}`} />
    <div><Button onClick={() => { void save(); }} loading={busy} data-testid="fake-docs-save">{busy ? FAKE_DOCS_WORDS.saving : FAKE_DOCS_WORDS.save}</Button></div>
    {problem !== undefined && <Alert color="red" role="alert" data-testid="fake-docs-problem"><VisibleText text={problem} /></Alert>}
    {said !== undefined && <Text size="sm" role="status" data-testid="fake-docs-saved">{said}</Text>}
   </Stack>
   : <Text size="sm" c="dimmed">{FAKE_DOCS_WORDS.readOnly}</Text>}
 </Stack></Paper>;
}
