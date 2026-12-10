# GEngine

[![GitHub stars](https://img.shields.io/github/stars/graviton711/Gengine?style=flat&color=yellow)](https://github.com/graviton711/Gengine/stargazers)
[![License: MIT](https://img.shields.io/github/license/graviton711/Gengine)](LICENSE)
[![Electron](https://img.shields.io/badge/Electron-30-blue)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)](https://www.typescriptlang.org/)

**Minimalist macOS-style desktop AI assistant for Windows** — Electron + React + Vite chat app with long-term memory, conversation history, Markdown/KaTeX rendering, and a configurable OpenAI-compatible API endpoint.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Development](#development)
- [Configuration](#configuration)
- [Production build](#production-build)
- [Tests](#tests)
- [Known limitations](#known-limitations)
- [License](#license)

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

There is intentionally **no default endpoint**: a fresh install starts unconfigured and asks you to link an endpoint before sending.

## Production build

```bash
npm run build   # Vite renderer + esbuild main/preload → dist/
npm run dist    # electron-builder → dist-app/ (NSIS installer + portable exe)
```

> **Windows prerequisite:** electron-builder extracts the winCodeSign cache, which contains symlinks. On a stock Windows install without Developer Mode (or elevation) that extraction fails with “A required privilege is not held by the client”. Enable **Settings → Privacy & security → For developers → Developer Mode**, then re-run `npm run dist`.

The output will be generated in the `dist-app` directory.

## Tests

```bash
node --test test/memory-config.test.mjs   # config-default regression tests
npx tsc --noEmit                          # typecheck
npm run build                             # production build
```

## Known limitations

- **Hardcoded model names.** Chat and embeddings requests use Gemini preview model names (`gemini-3.1-flash-lite-preview`, `gemini-2.0-flash-lite`, `gemini-embedding-2-preview` in `src/main.ts` / `src/memoryManager.ts`). Your endpoint must serve those exact model names (e.g. a Gemini-compatible gateway), or the models need editing in code.
- **Dependencies not yet modernized.** `npm audit` still reports vulnerabilities that require breaking major upgrades (Electron 30 / Vite 6 era tree). Non-breaking fixes are applied; major upgrades are left as tracked maintenance.
- **Renderer bundle size.** Vite warns the main chunk exceeds 500 kB minified; code-splitting is future work.

## License

MIT — see [LICENSE](LICENSE).
