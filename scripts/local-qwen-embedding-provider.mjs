const ENDPOINT = "http://127.0.0.1:8081/v1/embeddings";
const PROVIDER_ID = "brightdesk-local-qwen-embedding";
const DEFAULT_MODEL = "brightdesk-qwen3-embedding-0.6b";
const ADAPTER_VERSION = "1.0.0";
const MAX_INPUT_BYTES = 8000;
const DEFAULT_TIMEOUT_MS = 30000;

function providerError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  if (Number.isInteger(status)) error.status = status;
  return error;
}

/**
 * Local-only semantic embedding provider for the Qwen3-Embedding 0.6B GGUF.
 * The llama.cpp server is expected to run on loopback with CPU-only inference.
 */
export function createLocalQwenEmbeddingProvider({
  enabled = false,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A fetch implementation is required.");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > DEFAULT_TIMEOUT_MS) {
    throw new RangeError("timeoutMs must be an integer between 1 and 30000.");
  }

  const isEnabled = enabled === true;

  return Object.freeze({
    id: PROVIDER_ID,
    model: DEFAULT_MODEL,
    adapterVersion: ADAPTER_VERSION,
    pricingMode: "free",
    enabled: isEnabled,

    async embed(text, { purpose = "document" } = {}) {
      if (!isEnabled) {
        throw providerError("The local Qwen embedding provider is disabled.", "PROVIDER_DISABLED");
      }
      if (typeof text !== "string" || !text.trim()) {
        throw providerError("Embedding input must be non-empty text.", "INVALID_PROVIDER_INPUT");
      }
      if (Buffer.byteLength(text, "utf8") > MAX_INPUT_BYTES) {
        throw providerError("Embedding input is too large.", "PROMPT_TOO_LARGE");
      }
      if (purpose !== "query" && purpose !== "document") {
        throw providerError("Embedding purpose must be query or document.", "INVALID_PROVIDER_INPUT");
      }

      const input = purpose === "query"
        ? "Instruct: Given a code search query, retrieve relevant code snippets that answer the query\nQuery: " + text
        : text;

      let response;
      try {
        response = await fetchImpl(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: DEFAULT_MODEL,
            input,
            encoding_format: "float"
          }),
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
          throw providerError("The local Qwen embedding provider timed out.", "PROVIDER_TIMEOUT");
        }
        throw providerError("The local Qwen embedding provider could not be reached on loopback.", "PROVIDER_UNAVAILABLE");
      }

      if (!response || response.ok !== true) {
        const status = Number.isInteger(response?.status) ? response.status : 0;
        throw providerError("The local Qwen embedding provider returned HTTP " + status + ".", "PROVIDER_HTTP_ERROR", status);
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw providerError("The local Qwen embedding provider returned invalid JSON.", "INVALID_PROVIDER_RESPONSE");
      }

      const vector = payload?.data?.[0]?.embedding;
      if (
        !Array.isArray(vector) ||
        vector.length < 2 ||
        vector.length > 4096 ||
        vector.some(value => typeof value !== "number" || !Number.isFinite(value))
      ) {
        throw providerError("The local Qwen embedding provider returned an invalid vector.", "INVALID_EMBEDDING_RESPONSE");
      }

      return vector;
    }
  });
}
