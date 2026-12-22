# TRAVGame - Workflows

## Branches

| Branch | Purpose | Who pushes | Deploys to |
|---|---|---|---|
| `main` | Production; default branch | Only via merged PR | Prod (image tag `prod`) |
| `dev` | Integration branch | Humans and the automation bot | Dev (image tag `dev`) |
| feature branches | Short-lived work | Humans/agents | None; open PR |

## Branch protection intent

Configure in GitHub repository rulesets (not stored in repo code):

### `main`

- Pull request required before merging; no direct pushes.
- **1 approval required from `@TheRealAlexV`** (CODEOWNERS covers `*`).
- All conversations must be resolved.
- Required status checks: CI workflow jobs (`Client (test + build)`, `Server (test)`).
- No force-push, no branch deletion.
- Production deploys happen **only** after a PR is merged into `main`; the merged commit triggers the image build (`prod` tag) and the pull deployer rolls it out.

### `dev`

- Direct pushes are allowed for the bot and maintainers; PRs from feature branches target `dev` first.
- CI runs on every push; a green `dev` build publishes the `dev` image and auto-deploys to the dev environment.
- No force-push to shared history.

## Automation bot identity

- The automation bot may push **only to `dev`**. It must never push to `main`.
- Bot work reaches production only through a PR `dev` -> `main` approved by `@TheRealAlexV`.
- Bot-authored PRs receive the same CODEOWNERS review as human PRs; no bypass.

## PR flow

1. Branch from `dev` (or let the bot commit to `dev`).
2. Make the change; keep secrets out of git (`.env` is ignored; `.env.example` holds placeholders).
3. Run local checks:
   ```bash
   npm ci && npm test && npm run build
   (cd server && npm ci && npm test)
   ```
4. Open PR to `dev`; wait for CI.
5. For production: open PR `dev` -> `main`, get owner approval, merge.

## CI/CD workflows

### `.github/workflows/ci.yml`

- Triggers: `pull_request`, and `push` to `dev`/`main`.
- Jobs on `ubuntu-latest` (GitHub-hosted only):
  - Client: `npm ci`, `npm test`, `npm run build`
  - Server: `npm ci`, `npm test`

### `.github/workflows/build-image.yml`

- Triggers: `push` to `dev` and `main`.
- Permissions: `contents: read`, `packages: write`.
- Logs in to GHCR with `GITHUB_TOKEN`.
- Builds and pushes `ghcr.io/<owner>/travgame` (owner lowercased):
  - `dev` tag on `dev` branch, `prod` tag on `main` branch
  - `sha-<commit>` tag on every build
- No deploy job; deployment is handled by a separate pull deployer.
