/** A stop as the workflow keeps it: its limit, and only the figures it has (the over-limit figure; what the task spent and its limit, both or neither; and, with them, what the next step was estimated to cost when the stop came from that estimate before any spending). */
export declare const stopRecordOf: (stop: {
    limit: string;
    overMicros?: number | undefined;
    spentMicros?: number | undefined;
    limitMicros?: number | undefined;
    nextMicros?: number | undefined;
}) => {
    limit: string;
    overMicros?: number;
    spentMicros?: number;
    limitMicros?: number;
    nextMicros?: number;
};
