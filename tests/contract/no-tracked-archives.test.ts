// No archive is committed anywhere (a .tgz, .zip, .tar, .jar, .docx ...). The release pipeline's secret-scan gate (ops/pipeline/gates/gitleaks.gate.ts) refuses a tree that tracks one, found by
// its first bytes and not its name, because gitleaks does not open archives: a value inside would never be scanned. Cloud #429 failed that gate at the beta preflight with a vendored .tgz.
// This test runs the gate's OWN copy script (COPY_SCRIPT) over the tracked files of this tree, so the same rule fails here, in CI, before the pipeline does.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { COPY_SCRIPT } from "../../ops/pipeline/gates/gitleaks.gate.ts";

const root = join(import.meta.dirname, "..", "..");

/** The pipeline's archive list for `files` (paths under `base`): the gate's copy script, run as the gate runs it, on a folder holding exactly those files. */
function archivesAmong(base: string, files: string[]): string[] {
  const work = mkdtempSync(join(tmpdir(), "no-archives-"));
  try {
    const tree = join(work, "tree");
    for (const file of files) {
      const from = join(base, file), to = join(tree, file);
      mkdirSync(dirname(to), { recursive: true });
      if (lstatSync(from).isSymbolicLink()) symlinkSync(readlinkSync(from), to);
      else cpSync(from, to);
    }
    mkdirSync(tree, { recursive: true });
    execFileSync(process.execPath, ["-e", COPY_SCRIPT, tree, join(work, "text"), join(work, "map.tsv"), join(work, "archives.txt")]);
    return readFileSync(join(work, "archives.txt"), "utf8").split("\n").filter((line) => line !== "");
  } finally { rmSync(work, { recursive: true, force: true }); }
}

describe("no archive is tracked", () => {
  it("none of the files git tracks starts like an archive (the release pipeline's secret scan refuses one)", () => {
    const tracked = execFileSync("git", ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\0").filter((file) => file !== "" && existsSync(join(root, file)));
    expect(tracked.length).toBeGreaterThan(500);
    expect(archivesAmong(root, tracked), "an archive is committed: commit its files unpacked (see docs/gateway-client.md)").toEqual([]);
  });

  it("would notice one, by its bytes and not its name: a gzip tarball, a zip, and a tar named as text", () => {
    const work = mkdtempSync(join(tmpdir(), "archive-fixtures-"));
    try {
      writeFileSync(join(work, "a.txt"), "plain\n");
      writeFileSync(join(work, "pkg.tgz"), Buffer.from([0x1f, 0x8b, 0x08, 0x00]));
      writeFileSync(join(work, "renamed.json"), Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14]));
      const tar = Buffer.alloc(512); tar.write("ustar", 257, "latin1");
      writeFileSync(join(work, "notes.md"), tar);
      expect(archivesAmong(work, ["a.txt", "pkg.tgz", "renamed.json", "notes.md"]).sort()).toEqual(["notes.md", "pkg.tgz", "renamed.json"]);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });
});
