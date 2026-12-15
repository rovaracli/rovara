export declare const PROOF_NOTE_KINDS: readonly ["could_not_run", "matched_by_reviewer", "fake", "service_not_started", "not_clean", "prompt_check", "stand_in_sign_in", "process_not_by_test", "suite_pass_not_by_check", "implementation_detail"];
export type ProofNoteKind = (typeof PROOF_NOTE_KINDS)[number];
/** The kinds a CHECK can carry as a caveat (`matched_by_reviewer` belongs to the requirement's test match and `implementation_detail` to the requirement's place under its parent, not to a check). */
export type CaveatKind = Exclude<ProofNoteKind, "matched_by_reviewer" | "implementation_detail">;
/** What a check carries that a person should know when it is evidence of a requirement. `failed`: a fake- or AI-answered check failed (it never counts against a requirement another test proved). */
export interface CheckCaveat {
    kind: CaveatKind;
    detail?: string | undefined;
    failed?: boolean | undefined;
}
/** The most notes a requirement or a check carries on the record. */
export declare const PROOF_NOTES_MAX = 5;
/**
 * The words of one note. `detail` by kind:
 *  - could_not_run: "page: <reason>" or "signed_in: <reason>" (the check's own fixed sentence; a leading "Couldn't check:" is dropped);
 *  - fake: the service the fake stood in for (with `failed`: the check against it failed and does not count); service_not_started: the service; stand_in_sign_in: the provider;
 *  - not_clean: a fixed reason; prompt_check: "no_key", "cap_reached", "scripted" or "real".
 */
export declare function proofNote(kind: ProofNoteKind, detail?: string, options?: {
    failed?: boolean | undefined;
}): string;
/** THE function every lane uses: a check's caveats as requirement notes (distinct, in order, at most `PROOF_NOTES_MAX`). Pure. */
export declare function caveatNotes(caveats: readonly CheckCaveat[] | undefined): string[];
/**
 * Whether a check with this caveat, when it could not run (or, for a fake- or AI-answered check, failed), is SET ASIDE from the requirement's verdict when other evidence proved the requirement (owner 2026-12-13): it adds its note and
 * lowers nothing. A check that ran for real and failed is never set aside.
 */
export declare const caveatSetsAside: (caveat: CheckCaveat, state: "passed" | "failed" | "not_checked") => boolean;
