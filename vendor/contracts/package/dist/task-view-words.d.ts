export declare const VIEW_WORDS: {
    /** What a task that is over says: merged, answered (no code change was needed) or closed by a person. */
    readonly done: {
        readonly merged: "Merged. This task is complete.";
        readonly answered: "Answered. No code change was needed.";
        readonly closed: "Closed. Nothing more is needed.";
    };
    /** A stop's headline is this, then its cause. */
    readonly stoppedPrefix: "Stopped.";
    /** The line a reader who may not press the stop's button is told (the button stays, turned off, with this as its reason). */
    readonly notYours: "Only the task owner or an admin can do this.";
    /** The label of the retry button a reader who may not act still sees (turned off). */
    readonly retryLabel: "Retry";
    /** The label of the close button a reader who may not act still sees (turned off), for a stop whose only way on is to close the task and start again. */
    readonly closeLabel: "Close the task";
    /** What the task's own owner is told when a stop has no button for them right now (the move is theirs, so it is never "only the owner can"). */
    readonly notNow: "This can't be done from here right now.";
};
/** The most characters a stop's cause carries (the typed stop's own limit). */
export declare const VIEW_STOP_CAUSE_MAX = 300;
