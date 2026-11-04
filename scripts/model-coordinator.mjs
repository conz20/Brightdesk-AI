import { createHash, randomUUID } from "node:crypto";

const DEFAULT_ALLOWED_DATA_CLASSES = Object.freeze(["public", "sanitized"]);
const VALID_PRICING_MODES = new Set(["free", "metered"]);
const MAX_RESPONSE_SCHEMA_BYTES = 12_000;

function serialise(value, label) {
  let result;
  try { result = JSON.stringify(value); }
  catch { throw new TypeError(label + " must be JSON-serialisable."); }
  if (typeof result !== "string") throw new TypeError(label + " must be JSON-serialisable.");
  return result;
}

function normaliseResponseSchema(responseSchema, responseFormat) {
  if (responseSchema === undefined) return undefined;
  if (responseFormat !== "json") {
    throw new TypeError('responseSchema requires responseFormat: "json".');
  }
  const encoded = serialise(responseSchema, "responseSchema");
  if (Buffer.byteLength(encoded, "utf8") > MAX_RESPONSE_SCHEMA_BYTES) {
    throw new TypeError("responseSchema exceeds the 12 KB limit.");
  }
  const parsed = JSON.parse(encoded);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("responseSchema must be a JSON Schema object.");
  }
  return parsed;
}

function sha256(value) {
  return createHash("sha256").update(serialise(value, "Hash input")).digest("hex");
}

function withTimeout(operation, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error("External model provider timed out.");
      error.code = "PROVIDER_TIMEOUT";
      reject(error);
    }, timeoutMs);
  });
  return Promise.race([Promise.resolve().then(operation), timeout])
    .finally(() => clearTimeout(timer));
}

function providerStatus(error) {
  if (error?.code === "QUOTA_EXCEEDED") return "quota-exhausted";
  if (error?.code === "RATE_LIMITED") return "rate-limited";
  if (error?.code === "PROVIDER_TIMEOUT") return "timed-out";
  return "failed";
}

export function createModelCoordinator({
  providers = [],
  policy = {},
  now = () => new Date(),
  idFactory = randomUUID
} = {}) {
  if (!Array.isArray(providers)) throw new TypeError("providers must be an array.");

  const enabledIds = new Set(Array.isArray(policy.enabledProviders) ? policy.enabledProviders : []);
  const allowedDataClasses = new Set(
    Array.isArray(policy.allowedDataClasses) ? policy.allowedDataClasses : DEFAULT_ALLOWED_DATA_CLASSES
  );
  const zeroSpend = policy.zeroSpend !== false;
  const allowMeteredProviders = policy.allowMeteredProviders === true;
  const maxProviders = Number.isInteger(policy.maxProviders) && policy.maxProviders > 0
    ? Math.min(policy.maxProviders, 8)
    : 3;
  const timeoutMs = Number.isInteger(policy.timeoutMs) && policy.timeoutMs > 0
    ? Math.min(policy.timeoutMs, 120_000)
    : 20_000;

  const enabledProviders = providers.filter(provider =>
    provider &&
    typeof provider.id === "string" &&
    enabledIds.has(provider.id) &&
    provider.enabled === true
  );

  for (const provider of enabledProviders) {
    if (
      typeof provider.model !== "string" ||
      typeof provider.adapterVersion !== "string" ||
      !VALID_PRICING_MODES.has(provider.pricingMode) ||
      typeof provider.generate !== "function"
    ) {
      throw new TypeError('Enabled provider "' + provider.id + '" does not meet the provider contract.');
    }
  }

  const eligibleProviders = enabledProviders.filter(provider =>
    provider.pricingMode !== "metered" || (!zeroSpend && allowMeteredProviders)
  );

  return Object.freeze({
    async collaborate({
      task,
      input,
      dataClass = "public",
      model,
      responseFormat,
      responseSchema,
      promptTemplateVersion = "unspecified",
      taskId
    }) {
      const id = taskId ?? idFactory();
      if (typeof task !== "string" || task.trim().length === 0) {
        throw new TypeError("task must be a non-empty string.");
      }
      const safeResponseSchema = normaliseResponseSchema(responseSchema, responseFormat);
      if (!allowedDataClasses.has(dataClass)) {
        return Object.freeze({ taskId: id, status: "blocked-by-policy", reasonCode: "DATA_CLASS_BLOCKED", results: [] });
      }
      if (enabledProviders.length > 0 && eligibleProviders.length === 0) {
        return Object.freeze({ taskId: id, status: "blocked-by-policy", reasonCode: "METERED_PROVIDER_BLOCKED", results: [] });
      }
      if (eligibleProviders.length === 0) {
        return Object.freeze({ taskId: id, status: "no-enabled-provider", results: [] });
      }

      const boundedProviders = eligibleProviders.slice(0, maxProviders);
      const inputHash = sha256({ task, input, dataClass, promptTemplateVersion, responseFormat, responseSchema: safeResponseSchema });
      const results = await Promise.all(boundedProviders.map(async provider => {
        const selectedModel = model ?? provider.model;
        const timestamp = new Date(now()).toISOString();
        try {
          const output = await withTimeout(
            () => provider.generate({
              taskId: id,
              task,
              input,
              model: selectedModel,
              promptTemplateVersion,
              dataClass,
              responseFormat,
              responseSchema: safeResponseSchema
            }),
            timeoutMs
          );
          const outputHash = sha256(output);
          return {
            provider: provider.id,
            model: selectedModel,
            adapterVersion: provider.adapterVersion,
            taskId: id,
            inputHash,
            outputHash,
            timestamp,
            validationResult: "pending",
            status: "completed",
            output
          };
        } catch (error) {
          return {
            provider: provider.id,
            model: selectedModel,
            adapterVersion: provider.adapterVersion,
            taskId: id,
            inputHash,
            timestamp,
            validationResult: "not-run",
            status: providerStatus(error),
            reasonCode: typeof error?.code === "string" ? error.code : "PROVIDER_ERROR"
          };
        }
      }));

      const successCount = results.filter(result => result.status === "completed").length;
      const failureCount = results.length - successCount;
      const status = successCount > 0
        ? (failureCount > 0 ? "completed-with-fallback" : "completed")
        : (results.every(result => result.status === "quota-exhausted") ? "quota-exhausted" : "providers-unavailable");

      return Object.freeze({ taskId: id, status, dataClass, inputHash, results });
    }
  });
}
