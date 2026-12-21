import { z } from "zod";
/** A name in the policy's own vocabulary (a family, an alias, a screen size): lowercase letters, 2 to 16 of them. */
export declare const PAGE_MEASURE_TERM: RegExp;
/** Screen sizes in CSS pixels. Width 240 to 3840, height 240 to 4000. */
export declare const PAGE_VIEWPORT_WIDTH_MIN = 240;
export declare const PAGE_VIEWPORT_WIDTH_MAX = 3840;
export declare const PAGE_VIEWPORT_HEIGHT_MIN = 240;
export declare const PAGE_VIEWPORT_HEIGHT_MAX = 4000;
export declare const PageViewportSizeSchema: z.ZodObject<{
    width: z.ZodNumber;
    height: z.ZodNumber;
}, z.core.$strict>;
export type PageViewportSize = z.infer<typeof PageViewportSizeSchema>;
/** The width of a hue range in degrees, with wrap-around. */
export declare const hueSpanOf: (range: {
    from: number;
    to: number;
}) => number;
/** Whether a hue (degrees) sits in a range, `from` inclusive, `to` exclusive, wrapping. */
export declare const hueInRange: (hue: number, range: {
    from: number;
    to: number;
}) => boolean;
/**
 * How a colour word ("green") is read. A colour whose chroma is below `neutralMaxChroma` is neutral and read by lightness; at or above `chromaticMinChroma` it is chromatic and read by hue; between the two it is "couldn't check".
 * A colour within `hueBorderDeg` of a hue family's edge, or within `lightnessBorder` of a neutral family's edge, is "couldn't check": a border colour never passes.
 */
export declare const PageColourFamiliesSchema: z.ZodObject<{
    hues: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        aliases: z.ZodDefault<z.ZodArray<z.ZodString>>;
        hue: z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    neutrals: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        aliases: z.ZodDefault<z.ZodArray<z.ZodString>>;
        lightness: z.ZodObject<{
            from: z.ZodNumber;
            to: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    neutralMaxChroma: z.ZodNumber;
    chromaticMinChroma: z.ZodNumber;
    hueBorderDeg: z.ZodNumber;
    lightnessBorder: z.ZodNumber;
}, z.core.$strict>;
export type PageColourFamilies = z.infer<typeof PageColourFamiliesSchema>;
/** The kinds a policy can ask the live canary for (section 6.4: there is a general in-browser mutation for these two only). */
export declare const PAGE_MEASURE_CANARY_KINDS: readonly ["style", "fits"];
export declare const PageMeasurePolicySchema: z.ZodObject<{
    id: z.ZodString;
    viewports: z.ZodRecord<z.ZodString, z.ZodObject<{
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, z.core.$strict>>;
    defaultViewport: z.ZodString;
    customViewportHeight: z.ZodNumber;
    colourFamilies: z.ZodObject<{
        hues: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            aliases: z.ZodDefault<z.ZodArray<z.ZodString>>;
            hue: z.ZodObject<{
                from: z.ZodNumber;
                to: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        neutrals: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            aliases: z.ZodDefault<z.ZodArray<z.ZodString>>;
            lightness: z.ZodObject<{
                from: z.ZodNumber;
                to: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        neutralMaxChroma: z.ZodNumber;
        chromaticMinChroma: z.ZodNumber;
        hueBorderDeg: z.ZodNumber;
        lightnessBorder: z.ZodNumber;
    }, z.core.$strict>;
    bands: z.ZodObject<{
        colourExactTolerance: z.ZodNumber;
        colourBand: z.ZodNumber;
        colourMinDifference: z.ZodNumber;
        layoutBandPx: z.ZodNumber;
        alignTolerancePx: z.ZodNumber;
        numberBand: z.ZodNumber;
        contrastBand: z.ZodNumber;
        fitsBandPx: z.ZodNumber;
    }, z.core.$strict>;
    stableReads: z.ZodNumber;
    canaryRequiredFor: z.ZodArray<z.ZodEnum<{
        style: "style";
        fits: "fits";
    }>>;
    review: z.ZodObject<{
        reviewsRequired: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type PageMeasurePolicy = z.infer<typeof PageMeasurePolicySchema>;
/**
 * The proposed default (section 9: B4 colour words with a family table, B5 three screen sizes, B2 one independent review). The hue edges sit midway between the hue clusters of common UI palettes (the corpus test,
 * `tests/unit/page-measure-colour-1216.test.ts`, reads them), and a colour on an edge reads "couldn't check". These are proposals: the owner can replace any value without a code change.
 */
export declare const DEFAULT_PAGE_MEASURE_POLICY: PageMeasurePolicy;
/** The size a viewport reference means under a policy, or undefined when it names a size the policy does not have (never a guess). */
export declare function pageViewportSizeOf(reference: {
    preset: string;
} | {
    width: number;
} | undefined, policy: PageMeasurePolicy): PageViewportSize | undefined;
