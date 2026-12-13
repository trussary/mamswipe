# Triage: root-cause clustering and product decisions

Triage turns simulator evidence into crisp tracks and backlog updates.

## TRIAGE.md template

```markdown
# Triage · round N · commit <sha> · reports: <list>

## Health
| signal | last round | this round |
|---|---|---|
| journeys NOT BUILT / BLOCKED / DEGRADED / PASS | ... | ... |
| B (confirmed blockers) / M (majors) | ... | ... |
| New / Rate (New ÷ items shipped) | ... | ... |
| R repeats / G regressions | ... | ... |
| Concentration (largest cluster %) | ... | ... |
| Friction | ... | ... |

→ **Health: BROKEN | SHAKY | HEALTHY.** Next round: implement `<mode>`, simulate `<mode>`. <one line reasoning>

## Clusters
### C1 <root cause> · subsystem · max severity · journeys
| item | from | severity | repeat? | decision | note |
|---|---|---|---|---|---|
| C1-1 | b1 #2, p1 #1 | blocker | no | FIX | ... |
→ Track T1, owned paths: ...

## Feature & UX proposals
| item | from | decision | reason (vision principle) |
|---|---|---|---|
| ... | p1 #W1 | ADD / LATER / NO | ... |

## Closed without change
| item | why (evidence) |

## Process notes for retro
- ...
```

## BACKLOG.md format (local tracker)

Keep `.team-lead/<slug>/BACKLOG.md` updated at every triage:

```markdown
| id | kind | journey | severity | status | decision | rounds | summary |
|---|---|---|---|---|---|---|---|
| B-01 | bug | J2 | blocker | OPEN | FIX | r1 | Blind mode leaks winner before reveal |
```

- `status`: `OPEN`, `FIXED` (commit + test + passed bug-hunt), `VERIFIED-OK` (with evidence), `CLOSED-NO`.
- `decision`: `FIX`, `ADD`, `LATER`, `NO`, `WON'T FIX`.

## Clustering & decision rules

- Group by **why it broke** (shared helper in `lib/`, shared sheet/component, state sync race, 390px layout rule, copy mismatch), never 1 track per report.
- Confirm every blocker with evidence before switching to `STABILISE`.
- For proposals, check `VISION.md` principles: serves core journey? coherent surface? underlying fix vs. band-aid? Never reject solely due to effort.
- Log every product/architecture decision in `DECISIONS.md` (one line of reasoning).
- Close an item only with proof (commit + test, or `VERIFIED-OK` with evidence path on frozen build).
