#!/usr/bin/env node
// Repair electron-builder's winCodeSign cache on Windows machines without
// Developer Mode: extracting the cache archive fails to create two darwin
// symlinks (libcrypto.dylib / libssl.dylib -> their .1.0.0.dylib targets)
// because symlink creation needs a privilege stock Windows accounts lack.
// The failed entries remain as 0-byte files; electron-builder then aborts.
// This script replaces those stubs with plain copies of their targets
// (the darwin libs are unused when packaging for Windows).
//
// Usage: npm run repair-cache   (then: npm run dist)

import { copyFileSync, existsSync, readdirSync, statSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function cacheRoot() {
  if (process.env.ELECTRON_BUILDER_CACHE) return join(process.env.ELECTRON_BUILDER_CACHE, "winCodeSign");
  if (process.platform === "win32") {
    const localAppData = process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local");
    return join(localAppData, "electron-builder", "Cache", "winCodeSign");
  }
  if (process.platform === "darwin") return join(homedir(), "Library", "Caches", "electron-builder", "winCodeSign");
  return join(homedir(), ".cache", "electron-builder", "winCodeSign");
}

const PAIRS = [
  ["libcrypto.dylib", "libcrypto.1.0.0.dylib"],
  ["libssl.dylib", "libssl.1.0.0.dylib"],
];

const root = cacheRoot();
if (!existsSync(root)) {
  console.log(`[repair-cache] no winCodeSign cache at ${root} — nothing to repair (it will be created on first dist).`);
  process.exit(0);
}

let repaired = 0;
let skipped = 0;
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const libDir = join(root, entry.name, "darwin", "10.12", "lib");
  if (!existsSync(libDir)) continue;
  for (const [linkName, targetName] of PAIRS) {
    const dst = join(libDir, linkName);
    const src = join(libDir, targetName);
    if (!existsSync(src) || statSync(src).size === 0) continue;
    if (existsSync(dst)) {
      if (lstatSync(dst).isSymbolicLink()) { skipped++; continue; }
      if (statSync(dst).size > 0) { skipped++; continue; }
    }
    copyFileSync(src, dst);
    repaired++;
    console.log(`[repair-cache] repaired ${entry.name}/${linkName} <- ${targetName}`);
  }
}
console.log(`[repair-cache] done: ${repaired} repaired, ${skipped} already healthy (cache: ${root})`);
