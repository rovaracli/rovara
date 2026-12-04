/**
 * One line of untrusted text made inert: cut first (before any work), redacted, control, format and invisible characters and line breaks gone, `&` and `<` written as entities, images dropped and links reduced to their text
 * (also with brackets inside), every bracket left over turned into a parenthesis (so no reference-style image, link or definition is possible), tags dropped, a joiner after every `@`, `://`, `www` and `#` before a digit
 * (no mention, link or issue reference), a Linear issue key (`ENG-42`) broken so "Fixes ENG-42" closes nothing, a joiner before anything that would open a block at the start of the line, and cut to `max` code points.
 */
export declare function inertEvidenceText(text: string, max: number): string;
