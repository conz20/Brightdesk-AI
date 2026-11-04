import test from "node:test";
import assert from "node:assert/strict";
import {createEmbeddingBridge} from "../scripts/embedding-bridge.mjs";
test("passes any injected provider through Rust normalization",async()=>{const b=createEmbeddingBridge({async embed(t){return t==="q"?[3,4]:[0,1];}});const v=await b.embed("q");assert.ok(Math.abs(v[0]-0.6)<1e-10);});
test("ranks candidate vectors using Rust",async()=>{const b=createEmbeddingBridge({async embed(t){return({q:[1,0],near:[1,0],side:[0,1]})[t];}});assert.deepEqual((await b.rank("q",["side","near"])).map(x=>x.index),[1,0]);});
test("requires an explicit provider adapter",()=>{assert.throws(()=>createEmbeddingBridge(null),TypeError);});

test("passes query and document purposes to an embedding provider", async () => {
  const seen = [];
  const bridge = createEmbeddingBridge({
    async embed(text, options) {
      seen.push({ text, purpose: options?.purpose });
      return text === "query" ? [1, 0] : [0, 1];
    }
  });
  await bridge.embed("a standalone document");
  await bridge.rank("query", ["candidate code"]);
  assert.deepEqual(seen, [
    { text: "a standalone document", purpose: "document" },
    { text: "query", purpose: "query" },
    { text: "candidate code", purpose: "document" }
  ]);
});
