import test from "node:test";
import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { validateProposalAgainstSourceFiles } from "../scripts/autonomy-patch-validator.mjs";

const path = "src/navigation.js";
const source = 'export const label = "Home";\nconsole.log(label);\n';

function proposal(unifiedDiff, filePath = path) {
  return {
    summary: "Update the navigation label output.",
    files: [{ path: filePath, unifiedDiff }]
  };
}

const validDiff = [
  "--- a/src/navigation.js",
  "+++ b/src/navigation.js",
  "@@ -1,2 +1,2 @@",
  ' export const label = "Home";',
  "-console.log(label);",
  "+process.stdout.write(label);"
].join("\n");

test("accepts a patch whose context and deleted lines match the fetched source", () => {
  const result = validateProposalAgainstSourceFiles(
    proposal(validDiff),
    [{ path, exists: true, content: source }],
    [path]
  );

  assert.equal(result.valid, true);
  assert.equal(result.files.length, 1);
  assert.equal(result.files[0].path, path);
  assert.equal(result.files[0].sourceBytes, Buffer.byteLength(source, "utf8"));
  assert.notEqual(result.files[0].sourceSha256, result.files[0].proposedSha256);
});

test("rejects a patch when its context does not match the fetched source", () => {
  const mismatched = validDiff.replace(' export const label = "Home";', ' export const label = "Away";');
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(mismatched),
      [{ path, exists: true, content: source }],
      [path]
    ),
    error => error.code === "PATCH_CONTEXT_MISMATCH"
  );
});

test("rejects a patch whose deleted line is absent from the fetched source", () => {
  const mismatched = validDiff.replace("-console.log(label);", "-console.log(other);");
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(mismatched),
      [{ path, exists: true, content: source }],
      [path]
    ),
    error => error.code === "PATCH_CONTEXT_MISMATCH"
  );
});

test("rejects a proposed path outside the explicitly approved path list", () => {
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(validDiff, "src/other.js"),
      [{ path, exists: true, content: source }],
      [path]
    ),
    error => error.code === "PATCH_PATH_NOT_ALLOWED"
  );
});

test("accepts a strict /dev/null diff for a new approved file", () => {
  const newPath = "src/generated.mjs";
  const newFileDiff = [
    "--- /dev/null",
    "+++ b/src/generated.mjs",
    "@@ -0,0 +1,2 @@",
    "+export const ready = true;",
    "+export const version = 1;"
  ].join("\n");
  const result = validateProposalAgainstSourceFiles(
    proposal(newFileDiff, newPath),
    [{ path: newPath, exists: false, content: "" }],
    [newPath]
  );

  assert.equal(result.valid, true);
  assert.equal(result.files.length, 1);
  assert.equal(result.files[0].path, newPath);
  assert.equal(result.files[0].sourceBytes, 0);
  assert.equal(result.files[0].proposedBytes, Buffer.byteLength("export const ready = true;\nexport const version = 1;", "utf8"));
});

test("rejects existing-file diffs and non-empty source for a missing-file placeholder", () => {
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(validDiff),
      [{ path, exists: false, content: "" }],
      [path]
    ),
    error => error.code === "PATCH_SOURCE_UNAVAILABLE"
  );
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal([
        "--- /dev/null",
        "+++ b/src/navigation.js",
        "@@ -0,0 +1,1 @@",
        "+new"
      ].join("\n")),
      [{ path, exists: false, content: "old source" }],
      [path]
    ),
    error => error.code === "PATCH_SOURCE_UNAVAILABLE"
  );
});

test("rejects source files that were not retrieved as regular existing files", () => {
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(validDiff),
      [{ path, exists: false, content: "" }],
      [path]
    ),
    error => error.code === "PATCH_SOURCE_UNAVAILABLE"
  );
});

test("rejects malformed hunk counts and unexpected diff headers", () => {
  const badCount = validDiff.replace("@@ -1,2 +1,2 @@", "@@ -1,3 +1,2 @@");
  const badHeader = validDiff.replace("--- a/src/navigation.js", "--- a/src/other.js");

  for (const diff of [badCount, badHeader]) {
    assert.throws(
      () => validateProposalAgainstSourceFiles(
        proposal(diff),
        [{ path, exists: true, content: source }],
        [path]
      ),
      error => error.code === "INVALID_PATCH"
    );
  }
});

test("rejects duplicate file patches and patches with no changes", () => {
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      { summary: "duplicate", files: [{ path, unifiedDiff: validDiff }, { path, unifiedDiff: validDiff }] },
      [{ path, exists: true, content: source }],
      [path]
    ),
    error => error.code === "INVALID_PATCH"
  );

  const noChange = [
    "--- a/src/navigation.js",
    "+++ b/src/navigation.js",
    "@@ -1,2 +1,2 @@",
    ' export const label = "Home";',
    " console.log(label);"
  ].join("\n");
  assert.throws(
    () => validateProposalAgainstSourceFiles(
      proposal(noChange),
      [{ path, exists: true, content: source }],
      [path]
    ),
    error => error.code === "INVALID_PATCH"
  );
});

test("does not accept arbitrary filesystem paths or workflow changes", () => {
  for (const blockedPath of ["../package.json", ".github/workflows/build.yml", "secrets/token.txt", "src/a" + String.fromCharCode(10) + "b.js"]) {
    const diff = [
      "--- a/" + blockedPath,
      "+++ b/" + blockedPath,
      "@@ -1 +1 @@",
      "-old",
      "+new"
    ].join("\n");
    assert.throws(
      () => validateProposalAgainstSourceFiles(
        proposal(diff, blockedPath),
        [{ path: blockedPath, exists: true, content: "old\n" }],
        [blockedPath]
      ),
      error => ["PATCH_PATH_NOT_ALLOWED", "PROTECTED_PATH"].includes(error.code)
    );
  }
});

test("validates multiple hunks in sequence against the original source", () => {
  const multiPath = "src/multi.js";
  const multiSource = "alpha\nbeta\ngamma\ndelta\n";
  const multiDiff = [
    "--- a/src/multi.js",
    "+++ b/src/multi.js",
    "@@ -1,2 +1,2 @@",
    " alpha",
    "-beta",
    "+BETA",
    "@@ -4 +4 @@",
    "-delta",
    "+DELTA"
  ].join("\n");

  const result = validateProposalAgainstSourceFiles(
    proposal(multiDiff, multiPath),
    [{ path: multiPath, exists: true, content: multiSource }],
    [multiPath]
  );
  assert.equal(result.valid, true);
  assert.equal(result.files[0].path, multiPath);
});
