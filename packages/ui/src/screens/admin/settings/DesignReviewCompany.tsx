// "Design review" on Admin, Settings (owner 2026-12-11): design review is allowed by default, for large or high-risk tasks; a company owner or admin may forbid it. Only owners and admins are shown the card (Code refuses the read to everyone else).
// Code applies the change at once and writes the audit entry; the card says what happened in Cloud's fixed words and never invents a state.
import { useRef, useState } from "react";
import { Alert, Badge, Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DESIGN_REVIEW_UNAVAILABLE, designReviewAbsent, designReviewKey, designReviewWords, useDesignReviewCompanyApi, type DesignReviewCompanyRead } from "../../../api/design-review-company.js";
import { ApiError } from "../../../api/errors.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../AdminLayout.js";

type Notice = { ok: boolean; text: string };

/** The card. The read is Code's, as the signed-in person; a plain member never sees it. */
export function DesignReviewCompany() {
 const { orgId, developerId, role } = useAdminContext();
 const api = useDesignReviewCompanyApi(), query = useQueryClient(), key = designReviewKey([orgId, developerId, role]);
 const [notice, setNotice] = useState<Notice>(), [busy, setBusy] = useState(false), sending = useRef(false);
 const mayRead = role === "owner" || role === "admin";
 const read = useQuery({ queryKey: key, queryFn: () => api.read(), enabled: mayRead, retry: false, gcTime: 0, refetchOnWindowFocus: false });
 if (!mayRead) return null;
 const frame = (children: React.ReactNode) => <Card id="design-review-company" component="section" withBorder padding="md" mt="lg" data-testid="design-review-company" aria-labelledby="design-review-company-title">
  <Stack gap="sm"><Title order={2} size="h3" id="design-review-company-title">Design review</Title>
   <Text size="sm">Before it writes code for a large or high-risk task, Rovara can review the design. It is allowed unless you forbid it here.</Text>{children}</Stack></Card>;
 if (read.isPending) return frame(<Text c="dimmed">Checking design review…</Text>);
 if (read.isError) return frame(designReviewAbsent(read.error) ? <Text data-testid="design-review-absent">{designReviewWords(read.error)}</Text>
  : <><Text role="alert" data-testid="design-review-unreadable">{DESIGN_REVIEW_UNAVAILABLE}</Text><Group><Button variant="default" onClick={() => { void read.refetch(); }}>Try again</Button></Group></>);
 const line: DesignReviewCompanyRead = read.data;
 async function change() {
  if (sending.current) return;
  sending.current = true; setBusy(true); setNotice(undefined);
  try {
   const next = await api.setAllowed(line.revision, !line.allowed);
   query.setQueryData(key, next);
   setNotice({ ok: true, text: next.allowed ? "Saved. Design review is allowed." : "Saved. Design review is not allowed." });
  } catch (caught) {
   setNotice({ ok: false, text: designReviewWords(caught) });
   if (caught instanceof ApiError && caught.code === "CHANGE_STALE") void query.invalidateQueries({ queryKey: key });
  } finally { sending.current = false; setBusy(false); }
 }
 return frame(<>
  <Group gap="xs"><Text size="sm">Now:</Text><Badge variant="light" color={line.allowed ? "green" : "gray"} data-testid="design-review-now">{line.allowed ? "Allowed" : "Not allowed"}</Badge>{line.revision === 0 && <Text size="sm" c="dimmed">Not chosen yet, so this is what the company starts with.</Text>}</Group>
  <Text size="sm" data-testid="design-review-words">{line.allowed ? "Each project's maintainers choose how much of it runs for their project." : "Tasks skip design review in every project until it is allowed again."}</Text>
  {line.locked && <Text size="sm" c="dimmed" data-testid="design-review-locked">A company rule also holds every project to at least a set level of design review. It isn&apos;t changed here.</Text>}
  {notice !== undefined && (notice.ok ? <Alert color="green" role="status" data-testid="design-review-said"><VisibleText text={notice.text} /></Alert> : <Alert color="red" role="alert" data-testid="design-review-error"><VisibleText text={notice.text} /></Alert>)}
  {line.unreadable ? <Text size="sm" role="alert" data-testid="design-review-stored-unreadable">The saved setting couldn&apos;t be read, so it can&apos;t be changed from here.</Text>
   : <Group><Button loading={busy} variant={line.allowed ? "default" : "filled"} onClick={() => { void change(); }}>{line.allowed ? "Do not allow design review" : "Allow design review"}</Button></Group>}
 </>);
}
