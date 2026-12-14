// The words of the task page's side panel (People, Ask) and of the findings card. Fixed sentences live here, never inline in a component (ONE-PLAN 1213, section 7 "Words"). Code's own sentences (the deciders line,
// a refusal, a confirm) are shown as sent; nothing here restates a rule of Code's except the three role lines, which are the plan's own draft of what each role may do.

export const PANEL_WORDS = {
 title: "People and Ask",
 close: "Close",
 peopleTab: "People",
 askTab: "Ask",
 tabsLabel: "About this task",
 peopleButton: "People",
 askButton: "Ask",
} as const;

export const ROLE_WORDS = { owner: "Owner", commenter: "Can comment", viewer: "Can view", denied: "Removed" } as const;
/** One line under each role, so nobody has to guess what a role means. */
export const ROLE_LINES = { owner: "Decides: approve, merge, accept findings, change people.", commenter: "Can read and comment.", viewer: "Can read only." } as const;

export const PEOPLE_WORDS = {
 onThisTask: "On this task",
 readOnly: "Only an owner of this task can change who is on it.",
 noOwner: "This task has no owner.",
 takeOwnership: "Take ownership",
 addTitle: "Add someone",
 addPerson: "Add person",
 nobodyToAdd: "There is no one else to add right now.",
 someListed: "Only some people are listed. Narrow the project's people if someone is missing.",
 decideNow: "Who can decide now",
 changesOff: "People can't be changed here right now.",
 stale: "These people changed. Check the list.",
 waiting: "Waiting for you to confirm this change in Rovara Code.",
 confirmTitle: "Open confirmation",
 cancel: "Cancel",
 done: "Done",
 makeOwner: (name: string) => `Make ${name} an owner? Owners can approve, merge and change people on this task.`,
 makeOwnerYes: "Make owner",
 remove: (name: string) => `Remove ${name} from this task? They will no longer see it.`,
 removeYes: "Remove",
} as const;

export const ASK_WORDS = {
 title: "Ask about this task",
 what: "Answers come from this task's plan, changes, proof and activity. Asking does not change the task.",
 questionLabel: "Your question",
 send: "Ask",
 working: "Working on an answer…",
 ready: "Answer ready.",
 failed: "Couldn't answer that just now.",
 couldNotAsk: "Couldn't ask that just now. Try again.",
 couldNotRead: "Couldn't read the answer.",
 tryAgain: "Try again",
 changeTheWork: "To change the work, use Message Rovara on the page.",
 youSaid: "You asked",
} as const;

/** The starter questions of a task, by where it is: up to three, the last always "What changed?". */
export function starterQuestions(view: { status: string; wait?: { code: string } | undefined }): string[] {
 const first = view.status === "stopped" ? "Why did it stop?" : view.wait?.code === "READY_TO_MERGE" ? "What is not proven?" : view.status === "working" ? "What is it doing now?" : undefined;
 return [...(first === undefined ? [] : [first]), "What changed?"];
}

/** The read-only list of what a grown change's reviews found (`GrowthFindings.tsx`): said once, in Code's own words for each finding. */
export const GROWTH_FINDINGS_WORDS = {
 title: (count: number, level: string) => `What the ${level} reviews found: ${String(count)} ${count === 1 ? "thing" : "things"} to fix`,
 unkept: "This version was reviewed before the findings' words were kept, so only the count is known. Ask for changes and the new version is reviewed again, with its findings listed here.",
 more: (hidden: number) => `${String(hidden)} more not shown here.`,
 wayOn: "These cannot be accepted. Ask for changes to get a new version reviewed, or close the task.",
} as const;

export const FINDINGS_WORDS = {
 kicker: "Review found problems",
 headline: (count: number) => `The reviews found ${String(count)} ${count === 1 ? "problem" : "problems"} Rovara couldn't fix by itself.`,
 security: "Security review",
 code: "Code review",
 other: "Review",
 forEach: "For each finding",
 fix: "Fix it",
 accept: "Accept it",
 reasonLabel: "Why is it OK to accept this?",
 required: " (required)",
 note: "A note for the coding agent",
 optional: " (optional)",
 sendBack: "Send back to fix",
 acceptAndContinue: "Accept and continue",
 closeTask: "Close task",
 acceptSecurityTitle: "You are accepting a security finding",
 acceptSecurityRecord: "Your name and reason are recorded on the task and in the pull request.",
 mixedNote: (fixing: number) => `The other ${String(fixing)} will be sent back to fix.`,
 chooseFirst: "Choose Accept for at least one finding to accept and continue.",
 sendBackNeedsFix: "Some findings are set to Accept. Use Accept and continue, or set them back to Fix.",
 reasonMissing: "Give a reason for each finding you accept.",
 whoCanAccept: "Who can accept: the task's owner or a co-owner on its People list.",
 securityOnlyHere: "Security findings are accepted only on this page, not in Slack or Linear.",
 seePeople: "See People",
 waitingOn: (who: string) => `Waiting on ${who} to decide these findings.`,
 waitingGeneric: "Only the task's owner or a co-owner can decide these findings.",
} as const;
