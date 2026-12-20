import { z } from "zod";
import { type PageColourFamilies } from "./page-measure-policy.js";
/** A resolved colour: sRGB channels 0 to 255 (not rounded: `color(srgb ...)` has fractions) and an alpha 0 to 1. Out-of-gamut colours are not representable and read "couldn't check". */
export declare const PageColourSchema: z.ZodObject<{
    r: z.ZodNumber;
    g: z.ZodNumber;
    b: z.ZodNumber;
    alpha: z.ZodNumber;
}, z.core.$strict>;
export type PageColour = z.infer<typeof PageColourSchema>;
/** A colour a check names exactly: `#rrggbb`, any case. Short and alpha forms are refused so that a value means one opaque colour. */
export declare const PAGE_HEX_COLOUR: RegExp;
export declare const isOpaque: (colour: PageColour) => boolean;
export declare const isTransparent: (colour: PageColour) => boolean;
export declare function pageColourOfHex(hex: string): PageColour | undefined;
/**
 * A colour from a resolved CSS value: `rgb()`/`rgba()` (comma or space syntax), `color(srgb ...)`, `oklab()`, `oklch()`, `#rgb[a]`/`#rrggbb[aa]` and `transparent`. Anything else (a named colour other than transparent,
 * `currentcolor`, `lab()`, `color(display-p3 ...)`, an out-of-gamut value, a malformed string) is undefined: the caller reads "couldn't check".
 */
export declare function parsePageColour(text: string): PageColour | undefined;
export interface PageOklab {
    l: number;
    a: number;
    b: number;
}
export interface PageOklch {
    l: number;
    c: number;
    h: number;
}
/** OKLab (Ottosson 2020) of an sRGB colour; the alpha is ignored. */
export declare function oklabOfPageColour(colour: PageColour): PageOklab;
export declare function oklchOfPageColour(colour: PageColour): PageOklch;
/** The distance of two colours in OKLab, x 100 (about 2 is a just-noticeable difference). Alphas are not compared: the comparators refuse a colour that is not opaque before they measure. */
export declare function pageColourDistance(left: PageColour, right: PageColour): number;
export type PageColourFamilyReading = {
    family: string;
} | {
    couldNotCheck: "between_neutral_and_colour" | "family_border" | "no_family";
};
/** The canonical family name a word names in a table (a name or an alias), or undefined. */
export declare function pageColourFamilyNamed(word: string, table: PageColourFamilies): string | undefined;
/** The one family an opaque colour belongs to under a table, or why it has none. Two families, a border, or the zone between neutral and coloured are "couldn't check". */
export declare function pageColourFamilyOf(colour: PageColour, table: PageColourFamilies): PageColourFamilyReading;
/** WCAG 2 relative luminance of an sRGB colour. */
export declare function pageRelativeLuminance(colour: PageColour): number;
/** WCAG 2 contrast ratio of two opaque colours, 1 to 21, not rounded (WCAG compares the exact value). */
export declare function pageContrastRatio(foreground: PageColour, background: PageColour): number;
