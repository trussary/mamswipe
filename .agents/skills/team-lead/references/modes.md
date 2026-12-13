# Modes: measuring health and switching

Measure codebase health at every triage so the team works on the right kind of problem.

## Signals (compute at every triage)

| Signal | How to compute |
|---|---|
| Journey status | Per journey in `VISION.md`: `NOT BUILT`, `PASS`, `DEGRADED` (workaround or major friction), or `BLOCKED`. A built journey takes the worst *confirmed* status. |
| `B` | Confirmed open blockers on built journeys |
| `M` | Open majors on built journeys |
| `New` | Distinct new defects found this round after dedup (excluding repeats) |
| `Rate` | `New ÷ items shipped` in the tested round (undefined at r0) |
| `R` | Repeats: items marked fixed earlier and seen again |
| `G` | Regressions: things that passed last round and broke now |
| `Concentration` | Share of this round's defects in the largest root-cause cluster |
| `Friction` | Ledgers/retros flagging the same subsystem as hard to change twice |

`NOT BUILT` journeys never count as defects. Confirm every blocker with evidence before letting it flip the mode.

## Classification

- **BROKEN**: any built journey is `BLOCKED`, or `B ≥ 1`.
- **SHAKY** (from round 2 onward):
  - `New` and `Rate` both rose vs. last round with `New ≥ 5`; OR
  - `New` rose 2 rounds in a row; OR
  - `R ≥ 2` or `G ≥ 2`; OR
  - `Concentration ≥ 40%` with ≥ 5 defects, or ≥ 3 defects share one root-cause class; OR
  - Same subsystem flagged for `Friction` twice.
- **HEALTHY**: no built journey `BLOCKED`, `B = 0`, `M ≤ 2`, no repeat majors, and not `SHAKY`.

## Mode table & hysteresis

| Health | Implement | Simulate |
|---|---|---|
| `BROKEN` only | `STABILISE` (spare slot may build independent `NOT BUILT` journey) | `BUG-HUNT` |
| `SHAKY` (with or without `BROKEN`) | `HARDEN` (+ `STABILISE` for blockers) | `BUG-HUNT` |
| `HEALTHY` | `FEATURE` (with polish riding along) | `REAL-USER` (+ 1 `BUG-HUNT` on new code) |

Hysteresis rules:
- Move an area from `BUG-HUNT` → `REAL-USER` only after a bug-hunt finds 0 confirmed blockers there.
- Return to `BUG-HUNT` immediately if any round confirms a blocker on a built journey.
- Leave `HARDEN` only after a `BUG-HUNT` round shows 0 repeats and 0 regressions in the hardened area. If stuck in `HARDEN` for 2 rounds, send a fresh `scout` to re-diagnose.

## HARDEN procedure

1. **Research (`scout`)**: map where rules/state are duplicated (e.g. scoring in both client component and `lib/`), missing Vitest coverage, error/edge handling gaps. Deliver refactor plan with characterization tests first.
2. **Refactor (`implementer`)**: run 1–2 larger tracks. Order strictly: characterization tests → refactor → delete old paths → invariant tests.
3. **Verify (`sim-hunter`)**: focused `BUG-HUNT` on hardened area + neighbors.
