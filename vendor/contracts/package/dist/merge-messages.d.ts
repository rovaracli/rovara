/** The reasons Rovara is not taking a draft pull request out of draft itself (`ReadyHoldSchema` in rovara-code.ts reads this list). */
export declare const READY_HOLD_REASONS: readonly ["autonomy_suggest", "autonomy_unreadable", "autonomy_no_company", "head_not_rovara", "mark_ready_refused"];
/** The shape of `ReadyHold` (rovara-code.ts), written out so this file needs no import. */
export type ReadyHoldWords = {
    reason: (typeof READY_HOLD_REASONS)[number];
    detail?: string | undefined;
};
/**
 * TE-B2 (honest CI states): the CI states a person is told in words, never silently counted as a pass. `none`: nothing ever ran on the pull request and its head defines no workflows. `unreadable`: the checks could
 * not be read for a whole wait (a missing `checks: read`, or a list that fails). The words are shared by the task page, the milestones, the merge refusals and the pull request's first line (the evidence level
 * `no_ci` / `ci_not_readable` says the same, see `ciEvidenceLevel`).
 */
export declare const CI_STATE_WORDS: {
    readonly none: "No CI on this repository";
    readonly unreadable: "CI not readable";
    /** TE-B5: the base branch requires a check that no app has reported on this head, so it can never pass: the repository's settings name a check nothing runs. */
    readonly required_missing: "A required check has not reported";
};
/** MARK-READY (owner 2026-11-30): what is said wherever a pull request has no CI at all and Rovara took it (or keeps it) on its own checks: the task page, the timeline, the "Rovara" Check, the merge card. Starts with `CI_STATE_WORDS.none`. */
export declare const NO_CI_OWN_CHECKS_WORDS: string;
/** Where an admin sees and changes the company's maximum autonomy (the agent guardrails' `maxAutonomy`): the card on the company Settings page. */
export declare const MAY_DO_WHERE = "Admin, then Settings, What Rovara may do";
/** The exact texts of `MERGE_NOT_READY` (409). Words for a person: nothing here carries a title, a comment or a log. */
export declare const MERGE_NOT_READY_MESSAGES: {
    readonly needsOtherApproval: (requester: string) => string;
    readonly needsWriteApproval: (repository: string) => string;
    readonly linkGithub: "Link your GitHub account so Rovara can tell your approval from a reviewer's.";
    /** Nobody owns the task now (its creator left the company and no one holds it), so an approval cannot be told from the owner's. Stable: the hosted merge says it for exactly that case. */
    readonly noOwner: "This task has no owner right now, so Rovara can't tell an approval from the owner's. Someone has to take over the task on its People page first.";
    readonly presserApproved: "You approved this pull request, so someone else must press Merge.";
    readonly checks: "Checks haven't passed on the latest code.";
    readonly conflicted: (base: string) => string;
    readonly baseChanged: (branch: string) => string;
    readonly draft: "The pull request is still a draft.";
    /** MARK-READY: a draft that has no CI to wait for. Rovara takes it out of draft itself once its own checks and reviews pass (not at autonomy "suggest", not while a hold applies); until then, or for good, a person may mark it ready on GitHub. */
    readonly draftNoCi: `${string} The pull request is still a draft: Rovara marks it ready once its own checks and reviews pass, or you can mark it ready on GitHub.`;
    /**
     * G1204-168: why a draft is a draft, in words that say what is true and what to do next (the pull request always opens as a draft, since a person merges; Rovara marks it ready itself once its own conditions hold). Each says
     * the person may mark it ready for review yourself (that never merges it). Said instead of "The pull request is still a draft." where the tracking facts tell which of these it is.
     */
    readonly draftSettling: "The pull request is a draft while Rovara checks whether this repository has CI to wait for (it looks for a few minutes after its push). Rovara marks it ready itself once that is settled, or you can mark it ready for review yourself.";
    readonly draftChecksRunning: "The pull request is a draft while the repository's checks run. Rovara marks it ready once they pass, or you can mark it ready for review yourself.";
    readonly draftChecksFailing: "Checks are failing on the pull request, so it stays a draft while Rovara works on them. Once they pass Rovara marks it ready.";
    readonly draftOwnChecks: "The pull request is a draft until Rovara has marked it ready: it does so once its own checks and reviews have passed on the latest code. You can mark it ready for review yourself if you have looked at it.";
    /** MARK-READY: a draft Rovara would take out of draft but a known reason holds (recorded on the tracking item). Said instead of the general words above, which stay for a draft nothing holds yet. */
    readonly readyHeld: (hold: ReadyHoldWords) => string;
    /** MARK-READY: a ready pull request with no CI, where Merge needs a CI pass (the hosted Merge button): say what is true instead of "Checks haven't passed". */
    readonly noCi: "No CI on this repository, and Rovara's own checks and reviews haven't all passed on the latest code, so Rovara can't merge it.";
    /** A person pushed after Rovara's checks and reviews ran: they did not run on this code. */
    readonly noCiNewHead: "No CI on this repository, and Rovara's own checks and reviews did not run on the latest code (someone pushed after they ran). Send it back to Rovara to check it again, or merge it on GitHub.";
    /** TE-B2: the checks could not be read for a whole wait. Rovara always reads CI before merging (there is no setting to skip it), so the two ways out are a Checks grant on the GitHub app, or merging on GitHub. Cloud adds the link. */
    readonly ciNotReadable: "Rovara can't read this repo's CI results. Ask a GitHub org owner to give the Rovara app 'Checks' access, or merge this pull request on GitHub.";
    /** TE-B5: a required check has not reported. */
    readonly requiredMissing: "A required check has not reported: the base branch requires a check that nothing has run on this code. Add it, or ask an admin to take it off the branch's required list.";
    readonly notOpen: "The pull request isn't open.";
    readonly changing: "I'm still changing this pull request.";
    /** The review of the pull request's comments is done and the owner has not decided yet: nothing is being changed. */
    readonly waitingForDecision: "Waiting for your decision on the review feedback.";
    readonly repository: (repository: string, reason: string) => string;
    readonly changesRequested: "A reviewer asked for changes on this pull request.";
    readonly staleApproval: "The approval was for earlier code. This pull request needs a new approval.";
    readonly behind: (base: string) => string;
    /** A branch that is behind a base GitHub needs it up to date with, on a task whose changes need browser or API checks: Rovara does not merge the base in for it (the merged code could not be checked again), so the person does. */
    readonly behindByHand: (base: string) => string;
    /** The base branch was merged into the pull request: the merged code is a new candidate that needs its checks and reviews again before the task waits for the merge. */
    readonly baseMerged: "The base branch was merged into this pull request, so the merged code needs its checks and reviews again before it can be merged.";
    readonly taskClosed: "This task is closed.";
    readonly presserLostRight: "You can no longer merge this task, so nothing was merged.";
    readonly notTrackedYet: "Rovara is still loading this pull request from GitHub, so it can't check it yet. Try again in a minute.";
    /** GitHub's own branch rule holds the pull request (beta trial 4: Merge answered "That isn't available" for a pull request GitHub blocked on a required review). Plain words, never a way around it: a person gets it approved on GitHub. */
    readonly hostNeedsReview: "GitHub needs an approving review before this can merge. Rovara never works around GitHub's rules, so get it approved on GitHub.";
    readonly hostBlocked: "GitHub is holding this pull request with a branch rule, so it can't merge yet. Rovara never works around GitHub's rules: open the pull request to see what it needs.";
    readonly notMerged: (repository: string, reason: string) => string;
    /** An approval a press already used and did not give back (that press may have merged, or its outcome is unknown): say what happened and what to do. */
    readonly approvalUsed: "An earlier press already used this approval, and it may have merged. Check the pull request on GitHub; if it is not merged, approve it again and press Merge.";
    readonly changedAfterConfirm: "The pull request changed after you confirmed. Check it and press Merge again.";
    readonly halfMerged: (merged: string, failed: string, reason: string) => string;
    /** Where the repository has a CODEOWNERS file that covers changed paths, a code owner has to approve (owner decision 2026-10-27). `owners` are the logins and teams, as the file names them. */
    readonly needsCodeOwner: (owners: string) => string;
    readonly codeOwnersUnreadable: "Rovara couldn't read this repository's code owners, so it can't tell whether a code owner approved. Try again in a minute.";
    readonly riskChanged: (level: "low" | "medium" | "high") => string;
};
