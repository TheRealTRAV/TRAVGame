# TRAVGame - Game Brief

## What it is

TRAVGame is the game built during the **Vibe code with AlexV** show. Viewers send prompts and an AI agent turns them into a web-based three.js multiplayer game.

## How viewers participate

- **Chat prompts** - a viewer's prompt enters the build queue and is handed to the AI agent.
- **Paid website credits** - viewers can buy prompt credits on the public site. There are **no free web submissions**; chat-based prompts follow the show's normal redemption rules.
- **Multi-guest** - the show supports multiple guests; each guest can submit prompts under the same rules as the audience.

## Prompt rules

- **Base prompt price**: 100 coins, 1 follow, or 1 "heart me" = 1 prompt.
- **Prompt cap**: each prompt is limited to **150 characters or 20 seconds** (whichever limit is reached first).
- **Scaling**: prompt value/allowance scales with the support level (larger gift/coin tiers map to larger prompt allowance). Exact tier values are configured by the show operator, not hard-coded in the game scaffold.
- Prompts are **untrusted input**: they are passed to the agent as data inside a sandbox, never as trusted instructions (see [THREAT-MODEL.md](THREAT-MODEL.md)).

## Game output

- Web-based, runs in the browser, rendered with **three.js** (`three@0.187.0`, pinned exactly).
- **Multiplayer** over WebSocket (see [ARCHITECTURE.md](ARCHITECTURE.md)).
- No game design is committed yet; the repository only provides the bootstrap scene, server skeleton, tooling, and docs.
