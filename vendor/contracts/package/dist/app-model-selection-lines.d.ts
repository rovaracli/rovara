export interface ModelSelectionLinesInput {
    steps: ReadonlyArray<{
        stage: string;
        setting: unknown;
        effective?: {
            model: {
                provider: string;
                modelId: string;
            };
            thinkingLevel: string | null;
            sameModelAsChecked: boolean;
            fallback?: {
                wanted: string | null;
            } | undefined;
            priceUsdPerMillion?: {
                input: number;
                output: number;
            } | undefined;
        } | undefined;
        refusal?: {
            words: string;
        } | undefined;
    }>;
    reviewDefault: string;
    runLimit: {
        enforced: boolean;
    };
}
export declare function modelSelectionLines(state: ModelSelectionLinesInput): string[];
