import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = path.join(root, "rust", "Cargo.toml");
const releaseDir = path.join(root, "rust", "target", "release");
const names = {
  win32: "brightdesk_engine.dll",
  darwin: "libbrightdesk_engine.dylib",
  linux: "libbrightdesk_engine.so"
};

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: process.env
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!names[process.platform]) throw new Error("Unsupported platform for Brightdesk Rust Native Engine.");

const outputDir = path.join(root, "native");
fs.mkdirSync(outputDir, { recursive: true });
const destination = path.join(outputDir, "brightdesk_engine.node");

if (process.platform === "darwin") {
  const targets = ["aarch64-apple-darwin", "x86_64-apple-darwin"];
  run("rustup", ["target", "add", ...targets]);
  const artifacts = targets.map(target => {
    run("cargo", ["build", "--manifest-path", manifest, "--workspace", "--release", "--locked", "--target", target]);
    const library = path.join(root, "rust", "target", target, "release", names.darwin);
    if (!fs.existsSync(library)) throw new Error("Rust did not produce " + target + ": " + library);
    return library;
  });
  run("xcrun", ["lipo", "-create", ...artifacts, "-output", destination]);
} else {
  run(process.platform === "win32" ? "cargo.exe" : "cargo", [
    "build", "--manifest-path", manifest, "--workspace", "--release", "--locked"
  ]);
  const library = path.join(releaseDir, names[process.platform]);
  if (!fs.existsSync(library)) throw new Error("Rust did not produce: " + library);
  fs.copyFileSync(library, destination);
}

process.stdout.write("Built Brightdesk universal/native Node-API module: " + destination + "\n");
