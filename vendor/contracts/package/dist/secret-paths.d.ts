/** Whether a path, given as its folder and file names from the repository root, names a secret: its file name, or any folder of it, is secret-shaped. Empty segments are skipped. */
export declare function secretShapedSegments(segments: readonly string[]): boolean;
/** The same for a `/`-separated path (a backslash is a separator too, so `a\.env` is refused as `a/.env` is). */
export declare const secretShapedName: (path: string) => boolean;
/** Whether a file's text holds a private key block (a file with a harmless name that is a key is still refused). */
export declare const holdsPrivateKeyBlock: (text: string) => boolean;
