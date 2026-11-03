import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require=createRequire(import.meta.url);
const nativePath=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..","native","brightdesk_engine.node");
let native;
try{native=require(nativePath);}catch(cause){const error=new Error('Brightdesk Rust Native Engine is unavailable. Run "npm run native:build" with Rust 1.99.1 installed.');error.code="BRIGHTDESK_NATIVE_ENGINE_UNAVAILABLE";error.cause=cause;throw error;}
for(const name of ["engineInfo","normalizeEmbedding","cosineSimilarity","rankEmbeddings","chunkSource","analyzeSource"])if(typeof native[name]!=="function")throw new Error("Missing Node-API export: "+name);
export const {engineInfo,normalizeEmbedding,cosineSimilarity,rankEmbeddings,chunkSource,analyzeSource}=native;
