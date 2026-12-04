// The vendored contracts (docs/contracts-from-code.md): the shared contracts of Rovara Code (its packages/contracts, with packages/code-api, packed as @preplabsai/rovara-contracts) are held
// here as ONE VENDORED, UNPACKED TREE in vendor/contracts/package/, the same way as the gateway client (scripts/gateway-client-vendor.ts, docs/gateway-client.md): a record of it
// (contracts.json: the Code commit and the sha256 of the tarball that commit builds) and the sha256 of every file (contracts.sha256, in `sha256sum` format). npm links it as a `file:`
// directory dependency of packages/contracts. No archive is ever committed (the release pipeline's secret scan does not open archives), and Cloud's release pipeline reads nothing of
// Code's: the tag is self-contained (#381). The package is not published (owner decision, 2026-12-03).
//
//   node scripts/contracts-vendor.ts check                              offline: the tree, its record, the dependency line, the lockfile and the installed copy agree
//   node scripts/contracts-vendor.ts verify                             needs the network (public CI): rebuild the tarball from a PUBLIC clone of Code at the commit the
//                                                                       record names (it must be on mainline), unpack it, and compare the tarball's sha256 and every file with the tree
//   node scripts/contracts-vendor.ts update --code-ref <sha> --code-repo <clone> [--unmerged]
//                                                                       replace the tree and the record with the package built from <sha> of a local Code clone;
//                                                                       --unmerged takes a commit that is not on origin/mainline yet (an open Code pull request): `verify` then
//                                                                       fails until the commit is merged and the tree is updated to the merged commit
//   node scripts/contracts-vendor.ts link <code clone>                  dev only: install the clone's package into node_modules (the lockfile is untouched); `check` then fails
//
// The bytes of a build depend only on the two packages' source, the Code commit it names, and the Node and TypeScript versions (Code's scripts/contracts-pack.ts); the record keeps the versions,
// and `verify` runs on the Node `.node-version` pins.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CODE_REPOSITORY, compareTrees, differences, fetchMainlineCommit, formatSums, hashTree, hoistLockEntry, npm, parseSums, run, sha256, unpack, VendorError, type BuiltRecord, type VendorRecord } from "./gateway-client-vendor.ts";

export const PACKAGE_NAME = "@preplabsai/rovara-contracts";
export const VENDOR_DIRECTORY = "vendor/contracts";
export const TREE_NAME = "package";
export const TREE_DIRECTORY = `${VENDOR_DIRECTORY}/${TREE_NAME}`;
export const RECORD_FILE = "contracts.json";
/** The sha256 of every file of the tree, `<sha256>  package/<path>` per line (not JSON, for the reason given in gateway-client-vendor.ts). */
export const SUMS_FILE = "contracts.sha256";
/** The workspace that depends on the package: Cloud's own contracts, whose shims re-export it. */
export const WORKSPACE = "packages/contracts";
/** The line packages/contracts/package.json carries, and the one the lockfile's workspace entry repeats. */
export const DEPENDENCY = `file:../../${TREE_DIRECTORY}`;
const SHA = /^[0-9a-f]{40}$/u;
const SHA256 = /^[0-9a-f]{64}$/u;

const here = (): string => resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The record, the listed hashes and the tree: refuses a folder that holds anything but the record, the sums and `package/`, a malformed record, and a tree whose files or bytes are not the ones the sums list. */
export function readVendored(root = here()): { record: VendorRecord; files: Record<string, string>; tree: string } {
  const folder = join(root, VENDOR_DIRECTORY);
  const entries = existsSync(folder) ? readdirSync(folder).sort() : [];
  if (JSON.stringify(entries) !== JSON.stringify([RECORD_FILE, SUMS_FILE, TREE_NAME].sort())) throw new VendorError(`${VENDOR_DIRECTORY} must hold exactly ${RECORD_FILE}, ${SUMS_FILE} and the ${TREE_NAME}/ folder, no archive (it holds ${entries.join(", ") || "nothing"})`);
  const record = JSON.parse(readFileSync(join(folder, RECORD_FILE), "utf8")) as VendorRecord;
  if (record.name !== PACKAGE_NAME || !SHA.test(record.rovaraCodeSha) || record.tarball !== `preplabsai-rovara-contracts-${record.version}.tgz` || !SHA256.test(record.tarballSha256)) throw new VendorError(`${RECORD_FILE} is not a record of ${PACKAGE_NAME}`);
  const files = parseSums(readFileSync(join(folder, SUMS_FILE), "utf8"));
  const tree = join(folder, TREE_NAME);
  const wrong = differences(files, hashTree(tree));
  if (wrong.length > 0) throw new VendorError(`${TREE_DIRECTORY} is not the files and bytes ${SUMS_FILE} lists (${wrong.slice(0, 3).join(", ")})`);
  return { record, files, tree };
}

type LockEntry = { name?: string; version?: string; resolved?: string; link?: boolean; dependencies?: Record<string, string> };

/** Problems with how the repository holds the package: the record, the manifest inside, the dependency line, the lockfile and the installed copy. Empty when all agree. */
export function checkVendored(root = here()): string[] {
  const problems: string[] = [];
  const { record, files, tree } = readVendored(root);
  const manifest = JSON.parse(readFileSync(join(tree, "package.json"), "utf8")) as { name?: string; version?: string; rovaraCodeSha?: string };
  if (manifest.name !== record.name || manifest.version !== record.version || manifest.rovaraCodeSha !== record.rovaraCodeSha) problems.push("the package.json inside the tree is not the one the record names");
  const dependency = (JSON.parse(readFileSync(join(root, WORKSPACE, "package.json"), "utf8")) as { dependencies?: Record<string, string> }).dependencies?.[PACKAGE_NAME];
  if (dependency !== DEPENDENCY) problems.push(`${WORKSPACE}/package.json must depend on ${DEPENDENCY}`);
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages?: Record<string, LockEntry> };
  const entry = lock.packages?.[`node_modules/${PACKAGE_NAME}`];
  const target = lock.packages?.[TREE_DIRECTORY];
  if (entry?.resolved !== TREE_DIRECTORY || entry.link !== true || target?.name !== PACKAGE_NAME || target.version !== record.version) problems.push(`package-lock.json does not link ${PACKAGE_NAME} to ${TREE_DIRECTORY} at version ${record.version}`);
  if (lock.packages?.[WORKSPACE]?.dependencies?.[PACKAGE_NAME] !== DEPENDENCY || `${WORKSPACE}/node_modules/${PACKAGE_NAME}` in (lock.packages ?? {})) problems.push("package-lock.json does not hold the package once, at the root, under the dependency line");
  const installed = join(root, "node_modules", PACKAGE_NAME);
  if (!existsSync(installed)) problems.push("the package is not installed (run npm ci)");
  else {
    // `npm ci` links the directory, so the installed copy IS the tree; any other copy (a linked Code build, an edited file) must be the same bytes.
    const same = ((): boolean => { try { return realpathSync(installed) === realpathSync(tree) || differences(files, hashTree(installed)).length === 0; } catch { return false; } })();
    if (!same) problems.push("the installed copy is not the vendored tree (a linked or hand-edited build? run npm ci)");
  }
  return problems;
}

/** Builds the tarball of `sha` from a Code checkout with Code's own pack script, into a new folder; returns the folder. */
function buildFrom(codeRoot: string, codeSha: string): string {
  const out = mkdtempSync(join(tmpdir(), "contracts-build-"));
  run(process.execPath, ["--experimental-strip-types", "node_modules/tsx/dist/cli.mjs", "scripts/contracts-pack.ts", "--out", out, "--code-sha", codeSha], codeRoot);
  return out;
}

/** The comparison `verify` makes of the record against the build of Code at the commit it names: the commit, the tarball's name, size and sha256, and the Node and TypeScript versions. Empty when they are the same. */
export function compareRebuilt(vendored: VendorRecord, rebuilt: BuiltRecord): string[] {
  const problems: string[] = [];
  if (rebuilt.rovaraCodeSha !== vendored.rovaraCodeSha) problems.push("the rebuilt tarball names another Code commit");
  if (rebuilt.file !== vendored.tarball || rebuilt.bytes !== vendored.tarballBytes) problems.push(`the rebuilt tarball is ${rebuilt.file} of ${String(rebuilt.bytes)} bytes, the record's ${vendored.tarball} of ${String(vendored.tarballBytes)}`);
  if (rebuilt.sha256 !== vendored.tarballSha256) problems.push(`the tarball built from Code at ${vendored.rovaraCodeSha} has sha256 ${rebuilt.sha256}, the record's ${vendored.tarballSha256}`);
  if (rebuilt.node !== vendored.node || rebuilt.typescript !== vendored.typescript) problems.push(`built with Node ${rebuilt.node} and TypeScript ${rebuilt.typescript}, the vendored one with ${vendored.node} and ${vendored.typescript}: the bytes may differ for that reason alone`);
  return problems;
}

function verify(root: string): string[] {
  const { record, tree } = readVendored(root);
  const clone = mkdtempSync(join(tmpdir(), "contracts-code-"));
  try {
    fetchMainlineCommit(clone, CODE_REPOSITORY, record.rovaraCodeSha);
    run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], clone);
    const out = buildFrom(clone, record.rovaraCodeSha);
    try {
      const built = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as BuiltRecord;
      const problems = compareRebuilt(record, built);
      const tarball = join(out, built.file);
      if (sha256(readFileSync(tarball)) !== built.sha256) problems.push("the rebuilt tarball is not the bytes its own record names");
      unpack(tarball, join(out, "unpacked"));
      return [...problems, ...compareTrees(tree, join(out, "unpacked", TREE_NAME))];
    } finally { rmSync(out, { recursive: true, force: true }); }
  } finally { rmSync(clone, { recursive: true, force: true }); }
}

function update(root: string, codeRef: string, codeRepo: string, unmerged: boolean): void {
  if (!SHA.test(codeRef)) throw new VendorError("--code-ref is the full 40-character commit sha");
  const clone = resolve(codeRepo);
  if (run("git", ["-C", clone, "cat-file", "-t", codeRef], root).trim() !== "commit") throw new VendorError("that clone does not hold the commit");
  // Only reviewed mainline code is vendored (the same rule `verify` enforces in CI), unless the commit is named as the open pull request it is.
  if (!unmerged) {
    try { run("git", ["-C", clone, "merge-base", "--is-ancestor", codeRef, "origin/mainline"], root); } catch { throw new VendorError(`commit ${codeRef} is not on origin/mainline of that clone (fetch it first, and vendor only reviewed mainline code)`); }
  }
  // Build from a clean checkout of the commit (a worktree), so the clone's own state never changes the bytes.
  const tree = mkdtempSync(join(tmpdir(), "contracts-update-"));
  try {
    run("git", ["-C", clone, "worktree", "add", "--detach", tree, codeRef], root);
    run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], tree);
    const out = buildFrom(tree, codeRef);
    try {
      const built = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as BuiltRecord;
      unpack(join(out, built.file), join(out, "unpacked"));
      const folder = join(root, VENDOR_DIRECTORY);
      mkdirSync(folder, { recursive: true });
      // The tarball is only unpacked: the tree replaces the old one, and the archive stays in the temporary folder (it is never committed).
      rmSync(join(folder, TREE_NAME), { recursive: true, force: true });
      cpSync(join(out, "unpacked", TREE_NAME), join(folder, TREE_NAME), { recursive: true });
      const files = hashTree(join(folder, TREE_NAME));
      if (JSON.stringify(Object.keys(files)) !== JSON.stringify([...built.files].sort())) throw new VendorError("the unpacked tarball holds other files than its record lists");
      writeFileSync(join(folder, SUMS_FILE), formatSums(files));
      const record: VendorRecord = { name: built.name, version: built.version, rovaraCodeSha: built.rovaraCodeSha, tarball: built.file, tarballSha256: built.sha256, tarballBytes: built.bytes, node: built.node, typescript: built.typescript };
      writeFileSync(join(folder, RECORD_FILE), `${JSON.stringify(record, null, 2)}\n`);
      const manifest = join(root, WORKSPACE, "package.json");
      const text = JSON.parse(readFileSync(manifest, "utf8")) as { dependencies: Record<string, string> };
      text.dependencies[PACKAGE_NAME] = DEPENDENCY;
      writeFileSync(manifest, `${JSON.stringify(text, null, 2)}\n`);
      run(npm(), ["install", "--ignore-scripts", "--no-audit", "--no-fund"], root);
      // npm may put a replaced workspace dependency under the workspace; the package is hoisted to the root like every other dependency (what `npm ci` and `check` expect).
      hoistLockEntry(join(root, "package-lock.json"), PACKAGE_NAME, WORKSPACE);
      run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], root);
    } finally { rmSync(out, { recursive: true, force: true }); }
  } finally {
    try { run("git", ["-C", clone, "worktree", "remove", "--force", tree], root); } catch { rmSync(tree, { recursive: true, force: true }); }
  }
}

function link(root: string, codeClone: string): void {
  const clone = resolve(codeClone);
  const sha = run("git", ["-C", clone, "rev-parse", "HEAD"], root).trim();
  const out = buildFrom(clone, sha);
  try {
    const record = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as BuiltRecord;
    run(npm(), ["install", "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", join(out, record.file)], root);
  } finally { rmSync(out, { recursive: true, force: true }); }
}

if (process.argv[1]?.endsWith("contracts-vendor.ts")) {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name: string): string => { const at = rest.indexOf(name); const value = at < 0 ? undefined : rest[at + 1]; if (value === undefined) throw new VendorError(`${name} is needed`); return value; };
  try {
    const root = here();
    let problems: string[] = [];
    if (command === "check") problems = checkVendored(root);
    else if (command === "verify") problems = [...checkVendored(root), ...verify(root)];
    else if (command === "update") update(root, flag("--code-ref"), flag("--code-repo"), rest.includes("--unmerged"));
    else if (command === "link") link(root, rest[0] ?? "");
    else throw new VendorError("usage: contracts-vendor.ts check | verify | update --code-ref <sha> --code-repo <clone> [--unmerged] | link <code clone>");
    for (const problem of problems) console.error(`contracts: ${problem}`);
    console.log(problems.length === 0 ? `contracts: ${command} ok` : `contracts: ${command} FAILED`);
    process.exitCode = problems.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`contracts: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
