// The Lessons switch (Admin > Connections > AI and spending > Connect company AI > Lessons): a company owner or admin turns lessons on or off for the company.
// It writes the company's `featureGates.lessons` through the one company-settings write (PUT /v1/app/org/settings with the version just read and the whole
// document), so the company's decision rules apply as they do everywhere: turning lessons ON is a loosening, and while the company's rules ask a second person
// the server answers 202 with a waiting change (approved in Company settings), never a bypass. Turning lessons OFF is stricter and applies at once.
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { spentWords } from "@agentx/contracts/web";
import { ORG_SETTINGS_PATH, readCompanySettings } from "../../../api/admin-company.js";
import type { LearningAiRead } from "../../../api/admin-learning-ai.js";
import { createApiClient } from "../../../api/client.js";
import { ApiError } from "../../../api/errors.js";
import { useAppHost } from "../../../host.js";
import { Switch } from "../../../design/Switch.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../admin-context.js";

export const LESSONS_SWITCH_WORDS = Object.freeze({
 label: "Lessons",
 help: (monthlyUsdMicros: number | undefined) => `Rovara learns from finished tasks and suggests team lessons. Uses your learning budget${monthlyUsdMicros === undefined ? "" : ` (${spentWords(monthlyUsdMicros)} a month)`}.`,
 on: "Lessons are on.",
 off: "Lessons are off.",
 proposed: "Sent for approval. Another company admin must approve turning lessons on before it applies.",
 waiting: "A change that turns lessons on is waiting for a second company admin to approve it. Nothing has changed yet.",
 readOnly: "Only a company owner or admin can change this.",
 failed: "Couldn't change lessons. Try again.",
 checking: "Rovara is checking your access; nothing was sent. Try again in a moment.",
});
const W = LESSONS_SWITCH_WORDS;
type Notice = { ok: boolean; text: string } | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Drawn inside the Lessons card. Nothing is drawn when Cloud keeps no company settings (the read says nothing about lessons being on or off). */
export function LessonsSwitch({ settings, reload }: { settings: LearningAiRead; reload: () => void }) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), client = useQueryClient(), context = useAdminContext();
 const [busy, setBusy] = useState(false), [notice, setNotice] = useState<Notice>();
 if (settings.lessonsOn === undefined) return null;
 if (context.role === "member") return <p data-testid="lessons-switch-read-only">{settings.lessonsOn ? W.on : W.off} {W.readOnly}</p>;
 const waiting = settings.lessonsPending === true;

 async function change(next: boolean) {
  if (busy || context.checking) { if (context.checking) setNotice({ ok: false, text: W.checking }); return; }
  setBusy(true); setNotice(undefined);
  try {
   // The version and the whole document as they are NOW: the write is bound to that version and sends back everything it did not change.
   const read = await api.get(ORG_SETTINGS_PATH, { parse: readCompanySettings });
   const gates = isRecord(read.raw["featureGates"]) ? read.raw["featureGates"] : {};
   const answer = await api.sendAnswer("PUT", ORG_SETTINGS_PATH, { expectedVersion: read.version, settings: { ...read.raw, featureGates: { ...gates, lessons: next } } }, { parse: body => body }, { retry: "never" });
   const proposed = isRecord(answer) && "pending" in answer && !("settings" in answer);
   setNotice({ ok: true, text: proposed ? W.proposed : next ? W.on : W.off });
   await client.invalidateQueries({ queryKey: ["admin", "lane-c", "company-settings"] });
   // G2's AI and spending page reads the same settings (its own cache): read them again too.
   await client.invalidateQueries({ queryKey: ["company-money-ai-read", context.orgId, context.developerId] });
   reload();
  } catch (error) {
   setNotice({ ok: false, text: error instanceof ApiError ? error.message : W.failed });
   reload();
  } finally { setBusy(false); }
 }

 return <div data-testid="lessons-switch">
  <Switch label={W.label} checked={settings.lessonsOn} disabled={busy || waiting} help={W.help(settings.learningCap?.monthlyUsdMicros)} onCheckedChange={next => { void change(next); }} />
  {waiting && <p role="status" data-testid="lessons-switch-waiting">{W.waiting} <Link to="/app/admin/settings#pending-change">Open Company settings</Link></p>}
  {notice !== undefined && <p role={notice.ok ? "status" : "alert"} data-testid={notice.ok ? "lessons-switch-saved" : "lessons-switch-error"}><VisibleText text={notice.text} /></p>}
 </div>;
}
