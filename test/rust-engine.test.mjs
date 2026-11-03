import test from "node:test";
import assert from "node:assert/strict";
import {engineInfo,normalizeEmbedding,cosineSimilarity,rankEmbeddings,chunkSource,analyzeSource} from "./rust-engine.mjs";
test("loads the direct Node-API engine",()=>{const info=engineInfo();assert.equal(info.engine,"Brightdesk Rust Native Engine");assert.equal(info.nodeApiVersion,8);assert.ok(info.capabilities.includes("vector-ranking"));});
test("normalizes and validates external provider vectors",()=>{const v=normalizeEmbedding([3,4]);assert.ok(Math.abs(v[0]-0.6)<1e-10);assert.throws(()=>normalizeEmbedding([0,0]),/non-zero/i);});
test("computes cosine similarity and stable candidate ranks",()=>{assert.equal(cosineSimilarity([1,0],[2,0]),1);assert.deepEqual(rankEmbeddings([1,0],[[0,1],[1,0],[2,0]]).map(x=>x.index),[1,2,0]);});
test("chunks UTF-8 safely and analyses repo manifest source",()=>{const s="🦀".repeat(100),c=chunkSource(s,128);assert.equal(c.join(""),s);assert.ok(c.every(x=>Buffer.byteLength(x)<=128));assert.equal(analyzeSource("one two\nthree").tokenCount,3);});
