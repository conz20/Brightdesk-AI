import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const names = {
  win32: "brightdesk_engine.dll",
  darwin: "libbrightdesk_engine.dylib",
  linux: "libbrightdesk_engine.so"
};
const macTargets = ["aarch64-apple-darwin", "x86_64-apple-darwin"];

// Every tool started here (cargo, rustup, xcrun) is a real executable, so no shell is needed on any
// platform. Without a shell, paths containing spaces or shell characters reach the tool verbatim.
export function spawnOptions(root) {
  return { cwd: root, stdio: "inherit", env: process.env };
}

export function nativeBuildSteps(platform, root) {
  if (!names[platform]) throw new Error("Unsupported platform for Brightdesk Rust Native Engine.");
  const manifest = path.join(root, "rust", "Cargo.toml");
  const destination = path.join(root, "native", "brightdesk_engine.node");
  if (platform === "darwin") {
    const artifacts = macTargets.map(target => path.join(root, "rust", "target", target, "release", names.darwin));
    return {
      destination,
      artifacts,
      commands: [
        ["rustup", ["target", "add", ...macTargets]],
        ...macTargets.map(target => ["cargo", ["build", "--manifest-path", manifest, "--workspace", "--release", "--locked", "--target", target]]),
        ["xcrun", ["lipo", "-create", ...artifacts, "-output", destination]]
      ]
    };
  }
  const library = path.join(root, "rust", "target", "release", names[platform]);
  return {
    destination,
    artifacts: [library],
    commands: [[platform === "win32" ? "cargo.exe" : "cargo", ["build", "--manifest-path", manifest, "--workspace", "--release", "--locked"]]]
  };
}

function run(command, args, root) {
  const result = spawnSync(command, args, spawnOptions(root));
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const plan = nativeBuildSteps(process.platform, root);
  fs.mkdirSync(path.dirname(plan.destination), { recursive: true });
  if (process.platform === "darwin") {
    const [addTargets, ...rest] = plan.commands;
    run(...addTargets, root);
    const builds = rest.slice(0, macTargets.length);
    builds.forEach((build, index) => {
      run(...build, root);
      const library = plan.artifacts[index];
      if (!fs.existsSync(library)) throw new Error("Rust did not produce " + macTargets[index] + ": " + library);
    });
    run(...rest[rest.length - 1], root);
  } else {
    run(...plan.commands[0], root);
    const library = plan.artifacts[0];
    if (!fs.existsSync(library)) throw new Error("Rust did not produce: " + library);
    fs.copyFileSync(library, plan.destination);
  }
  process.stdout.write("Built Brightdesk universal/native Node-API module: " + plan.destination + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
