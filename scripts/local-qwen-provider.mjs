const ENDPOINT = "http://127.0.0.1:8080/v1/chat/completions";
const PROVIDER_ID = "brightdesk-local-qwen";
const DEFAULT_MODEL = "brightdesk-qwen3-local";
const ADAPTER_VERSION = "1.0.0";
const MAX_SYSTEM_BYTES = 16_000;
const MAX_INPUT_BYTES = 24_000;
const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_RESPONSE_SCHEMA_BYTES = 12_000;

function providerError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  if (Number.isInteger(status)) error.status = status;
  return error;
}

function normaliseResponseSchema(responseSchema, responseFormat) {
  if (responseSchema === undefined) return undefined;
  if (responseFormat !== "json") {
    throw providerError('responseSchema requires responseFormat: "json".', "INVALID_RESPONSE_FORMAT");
  }
  let encoded;
  try { encoded = JSON.stringify(responseSchema); }
  catch { throw providerError("The response schema is invalid.", "INVALID_RESPONSE_SCHEMA"); }
  if (typeof encoded !== "string" || Buffer.byteLength(encoded, "utf8") > MAX_RESPONSE_SCHEMA_BYTES) {
    throw providerError("The response schema is invalid or exceeds the size limit.", "INVALID_RESPONSE_SCHEMA");
  }
  const parsed = JSON.parse(encoded);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw providerError("The response schema must be a JSON Schema object.", "INVALID_RESPONSE_SCHEMA");
  }
  return parsed;
}

function toPromptText(value, label) {
  if (typeof value === "string") return value;
  try {
    const serialised = JSON.stringify(value);
    if (typeof serialised === "string") return serialised;
  } catch {
    // Deliberately omit original values from the error.
  }
  throw providerError(label + " must be text or JSON-serialisable data.", "INVALID_PROVIDER_INPUT");
}

/**
 * A local-only chat provider matching Brightdesk-AI's generate(...) contract.
 *
 * Security and policy:
 * - disabled unless the caller explicitly opts in;
 * - fixed loopback endpoint; callers cannot supply a remote endpoint;
 * - no API key, remote fallback, or private-data policy override;
 * - coordinator allowlists and data-class checks remain mandatory.
 */
export function createLocalQwenProvider({
  enabled = false,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS
} = {}) {
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A fetch implementation is required.");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > DEFAULT_TIMEOUT_MS) {
    throw new RangeError("timeoutMs must be an integer between 1 and 120000.");
  }

  const isEnabled = enabled === true;

  return Object.freeze({
    id: PROVIDER_ID,
    model: DEFAULT_MODEL,
    adapterVersion: ADAPTER_VERSION,
    pricingMode: "free",
    enabled: isEnabled,

    async generate({ task, input, model, responseFormat, responseSchema } = {}) {
      if (!isEnabled) {
        throw providerError("The local Qwen provider is disabled.", "PROVIDER_DISABLED");
      }

      if (typeof task !== "string" || !task.trim()) {
        throw providerError("The local Qwen task must be non-empty text.", "INVALID_PROVIDER_INPUT");
      }

      if (responseFormat !== undefined && responseFormat !== "json") {
        throw providerError("The requested local response format is not supported.", "INVALID_RESPONSE_FORMAT");
      }

      const safeResponseSchema = normaliseResponseSchema(responseSchema, responseFormat);
      const userPrompt = toPromptText(input, "input");
      if (!userPrompt.trim()) {
        throw providerError("The local Qwen input must be non-empty.", "INVALID_PROVIDER_INPUT");
      }
      if (Buffer.byteLength(task, "utf8") > MAX_SYSTEM_BYTES ||
          Buffer.byteLength(userPrompt, "utf8") > MAX_INPUT_BYTES) {
        throw providerError("The local Qwen prompt is too large.", "PROMPT_TOO_LARGE");
      }

      const selectedModel = model ?? DEFAULT_MODEL;
      if (typeof selectedModel !== "string" || !selectedModel.trim()) {
        throw providerError("The selected local model name is invalid.", "INVALID_PROVIDER_INPUT");
      }
      if (selectedModel !== DEFAULT_MODEL) {
        throw providerError("The requested local Qwen model is not approved.", "MODEL_NOT_ALLOWED");
      }

      let response;
      try {
        response = await fetchImpl(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: selectedModel,
            messages: [
              { role: "system", content: task },
              { role: "user", content: userPrompt }
            ],
            response_format: responseFormat === "json"
              ? (safeResponseSchema ? { type: "json_object", schema: safeResponseSchema } : { type: "json_object" })
              : undefined,
            temperature: 0.15,
            max_tokens: 500,
            stream: false,
            chat_template_kwargs: { enable_thinking: false }
          }),
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
          throw providerError("The local Qwen provider timed out.", "PROVIDER_TIMEOUT");
        }
        throw providerError("The local Qwen provider could not be reached on loopback.", "PROVIDER_UNAVAILABLE");
      }

      if (!response || response.ok !== true) {
        const status = Number.isInteger(response?.status) ? response.status : 0;
        throw providerError("The local Qwen provider returned HTTP " + status + ".", "PROVIDER_HTTP_ERROR", status);
      }

      let payload;
      try {
        payload = await response.json();
      } catch {
        throw providerError("The local Qwen provider returned invalid JSON.", "INVALID_PROVIDER_RESPONSE");
      }

      const answer = payload?.choices?.[0]?.message?.content;
      if (typeof answer !== "string" || !answer.trim()) {
        throw providerError("The local Qwen provider returned an empty answer.", "EMPTY_MODEL_RESPONSE");
      }
      return answer.trim();
    }
  });
}
