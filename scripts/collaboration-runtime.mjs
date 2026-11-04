import { createLocalQwenProvider } from "./local-qwen-provider.mjs";
import { createGeminiProvider } from "./providers/gemini-interactions.mjs";
import { createModelCoordinator } from "./model-coordinator.mjs";
import { createDevelopmentTeam } from "./development-team.mjs";
import { createLocalQwenEmbeddingProvider } from "./local-qwen-embedding-provider.mjs";
import { createEmbeddingBridge } from "./embedding-bridge.mjs";
import { createLocalQwenEmbeddingProvider } from "./local-qwen-embedding-provider.mjs";
import { createEmbeddingBridge } from "./embedding-bridge.mjs";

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

  const localQwenRequested = env.BRIGHTDESK_ENABLE_LOCAL_QWEN === "1";
  const geminiRequested = env.BRIGHTDESK_ENABLE_GEMINI === "1";
  const geminiApiKey = typeof env.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  const geminiFreeTierConfirmed = env.BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED === "1";

  const localQwen = createLocalQwenProvider({
    enabled: localQwenRequested,
    fetchImpl
  });
  const localQwenEmbeddingsRequested = env.BRIGHTDESK_ENABLE_LOCAL_QWEN_EMBEDDINGS === "1";
  const localQwenEmbeddings = createLocalQwenEmbeddingProvider({
    enabled: localQwenEmbeddingsRequested,
    fetchImpl
  });
  const embeddingBridge = createEmbeddingBridge(localQwenEmbeddings);
  const localQwenEmbeddingsRequested = env.BRIGHTDESK_ENABLE_LOCAL_QWEN_EMBEDDINGS === "1";
  const localQwenEmbeddings = createLocalQwenEmbeddingProvider({
    enabled: localQwenEmbeddingsRequested,
    fetchImpl
  });
  const embeddingBridge = createEmbeddingBridge(localQwenEmbeddings);

  // A missing Gemini key disables only Gemini; it must not stop local Qwen.
  const gemini = createGeminiProvider({
    enabled: geminiRequested && geminiApiKey.length > 0,
    freeTierConfirmed: geminiFreeTierConfirmed,
    apiKey: geminiApiKey,
    fetchImpl
  });

  const providers = [localQwen, gemini];
  const coordinator = createModelCoordinator({
    providers,
    policy: {
      enabledProviders: providers.filter(provider => provider.enabled).map(provider => provider.id),
      allowedDataClasses: ["public"],
      zeroSpend: true,
      maxProviders: 2,
      timeoutMs: 120_000
    }
  });

  const developmentTeam = createDevelopmentTeam({
    providers,
    policy: {
      zeroSpend: true,
      timeoutMs: 120_000
    },
    builderProviderId: env.BRIGHTDESK_DEVELOPMENT_BUILDER || localQwen.id,
    reviewerProviderId: env.BRIGHTDESK_DEVELOPMENT_REVIEWER || gemini.id
  });

  const publicProviderStatus = Object.freeze([
    Object.freeze({
      id: localQwen.id,
      model: localQwen.model,
      adapterVersion: localQwen.adapterVersion,
      pricingMode: localQwen.pricingMode,
      enabled: localQwen.enabled,
      status: localQwenRequested ? "enabled" : "disabled"
    }),
    Object.freeze({
      id: gemini.id,
      model: gemini.model,
      adapterVersion: gemini.adapterVersion,
      pricingMode: gemini.pricingMode,
      enabled: gemini.enabled,
      status: !geminiRequested
        ? "disabled"
        : geminiApiKey.length === 0
          ? "missing-api-key"
          : !geminiFreeTierConfirmed
            ? "blocked-by-zero-spend-policy"
            : "enabled"
    })
  ]);

  return Object.freeze({
    providers: publicProviderStatus,
    embeddings: Object.freeze({
      provider: localQwenEmbeddings.id,
      model: localQwenEmbeddings.model,
      adapterVersion: localQwenEmbeddings.adapterVersion,
      pricingMode: localQwenEmbeddings.pricingMode,
      enabled: localQwenEmbeddings.enabled
    }),

    async embed(text) {
      return embeddingBridge.embed(text);
    },

    async rank(query, candidates, limit) {
      return embeddingBridge.rank(query, candidates, limit);
    },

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
    },

    async develop(workItem) {
      return developmentTeam.run(workItem);
    }
  });
}
