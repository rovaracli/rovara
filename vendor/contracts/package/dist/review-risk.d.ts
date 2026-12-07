export declare function findingIsRisk(finding: {
    severity?: string | undefined;
}, role: "CRITIC" | "SECURITY"): boolean;
/**
 * Who can accept the blocking findings of a review block, in a sentence (owner decision G1206-256): only the people on the task, its owner or a co-owner on its People list (an org owner or project admin only when on
 * that list); a security finding only on the task page of the Rovara web app.
 */
export declare function reviewAcceptorsSentence(includesSecurity: boolean): string;
