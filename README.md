# GEngine

[![GitHub stars](https://img.shields.io/github/stars/graviton711/Gengine?style=flat&color=yellow)](https://github.com/graviton711/Gengine/stargazers)
[![License: MIT](https://img.shields.io/github/license/graviton711/Gengine)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-30-blue)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](https://www.typescriptlang.org/)

**Minimalist macOS-style desktop AI assistant for Windows** — Electron + React + Vite chat app with long-term memory, conversation history, Markdown/KaTeX rendering, and a configurable OpenAI-compatible API endpoint.

## Table of Contents

- [Install (Windows)](#install-windows)
  - [Uninstall (Windows)](#uninstall-windows)
- [Features](#features)
- [Requirements](#requirements)
- [Development](#development)
- [Configuration](#configuration)
- [Production build](#production-build)
- [Tests](#tests)
- [Known limitations](#known-limitations)
- [License](#license)

## Install (Windows)

One command — download the portable build and run it (no installer, no admin):

```powershell
curl.exe -L -o "$env:LOCALAPPDATA\GEngine.exe" "https://github.com/graviton711/Gengine/releases/download/v1.0.0/GEngine%201.0.0.exe"; & "$env:LOCALAPPDATA\GEngine.exe"
```

Prefer a proper installer (shortcuts, uninstall entry)? Download `GEngine Setup 1.0.0.exe` from the [v1.0.0 release](https://github.com/graviton711/Gengine/releases/tag/v1.0.0) and run it. Builds are unsigned, so SmartScreen may warn on first run.

### Uninstall (Windows)

Clean removal — app exe, shortcuts, and all saved data (endpoint/token config, memories, conversation history in `%APPDATA%\gengine-fluent`):

Portable build:

```powershell
Stop-Process -Name GEngine -Force -ErrorAction SilentlyContinue; Remove-Item "$env:LOCALAPPDATA\GEngine.exe" -Force; Remove-Item "$env:APPDATA\gengine-fluent" -Recurse -Force
```

Installer build (runs the NSIS uninstaller silently, then removes leftover app data):

```powershell
& "$env:LOCALAPPDATA\Programs\GEngine\Uninstall GEngine.exe" /S; Start-Sleep -Seconds 2; Remove-Item "$env:APPDATA\gengine-fluent" -Recurse -Force
```

From a clone, `powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1` does all of the above for either build (`-WhatIf` previews every removal). Back up `%APPDATA%\gengine-fluent` first if you want to keep your config/memories — clean uninstall deletes it.

Then open Settings in the app and set your API endpoint + token (or seed them via `.env` before first launch — see [Configuration](#configuration)).

## Features

- **Chat interface** — memoized React components for fluid, zero-lag interaction, built with Framer Motion window transitions.
- **Long-term memory** — conversations are summarized into facts, embedded, and re-injected into the system prompt on later turns (`src/memoryManager.ts`, `src/main.ts`).
- **Conversation history** — persistent history library with a sidebar (`src/historyManager.ts`, `ConversationSidebar`).
- **Rich rendering** — Markdown with GFM tables, KaTeX math, and syntax highlighting in replies.
- **Document reader mode** — QuickLook-style surface for reading documents alongside chat.
- **Bring your own endpoint** — the API base URL and token are yours to set in Settings; nothing is hardcoded.

## Requirements

- Windows (the packaged build targets Windows NSIS + portable)
- Node.js 20+ (Vite 6 requires Node ^18 || ≥20) and npm

## Development

Install dependencies:

```bash
npm install
```

Optional first-run seed — copy `.env.example` to `.env` and fill in your endpoint and token (see [Configuration](#configuration)). The in-app Settings work without it.

Start the app (Vite dev server on port 5173 + Electron):

```bash
npm run start
```

## Configuration

GEngine talks to any OpenAI-compatible gateway exposing `POST /chat/completions` and `POST /embeddings`. Two ways to set it:

1. **In-app Settings** — open the chat menu → Endpoint / Access Token → Sync Link. Saved to `config.json` in the app's userData folder (`%APPDATA%/GEngine/` on Windows) and used on every following launch.
2. **`.env` seed (first run only)** — set `AI_API_ENDPOINT` and `AI_API_TOKEN` (see `.env.example`). They seed the configuration only when no saved config exists yet; Settings remain the source of truth afterwards.

**Models are configurable too.** Settings expose separate fields for the chat model, the background fact-extraction model, and the embedding model; `.env` equivalents are `AI_CHAT_MODEL`, `AI_EXTRACTION_MODEL`, and `AI_EMBEDDING_MODEL`. Defaults are current stable Gemini names (`gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-embedding-2` per Google's deprecations page, Dec 2026) — point them at whatever model names your endpoint serves.

There is intentionally **no default endpoint**: a fresh install starts unconfigured and asks you to link an endpoint before sending.

## Production build

```bash
npm run build   # Vite renderer + esbuild main/preload → dist/
npm run dist    # electron-builder → dist-app/ (NSIS installer + portable exe)
```

> **Windows prerequisite:** electron-builder extracts the winCodeSign cache, which contains symlinks. On a stock Windows install without Developer Mode (or elevation) that extraction fails with “A required privilege is not held by the client”, leaving 0-byte stubs. Either run `npm run repair-cache` first (replaces those stubs with copies of their targets in your local cache), or enable **Settings → Privacy & security → For developers → Developer Mode**, then run `npm run dist`.

The output will be generated in the `dist-app` directory.

## Tests

```bash
node --test test/model-config.test.mjs test/memory-config.test.mjs   # config/model regression tests
npx tsc --noEmit                          # typecheck
npm run build                             # production build
```

## Known limitations

- **Embedding request shape.** Embeddings requests send the Gemini-native `{ content: { parts: [{ text }] } }` body; your gateway must accept that shape on `/embeddings` (chat completion bodies are standard OpenAI shape). Model *names* are configurable in Settings; the body shape is not.
- **Unsigned builds.** No code-signing certificate is configured, so SmartScreen may warn when running the installer or portable exe.
- **Pinned dependency overrides.** `package.json` `overrides` pin `tar`, `katex`, `@electron/asar`, `@electron/universal`, `minimatch`, `rimraf`, and `glob` to patched versions inside electron-builder's chain. Revisit them when electron-builder updates its own pins; `npm audit` currently reports zero vulnerabilities.

## License

MIT — see [LICENSE](LICENSE).
