/** Data only. Settings §3.3, corrected by testing plan §8.1: Careful offers, never opens a revert.
 * No preset is applied to an existing project without a row. Balanced is the new-project picker default.
 * Readiness-derived budgets are absent until measured; failure attempts are NOT the CI-fix round count.
 * Unmodelled settings (approvals, learning, accounts, evidence) belong to their later lanes.
 */
export declare const POLICY_PRESETS: Readonly<{
    lightweight: Readonly<{
        preset_level: string;
        real_check: string;
        ci_fix_rounds: number;
        round_time_minutes: number;
        model_budget_usd: null;
        machine_budget_minutes: null;
        extra_review: true;
        after_merge_revert: string;
        mutation_spot_check: string;
        prompt_side_by_side: string;
        browser_evidence: string;
        device_evidence: string;
    }>;
    balanced: Readonly<{
        preset_level: string;
        real_check: string;
        ci_fix_rounds: number;
        round_time_minutes: number;
        model_budget_usd: null;
        machine_budget_minutes: null;
        extra_review: true;
        after_merge_revert: string;
        mutation_spot_check: string;
        prompt_side_by_side: string;
        browser_evidence: string;
        device_evidence: string;
    }>;
    careful: Readonly<{
        preset_level: string;
        real_check: string;
        ci_fix_rounds: number;
        round_time_minutes: number;
        model_budget_usd: null;
        machine_budget_minutes: null;
        extra_review: true;
        after_merge_revert: string;
        mutation_spot_check: string;
        prompt_side_by_side: string;
        browser_evidence: string;
        device_evidence: string;
    }>;
}>;
export declare const DEFAULT_POLICY_PRESET = "balanced";
