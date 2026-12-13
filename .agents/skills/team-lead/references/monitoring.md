# Monitoring: watching the team and removing bottlenecks

After launching a wave of implementers, run the watcher in background:

```bash
.agents/skills/team-lead/scripts/watch.sh .team-lead/<slug>/round-N/ledgers 5 tl/<slug>/r<N-1>
```

It wakes you early whenever any ledger gains a `BLOCKED`, `REQUEST`, `QUESTION`, or `PROPOSAL` row, or at the heartbeat (default 5 min), and prints ledger counts, commits, uncommitted files, and machine load.

## Signals & interventions

| Signal | Likely cause | Intervention |
|---|---|---|
| One agent much slower, few ledger rows | Track too wide or stuck on 1 item | `send_message` to narrow scope (also log in `## Lead notes`), or `manage_subagents(kill)` and split |
| Same `BLOCKED` in 2+ ledgers | Shared env issue (dev server down, broken fixture, hotspot break) | Fix it yourself immediately, then `send_message` blocked agents to retry |
| Edits outside owned paths / hotspot clash | Missed hotspot in plan | Assign single owner via `send_message`; other track logs `REQUEST` |
| "Already OK" / "not reproduced" without evidence | Stale server or wrong viewport/device | Reject via `send_message`: require exact device preset repro + evidence path |
| Item failed twice across attempts/rounds | Wrong root-cause diagnosis | Stop patching; dispatch `scout` to diagnose first |
| Uncommitted files after agent finishes | Agent forgot or ran out of turns | `send_message` owner to commit or explain; never commit half-done work blind |
| `QUESTION` or `REQUEST` row | Missing decision or cross-track dependency | Answer immediately via `send_message`, log in `DECISIONS.md` / route to owner |
| Typecheck/lint error in another track's file | Shared working tree WIP noise | Tell agent to filter checks to its own paths; resolve at integration |

## Retro block (append to ROUNDS.md)

```markdown
## Round N · <date> · tool: antigravity · implement <mode> · simulate <mode> · freeze <tag>
- Shipped: <tracks → commits>
- Simulation: <verdicts; counts by severity; journeys PASS / DEGRADED / BLOCKED>
- Health: <BROKEN | SHAKY | HEALTHY> (<key signals>) → next round <modes>
- Bottlenecks: <what slowed the round>
- Process change: <what changes next round>
- Durable lessons: <added to PLAYBOOK.md>
```
