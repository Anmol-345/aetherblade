# AETHER BLADE — Cyberpunk Action-Platformer on Vara Network

An endless 2.5D pixel-art cyberpunk elemental action-platformer built with **Phaser 3.80.1**, **Next.js App Router (TypeScript + Tailwind CSS)**, and a **Rust + Sails (`wasm32v1-none`)** smart contract for gasless run logging and on-chain leaderboards on **Vara Network** (`wss://rpc.vara.network`).

**Live Mainnet Program ID**: `0x09ec449cb7cbc9b0de0d9188197f66c8f96b48ae44781cca5a32c039d9a779a8`

## Architecture

- **`src/game/`** — Phaser 3.80.1 game modules (zero chain code inside `GameScene`):
  - `src/game/createGame.ts`: client-only dynamic Phaser bootstrapper with full unmount cleanup (`game.destroy(true)`, `ResizeObserver`, listeners, `SoundEngine.destroy()` / `AudioContext.close()`).
  - `src/game/bridge.ts`: typed event bridge (`run_started`, `run_stats`, `run_ended`) + SHA-256 `event_log_hash`.
  - `window.CONTROLS`, `window.AUDIO_SETTINGS`, and optional `window.Limaze` remain intact and persist in `localStorage`.
- **`contract/`** — Rust + Sails `1.0.x` contract (`wasm32v1-none`), dedicated `contract/client/` crate, and `gtest` suite (`contract/tests/gtest.rs`).
- **`src/lib/contract/`** — Snapshot `.idl` and generated TypeScript `AetherBladeProgramClient` wrapping `sails-js` + `sails-js/parser`.
- **`src/lib/server/`** — Session issuance (`sessionStore.ts`), fair-play physics/cooldown validation + sr25519 signature verification (`validation.ts`), permanent runner callsign assignment (`playerStore.ts`), and serialized/idempotent operator transaction queue (`operatorQueue.ts`).
- **`src/app/`** — Landing hero + pre-mounted instant game & leaderboard modals (`/`), `/play`, `/how-to-play`, `/leaderboard`, and API routes `/api/player/username`, `/api/run/start`, `/api/run/submit`.

## Setup & Commands

1. Copy `.env.example` to `.env` (or `.env.local`) and set `VARA_OPERATOR_SEED`:
   ```bash
   cp .env.example .env
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Build & test the Rust + Sails contract (`gtest`):
   ```bash
   npm run contract:build
   npm run contract:test
   ```
4. Sync `.idl` & TypeScript client:
   ```bash
   npm run contract:client
   ```
5. Deploy to Vara Network (optional — already deployed on Vara Mainnet above):
   Set `DEPLOYER_SEED` / `VARA_OPERATOR_SEED` (and optional `VARA_OPERATOR_ADDRESS`) in `.env`, then run:
   ```bash
   node --env-file=.env scripts/deploy-testnet.mjs
   ```
   Copy the printed `NEXT_PUBLIC_PROGRAM_ID=0x...` into `.env`.
6. Run the Next.js web app:
   ```bash
   npm run dev
   # or production build + start:
   npm run build && npm run start
   ```

## Fair-Play Checks & Limitations

`/api/run/submit` enforces:
- One-time `session_id` bound to the player's wallet + affinity, verified against sr25519 wallet ownership signature.
- Claimed `duration_ms <= serverElapsedMs + grace`.
- `distance_m` bounded by maximum physically achievable wave speed + dash/ice-dash/volt-blink bursts over `duration_ms`.
- Exact `wave` (`floor(distance / 600) + 1`), `rank`, reachable `biome_reached`, kill spawn-rate caps + wave-1 enemy type gating, spell cooldown caps (`3.0s`), and `damage_taken >= 3` on death.

**What server checks cannot catch (without full deterministic server simulation):**
- **Simulated/bot inputs**: A modified browser client or automation script sending legit-looking `distance_m`, timing, and plausible kills/spells within physical speed caps over real wall-clock waiting time.
- **Score-forged runs slowed to real-time**: Manually pausing or waiting in real time and sending an inflated (still below-cap) `distance_m` and valid `event_log_hash` constructed by a tampered local client.
- **Client-side invincibility / godmode hacks**: Surviving longer or reaching higher distances effortlessly via client-side HP/hitbox tampering while staying within maximum speed bounds.
