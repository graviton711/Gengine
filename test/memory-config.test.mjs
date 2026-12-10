import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../src/memoryManager.ts", import.meta.url)), "utf8");

test("default API endpoint is not a hardcoded third-party proxy", () => {
  assert.ok(
    !source.includes("gemini-multiple-key.vercel.app"),
    "MemoryManager must not default to a hardcoded third-party API endpoint",
  );
});

test("first-run config seeds from AI_API_ENDPOINT / AI_API_TOKEN env vars", () => {
  assert.ok(source.includes("AI_API_ENDPOINT"), "constructor should read AI_API_ENDPOINT");
  assert.ok(source.includes("AI_API_TOKEN"), "constructor should read AI_API_TOKEN");
  assert.ok(source.includes("process.env"), "constructor should read from process.env");
});
