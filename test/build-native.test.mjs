import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { nativeBuildSteps, spawnOptions } from "../scripts/build-native.mjs";

const root = path.join(path.sep, "Users", "Conz M", "Brightdesk & \"AI\" (dev)");

test("native build tools run without a shell on every platform", () => {
  const options = spawnOptions(root);
  assert.ok(!options.shell, "no shell option");
  assert.equal(options.cwd, root);
});

test("Windows build passes a project path with spaces to cargo.exe as one exact argument", () => {
  const plan = nativeBuildSteps("win32", root);
  assert.equal(plan.commands.length, 1);
  const [command, args] = plan.commands[0];
  assert.equal(command, "cargo.exe");
  assert.equal(args[args.indexOf("--manifest-path") + 1], path.join(root, "rust", "Cargo.toml"));
  assert.ok(args.includes("--locked"));
  assert.equal(plan.artifacts[0], path.join(root, "rust", "target", "release", "brightdesk_engine.dll"));
  assert.equal(plan.destination, path.join(root, "native", "brightdesk_engine.node"));
});

test("macOS build adds both targets, builds each, then joins them with lipo", () => {
  const plan = nativeBuildSteps("darwin", root);
  assert.deepEqual(plan.commands.map(([command]) => command), ["rustup", "cargo", "cargo", "xcrun"]);
  assert.deepEqual(plan.commands[0][1], ["target", "add", "aarch64-apple-darwin", "x86_64-apple-darwin"]);
  assert.deepEqual(plan.commands[3][1].slice(0, 2), ["lipo", "-create"]);
  assert.equal(plan.commands[3][1].at(-1), plan.destination);
});

test("unsupported platforms are rejected and Linux uses cargo", () => {
  assert.throws(() => nativeBuildSteps("aix", root), /Unsupported platform/);
  assert.equal(nativeBuildSteps("linux", root).commands[0][0], "cargo");
});
