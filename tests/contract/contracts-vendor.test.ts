// The vendored contracts (scripts/contracts-vendor.ts, docs/contracts-from-code.md): Cloud holds the unpacked files of Rovara Code's contracts package (@preplabsai/rovara-contracts, no archive,
// not published) and, in packages/contracts/src, one-line shims that re-export its modules. The network check (`verify`: a rebuild from a public clone) runs in CI's own job; everything that
// needs no network is pinned here, as tests/contract/gateway-client-vendor.test.ts does for the gateway client.
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as vendoredIds from "@preplabsai/rovara-contracts/browser-ids";
import { z } from "zod";
import { describe, expect, it } from "vitest";
import { gate } from "../../ops/pipeline/gates/gitleaks.gate.ts";
import type { GateInput } from "../../ops/pipeline/types.ts";
import { compareTrees, formatSums, hashTree, hoistLockEntry, parseSums, type BuiltRecord } from "../../scripts/gateway-client-vendor.ts";
import { checkVendored, compareRebuilt, DEPENDENCY, PACKAGE_NAME, readVendored, SUMS_FILE, TREE_DIRECTORY, TREE_NAME, VENDOR_DIRECTORY, WORKSPACE } from "../../scripts/contracts-vendor.ts";
import { GITLEAKS_MISSING_IN_CI, gitleaksPlanNow } from "../support/gitleaks-required.ts";

const root = join(import.meta.dirname, "..", "..");
const SRC = join(root, WORKSPACE, "src");
const plan = gitleaksPlanNow();
/** The one form of a shim: a comment that says what it is, and the re-export. */
const SHIM = /^\/\/ Imported from Rovara Code, not copied: [^\n]*\nexport \* from "@preplabsai\/rovara-contracts\/([a-z0-9-]+)";\n$/u;
const shims = (): Array<[string, string | null]> => readdirSync(SRC).filter((name) => name.endsWith(".ts")).map((name): [string, string | null] => [name, SHIM.exec(readFileSync(join(SRC, name), "utf8"))?.[1] ?? null]);

describe("the vendored contracts", () => {
  it("is exactly the record and the unpacked tree whose files and bytes are the record's, and no archive", () => {
    const { record, files, tree } = readVendored(root);
    expect(readdirSync(join(root, VENDOR_DIRECTORY)).sort()).toEqual(["contracts.json", SUMS_FILE, TREE_NAME]);
    expect(hashTree(tree)).toEqual(files);
    expect(readFileSync(join(root, VENDOR_DIRECTORY, SUMS_FILE), "utf8")).toBe(formatSums(files));
    expect(record.name).toBe(PACKAGE_NAME);
    expect(record.tarball).toBe(`preplabsai-rovara-contracts-${record.version}.tgz`);
    expect(readdirSync(join(root, VENDOR_DIRECTORY), { recursive: true }).filter((name) => /\.(tgz|tar|gz|zip)$/u.test(String(name)))).toEqual([]);
    expect(existsSync(join(root, VENDOR_DIRECTORY, record.tarball))).toBe(false);
    // Compiled modules only, and no second package or install rides inside it.
    expect(Object.keys(files).filter((file) => file !== "package.json" && !/^dist\/[a-z0-9./-]+\.(?:d\.ts|js)$/u.test(file))).toEqual([]);
    expect(Object.keys(files).filter((file) => file.includes("node_modules"))).toEqual([]);
  });

  it("agrees with the dependency line, the lockfile's link and the installed copy (a linked or edited build fails here)", () => {
    expect(checkVendored(root)).toEqual([]);
    const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages: Record<string, { resolved?: string; link?: boolean }> };
    expect(lock.packages[`node_modules/${PACKAGE_NAME}`]).toEqual({ resolved: TREE_DIRECTORY, link: true });
    expect(DEPENDENCY).toBe(`file:../../${TREE_DIRECTORY}`);
  });

  it("refuses a tarball or any other file next to the tree, a file the sums do not list, a missing file, and bytes that are not the listed ones", () => {
    const work = mkdtempSync(join(tmpdir(), "contracts-vendor-test-"));
    try {
      const folder = join(work, VENDOR_DIRECTORY);
      const fresh = (): void => { rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true }); cpSync(join(root, VENDOR_DIRECTORY), folder, { recursive: true }); };
      fresh();
      const [first] = Object.keys(readVendored(work).files);
      writeFileSync(join(folder, "other-1.0.0.tgz"), "x");
      expect(() => readVendored(work)).toThrow(/no archive/u);
      fresh();
      writeFileSync(join(folder, TREE_NAME, "dist", "extra.js"), "export {};\n");
      expect(() => readVendored(work)).toThrow(/extra\.js/u);
      fresh();
      rmSync(join(folder, TREE_NAME, first!));
      expect(() => readVendored(work)).toThrow(first!);
      fresh();
      writeFileSync(join(folder, TREE_NAME, first!), "changed");
      expect(() => readVendored(work)).toThrow(/not the files and bytes/u);
      fresh();
      writeFileSync(join(folder, SUMS_FILE), "");
      expect(() => readVendored(work)).toThrow(/lists no file/u);
    } finally { rmSync(work, { recursive: true, force: true }); }
  }, 120_000);

  // The pipeline's gate reads every tracked file as plain text with gitleaks' default rules and no allowlist (Cloud #429): this runs it over exactly the vendored files.
  describe.runIf(plan === "fail")("gitleaks is required in CI", () => { it("is on PATH", () => { throw new Error(GITLEAKS_MISSING_IN_CI); }); });
  it.skipIf(plan !== "run")("passes the release pipeline's secret-scan gate (gitleaks, its own config, every file read as plain text)", async () => {
    const work = mkdtempSync(join(tmpdir(), "contracts-gate-"));
    try {
      const repo = join(work, "repo"), scratch = join(work, "scratch");
      mkdirSync(scratch);
      cpSync(join(root, VENDOR_DIRECTORY), join(repo, VENDOR_DIRECTORY), { recursive: true });
      const git = (...args: string[]): void => { execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-C", repo, ...args]); };
      git("init", "-q"); git("add", "--", VENDOR_DIRECTORY); git("commit", "-q", "-m", "vendored files");
      const ports = {
        exec: (cmd: string, args: readonly string[]) => { const r = spawnSync(cmd, [...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); return Promise.resolve({ code: r.status ?? 127, stdout: r.stdout ?? "", stderr: r.stderr ?? "" }); },
        fs: { exists: (p: string) => existsSync(p), readText: (p: string) => readFileSync(p, "utf8") },
      };
      const out = await gate.run({ dirs: { pipeline: root, cloud: repo, out: scratch, work: scratch }, ports, log: () => undefined } as unknown as GateInput);
      expect(out).toEqual({ result: "pass" });
    } finally { rmSync(work, { recursive: true, force: true }); }
  }, 300_000);

  it("reads and writes the sums file in sha256sum's format", () => {
    const files = { "dist/a.js": "a".repeat(64), "package.json": "b".repeat(64) };
    expect(parseSums(formatSums(files))).toEqual(files);
  });

  it("compares a rebuild by the tarball's sha256, size and name, and by the Code commit it names", () => {
    const { record, files } = readVendored(root);
    const same: BuiltRecord = { name: record.name, version: record.version, rovaraCodeSha: record.rovaraCodeSha, file: record.tarball, sha256: record.tarballSha256, bytes: record.tarballBytes, files: Object.keys(files), node: record.node, typescript: record.typescript };
    expect(compareRebuilt(record, same)).toEqual([]);
    expect(compareRebuilt(record, { ...same, sha256: "0".repeat(64) }).join(" ")).toContain("sha256");
    expect(compareRebuilt(record, { ...same, bytes: same.bytes + 1 }).join(" ")).toContain("bytes");
    expect(compareRebuilt(record, { ...same, rovaraCodeSha: "1".repeat(40) }).join(" ")).toContain("another Code commit");
    expect(compareRebuilt(record, { ...same, node: "99.0.0" }).join(" ")).toContain("Node 99.0.0");
  });

  it("compares the tree with a rebuilt tarball's files byte for byte: a changed, an added and a missing file are each found", () => {
    const work = mkdtempSync(join(tmpdir(), "contracts-trees-"));
    try {
      const { tree } = readVendored(root);
      const rebuilt = join(work, "package");
      cpSync(tree, rebuilt, { recursive: true });
      expect(compareTrees(tree, rebuilt)).toEqual([]);
      const files = Object.keys(hashTree(tree));
      writeFileSync(join(rebuilt, files[0]!), Buffer.concat([readFileSync(join(rebuilt, files[0]!)), Buffer.from(" ")]));
      writeFileSync(join(rebuilt, "dist", "added.js"), "export {};\n");
      rmSync(join(rebuilt, files[1]!));
      expect(compareTrees(tree, rebuilt)).toHaveLength(3);
    } finally { rmSync(work, { recursive: true, force: true }); }
  }, 120_000);

  it("moves the package's lockfile entry npm nested under packages/contracts back to the root, in npm's order", () => {
    const work = mkdtempSync(join(tmpdir(), "contracts-lock-"));
    try {
      const nested = `${WORKSPACE}/node_modules/${PACKAGE_NAME}`, entry = { resolved: TREE_DIRECTORY, link: true };
      const path = join(work, "package-lock.json");
      writeFileSync(path, JSON.stringify({ packages: { "": {}, "node_modules/@aws/a": {}, "node_modules/@radix-ui/number": {}, "node_modules/zod": {}, [nested]: entry } }));
      expect(hoistLockEntry(path, PACKAGE_NAME, WORKSPACE)).toBe(true);
      const after = JSON.parse(readFileSync(path, "utf8")) as { packages: Record<string, unknown> };
      expect(Object.keys(after.packages)).toEqual(["", "node_modules/@aws/a", `node_modules/${PACKAGE_NAME}`, "node_modules/@radix-ui/number", "node_modules/zod"]);
      expect(hoistLockEntry(path, PACKAGE_NAME, WORKSPACE)).toBe(false);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });
});

describe("the shims in packages/contracts/src", () => {
  it("are one comment line and one `export * from` the package's subpath of the same name, and every one names a module the vendored package holds", () => {
    const found = shims().filter(([, subpath]) => subpath !== null);
    // The first leaf (policy-glob) and the closed true copies after it: the copies whose imports are all themselves copies.
    expect(found.length).toBeGreaterThanOrEqual(38);
    expect(found.map(([name]) => name)).toContain("policy-glob.ts");
    const { files } = readVendored(root);
    for (const [name, subpath] of found) {
      expect(subpath, name).toBe(name.slice(0, -3));
      expect(Object.keys(files), name).toContain(`dist/${subpath!}.js`);
      expect(Object.keys(files), name).toContain(`dist/${subpath!}.d.ts`);
    }
  });

  it("are the only files that name the package: no other module of Cloud's contracts imports it, so each import site can be counted as 'imported, not copied'", () => {
    const naming = readdirSync(SRC, { recursive: true }).map(String).filter((name) => name.endsWith(".ts") && readFileSync(join(SRC, name), "utf8").includes(PACKAGE_NAME));
    expect(naming.sort()).toEqual(shims().filter(([, subpath]) => subpath !== null).map(([name]) => name).sort());
  });
});

describe("one zod", () => {
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages: Record<string, unknown> };

  it("is installed once, and the vendored package takes it as a peer, not a dependency", () => {
    expect(Object.keys(lock.packages).filter((key) => /(^|\/)node_modules\/zod$/u.test(key))).toEqual(["node_modules/zod"]);
    const manifest = JSON.parse(readFileSync(join(root, TREE_DIRECTORY, "package.json"), "utf8")) as { dependencies?: unknown; peerDependencies: Record<string, string> };
    expect(manifest.dependencies).toBeUndefined();
    expect(Object.keys(manifest.peerDependencies)).toContain("zod");
    expect(existsSync(join(root, TREE_DIRECTORY, "node_modules"))).toBe(false);
  });

  it("resolves to the same file from the vendored package's modules as from Cloud's contracts, so web-init's jitless setting reaches every schema", async () => {
    const fromVendored = createRequire(join(root, TREE_DIRECTORY, "dist", "browser-ids.js")).resolve("zod");
    const fromContracts = createRequire(join(SRC, "browser-ids.ts")).resolve("zod");
    expect(fromVendored).toBe(fromContracts);
    // The web entry runs web-init first; afterwards the global zod configuration is jitless, and a schema of the vendored package is an instance of the very zod class this test holds.
    await import("../../packages/contracts/src/web.ts");
    expect(z.config().jitless).toBe(true);
    const schemas = Object.entries(vendoredIds).filter(([name]) => name.endsWith("Schema"));
    expect(schemas.length).toBeGreaterThan(0);
    for (const [name, schema] of schemas) expect(schema instanceof z.ZodType, name).toBe(true);
  });
});
