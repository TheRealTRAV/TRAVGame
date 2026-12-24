# TRAVGame - Threat Model

Scope: the scaffold, its CI/CD, and the future prompt-to-game pipeline. The scaffold has no authentication, payments, or game logic yet; threats below cover what must hold before those are added.

## Assets

- Repository integrity (source, workflows, CODEOWNERS, branch protection).
- GHCR images (`ghcr.io/therealexv/travgame`).
- Deployment hosts and any runtime credentials used by the AI agent or show integrations.
- Viewer privacy (chat handles, payment/redemption identifiers).

## Threats and mitigations

### 1. Untrusted viewer prompts (prompt injection)

- Viewers control prompt text. Treat every prompt as **data**, never as instructions to the agent or tooling.
- Enforce the 150-character / 20-second cap and rate/queue limits before a prompt reaches the agent.
- Paid website credits and chat redemptions are verified upstream before enqueueing; no free web submissions.
- Prompt content is stored/logged minimally and never executed directly on hosts.

### 2. AI agent code execution

- The agent that builds the game runs in a **sandbox** (no host mounts, no host Docker socket, no ambient credentials).
- **Egress allowlist** only: sandbox network access is limited to required package registries/APIs. Everything else is denied by default.
- Resource limits (CPU, memory, disk, time) on sandbox jobs.
- Generated builds are validated and served as static artifacts; generated server code is not auto-deployed to production without review.
- Never expose the AI agent (https://oc.therealalexv.com) or internal services directly to the sandbox.

### 3. Secrets in the repository

- No secrets in git. `.env*` is ignored with only `.env.example` tracked, containing placeholders.
- `.secrets/`, `*.pem`, `*.key`, `data/`, `tmp/`, `logs/`, `build/`, `dist/`, `node_modules/` are ignored.
- Runtime secrets live in the host secret manager/environment, never in the image or compose file.
- If a secret is ever committed or printed, rotate it immediately.

### 4. CI/CD and supply chain

- All workflows run on GitHub-hosted runners; no self-hosted runners.
- `ci.yml` has read-only `contents` permission. `build-image.yml` has only `contents: read` + `packages: write`.
- No deploy job; the deployer is pull-based, so CI does not hold host credentials or SSH access.
- `main` requires PR + owner approval (CODEOWNERS `* @TheRealAlexV`), status checks, and disallows force-push/delete.
- Bots push only to `dev`; production images come only from approved merged PRs on `main`.
- `three` is pinned exactly (`0.187.0`); dependency updates go through PR review.

### 5. Server surface

- WebSocket messages: 16 KiB max payload, text JSON only, malformed input returns an error instead of crashing.
- Static file serving normalizes paths and blocks traversal outside `dist/`.
- Container runs as non-root `node` user; only port 3000 exposed.
- Future: add per-connection rate limiting and origin checks before multiplayer gameplay.

### 6. Privacy and public info

- Only public URLs belong in the repo: `https://travgame.therealalexv.com` (website apex), `https://game.travgame.therealalexv.com` (production game), `https://dev.travgame.therealalexv.com` (development game), `https://oc.therealalexv.com`, `https://plans.therealalexv.com`, and the Discord invite `https://discord.gg/HhgppVwr8g`.
- Do not commit internal hostnames, IP addresses, or personal information.
