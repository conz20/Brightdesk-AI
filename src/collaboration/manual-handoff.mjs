const MANUAL_PROVIDERS = Object.freeze({
  chatgpt: "Independent planning and cross-checking",
  claude: "Architecture reasoning, edge cases and design review",
  deepseek: "Code reasoning, debugging hypotheses and implementation review",
  "microsoft-copilot": "Documentation research and Microsoft ecosystem context"
});

const SECRET_PATTERNS = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAIza[0-9A-Za-z_-]{30,}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /\bsk-[A-Za-z0-9_-]{20,}\b/
];

function assertText(value, label, { required = false } = {}) {
  if (typeof value !== "string" || (required && !value.trim())) {
    throw new TypeError(label + " must be " + (required ? "a non-empty string" : "a string"));
  }
}

function containsCredential(value) {
  return SECRET_PATTERNS.some((pattern) => pattern.test(value));
}

export function buildManualHandoff({
  providerId,
  task,
  constraints = [],
  context = "",
  includeContext = false
} = {}) {
  if (!Object.hasOwn(MANUAL_PROVIDERS, providerId)) {
    throw new Error("Provider does not support manual browser handoff: " + providerId);
  }
  assertText(task, "task", { required: true });
  assertText(context, "context");
  if (!Array.isArray(constraints) || constraints.some((item) => typeof item !== "string" || !item.trim())) {
    throw new TypeError("constraints must be an array of non-empty strings");
  }
  if (includeContext && containsCredential(context)) {
    throw new Error("Context appears to contain a credential; remove secrets before sharing");
  }

  const lines = [
    "# Brightdesk AI collaboration request",
    "",
    "Provider focus: " + MANUAL_PROVIDERS[providerId],
    "",
    "## Task",
    task.trim(),
    "",
    "## Constraints",
    ...(constraints.length ? constraints.map((item) => "- " + item.trim()) : ["- Do not introduce paid services, paid APIs or subscriptions."]),
    "",
    "## Requested response",
    "1. Give your independent recommendation.",
    "2. Explain assumptions and identify anything you cannot verify.",
    "3. Point out risks, edge cases and likely regressions.",
    "4. Suggest tests or evidence that would validate the recommendation.",
    "5. Do not claim to have changed any repository or run any test unless you actually did."
  ];

  if (includeContext && context.trim()) {
    lines.push("", "## Explicitly approved context", context.trim());
  } else {
    lines.push("", "No source files, private repository contents or credentials are included in this handoff.");
  }

  lines.push("", "Return suggestions only. Brightdesk will independently review and test all output before use.");
  return lines.join("\n") + "\n";
}

export const MANUAL_HANDOFF_PROVIDER_IDS = Object.freeze(Object.keys(MANUAL_PROVIDERS));
