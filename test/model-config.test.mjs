import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const main = read("../src/main.ts");
const memory = read("../src/memoryManager.ts");
const app = read("../src/renderer/App.tsx");
const chat = read("../src/renderer/components/ChatInterface.tsx");

test("no shutdown Gemini preview model names remain in main or memory code", () => {
  for (const stale of ["gemini-3.1-flash-lite-preview", "gemini-2.0-flash-lite", "gemini-embedding-2-preview"]) {
    assert.ok(!main.includes(stale), `main.ts still contains ${stale}`);
    assert.ok(!memory.includes(stale), `memoryManager.ts still contains ${stale}`);
  }
});

test("defaults are the current Google-recommended model names", () => {
  assert.ok(memory.includes("gemini-3.8-flash"), "chat default should be gemini-3.8-flash");
  assert.ok(memory.includes("gemini-3.5-flash-lite"), "extraction default should be gemini-3.5-flash-lite");
  assert.ok(memory.includes("gemini-embedding-2"), "embedding default should be gemini-embedding-2");
});

test("models seed from env and persist in saved config fields", () => {
  for (const envName of ["AI_CHAT_MODEL", "AI_EXTRACTION_MODEL", "AI_EMBEDDING_MODEL"]) {
    assert.ok(memory.includes(envName), `memoryManager should read ${envName}`);
  }
  for (const field of ["chatModel", "extractionModel", "embeddingModel"]) {
    assert.ok(memory.includes(field), `memoryManager config should carry ${field}`);
  }
});

test("chat and extraction requests use configured models, embeddings use configured model", () => {
  assert.ok(main.includes("config.chatModel"), "main chat request should use config.chatModel");
  assert.ok(main.includes("config.extractionModel"), "extraction request should use config.extractionModel");
  assert.ok(memory.includes("embeddingModel"), "embedding request should use configured embeddingModel");
});

test("settings UI and App config types carry the model fields", () => {
  assert.ok(chat.includes("chatModel"), "ChatInterface settings should expose chatModel");
  assert.ok(chat.includes("embeddingModel"), "ChatInterface settings should expose embeddingModel");
  assert.ok(app.includes("chatModel"), "App.tsx electron API config type should carry chatModel");
});
