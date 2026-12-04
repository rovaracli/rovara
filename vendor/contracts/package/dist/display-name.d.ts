/** The Slack service and the broker both clean requester names with this, so their limits cannot drift apart. */
export declare const DISPLAY_NAME_MAX_CODE_POINTS = 80;
/** Broker header limit. 80 code points encode to at most 960 characters (12 per four-byte code point). */
export declare const DISPLAY_NAME_MAX_ENCODED_LENGTH = 1024;
/** A printable display name of at most 80 code points, cut only between whole character clusters, or undefined when nothing is left. */
export declare function cleanDisplayName(name: string): string | undefined;
/**
 * Text as a GFM code span, which GitHub renders literally: no mention, link, autolink, HTML or
 * issue reference. Per CommonMark the fence is one backtick longer than the text's longest
 * backtick run, padded with a space when the text starts or ends with a backtick. The broker marks
 * names in pull requests and TASK_BUSY with it, and the MCP server marks channel turns' authors.
 */
export declare function inertName(name: string): string;
/**
 * An email address anywhere in a text: a local part, an @, a domain with a dot. Deliberately wide: a false match only removes a word from a name.
 * The source is shared (the broker's pull request texts build their global matcher from it) so the two rules cannot drift apart.
 */
export declare const EMAIL_ADDRESS_SOURCE = "[^\\s@<>()[\\]{},;:\"'`]+@[^\\s@<>()[\\]{},;:\"'`]+\\.[^\\s@<>()[\\]{},;:\"'`]+";
/** Whether the text holds an email address. */
export declare function containsEmailAddress(text: string): boolean;
/** The text with every email address taken out, and the empty brackets and spaces they leave tidied away. */
export declare function withoutEmailAddresses(text: string): string;
/** What stands where an address was hidden from a text. */
export declare const EMAIL_HIDDEN = "[email removed]";
/**
 * THE rule for an email address in free text (S3-L2): the text with every address replaced by `replacement`. Free text is anything a person or a model wrote that reaches other people or is stored: a
 * session card, a Slack message, a pull request, a decision card, a timeline entry, a stored Ask or team-record line. They all call this (`hideEmailAddresses` is it with the usual placeholder; a store
 * that reads a different placeholder passes its own), so no text has a rule of its own. Names are the other case: a name goes through `emailSafeName` / the broker's `safeDisplayName`, never through here.
 * Unlike `withoutEmailAddresses` (which makes a name), this keeps the layout: line breaks, indentation, code fences and every other character stay as they were, so a code block still renders
 * and a text with no address comes back as the very same string. It uses the strict rule above, so code text (versions, modules, git remotes, ssh hosts) is left alone. A fullwidth spelling is
 * found by reading each character in its compatibility form; only the address itself is replaced, and every other character stays as it was.
 */
export declare function replaceEmailAddresses(text: string, replacement: string): string;
/** The text with every email address replaced by `EMAIL_HIDDEN`, for free text that reaches other people. See `replaceEmailAddresses`. */
export declare function hideEmailAddresses(text: string): string;
/**
 * A person's name as others may see it (release 0.4.16): `cleanDisplayName`, and when the name holds an email address, the name without it; undefined when
 * nothing with a letter or a number is left (the sign-in email-code names a person by their address). Callers show a placeholder for undefined.
 */
export declare function emailSafeName(name: string): string | undefined;
/** Whether the name has the shape of a placeholder, which is reserved: a chosen name or a provider's name of this shape is refused or ignored. */
export declare function isReservedDisplayName(name: string): boolean;
/** Whether the name is a placeholder, not a name a person or a sign-in provider gave. */
export declare function isPlaceholderDisplayName(name: string): boolean;
