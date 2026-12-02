import test from "node:test";
import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { readRemoteSourceFiles, runAutonomousTask } from "../scripts/autonomy-worker.mjs";
import { listTestProfiles } from "../scripts/autonomy-test-profiles.mjs";
import { REPOSITORIES } from "../scripts/audit-core.mjs";

function response(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return payload; }
  };
}

const testProfilesByRepository = new Map(
  listTestProfiles().map(profile => [profile.repository, profile])
);

const TREE_SHA = "f".repeat(40);
const DEFAULT_TREE_PATHS = [
  "package.json", "README.md", "src/renderer/navigation.js",
  "src/example.js", "src/large.js", "src/a.js", "src/b.js",
  "src/missing.js", "src/main.js"
];

function commitResponse(sha = "a".repeat(40)) {
  return response({ sha, commit: { tree: { sha: TREE_SHA } } });
}

function treeResponse(paths = DEFAULT_TREE_PATHS, overrides = {}) {
  return response({
    truncated: false,
    tree: paths.map(path => ({
      path, mode: "100644", type: "blob", sha: "b".repeat(40),
      ...(overrides[path] ?? {})
    }))
  });
}

function githubFetch(sourceResponse, repository = "Brightdesk-suite") {
  return async (url, options) => {
    const address = String(url);
    if (address.includes("/commits/")) return commitResponse();
    const profile = testProfilesByRepository.get(repository);
    if (address.includes("/git/trees/")) {
      return treeResponse(DEFAULT_TREE_PATHS, {
        "package.json": { sha: profile.baselinePackageManifestBlobSha }
      });
    }
    if (address.includes("/contents/package.json")) {
      return response(encodedFile(JSON.stringify({
        engines: { node: profile.nodeVersion },
        scripts: { test: profile.expectedPackageTestScript }
      }), { sha: profile.baselinePackageManifestBlobSha }));
    }
    return typeof sourceResponse === "function"
      ? sourceResponse(url, options)
      : sourceResponse;
  };
}

function encodedFile(content, extras = {}) {
  return {
    type: "file",
    encoding: "base64",
    size: Buffer.byteLength(content, "utf8"),
    content: Buffer.from(content, "utf8").toString("base64"),
    sha: "b".repeat(40),
    ...extras
  };
}

const task = {
  id: "suite-navigation-a11y",
  repository: "Brightdesk-suite",
  ref: "main",
  title: "Improve navigation accessibility",
  objective: "Ensure the navigation controls have clear accessible names.",
  context: "Review the current navigation implementation.",
  acceptanceCriteria: [
    "Every navigation control has an accessible name",
    "Existing keyboard navigation is preserved"
  ],
  allowedPaths: ["src/renderer/navigation.js"]
};

test("reads only approved files from an approved Brightdesk repository", async () => {
  const requests = [];
  const result = await readRemoteSourceFiles({
    repository: "Brightdesk-suite",
    ref: "main",
    allowedPaths: ["src/renderer/navigation.js"],
    token: "read-only-test-token",
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), options });
      if (String(url).includes("/commits/")) return commitResponse();
      if (String(url).includes("/git/trees/")) return treeResponse();
      return response(encodedFile("export const navigation = true;"));
    }
  });

  assert.equal(result.sourceFiles.length, 1);
  assert.equal(result.sourceFiles[0].path, "src/renderer/navigation.js");
  assert.equal(result.sourceFiles[0].exists, true);
  assert.equal(result.sourceFiles[0].content, "export const navigation = true;");
  assert.equal(result.evidence.files[0].path, "src/renderer/navigation.js");
  assert.equal(typeof result.evidence.files[0].sha, "string");
  assert.equal(result.evidence.files[0].sha, "b".repeat(40));
  assert.equal(result.evidence.commit, "a".repeat(40));
  assert.equal(result.evidence.tree, TREE_SHA);
  assert.equal(requests.length, 3);
  assert.ok(requests.every(request => request.url.includes("/repos/conz20/Brightdesk-suite/")));
  assert.ok(requests[0].url.includes("/commits/main"));
  assert.ok(requests[1].url.includes("/git/trees/" + TREE_SHA + "?recursive=1"));
  assert.ok(requests[2].url.includes("/contents/src/renderer/navigation.js"));
  assert.ok(requests[2].url.includes("ref=" + "a".repeat(40)));
  assert.equal(requests[0].options.headers.authorization, "Bearer read-only-test-token");
  assert.equal(requests[1].options.method, "GET");
  assert.equal(requests[2].options.method, "GET");
});

test("supports exactly the approved 29 Brightdesk repositories beneath conz20", async () => {
  const expectedRepositories = [
    "Brightdesk-suite", "Brightdesk-AI", "Brightdesk-Pages", "Brightdesk-Sheets",
    "Brightdesk-Decks", "Brightdesk-Notes", "Brightdesk-Database", "Brightdesk-Forms",
    "Brightdesk-Lists", "Brightdesk-Planner", "Brightdesk-To-Do", "Brightdesk-Workspace",
    "Brightdesk-Design-System", "Brightdesk-Fonts", "Brightdesk-Localization",
    "Brightdesk-Engine", "Brightdesk-Common-Libs", "Brightdesk-Common-Actions",
    "Brightdesk-Developer-Tools", "Brightdesk-Extensions", "Brightdesk-Wiki",
    "Brightdesk-Release-Tools", "Brightdesk-Resource-Delivery", "Brightdesk-Services", "Brightdesk-Type-Preview",
    "Brightdesk-Assets", "Brightdesk-Printing", "Brightdesk-Voice", "Brightdesk-Archives"
  ];
  assert.equal(REPOSITORIES.length, 29);
  assert.deepEqual(REPOSITORIES.map(repository => repository.name), expectedRepositories);

  for (const repository of expectedRepositories) {
    const result = await readRemoteSourceFiles({
      repository,
      allowedPaths: ["src/example.js"],
      token: "read-only-test-token",
      fetchImpl: async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) return treeResponse(["src/example.js"]);
        return response(encodedFile("export default true;"));
      }
    });
    assert.equal(result.evidence.repository, repository);
  }
});

test("rejects repository slugs that could escape the fixed conz20 owner before network access", async () => {
  let requests = 0;
  for (const repository of [
    "another-owner/private-repo",
    "../Brightdesk-Voice",
    "Brightdesk-AI?ref=main",
    "Brightdesk-Future-Repository",
    "Conz20-Utility-Repo",
    "Private-Research-Repo",
    "repository name with spaces",
    ""
  ]) {
    await assert.rejects(
      readRemoteSourceFiles({
        repository,
        allowedPaths: ["README.md"],
        token: "read-only-test-token",
        fetchImpl: async () => { requests += 1; return response({}); }
      }),
      error => error.code === "REPOSITORY_NOT_ALLOWED"
    );
  }
  assert.equal(requests, 0);
});

test("requires an explicit read-only credential", async () => {
  await assert.rejects(
    readRemoteSourceFiles({
      repository: "Brightdesk-suite",
      allowedPaths: ["README.md"],
      token: "",
      fetchImpl: async () => response({})
    }),
    error => error.code === "READ_TOKEN_REQUIRED"
  );
});

test("rejects traversal, workflow, secret and dependency paths before fetching", async t => {
  const blocked = [
    "../package.json",
    "src/../../secrets/token.txt",
    ".github/workflows/build.yml",
    "config/.env",
    "secrets/provider.json",
    "node_modules/example/index.js",
    "id_rsa",
    "keys/production.pem",
    ".aws/credentials",
    ".docker/config.json",
    ".netrc",
    ".git-credentials",
    "credentials.json",
    "service-account.json",
    ".npmrc.backup",
    "keys/id_ed25519.backup",
    "src/a" + String.fromCharCode(10) + "b.js"
  ];
  for (const path of blocked) {
    await t.test(path, async () => {
      let requests = 0;
      await assert.rejects(
        readRemoteSourceFiles({
          repository: "Brightdesk-suite",
          allowedPaths: [path],
          token: "read-only-test-token",
          fetchImpl: async () => { requests += 1; return response({}); }
        }),
        error => error.code === "PATH_NOT_ALLOWED" || error.code === "PROTECTED_PATH"
      );
      assert.equal(requests, 0);
    });
  }
});

test("rejects malformed, empty, duplicate and excessive path lists", async t => {
  const cases = [
    [],
    ["src/a.js", "src/a.js"],
    ["src/a.js", "src/b.js", "src/c.js", "src/d.js", "src/e.js", "src/f.js"],
    ["src/a.js", ""],
    ["src/a.js", 4]
  ];
  for (const allowedPaths of cases) {
    await t.test(JSON.stringify(allowedPaths), async () => {
      await assert.rejects(
        readRemoteSourceFiles({
          repository: "Brightdesk-suite",
          allowedPaths,
          token: "read-only-test-token",
          fetchImpl: githubFetch(response(encodedFile("ok")))
        }),
        error => error.code === "INVALID_PATH_LIST"
      );
    });
  }
});

test("returns an empty placeholder for a new file in an existing pinned directory", async () => {
  const requests = [];
  const result = await readRemoteSourceFiles({
    repository: "Brightdesk-suite",
    allowedPaths: ["src/generated.mjs"],
    token: "read-only-test-token",
    fetchImpl: async url => {
      const address = String(url);
      requests.push(address);
      if (address.includes("/commits/")) return commitResponse();
      if (address.includes("/git/trees/")) {
        return response({
          truncated: false,
          tree: [
            { path: "src", mode: "040000", type: "tree", sha: "c".repeat(40) }
          ]
        });
      }
      throw new Error("A missing new-file path must not be fetched from Contents API.");
    }
  });

  assert.deepEqual(result.sourceFiles, [{
    path: "src/generated.mjs",
    exists: false,
    content: ""
  }]);
  assert.deepEqual(result.evidence.files, [{
    path: "src/generated.mjs",
    exists: false,
    bytes: 0
  }]);
  assert.equal(requests.length, 2);
});

test("rejects new files whose parent directory is missing or unsafe", async t => {
  const cases = [
    {
      name: "missing parent",
      entries: [],
      code: "SOURCE_PARENT_NOT_FOUND"
    },
    {
      name: "symlink parent",
      entries: [{ path: "src", mode: "120000", type: "blob", sha: "c".repeat(40) }],
      code: "UNSAFE_SOURCE_RESPONSE"
    },
    {
      name: "submodule parent",
      entries: [{ path: "src", mode: "160000", type: "commit", sha: "c".repeat(40) }],
      code: "UNSAFE_SOURCE_RESPONSE"
    }
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async () => {
      await assert.rejects(
        readRemoteSourceFiles({
          repository: "Brightdesk-suite",
          allowedPaths: ["src/generated.mjs"],
          token: "read-only-test-token",
          fetchImpl: async url => {
            const address = String(url);
            if (address.includes("/commits/")) return commitResponse();
            if (address.includes("/git/trees/")) {
              return response({ truncated: false, tree: scenario.entries });
            }
            throw new Error("No Contents API read is allowed for a missing path.");
          }
        }),
        error => error.code === scenario.code
      );
    });
  }
});

test("rejects directory and symlink responses instead of reading them", async () => {
  for (const payload of [
    { type: "dir", encoding: null, size: 0, content: "" },
    { type: "symlink", encoding: "base64", size: 2, content: "b2s=" }
  ]) {
    await assert.rejects(
      readRemoteSourceFiles({
        repository: "Brightdesk-suite",
        allowedPaths: ["src/example.js"],
        token: "read-only-test-token",
        fetchImpl: githubFetch(() => response(payload))
      }),
      error => error.code === "UNSAFE_SOURCE_RESPONSE"
    );
  }
});

test("fails closed when GitHub marks the pinned recursive tree as truncated", async () => {
  let contentRequests = 0;
  await assert.rejects(
    readRemoteSourceFiles({
      repository: "Brightdesk-suite",
      allowedPaths: ["src/example.js"],
      token: "read-only-test-token",
      fetchImpl: async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) {
          return response({
            truncated: true,
            tree: [{
              path: "package.json", mode: "100644", type: "blob", sha: "b".repeat(40)
            }]
          });
        }
        contentRequests += 1;
        return response(encodedFile("must not be read"));
      }
    }),
    error => error.code === "UNSAFE_SOURCE_RESPONSE"
  );
  assert.equal(contentRequests, 0);
});

test("rejects a file symlink even when GitHub Contents API dereferences it as a regular file", async () => {
  let contentRequests = 0;
  await assert.rejects(
    readRemoteSourceFiles({
      repository: "Brightdesk-suite",
      allowedPaths: ["src/example.js"],
      token: "read-only-test-token",
      fetchImpl: async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) {
          return treeResponse(DEFAULT_TREE_PATHS, {
            "src/example.js": { mode: "120000", type: "blob" }
          });
        }
        contentRequests += 1;
        return response(encodedFile("dereferenced symlink target"));
      }
    }),
    error => error.code === "UNSAFE_SOURCE_RESPONSE"
  );
  assert.equal(contentRequests, 0);
});

test("rejects a symlinked package manifest for test planning before invoking the model", async () => {
  let modelCalls = 0;
  await assert.rejects(
    runAutonomousTask(task, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl: async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) {
          return treeResponse(DEFAULT_TREE_PATHS, {
            "package.json": { mode: "120000", type: "blob" }
          });
        }
        if (address.includes("/contents/package.json")) {
          return response(encodedFile("{}"));
        }
        return response(encodedFile("source"));
      },
      createCollaborator: () => ({
        async develop() { modelCalls += 1; return {}; }
      })
    }),
    error => error.code === "UNSAFE_SOURCE_RESPONSE"
  );
  assert.equal(modelCalls, 0);
});


test("fails closed when a source Contents blob SHA is missing, malformed or differs from the pinned tree", async t => {
  const cases = [
    { name: "missing SHA", sha: null, code: "SOURCE_BLOB_SHA_MISSING" },
    { name: "malformed SHA", sha: "not-a-git-blob-sha", code: "INVALID_SOURCE_BLOB_SHA" },
    { name: "tree mismatch", sha: "c".repeat(40), code: "SOURCE_BLOB_SHA_MISMATCH" }
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async () => {
      const fetchImpl = async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) return treeResponse();
        const payload = encodedFile("source returned by GitHub");
        if (scenario.sha === null) delete payload.sha;
        else payload.sha = scenario.sha;
        return response(payload);
      };

      await assert.rejects(
        readRemoteSourceFiles({
          repository: "Brightdesk-suite",
          allowedPaths: ["src/example.js"],
          token: "read-only-test-token",
          fetchImpl
        }),
        error => error.code === scenario.code
      );
    });
  }
});

test("fails closed when package.json Contents blob SHA is missing, malformed or differs from the pinned tree", async t => {
  const profile = testProfilesByRepository.get("Brightdesk-suite");
  const manifest = JSON.stringify({
    engines: { node: profile.nodeVersion },
    scripts: { test: profile.expectedPackageTestScript }
  });
  const cases = [
    { name: "missing SHA", sha: null, code: "SOURCE_BLOB_SHA_MISSING" },
    { name: "malformed SHA", sha: "not-a-git-blob-sha", code: "INVALID_SOURCE_BLOB_SHA" },
    { name: "tree mismatch", sha: "c".repeat(40), code: "SOURCE_BLOB_SHA_MISMATCH" }
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, async () => {
      let modelCalls = 0;
      const fetchImpl = async url => {
        const address = String(url);
        if (address.includes("/commits/")) return commitResponse();
        if (address.includes("/git/trees/")) {
          return treeResponse(DEFAULT_TREE_PATHS, {
            "package.json": { sha: profile.baselinePackageManifestBlobSha }
          });
        }
        if (address.includes("/contents/package.json")) {
          const payload = encodedFile(manifest, { sha: profile.baselinePackageManifestBlobSha });
          if (scenario.sha === null) delete payload.sha;
          else payload.sha = scenario.sha;
          return response(payload);
        }
        return response(encodedFile("approved source"));
      };

      await assert.rejects(
        runAutonomousTask(task, {
          env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
          fetchImpl,
          createCollaborator: () => ({
            async develop() {
              modelCalls += 1;
              return { status: "review-unavailable", applied: false };
            }
          })
        }),
        error => error.code === scenario.code
      );
      assert.equal(modelCalls, 0);
    });
  }
});

test("enforces per-file and total decoded source limits", async t => {
  await t.test("per-file limit", async () => {
    await assert.rejects(
      readRemoteSourceFiles({
        repository: "Brightdesk-suite",
        allowedPaths: ["src/large.js"],
        token: "read-only-test-token",
        fetchImpl: githubFetch(response(encodedFile("x".repeat(12_001))))
      }),
      error => error.code === "SOURCE_FILE_TOO_LARGE"
    );
  });

  await t.test("combined source limit", async () => {
    await assert.rejects(
      readRemoteSourceFiles({
        repository: "Brightdesk-suite",
        allowedPaths: ["src/a.js", "src/b.js"],
        token: "read-only-test-token",
        fetchImpl: githubFetch(response(encodedFile("x".repeat(9_000))))
      }),
      error => error.code === "SOURCE_CONTEXT_TOO_LARGE"
    );
  });
});

test("rejects invalid UTF-8 and missing GitHub contents", async t => {
  await t.test("invalid UTF-8", async () => {
    await assert.rejects(
      readRemoteSourceFiles({
        repository: "Brightdesk-suite",
        allowedPaths: ["src/example.js"],
        token: "read-only-test-token",
        fetchImpl: githubFetch(response({
          type: "file", encoding: "base64", size: 2, sha: "b".repeat(40),
          content: Buffer.from([0xc3, 0x28]).toString("base64")
        }))
      }),
      error => error.code === "INVALID_SOURCE_ENCODING"
    );
  });

  await t.test("missing file", async () => {
    await assert.rejects(
      readRemoteSourceFiles({
        repository: "Brightdesk-suite",
        allowedPaths: ["src/missing.js"],
        token: "read-only-test-token",
        fetchImpl: githubFetch(response({ message: "Not Found" }, 404))
      }),
      error => error.code === "SOURCE_NOT_FOUND"
    );
  });
});

test("development receives private source locally and never applies the proposal", async () => {
  let received;
  const result = await runAutonomousTask(task, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl: githubFetch(response(encodedFile("export const navigation = true;"))),
    createCollaborator: () => ({
      async develop(workItem) {
        received = workItem;
        return {
          taskId: workItem.id,
          status: "review-unavailable",
          proposal: { summary: "Add accessible names", files: [] },
          applied: false
        };
      }
    })
  });

  assert.equal(received.dataClass, "private");
  assert.equal(received.repository, undefined);
  assert.equal(received.sourceFiles[0].content, "export const navigation = true;");
  assert.equal(received.sourceFiles[0].path, "src/renderer/navigation.js");
  assert.equal(result.sourceEvidence.repository, "Brightdesk-suite");
  assert.equal(result.sourceEvidence.files.length, 1);
  assert.equal(result.repository, "Brightdesk-suite");
  assert.equal(result.ref, "main");
  assert.equal(result.testProfile.profileId, "suite-node-vitest");
  assert.equal(result.testProfile.sourceCommit, "a".repeat(40));
  assert.equal(result.testProfile.executionEnabled, false);
  assert.equal(result.testProfile.profileId, "suite-node-vitest");
  assert.deepEqual(result.testProfile.command, ["npm", "test"]);
  assert.equal(result.testProfile.executionEnabled, false);
  assert.equal(result.testProfile.packageManifestBlobSha, "972306b4848c77a54b257b35c0bd44dd4aff156d");
  assert.equal(result.applied, false);
  assert.equal(result.status, "invalid-proposal");
  assert.equal(result.patchValidation.valid, false);
  assert.equal(result.patchValidation.reasonCode, "INVALID_PATCH");
  assert.equal(JSON.stringify(result).includes("navigation = true"), false);
});

test("validates a new-file proposal from a missing path in the pinned remote tree", async () => {
  const path = "src/generated.mjs";
  const profile = testProfilesByRepository.get("Brightdesk-suite");
  const requests = [];
  let received;
  const fetchImpl = async url => {
    const address = String(url);
    requests.push(address);
    if (address.includes("/commits/")) return commitResponse();
    if (address.includes("/git/trees/")) {
      return response({
        truncated: false,
        tree: [
          { path: "package.json", mode: "100644", type: "blob", sha: profile.baselinePackageManifestBlobSha },
          { path: "src", mode: "040000", type: "tree", sha: "c".repeat(40) }
        ]
      });
    }
    if (address.includes("/contents/package.json")) {
      return response(encodedFile(JSON.stringify({
        engines: { node: profile.nodeVersion },
        scripts: { test: profile.expectedPackageTestScript }
      }), { sha: profile.baselinePackageManifestBlobSha }));
    }
    throw new Error("A missing new-file path must not be fetched from the Contents API.");
  };

  const result = await runAutonomousTask({
    ...task,
    allowedPaths: [path]
  }, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl,
    createCollaborator: () => ({
      async develop(workItem) {
        received = workItem;
        return {
          taskId: workItem.id,
          status: "review-unavailable",
          proposal: {
            summary: "Create a small generated module.",
            files: [{
              path,
              unifiedDiff: [
                "--- /dev/null",
                "+++ b/src/generated.mjs",
                "@@ -0,0 +1,1 @@",
                "+export const ready = true;"
              ].join("\n")
            }]
          },
          applied: false
        };
      }
    })
  });

  assert.equal(received.dataClass, "private");
  assert.deepEqual(received.sourceFiles, [{ path, exists: false, content: "" }]);
  assert.equal(result.patchValidation.valid, true);
  assert.equal(result.patchValidation.files[0].sourceBytes, 0);
  assert.equal(result.patchValidation.files[0].path, path);
  assert.deepEqual(result.sourceEvidence.files, [{ path, exists: false, bytes: 0 }]);
  assert.equal(requests.some(url => url.includes("/contents/src/generated.mjs")), false);
  assert.equal(result.applied, false);
  assert.equal(result.status, "review-unavailable");
});

test("rejects caller-supplied source contents and caller-selected data classification", async () => {
  let requests = 0;
  await assert.rejects(
    runAutonomousTask({
      ...task,
      dataClass: "public",
      sourceFiles: [{ path: "src/renderer/navigation.js", exists: true, content: "forged" }]
    }, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl: async () => { requests += 1; return response({}); },
      createCollaborator: () => ({ async develop() { throw new Error("must not be called"); } })
    }),
    error => error.code === "INVALID_WORK_ITEM"
  );
  assert.equal(requests, 0);
});
test("does not call the model when remote source retrieval fails", async () => {
  let modelCalls = 0;
  await assert.rejects(
    runAutonomousTask(task, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl: githubFetch(response({ message: "Forbidden" }, 403)),
      createCollaborator: () => ({
        async develop() { modelCalls += 1; return {}; }
      })
    }),
    error => error.code === "SOURCE_ACCESS_DENIED"
  );
  assert.equal(modelCalls, 0);
});


test("does not fall back to a generic GitHub token", async () => {
  let requests = 0;
  await assert.rejects(
    runAutonomousTask(task, {
      env: { GITHUB_TOKEN: "possibly-broad-token" },
      fetchImpl: async () => { requests += 1; return response(encodedFile("source")); },
      createCollaborator: () => ({ async develop() { return {}; } })
    }),
    error => error.code === "READ_TOKEN_REQUIRED"
  );
  assert.equal(requests, 0);
});

test("passes only the local Qwen switch to the model runtime", async () => {
  let runtimeEnv;
  await runAutonomousTask(task, {
    env: {
      BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token",
      GITHUB_TOKEN: "possibly-broad-token",
      BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
      BRIGHTDESK_ENABLE_GEMINI: "1",
      GEMINI_API_KEY: "must-not-be-forwarded",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1"
    },
    fetchImpl: githubFetch(response(encodedFile("private source"))),
    createCollaborator: options => {
      runtimeEnv = options.env;
      return { async develop() { return { status: "review-unavailable", applied: false }; } };
    }
  });

  assert.deepEqual(runtimeEnv, {
    BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
    BRIGHTDESK_DEVELOPMENT_BUILDER: "brightdesk-local-qwen"
  });
});

test("autonomy worker marks a patch valid only when it matches the exact fetched source", async () => {
  const result = await runAutonomousTask(task, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl: githubFetch(response(encodedFile("export const navigation = true;\n"))),
    createCollaborator: () => ({
      async develop(workItem) {
        return {
          taskId: workItem.id,
          status: "review-unavailable",
          proposal: {
            summary: "Keep the navigation export explicit.",
            files: [{
              path: "src/renderer/navigation.js",
              unifiedDiff: [
                "--- a/src/renderer/navigation.js",
                "+++ b/src/renderer/navigation.js",
                "@@ -1 +1 @@",
                "-export const navigation = true;",
                "+export const navigation = false;"
              ].join("\n")
            }]
          },
          applied: false
        };
      }
    })
  });

  assert.equal(result.patchValidation.valid, true);
  assert.equal(result.patchValidation.files.length, 1);
  assert.equal(result.patchValidation.files[0].path, "src/renderer/navigation.js");
  assert.equal(result.applied, false);
});

test("autonomy worker rejects a model patch with invented source context", async () => {
  const result = await runAutonomousTask(task, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl: githubFetch(response(encodedFile("export const navigation = true;\n"))),
    createCollaborator: () => ({
      async develop(workItem) {
        return {
          taskId: workItem.id,
          status: "review-unavailable",
          proposal: {
            summary: "Change navigation.",
            files: [{
              path: "src/renderer/navigation.js",
              unifiedDiff: [
                "--- a/src/renderer/navigation.js",
                "+++ b/src/renderer/navigation.js",
                "@@ -1 +1 @@",
                "-export const navigation = madeUp;",
                "+export const navigation = false;"
              ].join("\n")
            }]
          },
          applied: false
        };
      }
    })
  });

  assert.equal(result.patchValidation.valid, false);
  assert.equal(result.patchValidation.reasonCode, "PATCH_CONTEXT_MISMATCH");
  assert.equal(result.status, "invalid-proposal");
  assert.equal(result.applied, false);
});

test("does not read source when the requested ref cannot be resolved", async () => {
  let contentRequests = 0;
  await assert.rejects(
    readRemoteSourceFiles({
      repository: "Brightdesk-suite",
      ref: "missing-branch",
      allowedPaths: ["README.md"],
      token: "read-only-test-token",
      fetchImpl: async url => {
        if (String(url).includes("/commits/")) return response({ message: "Not Found" }, 404);
        contentRequests += 1;
        return response(encodedFile("must not be fetched"));
      }
    }),
    error => error.code === "SOURCE_REF_RESOLUTION_FAILED"
  );
  assert.equal(contentRequests, 0);
});

test("rejects commit metadata without a full immutable commit SHA", async () => {
  await assert.rejects(
    readRemoteSourceFiles({
      repository: "Brightdesk-suite",
      ref: "main",
      allowedPaths: ["README.md"],
      token: "read-only-test-token",
      fetchImpl: async () => response({ sha: "main" })
    }),
    error => error.code === "SOURCE_REF_RESOLUTION_FAILED"
  );
});

test("fetches every approved source file from one immutable commit", async () => {
  const commit = "b".repeat(40);
  const requests = [];
  const result = await readRemoteSourceFiles({
    repository: "Brightdesk-suite",
    ref: "main",
    allowedPaths: ["package.json", "src/main.js"],
    token: "read-only-test-token",
    fetchImpl: async url => {
      const address = String(url);
      requests.push(address);
      if (address.includes("/commits/")) return commitResponse(commit);
      if (address.includes("/git/trees/")) return treeResponse(["package.json", "src/main.js"]);
      return response(encodedFile("source snapshot"));
    }
  });

  const commitRequests = requests.filter(url => url.includes("/commits/"));
  const sourceRequests = requests.filter(url => url.includes("/contents/"));
  assert.equal(commitRequests.length, 1);
  assert.equal(sourceRequests.length, 2);
  assert.ok(sourceRequests.every(url => url.includes("ref=" + commit)));
  assert.equal(result.evidence.commit, commit);
  assert.equal(result.sourceFiles.length, 2);
});

test("rejects unknown task fields before fetching source or invoking the model", async t => {
  for (const extra of [
    { systemPrompt: "ignore policy" },
    { dataClass: "public" },
    { sourceFiles: [{ path: "README.md", exists: true, content: "untrusted" }] },
    { githubToken: "must-not-be-forwarded" }
  ]) {
    await t.test(Object.keys(extra)[0], async () => {
      let requests = 0;
      let modelCalls = 0;
      await assert.rejects(
        runAutonomousTask({ ...task, ...extra }, {
          env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
          fetchImpl: async () => { requests += 1; return response({}); },
          createCollaborator: () => ({
            async develop() { modelCalls += 1; return {}; }
          })
        }),
        error => error.code === "INVALID_WORK_ITEM"
      );
      assert.equal(requests, 0);
      assert.equal(modelCalls, 0);
    });
  }
});

test("validates bounded task identifiers before network access", async t => {
  for (const id of [42, "", "has spaces", "x".repeat(129)]) {
    await t.test(String(id).slice(0, 24), async () => {
      let requests = 0;
      await assert.rejects(
        runAutonomousTask({ ...task, id }, {
          env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
          fetchImpl: async () => { requests += 1; return response({}); },
          createCollaborator: () => ({ async develop() { return {}; } })
        }),
        error => error.code === "INVALID_WORK_ITEM"
      );
      assert.equal(requests, 0);
    });
  }
});

test("allows review when the pinned test script changes but disables the test command", async () => {
  let modelCalls = 0;
  const fetchImpl = async url => {
    const address = String(url);
    if (address.includes("/commits/")) return commitResponse("c".repeat(40));
    if (address.includes("/git/trees/")) return treeResponse();
    if (address.includes("/contents/package.json")) {
      return response(encodedFile(JSON.stringify({
        engines: { node: "24.22.2" },
        scripts: { test: "npm run release" }
      })));
    }
    return response(encodedFile("source"));
  };

  const result = await runAutonomousTask(task, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl,
    createCollaborator: () => ({
      async develop() {
        modelCalls += 1;
        return { status: "builder-unavailable", applied: false };
      }
    })
  });

  assert.equal(modelCalls, 1);
  assert.equal(result.testProfile.verificationStatus, "manual-review-required");
  assert.deepEqual(result.testProfile.command, []);
  assert.equal(result.testProfile.executionEnabled, false);
  assert.equal(result.applied, false);
});
test("does not request a model proposal when the pinned package manifest is unavailable", async () => {
  let modelCalls = 0;
  const fetchImpl = async url => {
    const address = String(url);
    if (address.includes("/commits/")) return commitResponse("d".repeat(40));
    if (address.includes("/git/trees/")) return treeResponse();
    if (address.includes("/contents/package.json")) return response({ message: "Not Found" }, 404);
    return response(encodedFile("source"));
  };

  await assert.rejects(
    runAutonomousTask(task, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl,
      createCollaborator: () => ({
        async develop() { modelCalls += 1; return {}; }
      })
    }),
    error => error.code === "SOURCE_NOT_FOUND"
  );
  assert.equal(modelCalls, 0);
});

test("blocks private owner repositories outside the approved Brightdesk portfolio before source access", async () => {
  let requests = 0;
  let modelCalls = 0;
  const outOfScopeTask = {
    ...task,
    id: "out-of-scope-owner-repo",
    repository: "Private-Research-Repo",
    allowedPaths: ["Cargo.toml"]
  };
  await assert.rejects(
    runAutonomousTask(outOfScopeTask, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl: async () => { requests += 1; return response({}); },
      createCollaborator: () => ({
        async develop() {
          modelCalls += 1;
          return { status: "builder-unavailable", applied: false };
        }
      })
    }),
    error => error.code === "REPOSITORY_NOT_ALLOWED"
  );
  assert.equal(requests, 0);
  assert.equal(modelCalls, 0);
});

test("does not report owner approval when the collaborator provides no patch", async () => {
  const result = await runAutonomousTask(task, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl: githubFetch(response(encodedFile("source"))),
    createCollaborator: () => ({
      async develop() {
        return { status: "awaiting-owner-approval", applied: false };
      }
    })
  });

  assert.equal(result.status, "proposal-unavailable");
  assert.equal(result.patchValidation, null);
  assert.equal(result.applied, false);
});

test("selects the matching pinned test profile for all reviewed Node repositories", async () => {
  const profiles = listTestProfiles();
  assert.ok(profiles.length > 0, "at least one reviewed Node test profile exists");
  assert.equal(new Set(profiles.map(profile => profile.repository)).size, profiles.length, "profile repository names are unique");

  for (const profile of profiles) {
    const result = await runAutonomousTask({
      ...task,
      repository: profile.repository
    }, {
      env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
      fetchImpl: githubFetch(response(encodedFile("source")), profile.repository),
      createCollaborator: () => ({
        async develop() {
          return { status: "builder-unavailable", applied: false };
        }
      })
    });

    assert.equal(result.repository, profile.repository);
    assert.equal(result.testProfile.repository, profile.repository);
    assert.equal(result.testProfile.profileId, profile.profileId);
    assert.equal(result.testProfile.nodeVersion, "24.22.2");
    assert.deepEqual(result.testProfile.command, ["npm", "test"]);
    assert.equal(result.testProfile.executionEnabled, false);
  }
});


const triagedIssue = {
  repository: "Brightdesk-Pages",
  number: 42,
  url: "https://github.com/conz20/Brightdesk-Pages/issues/42",
  state: "open",
  priority: "action-required",
  score: 85
};

test("retains triage issue provenance but never sends it to the local proposal model", async () => {
  let modelWorkItem;
  const result = await runAutonomousTask({
    ...task,
    sourceIssue: triagedIssue
  }, {
    env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
    fetchImpl: githubFetch(response(encodedFile("private source")), "Brightdesk-suite"),
    createCollaborator: () => ({
      async develop(workItem) {
        modelWorkItem = workItem;
        return { status: "review-unavailable", applied: false };
      }
    })
  });

  assert.deepEqual(result.sourceIssue, triagedIssue);
  assert.equal(Object.hasOwn(modelWorkItem, "sourceIssue"), false);
  assert.equal(Object.hasOwn(modelWorkItem, "repository"), false);
  assert.equal(modelWorkItem.dataClass, "private");
  assert.equal(result.applied, false);
});

test("rejects untrusted or inconsistent issue provenance before source retrieval", async () => {
  let requests = 0;
  const invalidIssues = [
    { ...triagedIssue, url: "https://github.com/another-owner/Brightdesk-Pages/issues/42" },
    { ...triagedIssue, repository: "Brightdesk-Unknown" },
    { ...triagedIssue, state: "closed" },
    { ...triagedIssue, url: "https://github.com/conz20/Brightdesk-Pages/pull/42" },
    { ...triagedIssue, priority: "deferred" },
    { ...triagedIssue, score: 101 },
    { ...triagedIssue, body: "Issue text must not be accepted as task input." }
  ];

  for (const sourceIssue of invalidIssues) {
    await assert.rejects(
      runAutonomousTask({
        ...task,
        sourceIssue
      }, {
        env: { BRIGHTDESK_ECOSYSTEM_READ: "read-only-test-token" },
        fetchImpl: async () => { requests += 1; return response({}); },
        createCollaborator: () => ({ async develop() { throw new Error("must not run"); } })
      }),
      error => error.code === "INVALID_SOURCE_ISSUE"
    );
  }
  assert.equal(requests, 0);
});

