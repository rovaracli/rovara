/**
 * NFC, trim, then lower-case. `ascii` is true only for an address made of ASCII from the start: Unicode case folding
 * and normalization map some other characters onto ASCII ones (U+212A KELVIN SIGN lower-cases to "k"), so an address
 * that needed either to look ASCII is not trusted to name the same mailbox, and a sign-in never links by it.
 */
export declare function normalizeEmail(raw: string): {
    email: string;
    ascii: boolean;
};
