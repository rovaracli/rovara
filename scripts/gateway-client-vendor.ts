// The vendored gateway client (docs/gateway-client.md): Cloud holds NO source of the model gateway's client side. It holds the UNPACKED file tree of Rovara Code's
// packages/gateway-client package (the one Code's pack script builds for a commit) in vendor/gateway-client/package/, and a record of it (gateway-client.json: the Code commit and the
// sha256 of the tarball that commit builds; gateway-client.sha256: the sha256 of every file, in `sha256sum` format). npm links it as a `file:` directory dependency (packages/cloud-server/package.json). No archive is
// ever committed: the release pipeline's secret scan does not open archives, so a value inside one would never be read; the tree is plain files it reads like any other source.
// Cloud's release pipeline reads nothing of Code's: the tag is self-contained (#381).
//
//   node scripts/gateway-client-vendor.ts check                              offline: the tree, its record, the dependency line, the lockfile and the installed copy agree
//   node scripts/gateway-client-vendor.ts verify                             needs the network (public CI): rebuild the tarball from a PUBLIC clone of Code at the commit the
//                                                                            record names, unpack it, and compare the tarball's sha256 and every file, byte for byte, with the tree
//   node scripts/gateway-client-vendor.ts update --code-ref <sha> --code-repo <clone> [--unmerged]
//                                                                            replace the tree and the record with the package built from <sha> of a local Code clone
//                                                                            (--unmerged: a commit of an open Code pull request; `verify` fails until the merged commit is vendored)
//   node scripts/gateway-client-vendor.ts link <code clone>                  dev only: install the clone's package into node_modules (the lockfile is untouched);
//                                                                            `check` then fails, so a linked build can never be committed or released
//
// The bytes of a build depend only on the package's source, the Code commit it names, and the Node and TypeScript versions (Code's
// scripts/gateway-client-pack.ts); the record keeps the versions, and `verify` runs on the Node `.node-version` pins.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_NAME = "@preplabsai/rovara-gateway-client";
export const VENDOR_DIRECTORY = "vendor/gateway-client";
/** The unpacked package: the folder a tarball of it holds, as plain files (the tarball itself is never committed). */
export const TREE_NAME = "package";
export const TREE_DIRECTORY = `${VENDOR_DIRECTORY}/${TREE_NAME}`;
export const RECORD_FILE = "gateway-client.json";
/**
 * The sha256 of every file of the tree, one `<sha256>  package/<path>` line each (what `sha256sum -c` reads from vendor/gateway-client). Not JSON: the release pipeline's secret scan (gitleaks'
 * default `generic-api-key` rule) reads a hash after a path that holds "key" or "token" and a `":` as a leaked key, and the scan's config allows no exception.
 */
export const SUMS_FILE = "gateway-client.sha256";
/** The line packages/cloud-server/package.json carries, and the one the lockfile's workspace entry repeats. */
export const DEPENDENCY = `file:../../${TREE_DIRECTORY}`;
/** Rovara Code is public: the verify job needs no token. */
export const CODE_REPOSITORY = "https://github.com/PrepLabsAI/Rovara-Code.git";
const SHA = /^[0-9a-f]{40}$/u;
const SHA256 = /^[0-9a-f]{64}$/u;

/** What the repository records: the Code commit and the tarball that commit builds (its name, sha256 and size: never committed, only compared). The sha256 of every file is in SUMS_FILE. */
export interface VendorRecord { name: string; version: string; rovaraCodeSha: string; tarball: string; tarballSha256: string; tarballBytes: number; node: string; typescript: string }
/** What Code's pack script writes next to the tarball it builds. */
export interface BuiltRecord { name: string; version: string; rovaraCodeSha: string; file: string; sha256: string; bytes: number; files: string[]; node: string; typescript: string }
export class VendorError extends Error {}

export const sha256 = (data: Buffer): string => createHash("sha256").update(data).digest("hex");
const here = (): string => resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const run = (command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = process.env): string => execFileSync(command, args, { cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
export const npm = (): string => (existsSync(join(dirname(process.execPath), "npm")) ? join(dirname(process.execPath), "npm") : "npm");

/** Every file under `folder`, by path (posix, sorted). Only plain files and folders: a link or any other entry is refused, so the tree is exactly what git holds as text. */
export function filesUnder(folder: string, prefix = ""): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => {
    const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) return filesUnder(folder, path);
    if (!entry.isFile()) throw new VendorError(`${path} is not a plain file`);
    return [path];
  }).sort();
}

/** The sha256 of every file under `folder`, by path. */
export function hashTree(folder: string): Record<string, string> {
  return Object.fromEntries(filesUnder(folder).map((file) => [file, sha256(readFileSync(join(folder, file)))]));
}

/** The sums file's text for a hash map (paths under `package/`, sorted, as `sha256sum` writes them). */
export function formatSums(files: Record<string, string>): string {
  return Object.keys(files).sort().map((file) => `${files[file]!}  ${TREE_NAME}/${file}\n`).join("");
}

/** The hash map a sums file holds; a line that is not `<sha256>  package/<path>`, or a path twice, is refused. */
export function parseSums(text: string): Record<string, string> {
  const files: Record<string, string> = {};
  for (const line of text.split("\n").filter((row) => row !== "")) {
    const match = /^([0-9a-f]{64}) {2}package\/(.+)$/u.exec(line);
    if (match === null || match[2]! in files) throw new VendorError(`${SUMS_FILE} holds a line that is not "<sha256>  ${TREE_NAME}/<path>" (or repeats a path)`);
    files[match[2]!] = match[1]!;
  }
  if (Object.keys(files).length === 0) throw new VendorError(`${SUMS_FILE} lists no file`);
  return files;
}

/** The paths where two hash maps differ: a file one side lacks, or the same path with other bytes. Empty when the trees are the same. */
export function differences(wanted: Record<string, string>, have: Record<string, string>): string[] {
  return [...new Set([...Object.keys(wanted), ...Object.keys(have)])].sort().filter((file) => wanted[file] !== have[file]);
}

/** The record, the listed hashes and the tree: refuses a folder that holds anything but the record, the sums and `package/`, a malformed record, and a tree whose files or bytes are not the ones the sums list. */
export function readVendored(root = here()): { record: VendorRecord; files: Record<string, string>; tree: string } {
  const folder = join(root, VENDOR_DIRECTORY);
  const entries = existsSync(folder) ? readdirSync(folder).sort() : [];
  if (JSON.stringify(entries) !== JSON.stringify([RECORD_FILE, SUMS_FILE, TREE_NAME].sort())) throw new VendorError(`${VENDOR_DIRECTORY} must hold exactly ${RECORD_FILE}, ${SUMS_FILE} and the ${TREE_NAME}/ folder, no archive (it holds ${entries.join(", ") || "nothing"})`);
  const record = JSON.parse(readFileSync(join(folder, RECORD_FILE), "utf8")) as VendorRecord;
  if (record.name !== PACKAGE_NAME || !SHA.test(record.rovaraCodeSha) || record.tarball !== `preplabsai-rovara-gateway-client-${record.version}.tgz` || !SHA256.test(record.tarballSha256)) throw new VendorError(`${RECORD_FILE} is not a record of ${PACKAGE_NAME}`);
  const files = parseSums(readFileSync(join(folder, SUMS_FILE), "utf8"));
  const tree = join(folder, TREE_NAME);
  const wrong = differences(files, hashTree(tree));
  if (wrong.length > 0) throw new VendorError(`${TREE_DIRECTORY} is not the files and bytes ${SUMS_FILE} lists (${wrong.slice(0, 3).join(", ")})`);
  return { record, files, tree };
}

/** Every file of the tarball, by path under `package/` (a plain `tar` extract into a new folder). */
export function unpack(tarball: string, into: string): void {
  mkdirSync(into, { recursive: true });
  run("tar", ["-xzf", tarball, "-C", into], into);
}

/** Problems with how the repository holds the package: the record, the manifest inside, the dependency line, the lockfile and the installed copy. Empty when all agree. */
export function checkVendored(root = here()): string[] {
  const problems: string[] = [];
  const { record, files, tree } = readVendored(root);
  const manifest = JSON.parse(readFileSync(join(tree, "package.json"), "utf8")) as { name?: string; version?: string; rovaraCodeSha?: string };
  if (manifest.name !== record.name || manifest.version !== record.version || manifest.rovaraCodeSha !== record.rovaraCodeSha) problems.push("the package.json inside the tree is not the one the record names");
  const dependency = (JSON.parse(readFileSync(join(root, "packages/cloud-server/package.json"), "utf8")) as { dependencies?: Record<string, string> }).dependencies?.[PACKAGE_NAME];
  if (dependency !== DEPENDENCY) problems.push(`packages/cloud-server/package.json must depend on ${DEPENDENCY}`);
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages?: Record<string, { name?: string; version?: string; resolved?: string; link?: boolean; dependencies?: Record<string, string> }> };
  const entry = lock.packages?.[`node_modules/${PACKAGE_NAME}`];
  const target = lock.packages?.[TREE_DIRECTORY];
  if (entry?.resolved !== TREE_DIRECTORY || entry.link !== true || target?.name !== PACKAGE_NAME || target.version !== record.version) problems.push(`package-lock.json does not link ${PACKAGE_NAME} to ${TREE_DIRECTORY} at version ${record.version}`);
  if (lock.packages?.["packages/cloud-server"]?.dependencies?.[PACKAGE_NAME] !== DEPENDENCY || `packages/cloud-server/node_modules/${PACKAGE_NAME}` in (lock.packages ?? {})) problems.push("package-lock.json does not hold the package once, at the root, under the dependency line");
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
  const out = mkdtempSync(join(tmpdir(), "gateway-client-build-"));
  run(process.execPath, ["--experimental-strip-types", "node_modules/tsx/dist/cli.mjs", "scripts/gateway-client-pack.ts", "--out", out, "--code-sha", codeSha], codeRoot);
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

/** The comparison of the committed tree with the files of the rebuilt tarball, byte for byte: a file only one side has, or one whose bytes differ, is a problem. Empty when the trees are the same. */
export function compareTrees(vendoredTree: string, rebuiltTree: string): string[] {
  const vendored = hashTree(vendoredTree), rebuilt = hashTree(rebuiltTree);
  return differences(vendored, rebuilt).map((file) => (file in rebuilt ? (file in vendored ? `${file} differs from the rebuilt tarball's file` : `${file} is in the rebuilt tarball but not in the vendored tree`) : `${file} is in the vendored tree but not in the rebuilt tarball`));
}

/**
 * Puts `sha` of a Code repository into `clone`, and only if Code's reviewed mainline holds it: the mainline's history is fetched (commits and trees, no file contents yet) and the
 * commit must be one of them. A commit that exists only on a fork or a side branch is never fetched by name, so the job cannot be satisfied by one (GitHub serves any commit of a
 * fork by its sha). Throws VendorError when the commit is not on the branch.
 */
export function fetchMainlineCommit(clone: string, repository: string, sha: string, branch = "mainline"): void {
  if (!SHA.test(sha)) throw new VendorError("the record's Code commit is not a full 40-character sha");
  run("git", ["init", "-q"], clone);
  run("git", ["fetch", "-q", "--no-tags", "--filter=blob:none", repository, `+refs/heads/${branch}:refs/remotes/origin/${branch}`], clone);
  try { run("git", ["merge-base", "--is-ancestor", sha, `refs/remotes/origin/${branch}`], clone); }
  catch { throw new VendorError(`Code commit ${sha} is not on ${branch}: the vendored package must be built from reviewed mainline code`); }
  run("git", ["checkout", "-q", "--detach", sha], clone);
}

function verify(root: string): string[] {
  const { record, tree } = readVendored(root);
  const clone = mkdtempSync(join(tmpdir(), "gateway-client-code-"));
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

/** Moves a vendored package's lockfile entry from `<workspace>/node_modules/...` to the root `node_modules/...` where npm first puts it (by default the gateway client, under cloud-server). Returns whether it moved anything. */
export function hoistLockEntry(lockPath: string, packageName = PACKAGE_NAME, workspace = "packages/cloud-server"): boolean {
  const lock = JSON.parse(readFileSync(lockPath, "utf8")) as { packages: Record<string, unknown> };
  const nested = `${workspace}/node_modules/${packageName}`, root = `node_modules/${packageName}`;
  if (!(nested in lock.packages)) return false;
  const moved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(lock.packages)) {
    if (key === nested) continue;
    // Sorted among the root `node_modules/` keys, as npm writes them.
    if (!(root in moved) && !(root in lock.packages) && key.startsWith("node_modules/") && key > root) moved[root] = lock.packages[nested];
    moved[key] = value;
  }
  lock.packages = moved;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  return true;
}

function update(root: string, codeRef: string, codeRepo: string, unmerged = false): void {
  if (!SHA.test(codeRef)) throw new VendorError("--code-ref is the full 40-character commit sha");
  const clone = resolve(codeRepo);
  if (run("git", ["-C", clone, "cat-file", "-t", codeRef], root).trim() !== "commit") throw new VendorError("that clone does not hold the commit");
  // Only reviewed mainline code is vendored (the same rule `verify` enforces in CI), unless the commit is named as the open pull request it is (`--unmerged`: `verify` then fails until the tree is updated to the merged commit).
  if (!unmerged) {
    try { run("git", ["-C", clone, "merge-base", "--is-ancestor", codeRef, "origin/mainline"], root); } catch { throw new VendorError(`commit ${codeRef} is not on origin/mainline of that clone (fetch it first, and vendor only reviewed mainline code)`); }
  }
  // Build from a clean checkout of the commit (a worktree), so the clone's own state never changes the bytes.
  const tree = mkdtempSync(join(tmpdir(), "gateway-client-update-"));
  try {
    run("git", ["-C", clone, "worktree", "add", "--detach", tree, codeRef], root);
    run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], tree);
    const out = buildFrom(tree, codeRef);
    try {
      const built = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as BuiltRecord;
      unpack(join(out, built.file), join(out, "unpacked"));
      const folder = join(root, VENDOR_DIRECTORY);
      // The tarball is only unpacked: the tree replaces the old one, and the archive stays in the temporary folder (it is never committed).
      rmSync(join(folder, TREE_NAME), { recursive: true, force: true });
      cpSync(join(out, "unpacked", TREE_NAME), join(folder, TREE_NAME), { recursive: true });
      const files = hashTree(join(folder, TREE_NAME));
      if (JSON.stringify(Object.keys(files)) !== JSON.stringify([...built.files].sort())) throw new VendorError("the unpacked tarball holds other files than its record lists");
      writeFileSync(join(folder, SUMS_FILE), formatSums(files));
      const record: VendorRecord = { name: built.name, version: built.version, rovaraCodeSha: built.rovaraCodeSha, tarball: built.file, tarballSha256: built.sha256, tarballBytes: built.bytes, node: built.node, typescript: built.typescript };
      writeFileSync(join(folder, RECORD_FILE), `${JSON.stringify(record, null, 2)}\n`);
      const manifest = join(root, "packages/cloud-server/package.json");
      const text = JSON.parse(readFileSync(manifest, "utf8")) as { dependencies: Record<string, string> };
      text.dependencies[PACKAGE_NAME] = DEPENDENCY;
      writeFileSync(manifest, `${JSON.stringify(text, null, 2)}\n`);
      run(npm(), ["install", "--ignore-scripts", "--no-audit", "--no-fund"], root);
      // npm may put a replaced workspace dependency under the workspace; the package is hoisted to the root like every other dependency (what `npm ci` and `check` expect).
      hoistLockEntry(join(root, "package-lock.json"));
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

if (process.argv[1]?.endsWith("gateway-client-vendor.ts")) {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name: string): string => { const at = rest.indexOf(name); const value = at < 0 ? undefined : rest[at + 1]; if (value === undefined) throw new VendorError(`${name} is needed`); return value; };
  try {
    const root = here();
    let problems: string[] = [];
    if (command === "check") problems = checkVendored(root);
    else if (command === "verify") problems = [...checkVendored(root), ...verify(root)];
    else if (command === "update") update(root, flag("--code-ref"), flag("--code-repo"), rest.includes("--unmerged"));
    else if (command === "link") link(root, rest[0] ?? "");
    else throw new VendorError("usage: gateway-client-vendor.ts check | verify | update --code-ref <sha> --code-repo <clone> [--unmerged] | link <code clone>");
    for (const problem of problems) console.error(`gateway client: ${problem}`);
    console.log(problems.length === 0 ? `gateway client: ${command} ok` : `gateway client: ${command} FAILED`);
    process.exitCode = problems.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`gateway client: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
