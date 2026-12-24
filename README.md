# TRAVGame

Scaffold for **TRAVGame**, the game from the **Vibe code with AlexV** show. Viewers send prompts to an AI agent that builds a web-based three.js multiplayer game.

> This repository currently contains only the scaffold and tooling. The game itself is built later by the AI agent from viewer prompts.

## Quick start

```bash
npm install        # client (three@0.187.0 + Vite)
npm run build      # builds client into dist/
cd server && npm install
node server/index.js   # serves dist/ + /health + /ws echo room on :3000
```

Local dev: `npm run dev` (Vite on :5173, proxies `/health` and `/ws` to :3000).

Docker (dev example):

```bash
docker compose up --build
```

## Public URLs

| Surface | URL |
|---|---|
| Website (apex) | https://travgame.therealalexv.com |
| Game - production | https://game.travgame.therealalexv.com |
| Game - development | https://dev.travgame.therealalexv.com |
| AI agent (OpenCode) | https://oc.therealalexv.com |
| Plans | https://plans.therealalexv.com |
| Discord | https://discord.gg/HhgppVwr8g |

## Docs

- [docs/GAME-BRIEF.md](docs/GAME-BRIEF.md) - show format, prompt rules, paid credits, multi-guest
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - client/server layout, images, deployment
- [docs/WORKFLOWS.md](docs/WORKFLOWS.md) - branches, review rules, CI/CD, bot identity
- [docs/THREAT-MODEL.md](docs/THREAT-MODEL.md) - untrusted prompts, sandboxing, secrets
- [docs/AGENTS.md](docs/AGENTS.md) - rules for agents working in this repo

## Repository layout

```
.
├── index.html              # Vite entry
├── src/                    # three.js client bootstrap
├── public/                 # static assets
├── server/                 # Node HTTP + WebSocket skeleton (ws)
├── docs/                   # show/architecture/workflow/security docs
├── .github/workflows/      # CI + GHCR image build
├── Dockerfile              # multi-stage: build client, run node server
├── docker-compose.yml      # local dev example
├── CODEOWNERS              # @TheRealAlexV owns everything
└── .env.example            # placeholder env vars only
```

## Ownership

All changes, including bot PRs, are owned by `@TheRealAlexV` and require owner approval (see [CODEOWNERS](CODEOWNERS) and [docs/WORKFLOWS.md](docs/WORKFLOWS.md)).
