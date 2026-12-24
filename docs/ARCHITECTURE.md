# TRAVGame - Architecture

## Overview

| Piece | Location | Technology |
|---|---|---|
| Client | `src/`, `index.html`, `public/` | Vite (ESM) + `three@0.187.0` (pinned) |
| Server | `server/` | Node.js ESM + `ws` |
| Image | `Dockerfile` | Multi-stage: Node build -> Node runtime |
| CI | `.github/workflows/` | GitHub-hosted runners |

## Client

- `index.html` loads `src/main.js` as an ES module.
- `src/main.js` creates a minimal three.js scene: `WebGLRenderer`, `PerspectiveCamera`, `OrbitControls`, a ground plane and a placeholder cube.
- Animation uses `renderer.setAnimationLoop(...)`. There is **no post-processing chain**.
- `npm run build` outputs the static site to `dist/`.

## Server

`server/index.js` exposes:

- `GET /health` -> JSON `{ "ok": true, "service": "travgame-server", ... }`
- `WS /ws` -> echo room; valid JSON text messages are broadcast to all connected clients. Invalid JSON returns `{ "type": "error", "error": "invalid_json" }`. Non-text frames are rejected. Payloads are capped at 16 KiB.
- Static file serving from `dist/` (SPA fallback to `index.html`), used in the container.

Environment variables:

- `PORT` (default `3000`)
- `DIST_DIR` (default `<repo>/dist`)

## Container and registry

- The root `Dockerfile` is multi-stage: stage 1 runs `npm ci && npm run build`; stage 2 installs server production deps, copies `dist/`, and runs `node server/index.js` as the non-root `node` user on port 3000.
- `docker-compose.yml` is a local dev example (`docker compose up --build`).
- Images are published to GHCR: `ghcr.io/therealexv/travgame`.
  - tag `dev` for pushes to the `dev` branch
  - tag `prod` for pushes to `main`
  - tag `sha-<commit>` for every build

## Deployment

- Deployment is **pull-based**: a separate deployer on the target host pulls the image tags from GHCR. This repository intentionally has **no deploy job** in CI.
- Environments:
  - Dev game: https://dev.travgame.therealalexv.com (`dev` tag)
  - Prod game: https://game.travgame.therealalexv.com (`prod` tag)
  - Website (apex): https://travgame.therealalexv.com
- Related public services: AI agent at https://oc.therealalexv.com, plans/reviews at https://plans.therealalexv.com.

## Future game flow (not implemented in scaffold)

1. Viewer prompt is received (chat redemption or paid website credit).
2. Prompt is validated against character/time caps and queued.
3. An AI agent builds/updates the game in a sandboxed workspace.
4. Resulting build is published and served to viewers over the WebSocket-backed multiplayer server.
