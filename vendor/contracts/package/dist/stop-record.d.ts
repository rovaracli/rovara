/** A stop as the workflow keeps it: its limit, and only the figures it has (the over-limit figure; what the task spent and its limit, both or neither). */
export declare const stopRecordOf: (stop: {
    limit: string;
    overMicros?: number | undefined;
    spentMicros?: number | undefined;
    limitMicros?: number | undefined;
}) => {
    limit: string;
    overMicros?: number;
    spentMicros?: number;
    limitMicros?: number;
};
