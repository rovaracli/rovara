/** The Wilson score interval for `successes` of `n` trials; `[0, 1]` when there were no trials. */
export declare function wilsonInterval(successes: number, n: number, z?: number): {
    low: number;
    high: number;
};
