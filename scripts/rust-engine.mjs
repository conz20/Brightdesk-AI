import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJavaScriptFallback } from "./rust-engine-fallback.mjs";

const require = createRequire(import.meta.url);
const nativePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "native", "brightdesk_engine.node");
let native = null;
let nativeLoadFailure = null;
try {
  const candidate = require(nativePath);
  for (const name of ["engineInfo","normalizeEmbedding","cosineSimilarity","rankEmbeddings","chunkSource","analyzeSource"]) {
    if (typeof candidate[name] !== "function") throw new Error("Missing Node-API export: " + name);
  }
  native = candidate;
} catch (error) {
  nativeLoadFailure = error;
}
if (!native && process.env.BRIGHTDESK_REQUIRE_NATIVE_ENGINE === "1") {
  const error = new Error("Brightdesk native Rust engine is required but could not be loaded.");
  error.cause = nativeLoadFailure;
  throw error;
}
const fallback = createJavaScriptFallback();
const active = native || fallback;
export function engineInfo() {
  if (native) return { ...native.engineInfo(), native: true, fallback: false };
  return { ...fallback.engineInfo(), fallbackReason: nativeLoadFailure?.code || "NATIVE_MODULE_UNAVAILABLE" };
}
export const normalizeEmbedding = active.normalizeEmbedding;
export const cosineSimilarity = active.cosineSimilarity;
export const rankEmbeddings = active.rankEmbeddings;
export const chunkSource = active.chunkSource;
export const analyzeSource = active.analyzeSource;
