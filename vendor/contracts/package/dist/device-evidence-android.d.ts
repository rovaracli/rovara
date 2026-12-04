import { type DeviceViewTree } from "./device-evidence.js";
/** The most dump text read (a dump of 5,000 nodes with long text stays well under it). */
export declare const ANDROID_HIERARCHY_MAX_BYTES: number;
/** What a driver hands the mask plan when it could not read the screen: a value that is not a tree and not "no tree", so the screen is withheld. */
export declare const DEVICE_UNREADABLE_TREE: Readonly<{
    unreadable: true;
}>;
/**
 * The view tree of one Android screen from its UI dump, for a frame of `size` pixels, or `DEVICE_UNREADABLE_TREE`. Nodes with nothing to say (no text, description, hint, id or flag) are left out;
 * a node whose rectangle is not a rectangle keeps everything but it (the mask plan then withholds the screen if that node needs painting). A text over the cap makes the whole screen unreadable,
 * never a shortened one. Never throws.
 */
export declare function androidHierarchyToTree(xml: unknown, size: {
    width: number;
    height: number;
}): DeviceViewTree | typeof DEVICE_UNREADABLE_TREE;
