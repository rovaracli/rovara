import { type ModelIdentifier } from "./models-node.js";
import type { OfferedJobRating, OfferedRatings, RatingJob } from "./model-ratings.js";
type ListedModel = {
    model: string;
    ratings?: OfferedRatings | undefined;
    strengthOrder?: number | undefined;
};
/** Takes every rating a gateway's list carries. A listed model with ratings replaces what the book held for it; one without keeps what it held (a gateway older than this change sends none, and the stop-gap rows answer for it). */
export declare function rememberOfferedRatings(models: readonly ListedModel[]): void;
/** TESTS ONLY (it throws outside a test run): holds `ratings` for each model identity given (a stand-in a test scripts), under its own canonical name. */
export declare function rememberRatingsForTests(models: readonly ModelIdentifier[], ratings: OfferedRatings): void;
/**
 * The rating for this model and job: the one the gateway sent when it sent ratings for the model (undefined for a job it did not rate), else the stop-gap row Code ships (source "stop-gap"), else undefined (unrated).
 */
export declare function ratingFor(model: ModelIdentifier, job: RatingJob): OfferedJobRating | undefined;
/**
 * The model's place in the strength order (1 the strongest): the gateway's when it sent one, else, for a model it sent nothing for, the stop-gap row's tier (1 to 3, the same direction), else undefined. A model the gateway sent
 * ratings for but no place is undefined (the weakest for the classifier).
 */
export declare function strengthOrderFor(model: ModelIdentifier): number | undefined;
/** TESTS ONLY (it throws outside a test run): puts the book back to empty. */
export declare function clearOfferedRatings(): void;
export {};
