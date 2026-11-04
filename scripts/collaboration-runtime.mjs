import { createLocalQwenProvider } from "./local-qwen-provider.mjs";
import { createGeminiProvider } from "./providers/gemini-interactions.mjs";
import { createModelCoordinator } from "./model-coordinator.mjs";

/**
 * Creates the supported multi-provider runtime for one public collaboration task.
 * API keys are read from the supplied process environment and never exposed in
 * the returned runtime metadata or passed to the Rust engine.
 */
export function createBrightdeskCollaborator({
  env = process.env,
  fetchImpl = globalThis.fetch
} = {}) {
  if (!env || typeof env !== "object") {
    throw new TypeError("env must be an environment-like object.");
  }

  const localQwen = createLocalQwenProvider({
    enabled: env.BRIGHTDESK_ENABLE_LOCAL_QWEN === "1",
    fetchImpl
  });

  const gemini = createGeminiProvider({
    enabled: env.BRIGHTDESK_ENABLE_GEMINI === "1",
    freeTierConfirmed: env.BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED === "1",
    apiKey: env.GEMINI_API_KEY,
    fetchImpl
  });

  const providers = [localQwen, gemini];
  const coordinator = createModelCoordinator({
    providers,
    policy: {
      enabledProviders: providers.filter(provider => provider.enabled).map(provider => provider.id),
      allowedDataClasses: ["public"],
      zeroSpend: true,
      maxProviders: 2
    }
  });

  const publicProviderStatus = Object.freeze(providers.map(provider => Object.freeze({
    id: provider.id,
    model: provider.model,
    adapterVersion: provider.adapterVersion,
    pricingMode: provider.pricingMode,
    enabled: provider.enabled
  })));

  return Object.freeze({
    providers: publicProviderStatus,

    async collaborate(request) {
      if (!request || typeof request !== "object" || Array.isArray(request)) {
        throw new TypeError("A collaboration request object is required.");
      }
      if (typeof request.task !== "string" || !request.task.trim()) {
        throw new TypeError("task must be non-empty text.");
      }
      if (request.input === undefined) {
        throw new TypeError("input is required.");
      }

      return coordinator.collaborate({
        ...request,
        dataClass: request.dataClass ?? "public"
      });
    }
  });
}
