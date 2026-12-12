// Mocks 12-11 (lane MB): the parts of a Home or Tasks row that Code's lane M adds to the task view (Rovara-Code m2/op-mocks-code-1211 @ 4937f770a: `needs`, `deciders`, `approvedBy`, `queue`, `starting`), read from the view's loose keys until the contracts are re-vendored (lane MA owns that).
// A part is drawn only when its field is present and well formed; nothing here is made up, and nothing is read from anywhere but the view. When the re-vendor lands, these reads become the typed fields with the same names.
import type { TaskRowView } from "@agentx/contracts/web";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max = 300): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max && !/[\p{Cc}\p{Cf}]/u.test(value) ? value.trim() : undefined;

/** Who decided a plan, and when (`approvedBy: { by: { id, name }, at }`). */
export interface ApprovedBy { name: string; at?: string | undefined }
/** `needs`: why this item needs this reader, and the one move. `actionId` is set only for a low-risk move this reader may press from Home (through the one task action door); `href` opens the task. */
export interface HomeNeeds { reason: string; actionId?: string | undefined; actionLabel?: string | undefined; href?: string | undefined; /** A question's answer options (`needs.options`: two to four short answers). Code sends none yet; with none, the row keeps "Answer the question". */ options?: readonly string[] | undefined }
/** `queue`: the place in line (1 is next) and Code's sentence. */
export interface QueueNote { place: number; words?: string | undefined }
export interface HomeExtras {
 /** One sentence: why this item needs this reader (`needs.reason`). */
 reason?: string | undefined;
 needs?: HomeNeeds | undefined;
 /** The item's main action may be pressed on the Home row (`needs.actionId` names it); otherwise it opens the task. */
 direct?: boolean | undefined;
 /** Who may decide the gate, as one sentence naming roles. Drawn on the Tasks list only, never on Home. */
 deciders?: string | undefined;
 approvedBy?: ApprovedBy | undefined;
 queue?: QueueNote | undefined;
 starting?: boolean | undefined;
}

function needsOf(raw: unknown): HomeNeeds | undefined {
 if (!isRecord(raw)) return undefined;
 const reason = text(raw["reason"], 200);
 if (reason === undefined) return undefined;
 const actionId = text(raw["actionId"], 80), actionLabel = text(raw["actionLabel"], 60), href = text(raw["href"], 2048);
 const options = optionsOf(raw["options"]);
 return { reason, ...(actionId === undefined ? {} : { actionId }), ...(actionLabel === undefined ? {} : { actionLabel }), ...(href === undefined ? {} : { href }), ...(options === undefined ? {} : { options }) };
}
/** Two to four distinct short answers; anything else (no field, a wrong shape, one bad entry) is no options at all, never a part of them. */
function optionsOf(raw: unknown): readonly string[] | undefined {
 if (!Array.isArray(raw) || raw.length < 2 || raw.length > 4) return undefined;
 // Code sends each choice as `{ id, label }` (the typed `needs.options`); a bare string is read the same way, for a Code that sent the earlier shape.
 const picked = raw.map(one => text(isRecord(one) ? one["label"] : one, 40));
 return picked.every((one): one is string => one !== undefined) && new Set(picked.map(one => one.toLowerCase())).size === picked.length ? picked : undefined;
}
function approvedByOf(raw: unknown): ApprovedBy | undefined {
 if (!isRecord(raw) || !isRecord(raw["by"])) return undefined;
 const name = text(raw["by"]["name"], 120), at = typeof raw["at"] === "string" && !Number.isNaN(Date.parse(raw["at"])) ? raw["at"] : undefined;
 return name === undefined ? undefined : { name, ...(at === undefined ? {} : { at }) };
}
function queueOf(raw: unknown): QueueNote | undefined {
 if (!isRecord(raw) || typeof raw["place"] !== "number" || !Number.isInteger(raw["place"]) || raw["place"] < 1) return undefined;
 const words = text(raw["words"], 300);
 return { place: raw["place"], ...(words === undefined ? {} : { words }) };
}

/** The extension fields of a task view. Absent fields stay absent. */
export function homeExtras(view: TaskRowView | undefined): HomeExtras {
 if (view === undefined) return {};
 const raw = view as unknown as Record<string, unknown>, needs = needsOf(raw["needs"]), deciders = text(raw["deciders"], 300), approvedBy = approvedByOf(raw["approvedBy"]), queue = queueOf(raw["queue"]);
 // A press from Home needs the move to be the view's own one action: if `needs.actionId` names some other action the row opens the task instead.
 const direct = needs?.actionId !== undefined && needs.href === undefined && view.action?.id === needs.actionId;
 return {
  ...(needs === undefined ? {} : { needs, reason: needs.reason }), ...(direct ? { direct: true } : {}), ...(deciders === undefined ? {} : { deciders }),
  ...(approvedBy === undefined ? {} : { approvedBy }), ...(queue === undefined ? {} : { queue }), ...(raw["starting"] === true ? { starting: true } : {}),
 };
}

/** "Plan approved by Sam Okafor". Undefined when the view says nobody decided. */
export const approvedByWords = (approved: ApprovedBy | undefined, what = "Plan"): string | undefined => approved === undefined ? undefined : `${what} approved by ${approved.name}`;
