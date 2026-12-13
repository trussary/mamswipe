# Brief templates: implementer, implementer-ui, and scout

Write each brief to `round-N/briefs/<id>.md`. Spawn prompt stays 2 lines:

```text
You are <role> <id> in round N of a team-lead run. Read and follow <path to brief>.
Answer in under 150 words when done.
```

## Implementer / Implementer-UI brief

```markdown
# Round N · Track <id>: <one-line goal>

Read first: `<run>/VISION.md`, `<run>/PLAYBOOK.md`, `<run>/RULES.md`.

## Items
| id | kind | what | decision and user-visible acceptance | source |
|---|---|---|---|---|
| ... | bug / feature / polish / refactor | ... | ... | report / backlog id |

## Screen map (UI tracks when changing layout)
<ASCII map with element labels, file paths or NEW, exact Vietnamese copy, and what must NOT appear>

## Paths you own
- `lib/...`, `components/...`, `e2e/...` (you may read anything)
- Hotspots owned by other tracks: `<file → track>`. Need a change there? Log a `REQUEST` row in your ledger and continue.

## Required tests
- Unit (Vitest): `npx vitest run <your-test-files>`
- UI (Playwright, if UI track): text-assertion spec tagged `@<area>`, run `npx playwright test --grep @<area>`
- Live check (if UI track): verify `zalo` (390×700), `phone` (390×844), and `desktop` (1440×900) via `scripts/sim/browse.mjs`

## Ledger
`<run>/round-N/ledgers/<id>.md`. Update after EVERY item:
| item | status | commit | test | notes |

After every ledger row, re-read `## Lead notes` below.

## Lead notes
(empty; lead appends dated notes here)
```

## RULES.md template (shared across implementers)

```markdown
# How implementers work (MămSwipe)

- **Reproduce first.** Repro bugs on the exact device preset (`zalo` / `phone` / `desktop`) and flow before fixing. "Already OK" requires evidence (test or screenshot path).
- **Fix the class, not the instance.** Search for the same pattern across `/`, `/zalo`, `/room/[code]`, and `/admin`.
- **Viewports.** UI changes must work cleanly at `zalo` (390×700), `phone` (390×844), and `desktop` (1440×900) with zero horizontal overflow and natural Vietnamese copy.
- **One owner per rule.** Shared logic (ranking, Elo, room code normalization, VietQR, budget/weather labels) lives in `lib/` and is called everywhere.
- **Targeted checks only.** Run Vitest on your files, targeted Playwright (`--grep @<area>`), and typecheck/lint filtered to your paths. Full suite runs at integration.
- **One shared dev server.** Use the server in `PLAYBOOK.md`; never spawn extra dev servers.
- **Shared-tree git hygiene.** Commit only your paths: `git commit -m "<area>: <what>" -- <paths>`. Never `git add -A`, stash, reset, rebase, or push. Never touch `BASELINE.md` files.
- **No product freelancing.** Missing decision → `QUESTION` row; better idea → `PROPOSAL` row.
- **Don't spin.** Same approach fails 3 times or env broken → `BLOCKED` row with what you tried, then move on.
- **Ledger statuses:** `DONE`, `VERIFIED-OK`, `BLOCKED`, `WON'T FIX`, `REQUEST`, `QUESTION`, `PROPOSAL`.
```

## Scout brief

```markdown
# Round N · Scout <id>: <subsystem or question>

You are a read-only scout. Do not edit code or commit. Write only `<run>/round-N/scout-<id>.md`.

## Why you're here
<evidence: bug clusters, repeats, UX friction, or design gap>

## Deliver `<run>/round-N/scout-<id>.md`
1. Short subsystem map (files, owners, data flow).
2. Root causes linked to exact file:line evidence.
3. Concrete proposal (target structure, safe order with characterization tests first, files touched, risks).
4. Any test/tooling improvement that speeds up future rounds.

Final answer under 150 words: root causes and recommended option.
```
