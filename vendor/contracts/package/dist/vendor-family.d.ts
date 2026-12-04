/** The closed list of vendor families. An API format (`anthropic_messages`, `openai_compatible`, `vertex`, `bedrock`) is NOT a vendor family and is never accepted as one. */
export declare const VENDOR_FAMILIES: readonly ["anthropic", "google", "openai", "cohere", "meta", "mistral", "amazon", "xai", "deepseek"];
export type VendorFamily = (typeof VENDOR_FAMILIES)[number];
/** The vendor family a word names, or undefined for anything not on the list. */
export declare function vendorFamilyOf(value: unknown): VendorFamily | undefined;
/** Whether a model name belongs to the family it is said to be from. */
export declare function modelBelongsToFamily(model: unknown, family: VendorFamily): boolean;
