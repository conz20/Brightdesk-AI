import { mkdir, readFile, rename, rm, writeFile, chmod } from "node:fs/promises";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import { PROVIDER_IDS } from "./provider-registry.mjs";

const STATUSES = new Set(["available", "not-configured", "unavailable", "rate-limited"]);
const ALLOWED_FIELDS = new Set(["status", "failures", "retryAt", "lastError"]);

function normalizeState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Provider state must be an object");
  }
  const normalized = {};
  for (const [providerId, item] of Object.entries(value)) {
    if (!PROVIDER_IDS.includes(providerId)) throw new Error("Unknown provider in state: " + providerId);
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new TypeError("Invalid state for " + providerId);
    if (Object.keys(item).some((key) => !ALLOWED_FIELDS.has(key))) {
      throw new Error("Provider state contains unsupported fields for " + providerId);
    }
    if (!STATUSES.has(item.status)) throw new TypeError("Invalid provider status for " + providerId);
    if (!Number.isInteger(item.failures) || item.failures < 0) throw new TypeError("Invalid failure count for " + providerId);
    if (item.retryAt !== null && !Number.isFinite(item.retryAt)) throw new TypeError("Invalid retry time for " + providerId);
    if (item.lastError !== null && typeof item.lastError !== "string") throw new TypeError("Invalid error detail for " + providerId);
    normalized[providerId] = {
      status: item.status,
      failures: item.failures,
      retryAt: item.retryAt,
      lastError: item.lastError === null ? null : item.lastError.slice(0, 240)
    };
  }
  return normalized;
}

export function createProviderStateStore({ filePath } = {}) {
  if (typeof filePath !== "string" || !filePath.trim()) throw new TypeError("filePath is required");

  async function load() {
    let raw;
    try {
      raw = await readFile(filePath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") return { version: 1, providers: {} };
      throw error;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("Provider state file contains invalid JSON");
    }
    if (parsed?.version !== 1) throw new Error("Unsupported provider state file version");
    return { version: 1, providers: normalizeState(parsed.providers) };
  }

  async function save(providers) {
    const safeProviders = normalizeState(providers);
    const payload = JSON.stringify({ version: 1, providers: safeProviders }, null, 2) + "\n";
    await mkdir(dirname(filePath), { recursive: true, mode: 0o700 });
    const temporaryPath = filePath + "." + randomUUID() + ".tmp";
    try {
      await writeFile(temporaryPath, payload, { encoding: "utf8", mode: 0o600, flag: "wx" });
      await chmod(temporaryPath, 0o600);
      await rename(temporaryPath, filePath);
      await chmod(filePath, 0o600);
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => {});
      throw error;
    }
  }

  return Object.freeze({ load, save });
}
