---
trigger: always_on
description: MămSwipe project architecture, hotspot ownership, model/quota rules, and Antigravity team-lead workflow.
---

# MămSwipe (ĂnGìNay) — Project Rules

## Stack & Surfaces
- Single Next.js 15 + React 19 + Tailwind CSS v4 + TypeScript app (`app/`, `components/`, `lib/`, `supabase/schema.sql`, `zmp-app-config.json`).
- Runs zero-config out of the box via in-memory server fallback + `localStorage`. Never require paid external APIs (Goong Maps, Google Places) or live Supabase credentials for local tests/simulations.
- Primary surfaces:
  - `/` — Vertical swipe feed, Taste Profile, Group Vote, Bill Splitter, Desktop Inspector/Aside.
  - `/zalo` — Zalo Mini App quick room creation & join flow (`zmp-app-config.json`).
  - `/room/[code]` — Collaborative group voting room (Blind Mode, Tie-Breaker Wheel, VietQR).
  - `/admin` — Admin & Pitch Studio (algorithm overview, 299k/mo sponsored merchants, 48 dishes, live rooms).
- Language: **Vietnamese only** (natural, concise Vietnamese foodie/Gen-Z UI copy).

## Viewports (Mobile/Zalo-first + Desktop)
- `zalo`: `390×700` (Zalo Mini App webview, respect safe-area insets, zero horizontal overflow).
- `phone`: `390×844` (mobile web).
- `desktop`: `1440×900` (must keep `ConsumerDesktopAside` and `DesktopInspector` coherent).

## Hotspot Files (max 1 owner per parallel wave)
- `components/feed/MamSwipeApp.tsx`
- `lib/types.ts`
- `lib/room-store.ts`
- `lib/dishes-db.ts`
- `app/globals.css`

## Code Intelligence (CodeGraph)
- Always call MCP tool `codegraph_explore` (server `codegraph`) **first** before using `read_file` or grep/search whenever exploring the codebase, tracing flows, or preparing to edit code in this repo.
- Treat verbatim source returned by `codegraph_explore` as already read; only fall back to `read_file`/grep for non-indexed files (configs, markdown docs), stale files flagged by CodeGraph's staleness banner, or if `.codegraph/` is not yet initialized.
- When defining subagents that explore or edit code in this repo, enable MCP tools (`EnableMCPTools: true`) when appropriate so they can also use `codegraph_explore`.

## Commands & Checks
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit tests (Vitest, fast): `npm run test:unit`
- Targeted E2E (Playwright): `npx playwright test --grep @<area>`
- Simulation CLI: `node scripts/sim/browse.mjs` (see `scripts/sim/README.md`)

## Models, Concurrency & Quota (Antigravity)
- Lead: Gemini 4 Neon (Medium).
- `implementer` & `implementer-ui`: `gemini-4-neon-medium` (max **2–3 concurrent** implementers).
- `scout`: `gemini-4-neon-medium` (drop to `gemini-4-hydrogen-medium` if quota is tight).
- `sim-hunter`: `gemini-4-hydrogen-medium` (max **2 concurrent** simulators).
- Prefer text assertions (`snapshot`, `text`, Playwright role/text assertions) over screenshots to conserve token quota. Capture screenshots only as evidence for visual defects or scenario completion.

## Git Hygiene
- Path-scoped commits only during multi-agent runs: `git commit -m "<area>: <what>" -- <paths>`.
- Never run `git add -A`, `git stash`, `git reset --hard`, or `git push` without explicit user permission.
- Never touch files listed in `.team-lead/<slug>/BASELINE.md`.
