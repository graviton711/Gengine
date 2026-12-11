# GEngine

[![GitHub stars](https://img.shields.io/github/stars/graviton711/Gengine?style=flat&color=yellow)](https://github.com/graviton711/Gengine/stargazers)
[![License: MIT](https://img.shields.io/github/license/graviton711/Gengine)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-30-blue)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](https://www.typescriptlang.org/)

GEngine is a minimalist, macOS-style desktop AI assistant for Windows, built with Electron, React, and Vite. It keeps long-term memory and conversation history, renders Markdown and KaTeX, and sends chat requests to an OpenAI-compatible endpoint that you configure.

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

Download the portable build and run it. No installer or admin rights needed:

```powershell
curl.exe -L -o "$env:LOCALAPPDATA\GEngine.exe" "https://github.com/graviton711/Gengine/releases/download/v1.0.0/GEngine%201.0.0.exe"; & "$env:LOCALAPPDATA\GEngine.exe"
```

For an installer with shortcuts and an uninstall entry, download `GEngine Setup 1.0.0.exe` from the [v1.0.0 release](https://github.com/graviton711/Gengine/releases/tag/v1.0.0) and run it. The builds are not code-signed, so SmartScreen may warn the first time you run them.

### Uninstall (Windows)

These commands stop the app, remove the exe, and delete all saved data (config, memories, and history under `%APPDATA%\gengine-fluent`):

Portable build:

```powershell
Stop-Process -Name GEngine -Force -ErrorAction SilentlyContinue; Remove-Item "$env:LOCALAPPDATA\GEngine.exe" -Force; Remove-Item "$env:APPDATA\gengine-fluent" -Recurse -Force
```

Installer build (runs the NSIS uninstaller silently, then removes leftover app data):

```powershell
& "$env:LOCALAPPDATA\Programs\GEngine\Uninstall GEngine.exe" /S; Start-Sleep -Seconds 2; Remove-Item "$env:APPDATA\gengine-fluent" -Recurse -Force
```

From a clone, `powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1` does both (`-WhatIf` previews every removal). Back up `%APPDATA%\gengine-fluent` first if you want to keep your settings and history, because clean uninstall deletes that folder.

After installing, open Settings and set your API endpoint and token, or seed them via `.env` before first launch (see [Configuration](#configuration)).

## Features

The chat view uses memoized React components and Framer Motion transitions. Replies render as Markdown with GFM tables, KaTeX math, and syntax-highlighted code blocks. A QuickLook-style reader surface shows documents alongside the chat, and conversation history persists in a sidebar backed by `src/historyManager.ts`.

Memory works through `src/memoryManager.ts` and `src/main.ts`: conversations are summarized into facts, embedded, and relevant facts are injected into the system prompt on later turns. The API endpoint and token are yours to set in Settings. No endpoint or model is hardcoded.

## Requirements

- Windows (the packaged build targets Windows NSIS + portable)
- Node.js 20+ (Vite 6 requires Node ^18 || ≥20) and npm

## Development

Install dependencies:

```bash
npm install
```

Optional first-run seed: copy `.env.example` to `.env` and fill in your endpoint and token (see [Configuration](#configuration)). The Settings screen works without it.

Start the app (Vite dev server on port 5173 + Electron):

```bash
npm run start
```

## Configuration

GEngine talks to any OpenAI-compatible gateway exposing `POST /chat/completions` and `POST /embeddings`. Two ways to set it:

1. In-app Settings: open the chat menu, set Endpoint and Access Token, then choose Sync Link. The app saves these to `config.json` in its data folder (`%APPDATA%\gengine-fluent` on Windows) and reuses them on every launch.
2. `.env` seed, first run only: set `AI_API_ENDPOINT` and `AI_API_TOKEN` (see `.env.example`). They are used only when no saved config exists yet. After that, Settings win.

Model names are configurable too. Settings has separate fields for the chat model, the background fact-extraction model, and the embedding model. The `.env` equivalents are `AI_CHAT_MODEL`, `AI_EXTRACTION_MODEL`, and `AI_EMBEDDING_MODEL`. The defaults are current stable Gemini names (`gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-embedding-2`, per Google's deprecations page in Dec 2026). Point them at whatever model names your endpoint serves.

A fresh install has no endpoint configured. The app asks you to link one before it can send a message.

## Production build

```bash
npm run build   # Vite renderer + esbuild main/preload → dist/
npm run dist    # electron-builder → dist-app/ (NSIS installer + portable exe)
```

> Windows prerequisite: electron-builder extracts the winCodeSign cache, which contains symlinks. On a stock Windows install without Developer Mode (or elevation) that extraction fails with `A required privilege is not held by the client`, leaving 0-byte stubs. Either run `npm run repair-cache` first (replaces those stubs with copies of their targets in your local cache), or enable **Settings → Privacy & security → For developers → Developer Mode**, then run `npm run dist`.

electron-builder writes the installer and portable exe to `dist-app/`.

## Tests

```bash
node --test test/model-config.test.mjs test/memory-config.test.mjs   # config/model regression tests
npx tsc --noEmit                          # typecheck
npm run build                             # production build
```

## Known limitations

- Embeddings requests send a Gemini-native body (`{ content: { parts: [{ text }] } }`). Your gateway has to accept that shape on `/embeddings`. Chat completion bodies use the standard OpenAI shape. Model names are configurable in Settings; the body shape is not.
- The builds are not code-signed. SmartScreen may warn when you run the installer or portable exe.
- `package.json` overrides pin `tar`, `katex`, `@electron/asar`, `@electron/universal`, `minimatch`, `rimraf`, and `glob` to patched versions inside electron-builder's dependency chain. Revisit them when electron-builder updates its own pins. `npm audit` currently reports zero vulnerabilities.

## License

MIT. See [LICENSE](LICENSE).
