import test from "node:test";
import assert from "node:assert/strict";
import { createGeminiProvider } from "../scripts/providers/gemini-interactions.mjs";

function response(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    async json() { return body; }
  };
}

test("Gemini is disabled by default and makes no request", async () => {
  let requests = 0;
  const provider = createGeminiProvider({
    apiKey: "test-key",
    fetchImpl: async () => { requests += 1; return response({}); }
  });
  assert.equal(provider.id, "gemini");
  assert.equal(provider.enabled, false);
  assert.equal(provider.pricingMode, "metered");
  await assert.rejects(
    provider.generate({ task: "review", input: "public input" }),
    error => error.code === "PROVIDER_DISABLED"
  );
  assert.equal(requests, 0);
});

test("enabled Gemini requires a key and explicit free-tier confirmation", () => {
  assert.throws(
    () => createGeminiProvider({ enabled: true, apiKey: "" }),
    /API key is required/
  );
  const provider = createGeminiProvider({
    enabled: true,
    apiKey: "test-key"
  });
  assert.equal(provider.enabled, true);
  assert.equal(provider.pricingMode, "metered");
});

test("sends a stateless Interactions request and returns only model text", async () => {
  let captured;
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "secret-test-key",
    fetchImpl: async (url, options) => {
      captured = { url, options, body: JSON.parse(options.body) };
      return response({
        status: "completed",
        steps: [
          { type: "thought", content: [{ type: "text", text: "private reasoning" }] },
          { type: "model_output", content: [
            { type: "text", text: "First part." },
            { type: "text", text: " Second part." }
          ] }
        ]
      });
    }
  });

  const result = await provider.generate({
    task: "Review this public code excerpt",
    input: { code: "export const answer = 42;" },
    model: "gemini-3.1-flash-lite"
  });

  assert.equal(result, "First part. Second part.");
  assert.equal(captured.url, "https://generativelanguage.googleapis.com/v1beta/interactions");
  assert.equal(captured.options.method, "POST");
  assert.equal(captured.options.headers["x-goog-api-key"], "secret-test-key");
  assert.equal(captured.options.headers["Content-Type"], "application/json");
  assert.equal(captured.body.model, "gemini-3.1-flash-lite");
  assert.equal(captured.body.store, false);
  assert.equal(captured.body.stream, false);
  assert.equal(captured.body.generation_config.max_output_tokens, 512);
  assert.match(captured.body.system_instruction, /Review this public code excerpt/);
  assert.equal(captured.body.input, '{"code":"export const answer = 42;"}');
  assert.equal("tools" in captured.body, false);
});

test("a Gemini model override cannot silently change the configured model", async () => {
  let requests = 0;
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async () => { requests += 1; return response({}); }
  });
  await assert.rejects(
    provider.generate({ task: "review", input: "public", model: "another-model" }),
    error => error.code === "MODEL_NOT_ALLOWED"
  );
  assert.equal(requests, 0);
});

test("maps quota and authentication errors without exposing the response body", async () => {
  const quota = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async () => response({ secret: "do not expose" }, { ok: false, status: 429 })
  });
  await assert.rejects(
    quota.generate({ task: "review", input: "public" }),
    error => error.code === "RATE_LIMITED" && !error.message.includes("do not expose")
  );

  const auth = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async () => response({ secret: "do not expose" }, { ok: false, status: 403 })
  });
  await assert.rejects(
    auth.generate({ task: "review", input: "public" }),
    error => error.code === "PROVIDER_AUTH_ERROR" && !error.message.includes("do not expose")
  );
});

test("rejects malformed, incomplete, and empty model responses", async () => {
  const invalidJson = createGeminiProvider({
    enabled: true, freeTierConfirmed: true, apiKey: "test-key",
    fetchImpl: async () => ({ ok: true, status: 200, async json() { throw new Error("bad body"); } })
  });
  await assert.rejects(
    invalidJson.generate({ task: "review", input: "public" }),
    error => error.code === "INVALID_PROVIDER_RESPONSE"
  );

  const incomplete = createGeminiProvider({
    enabled: true, freeTierConfirmed: true, apiKey: "test-key",
    fetchImpl: async () => response({ status: "incomplete", steps: [] })
  });
  await assert.rejects(
    incomplete.generate({ task: "review", input: "public" }),
    error => error.code === "INCOMPLETE_PROVIDER_RESPONSE"
  );

  const empty = createGeminiProvider({
    enabled: true, freeTierConfirmed: true, apiKey: "test-key",
    fetchImpl: async () => response({ status: "completed", steps: [{ type: "model_output", content: [] }] })
  });
  await assert.rejects(
    empty.generate({ task: "review", input: "public" }),
    error => error.code === "EMPTY_MODEL_RESPONSE"
  );
});

test("rejects oversized prompts before making a request", async () => {
  let requests = 0;
  const provider = createGeminiProvider({
    enabled: true, freeTierConfirmed: true, apiKey: "test-key",
    maxInputBytes: 4,
    fetchImpl: async () => { requests += 1; return response({}); }
  });
  await assert.rejects(
    provider.generate({ task: "review", input: "this is too large" }),
    error => error.code === "PROMPT_TOO_LARGE"
  );
  assert.equal(requests, 0);
});

test("normalizes provider timeout errors", async () => {
  const provider = createGeminiProvider({
    enabled: true, freeTierConfirmed: true, apiKey: "test-key",
    fetchImpl: async () => {
      const error = new Error("internal timeout");
      error.name = "TimeoutError";
      throw error;
    }
  });
  await assert.rejects(
    provider.generate({ task: "review", input: "public" }),
    error => error.code === "PROVIDER_TIMEOUT" && !error.message.includes("internal timeout")
  );
});

test("blocks sanitized and private data before any Gemini request", async () => {
  let requests = 0;
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async () => { requests += 1; return response({}); }
  });
  await assert.rejects(
    provider.generate({ task: "review", input: "redacted material", dataClass: "sanitized" }),
    error => error.code === "DATA_CLASS_BLOCKED"
  );
  await assert.rejects(
    provider.generate({ task: "review", input: "private material", dataClass: "private" }),
    error => error.code === "DATA_CLASS_BLOCKED"
  );
  assert.equal(requests, 0);
});


test("requests JSON output from Gemini only when structured output is requested", async () => {
  let requestBody;
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return response({
        status: "completed",
        steps: [{
          type: "model_output",
          content: [{ type: "text", text: '{"verdict":"approve","findings":[],"requiredChanges":[]}' }]
        }]
      });
    }
  });

  const result = await provider.generate({
    task: "Return a structured review.",
    input: "Public code excerpt.",
    responseFormat: "json"
  });

  assert.match(result, /"verdict":"approve"/);
  assert.deepEqual(requestBody.response_format, {
    type: "text",
    mime_type: "application/json"
  });
});

test("rejects an unsupported Gemini response format before making a request", async () => {
  let requests = 0;
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async () => { requests += 1; return response({}); }
  });

  await assert.rejects(
    provider.generate({
      task: "Review",
      input: "Public excerpt.",
      responseFormat: "xml"
    }),
    error => error.code === "INVALID_RESPONSE_FORMAT"
  );
  assert.equal(requests, 0);
});


test("passes a JSON Schema to Gemini Interactions for constrained output", async () => {
  let requestBody;
  const schema = {
    type: "object",
    properties: { verdict: { type: "string", enum: ["approve", "changes-requested"] } },
    required: ["verdict"]
  };
  const provider = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-key",
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return response({
        status: "completed",
        steps: [{ type: "model_output", content: [{ type: "text", text: '{"verdict":"approve"}' }] }]
      });
    }
  });
  await provider.generate({
    task: "Return a structured review",
    input: "Public code",
    responseFormat: "json",
    responseSchema: schema
  });
  assert.deepEqual(requestBody.response_format, {
    type: "text",
    mime_type: "application/json",
    schema
  });
});
