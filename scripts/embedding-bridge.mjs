import { normalizeEmbedding, rankEmbeddings } from "./rust-engine.mjs";
function asVector(value){if(!Array.isArray(value)&&!ArrayBuffer.isView(value))throw new TypeError("Embedding provider must return a number array or typed array.");return Array.from(value,Number);}
export function createEmbeddingBridge(provider){
 if(!provider||typeof provider.embed!=="function")throw new TypeError("An embedding provider with async embed(text) is required.");
 return Object.freeze({
  async embed(text){if(typeof text!=="string")throw new TypeError("Embedding input must be text.");return normalizeEmbedding(asVector(await provider.embed(text,{purpose:"document"})));},
  async rank(query,candidates,limit){if(typeof query!=="string"||!Array.isArray(candidates)||candidates.some(x=>typeof x!=="string"))throw new TypeError("Ranking requires a text query and text candidates.");const[v,...vectors]=await Promise.all([provider.embed(query,{purpose:"query"}),...candidates.map(x=>provider.embed(x,{purpose:"document"}))]);return rankEmbeddings(normalizeEmbedding(asVector(v)),vectors.map(asVector),limit);}
 });
}
