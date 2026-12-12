/** The query parameter a link to a task page uses to name the decision card on it (`?decision=<card id>`): the page scrolls to that card and marks it. */
export declare const DECISION_FOCUS_PARAM = "decision";
/**
 * The fixed words on a decision's buttons, one table for every surface (the web card, its inline high-risk Approve, the projector's actions, Slack). One vocabulary (owner, "Task decision journey"):
 * Approve, Ask for changes (owner word pick: it replaced "Request changes" everywhere), Answer, Retry, Merge; "Open" goes to the card where it is decided; "Show the evidence" opens what a medium card needs looked at first; "Not now" only where it truly defers.
 */
export declare const DECISION_LABELS: {
    readonly approve: "Approve";
    readonly approveWithReason: "Approve with a reason";
    readonly requestChanges: "Ask for changes";
    readonly answer: "Answer";
    readonly retry: "Retry";
    /** Slice 3: a merge decides on the card, so the button says what it does. */
    readonly merge: "Merge";
    readonly open: "Open";
    readonly openInRovara: "Open in Rovara";
    readonly showEvidence: "Show the evidence";
    readonly moreEvidence: "More evidence";
    readonly notNow: "Not now";
    /** The planning card (owner decision 2026-12-03): Approve adds one planning allowance and goes on; the reject ends the task. */
    readonly keepGoing: "Keep going";
    readonly closeTask: "Close task";
    readonly signInAgain: "Sign in again";
};
/** Shown next to Approve on a requirements or coding plan card (slice 2) and in its "What Approve takes" detail: OWNER DECISION 18, what the decision sends (only changed answers are sent; the workflow decision gives every other question the plan's recommendation; exactly the ticked comments go). Never a pointer to the plan review page, which forwards to the task page with the cards on. */
export declare const DECISION_APPROVE_TAKES = "Your answers on the card and the ticked comments go with your decision. A question left on Rovara's recommendation takes that answer; an unticked comment stays open for the next version.";
/** The task page with one card on it, focused: `<sessionPath>?decision=<card id>`. Only a bare task session page path (`/app/sessions/ses_...`, no query) is anchored; anything else is answered unchanged. */
export declare function decisionFocusPath(openPath: string, cardId: string): string;
/** The task session a card's open link goes to (`/app/sessions/ses_...`, with or without `?decision=`), or undefined for any other page. */
export declare function decisionTaskSessionOf(href: string): string | undefined;
