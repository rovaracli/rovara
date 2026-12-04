import { z } from "zod";
import { type DesignReason, type DesignReviewSetting } from "./design-review.js";
/** A fixed phrase for every reason code, so a line never carries a model's words for the reason itself. */
export declare const designReasonPhrase: (reason: DesignReason) => string;
/** Whether Skip may be used on this design, and if not, why. Shown beside the classification line ("Ask Priya to skip"). */
export type SkipVerdict = {
    allowed: true;
} | {
    allowed: false;
    because: "skip_off" | "needs_high_risk_approver";
};
/** The skip rules. `allowSkip: false` means no Skip. A design with a high-risk reason can be skipped only by the high-risk approver. */
export declare function skipVerdict(setting: DesignReviewSetting, reasons: readonly DesignReason[], isHighRiskApprover: boolean): SkipVerdict;
/** A name or other text flattened to one line: control and hidden characters become spaces, runs of space become one, and the end is cut at a word with an ellipsis. */
export declare function plainOneLine(value: string, max: number): string;
/** Why a person must ask someone else to skip, in plain words. `approverName` is the high-risk approver's display name, when known. */
export declare function skipRefusalText(verdict: Extract<SkipVerdict, {
    allowed: false;
}>, approverName?: string): string;
export declare const DESIGN_ACTIONS_NAME_MAX = 80;
/**
 * What the task view says about the design review buttons for the person reading it (version 2 reads only). The broker works it out from the live setting and the caller's authority; the page shows it and the
 * broker re-checks on every press.
 * - `designFirst`: the "Design first" button is offered (the person may start a task, and no design review is on or finished for it).
 * - `skip`: absent when Skip does not apply (no review is waiting to start); `{ allowed: true }` shows the Skip button; `{ allowed: false }` shows the refusal sentence instead.
 * - `hint`: a Quick plan touches something that may need design (migrations, IAM, a package manifest's new entry, more than one repository). The page shows a chip and the Design first button; nothing starts by itself (Q4).
 */
export declare const DesignActionsViewSchema: z.ZodObject<{
    designFirst: z.ZodBoolean;
    skip: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        allowed: z.ZodLiteral<true>;
    }, z.core.$strict>, z.ZodObject<{
        allowed: z.ZodLiteral<false>;
        because: z.ZodEnum<{
            skip_off: "skip_off";
            needs_high_risk_approver: "needs_high_risk_approver";
        }>;
        approverName: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>], "allowed">>;
    hint: z.ZodOptional<z.ZodBoolean>;
    retry: z.ZodOptional<z.ZodObject<{
        allowed: z.ZodBoolean;
        retriesLeft: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DesignActionsView = z.infer<typeof DesignActionsViewSchema>;
/**
 * A finding whose every citation is a source item (a tracker issue, an MCP item) and that cites neither the design nor the code (3.12 item 5). It is still counted as open; the card and the Design tab only LABEL it
 * "source-only", so the person knows it rests on outside text alone. The same test as `findingRestsOnSourceAlone` (design-review-block.ts), here so the browser reads it too; a finding with no citation at all is not source-only.
 */
export declare const designFindingIsSourceOnly: (finding: {
    citations: readonly {
        kind: string;
    }[];
}) => boolean;
/** The label a source-only blocker carries. */
export declare const DESIGN_SOURCE_ONLY_LABEL = "source-only";
