import type { StageId, StageModelRefusalCode } from "./stage-model-shared.js";
export interface StageRefusal {
    code: StageModelRefusalCode;
    stage: StageId;
    /** A same-origin page that helps fix it; only ever one of the app paths the server knows. */
    fixHref?: string;
}
