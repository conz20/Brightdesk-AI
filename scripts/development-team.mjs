import { Buffer } from "node:buffer";
import { createModelCoordinator } from "./model-coordinator.mjs";
import { buildDesignGuidance } from "./design-contract.mjs";

const MAX_TASK_BYTES = 24_000;
const MAX_PROPOSAL_BYTES = 64_000;
const MAX_FILES = 5;
const MAX_LIST_ITEMS = 15;
const MAX_TIMEOUT_MS = 120_000;
const DEFAULT_BUILDER = "brightdesk-local-qwen";
const DEFAULT_REVIEWER = "gemini";
const APPROVED_DESIGN_GUIDANCE = buildDesignGuidance();

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function serialise(value, label) {
  try {
    const result = JSON.stringify(value);
    if (typeof result !== "string") throw new Error("not serialisable");
    return result;
  } catch {
    throw new TypeError(label + " must be JSON-serialisable.");
  }
}

function extractJsonObjects(text) {
  const candidates = [text];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
    } else if (character === "{") {
      if (depth === 0) start = index;
      depth += 1;
    } else if (character === "}" && depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        candidates.push(text.slice(start, index + 1));
        start = -1;
      }
    }
  }
  return candidates;
}

function parseJsonObject(value, code, label, requiredKeys) {
  if (typeof value !== "string" || Buffer.byteLength(value, "utf8") > MAX_PROPOSAL_BYTES) {
    throw fail(label + " is missing or exceeds the response size limit.", code);
  }

  const withoutThinking = value.replace(/<think>[\s\S]*?<\/think>/gi, "");
  const unwrapped = withoutThinking.trim()
    .replace(/^\x60{3}(?:json)?\s*/i, "")
    .replace(/\s*\x60{3}$/, "");
  const candidates = extractJsonObjects(unwrapped);

  for (const candidate of candidates) {
    let parsed;
    try {
      parsed = JSON.parse(candidate);
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
    if (requiredKeys && !requiredKeys.every(key => Object.prototype.hasOwnProperty.call(parsed, key))) {
      continue;
    }
    return parsed;
  }

  throw fail(label + " must contain one valid JSON object with the required fields.", code);
}
function stringList(value, label, maxItems = MAX_LIST_ITEMS, maxLength = 500) {
  if (!Array.isArray(value) || value.length > maxItems ||
      value.some(item => typeof item !== "string" || !item.trim() || item.length > maxLength)) {
    throw fail(label + " must be a bounded list of non-empty strings.", "INVALID_PROPOSAL_SCHEMA");
  }
  return value.map(item => item.trim());
}

function hasUnsupportedSourceFileKeys(sourceFile) {
  return Object.keys(sourceFile).some(key => !["path", "exists", "content"].includes(key));
}

function isProtectedPath(path) {
  const lower = path.toLowerCase();
  const parts = lower.split("/");
  const filename = parts.at(-1) ?? "";
  return (
    parts.some(part => [".git", "node_modules", "secrets", "credentials", ".ssh", "dist", "target"].includes(part)) ||
    parts.some(part => part === ".github" && lower.includes(".github/workflows")) ||
    /^\.env(?:\.|$)/.test(filename) ||
    /(^|\/)(id_rsa|id_ed25519|.*\.pem|.*\.p12|.*\.pfx|.*\.key)$/.test(lower) ||
    filename === ".npmrc" ||
    filename === ".pypirc"
  );
}

function validateRelativePath(path) {
  if (typeof path !== "string" || !path || path.length > 240 ||
      path.startsWith("/") || path.startsWith("\\") ||
      path.includes("\\") || path.includes("\0") ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw fail("A proposed file path is not a safe repository-relative path.", "PATH_NOT_ALLOWED");
  }
  if (isProtectedPath(path)) {
    throw fail("A proposed file path targets a protected location.", "PROTECTED_PATH");
  }
  return path;
}

function hasValidUnifiedHunks(diff) {
  const lines = diff.replace(/\r\n/g, "\n").split("\n");
  if (lines.length < 4) return false;

  let index = 2;
  let hunkCount = 0;
  let changedLines = 0;

  while (index < lines.length) {
    if (lines[index] === "" && index === lines.length - 1) break;
    const header = lines[index].match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?:.*)$/);
    if (!header) return false;

    const expectedOld = header[2] === undefined ? 1 : Number(header[2]);
    const expectedNew = header[4] === undefined ? 1 : Number(header[4]);
    let actualOld = 0;
    let actualNew = 0;
    index += 1;

    while (index < lines.length && !lines[index].startsWith("@@ ")) {
      const line = lines[index];
      if (line === "" && index === lines.length - 1) {
        index += 1;
        break;
      }
      if (line === "\\ No newline at end of file") {
        index += 1;
        continue;
      }
      if (line.startsWith(" ")) {
        actualOld += 1;
        actualNew += 1;
      } else if (line.startsWith("-")) {
        actualOld += 1;
        changedLines += 1;
      } else if (line.startsWith("+")) {
        actualNew += 1;
        changedLines += 1;
      } else {
        return false;
      }
      index += 1;
    }

    if (actualOld !== expectedOld || actualNew !== expectedNew) return false;
    hunkCount += 1;
  }

  return hunkCount > 0 && changedLines > 0;
}

function validateProposal(raw, allowedPaths) {
  const parsed = parseJsonObject(raw, "INVALID_PROPOSAL_FORMAT", "The implementation proposal", ["summary", "files", "tests", "risks"]);
  const allowedKeys = new Set(["summary", "files", "tests", "risks"]);
  if (Object.keys(parsed).some(key => !allowedKeys.has(key))) {
    throw fail("The implementation proposal contains unsupported fields.", "INVALID_PROPOSAL_SCHEMA");
  }
  if (typeof parsed.summary !== "string" || !parsed.summary.trim() || parsed.summary.length > 2_000) {
    throw fail("The implementation proposal must include a short summary.", "INVALID_PROPOSAL_SCHEMA");
  }
  if (!Array.isArray(parsed.files) || parsed.files.length < 1 || parsed.files.length > MAX_FILES) {
    throw fail("The implementation proposal must contain between 1 and 5 files.", "INVALID_PROPOSAL_SCHEMA");
  }

  const seen = new Set();
  const files = parsed.files.map((file, index) => {
    if (!file || typeof file !== "object" || Array.isArray(file) ||
        Object.keys(file).some(key => !["path", "unifiedDiff"].includes(key)) ||
        typeof file.unifiedDiff !== "string" || !file.unifiedDiff.trim()) {
      throw fail("Proposed file " + index + " is not a valid unified-diff entry.", "INVALID_PROPOSAL_SCHEMA");
    }
    const path = validateRelativePath(file.path);
    if (!allowedPaths.includes(path)) {
      throw fail("The proposed path is outside this task's approved file list.", "PATH_NOT_ALLOWED");
    }
    if (seen.has(path)) {
      throw fail("A proposed file path appears more than once.", "INVALID_PROPOSAL_SCHEMA");
    }
    seen.add(path);
    const diffLines = file.unifiedDiff.replace(/\r\n/g, "\n").split("\n");
    const validOldHeader = diffLines[0] === "--- a/" + path || diffLines[0] === "--- /dev/null";
    const validNewHeader = diffLines[1] === "+++ b/" + path;
    if (Buffer.byteLength(file.unifiedDiff, "utf8") > 24_000 ||
        !validOldHeader || !validNewHeader || !hasValidUnifiedHunks(file.unifiedDiff)) {
      throw fail("The proposed diff has invalid headers, hunk counts, or exceeds the size limit.", "INVALID_DIFF");
    }
    return Object.freeze({ path, unifiedDiff: file.unifiedDiff });
  });

  return Object.freeze({
    summary: parsed.summary.trim(),
    files,
    tests: stringList(parsed.tests, "tests"),
    risks: stringList(parsed.risks, "risks")
  });
}

function createProposalResponseSchema(allowedPaths) {
  return {
    type: "object",
    properties: {
      summary: { type: "string" },
      files: {
        type: "array",
        items: {
          type: "object",
          properties: {
            path: { type: "string", enum: [...allowedPaths] },
            unifiedDiff: { type: "string" }
          },
          required: ["path", "unifiedDiff"],
          additionalProperties: false
        }
      },
      tests: { type: "array", items: { type: "string" } },
      risks: { type: "array", items: { type: "string" } }
    },
    required: ["summary", "files", "tests", "risks"],
    additionalProperties: false
  };
}

const REVIEW_RESPONSE_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["approve", "changes-requested"] },
    findings: { type: "array", items: { type: "string" } },
    requiredChanges: { type: "array", items: { type: "string" } }
  },
  required: ["verdict", "findings", "requiredChanges"],
  additionalProperties: false
});

function validateReview(raw) {
  const parsed = parseJsonObject(raw, "INVALID_REVIEW_FORMAT", "The independent review", ["verdict", "findings", "requiredChanges"]);
  const allowedKeys = new Set(["verdict", "findings", "requiredChanges"]);
  if (Object.keys(parsed).some(key => !allowedKeys.has(key)) ||
      !["approve", "changes-requested"].includes(parsed.verdict)) {
    throw fail("The independent review must include an approved structured verdict.", "INVALID_REVIEW_FORMAT");
  }
  return Object.freeze({
    verdict: parsed.verdict,
    findings: stringList(parsed.findings, "findings"),
    requiredChanges: stringList(parsed.requiredChanges, "requiredChanges")
  });
}

function providerLookup(providers, providerId) {
  return providers.find(provider => provider?.id === providerId && provider.enabled === true);
}

function makeSingleProviderCoordinator(provider, policy, dataClass) {
  const allowedDataClasses = provider.id === DEFAULT_BUILDER
    ? ["public", "sanitized", "private"]
    : ["public"];
  return createModelCoordinator({
    providers: [provider],
    policy: {
      enabledProviders: [provider.id],
      allowedDataClasses,
      zeroSpend: policy.zeroSpend !== false,
      allowMeteredProviders: false,
      maxProviders: 1,
      timeoutMs: policy.timeoutMs ?? MAX_TIMEOUT_MS
    }
  });
}

/**
 * Coordinates a bounded development task:
 * 1. A builder proposes exact file diffs.
 * 2. A different provider independently reviews the proposal.
 * 3. The result remains an un-applied proposal for owner approval.
 *
 * This module never writes files, runs shell commands, commits, or merges.
 */
export function createDevelopmentTeam({
  providers = [],
  policy = {},
  builderProviderId = DEFAULT_BUILDER,
  reviewerProviderId = DEFAULT_REVIEWER
} = {}) {
  if (!Array.isArray(providers)) throw new TypeError("providers must be an array.");
  if (typeof builderProviderId !== "string" || !builderProviderId.trim()) {
    throw new TypeError("builderProviderId must be non-empty text.");
  }
  if (typeof reviewerProviderId !== "string" || !reviewerProviderId.trim()) {
    throw new TypeError("reviewerProviderId must be non-empty text.");
  }

  const timeoutMs = policy.timeoutMs ?? MAX_TIMEOUT_MS;
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > MAX_TIMEOUT_MS) {
    throw new RangeError("timeoutMs must be an integer between 1 and 120000.");
  }

  const providerMap = new Map();
  for (const provider of providers) {
    if (provider && typeof provider.id === "string") providerMap.set(provider.id, provider);
  }

  return Object.freeze({
    async run(workItem) {
      if (!workItem || typeof workItem !== "object" || Array.isArray(workItem)) {
        throw new TypeError("A development work item is required.");
      }
      for (const field of ["title", "objective"]) {
        if (typeof workItem[field] !== "string" || !workItem[field].trim() || workItem[field].length > 2_000) {
          throw new TypeError(field + " must be non-empty text.");
        }
      }
      if (!Array.isArray(workItem.acceptanceCriteria) || workItem.acceptanceCriteria.length < 1 ||
          workItem.acceptanceCriteria.length > MAX_LIST_ITEMS ||
          workItem.acceptanceCriteria.some(item => typeof item !== "string" || !item.trim() || item.length > 500)) {
        throw new TypeError("acceptanceCriteria must contain 1 to 15 non-empty strings.");
      }
      if (!Array.isArray(workItem.allowedPaths) || workItem.allowedPaths.length < 1 ||
          workItem.allowedPaths.length > MAX_FILES ||
          workItem.allowedPaths.some(path => typeof path !== "string")) {
        throw new TypeError("allowedPaths must contain 1 to 5 approved repository paths.");
      }
      const allowedPaths = [...new Set(workItem.allowedPaths.map(validateRelativePath))];
      const sourceFiles = workItem.sourceFiles ?? [];
      if (!Array.isArray(sourceFiles) || sourceFiles.length > MAX_FILES) {
        throw new TypeError("sourceFiles must contain at most 5 approved file entries.");
      }
      const sourceFilePaths = new Set();
      let sourceBytes = 0;
      for (const sourceFile of sourceFiles) {
        if (!sourceFile || typeof sourceFile !== "object" || Array.isArray(sourceFile) ||
            typeof sourceFile.path !== "string" || !allowedPaths.includes(sourceFile.path) ||
            typeof sourceFile.exists !== "boolean" || typeof sourceFile.content !== "string" ||
            sourceFile.content.length > 12_000 || hasUnsupportedSourceFileKeys(sourceFile)) {
          throw new TypeError("sourceFiles must contain bounded content for explicitly approved paths.");
        }
        validateRelativePath(sourceFile.path);
        if (sourceFilePaths.has(sourceFile.path)) {
          throw new TypeError("sourceFiles must not repeat a path.");
        }
        sourceFilePaths.add(sourceFile.path);
        sourceBytes += Buffer.byteLength(sourceFile.content, "utf8");
      }
      if (sourceBytes > 16_000) {
        throw fail("The approved source context exceeds the size limit.", "TASK_TOO_LARGE");
      }

      const dataClass = workItem.dataClass ?? "public";
      if (!["public", "sanitized", "private"].includes(dataClass)) {
        throw new TypeError("dataClass must be public, sanitized, or private.");
      }
      const taskId = typeof workItem.id === "string" && workItem.id.trim()
        ? workItem.id.trim()
        : "development-task";

      const input = serialise({
        title: workItem.title,
        objective: workItem.objective,
        context: workItem.context ?? "",
        acceptanceCriteria: workItem.acceptanceCriteria,
        allowedPaths,
        sourceFiles,
        designGuidance: APPROVED_DESIGN_GUIDANCE
      }, "Development task");
      if (Buffer.byteLength(input, "utf8") > MAX_TASK_BYTES) {
        throw fail("The development task exceeds the context size limit.", "TASK_TOO_LARGE");
      }

      const builder = providerLookup(providers, builderProviderId);
      if (!builder) {
        return Object.freeze({
          taskId,
          status: "builder-unavailable",
          reasonCode: "BUILDER_NOT_ENABLED",
          applied: false
        });
      }
      if (dataClass !== "public" && builder.id !== DEFAULT_BUILDER) {
        return Object.freeze({
          taskId,
          status: "blocked-by-policy",
          reasonCode: "REMOTE_PROVIDER_PRIVATE_DATA_BLOCKED",
          applied: false
        });
      }
      if (builder.pricingMode === "metered" && policy.zeroSpend !== false) {
        return Object.freeze({
          taskId,
          status: "builder-unavailable",
          reasonCode: "METERED_PROVIDER_BLOCKED",
          applied: false
        });
      }

      const builderCoordinator = makeSingleProviderCoordinator(builder, { ...policy, timeoutMs }, dataClass);
      const proposalResponseSchema = createProposalResponseSchema(allowedPaths);
      const patchExample = JSON.stringify({
        summary: "Short description of the proposed change.",
        files: [{
          path: allowedPaths[0],
          unifiedDiff: [
            "--- a/" + allowedPaths[0],
            "+++ b/" + allowedPaths[0],
            "@@ -1 +1 @@",
            "-existing source line",
            "+replacement source line"
          ].join("\n")
        }],
        tests: [],
        risks: []
      });
      const builderInstructions = [
        "You are the implementation worker on a supervised development team.",
        "Produce a proposed code change, not a report about what someone else should do.",
        "Return exactly one JSON object with keys: summary, files, tests, risks.",
        "Use this exact JSON shape as a format example; replace the example lines with real source lines:",
        patchExample,
        "Each files entry must have only path and unifiedDiff. Use exact paths from the approved list.",
        "The input includes sourceFiles for the explicitly approved paths. Read those exact file contents before proposing a change.",
        "The input also includes designGuidance, the approved Brightdesk UI contract for all ten products. For UI, styling, icon, README visual or screenshot changes, follow its shared shell tokens and exact product identity. Do not invent a theme or product.",
        "Apply every designGuidance.sharedDesign.accessibility requirement. Preserve its evidence rules: concepts must be labelled as concepts, and screenshots must come from a checked running desktop build.",
        "The unifiedDiff must contain matching --- a/<path> and +++ b/<path> headers, or --- /dev/null and +++ b/<path> for a new file.",
        "Inside the JSON string, escape each diff newline as \\\\n. Do not use markdown fences, prose, or extra fields.",
        "Do not include shell commands, executable scripts, secrets, credentials, or workflow/CI changes.",
        "Do not claim tests were run. List tests that should be added or run.",
        "Do not edit files, call tools, commit, or merge anything.",
        "Development assignment: " + workItem.title,
        "Objective: " + workItem.objective
      ].join("\n");

      let builderResult = await builderCoordinator.collaborate({
        taskId,
        task: builderInstructions,
        input,
        dataClass,
        responseFormat: "json",
        responseSchema: proposalResponseSchema,
        promptTemplateVersion: "development-builder-v1"
      });

      let builderOutput = builderResult.results?.find(result => result.status === "completed")?.output;
      if (typeof builderOutput !== "string") {
        return Object.freeze({
          taskId,
          status: "builder-failed",
          reasonCode: builderResult.results?.[0]?.reasonCode ?? builderResult.reasonCode ?? "BUILDER_FAILED",
          builder: builderResult,
          applied: false
        });
      }

      let proposal;
      try {
        proposal = validateProposal(builderOutput, allowedPaths);
      } catch (firstError) {
        const recoverableFormatErrors = new Set([
          "INVALID_PROPOSAL_FORMAT",
          "INVALID_PROPOSAL_SCHEMA",
          "INVALID_DIFF"
        ]);
        if (!recoverableFormatErrors.has(firstError.code)) {
          return Object.freeze({
            taskId,
            status: "invalid-proposal",
            reasonCode: firstError.code ?? "INVALID_PROPOSAL",
            reasonMessage: firstError.message,
            builder: builderResult,
            applied: false
          });
        }

        const repairTask = [
          "Your previous response did not pass the strict patch validator.",
          "Validation error code: " + firstError.code,
          "This is one format-repair attempt. Re-read the original task and sourceFiles.",
          "Return only one valid JSON object with summary, files, tests, risks.",
          "Each file must use an exact approved path and a unifiedDiff with --- a/<path> and +++ b/<path> headers.",
          "Use the exact output example and newline escaping from the previous instructions.",
          "Do not discuss the previous response. Do not add markdown, prose, shell commands, tools, or extra fields.",
          "Original development assignment: " + workItem.title,
          "Objective: " + workItem.objective
        ].join("\n");
        const repairResult = await builderCoordinator.collaborate({
          taskId: taskId + "-format-retry",
          task: builderInstructions + "\n\n" + repairTask,
          input,
          dataClass,
          responseFormat: "json",
          responseSchema: proposalResponseSchema,
          promptTemplateVersion: "development-builder-format-retry-v1"
        });

        builderResult = repairResult;
        builderOutput = repairResult.results?.find(result => result.status === "completed")?.output;
        if (typeof builderOutput !== "string") {
          return Object.freeze({
            taskId,
            status: "builder-failed",
            reasonCode: repairResult.results?.[0]?.reasonCode ?? repairResult.reasonCode ?? "BUILDER_RETRY_FAILED",
            builder: repairResult,
            applied: false
          });
        }

        try {
          proposal = validateProposal(builderOutput, allowedPaths);
        } catch (repairError) {
          return Object.freeze({
            taskId,
            status: "invalid-proposal",
            reasonCode: repairError.code ?? "INVALID_PROPOSAL",
            reasonMessage: repairError.message,
            builder: builderResult,
            applied: false
          });
        }
      }

      // Free-tier cloud reviewers are allowed to receive public material only.
      // Sanitised or private repository context stays on local Qwen.
      if (dataClass !== "public") {
        return Object.freeze({
          taskId,
          status: "review-unavailable",
          reasonCode: "REMOTE_REVIEW_BLOCKED_FOR_NON_PUBLIC_DATA",
          builder: builderResult,
          proposal,
          applied: false
        });
      }

      const reviewer = providerLookup(providers, reviewerProviderId);
      if (!reviewer || reviewer.id === builder.id) {
        return Object.freeze({
          taskId,
          status: "review-unavailable",
          reasonCode: reviewer ? "INDEPENDENT_REVIEWER_REQUIRED" : "REVIEWER_NOT_ENABLED",
          builder: builderResult,
          proposal,
          applied: false
        });
      }
      if (reviewer.pricingMode === "metered" && policy.zeroSpend !== false) {
        return Object.freeze({
          taskId,
          status: "review-unavailable",
          reasonCode: "METERED_REVIEWER_BLOCKED",
          builder: builderResult,
          proposal,
          applied: false
        });
      }

      const reviewerCoordinator = makeSingleProviderCoordinator(reviewer, { ...policy, timeoutMs }, "public");
      const reviewerResult = await reviewerCoordinator.collaborate({
        taskId: taskId + "-review",
        task: [
          "You are the independent reviewer on a supervised development team.",
          "Review the proposed patch against the original objective and acceptance criteria.",
          "Return exactly one JSON object with keys: verdict, findings, requiredChanges.",
          "verdict must be approve or changes-requested.",
          "Do not claim tests were run. Do not execute or apply any proposed patch.",
          "Reject unsupported claims, missing tests, out-of-scope paths, or unsafe changes.",
          "For visual/UI changes, independently compare the proposal with the original work item designGuidance. Require navy navigation, a light canvas, original product icons and the correct product accent; reject invented products, generic icon placeholders or concept art presented as a real screenshot.",
          "Check all accessibility rules and screenshot evidence requirements in designGuidance.sharedDesign; reject proposals that ignore keyboard focus, semantic labels, contrast, reduced motion, responsive clipping, or claim mockups as verified screenshots."
        ].join("\n"),
        input: serialise({ workItem: JSON.parse(input), proposal }, "Review context"),
        dataClass: "public",
        responseFormat: "json",
        responseSchema: REVIEW_RESPONSE_SCHEMA,
        promptTemplateVersion: "development-reviewer-v1"
      });

      const reviewerOutput = reviewerResult.results?.find(result => result.status === "completed")?.output;
      if (typeof reviewerOutput !== "string") {
        return Object.freeze({
          taskId,
          status: "review-unavailable",
          reasonCode: reviewerResult.results?.[0]?.reasonCode ?? "REVIEW_FAILED",
          builder: builderResult,
          proposal,
          reviewer: reviewerResult,
          applied: false
        });
      }

      let review;
      try {
        review = validateReview(reviewerOutput);
      } catch (error) {
        return Object.freeze({
          taskId,
          status: "review-unavailable",
          reasonCode: error.code ?? "INVALID_REVIEW_FORMAT",
          builder: builderResult,
          proposal,
          reviewer: reviewerResult,
          applied: false
        });
      }

      return Object.freeze({
        taskId,
        status: review.verdict === "approve" ? "awaiting-owner-approval" : "changes-requested",
        builder: builderResult,
        proposal,
        reviewer: reviewerResult,
        review,
        applied: false
      });
    }
  });
}
