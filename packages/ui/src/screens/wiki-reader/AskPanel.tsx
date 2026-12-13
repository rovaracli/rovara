import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Button, Radio, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { createAnswersApi } from "../../api/answers.js";
import { useProject } from "../../api/projects.js";
import { useAppHost } from "../../host.js";
import { AnswerBox } from "../answers/AnswerBox.js";
import { Card, Notice } from "../wiki-skills-read/parts.js";
import { ApiError } from "../../api/errors.js";

/**
 * Ask, in the reader: one question box for the whole project or for the page being read ("about this page" tells Code where to start; every sentence of the answer still names code Code found again).
 * The person's own earlier questions (kept 30 days) sit above the box when Code serves them. The one "Start a Quick task" button and "Not right" are the answer's own, unchanged.
 */
export function AskPanel({ project, page, closeHref }: { project: string; page: { pageId: string; title: string } | undefined; /** Where Close goes: the same page, without the question box. */ closeHref: string }) {
  const overview = useProject(project), host = useAppHost(), api = useMemo(() => createAnswersApi(host), [host]);
  const [scope, setScope] = useState<"project" | "page">(page === undefined ? "project" : "page");
  const past = useQuery({ queryKey: ["wiki", project, "answers"], queryFn: () => api.list(project), retry: false, staleTime: 30_000 });
  const about = scope === "page" && page !== undefined ? page : undefined;
  return <section aria-label="Ask a question" data-testid="wiki-ask">
    <Card title={about === undefined ? "Ask about this project" : "Ask about this page"} level={2} chip={<Button component={Link} to={closeHref} variant="subtle" size="compact-sm">Close</Button>}>
      {page !== undefined && <Radio.Group label="What to ask about" value={scope} onChange={(value) => { setScope(value === "page" ? "page" : "project"); }}><Stack gap={6} mt={6}><Radio value="project" label="Whole project" /><Radio value="page" label={"This page: " + page.title} /></Stack></Radio.Group>}
      {overview.data === undefined
        ? <Notice>{overview.isError ? "Couldn't read the project just now." : "Loading the project…"}</Notice>
        : <AnswerBox key={about?.pageId ?? "project"} project={project} repositories={overview.data.project.repositories} canStart={overview.data.you.canStartWork} heading={about === undefined ? "Ask about this project" : "Ask about this page"}
          {...(about === undefined ? {} : { pageId: about.pageId })} past={past.data?.entries} historyMore={past.data?.more} onAnswered={() => { void past.refetch(); }} />}
      {past.isError && !(past.error instanceof ApiError && (past.error.status === 501 || past.error.status === 404)) && <Text size="sm" c="dimmed" role="status">Your earlier questions could not be read just now.</Text>}
    </Card>
  </section>;
}
