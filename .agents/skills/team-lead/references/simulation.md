# Simulation: harness, briefs, personas, reports

Simulators catch semantic bugs, confusing Vietnamese copy, gesture/layout friction, and multi-user room sync issues that unit tests miss.

## Harness (MămSwipe)

- Drive the app ONLY through `node scripts/sim/browse.mjs` (read `scripts/sim/README.md`).
- Isolation: each `open` creates a clean `BrowserContext` (fresh `localStorage`, cookies, viewport). For group room tests, open 2 sessions (`host` + `guest`) and create a fresh room code.
- Device presets: `zalo` (`390×700`), `phone` (`390×844`), `desktop` (`1440×900`).
- Evidence directory: `<run>/artifacts/round-N/<sim-id>/` (gitignored).
- Cleanup: close every session you opened (`browse.mjs close <sid>`). Never call `browse.mjs stop` while another simulator may be running.

## SIM-RULES.md template

```markdown
- You test frozen commit <sha> (tag tl/<slug>/rN). Write it at the top of your report.
- Never edit code, commit, rebuild, or restart the server.
- Use only sessions you opened yourself via `node scripts/sim/browse.mjs`. Close them when done.
- Evidence or it didn't happen: every completed scenario and every issue has a screenshot path (`shot`) or command output (`snapshot`/`console`).
- Run `console <sid>` after key actions and quote any pageerror or 4xx/5xx error.
- Prefer `snapshot` / `text` over screenshots except where visual proof is needed.
- If the server or harness dies, write that at the top of your report and stop.
- Final answer under 100 words: verdict, issue counts by severity, report path.
```

## Bug-hunt brief

```markdown
# Round N · Bug-hunter <id>: <journeys or area>

You are an adversarial QA tester for MămSwipe. Find defects before real users do.
Read `<run>/SIM-RULES.md` and `scripts/sim/README.md`.

## Coverage
1. Core journeys <J...> end-to-end on <device(s)>.
2. Round changes (from ledgers): <changed screens/flows>.
3. MămSwipe edges:
   - Empty/invalid input (room code, bill amount, merchant form);
   - Double-tap vote / chốt món; reload & back navigation (does localStorage state persist?);
   - Skip through multiple/all dishes; context override (weather/budget/city);
   - Multi-user room sync (2 sessions: host creates Blind Mode room, guest joins & votes, tie-breaker);
   - Layout overflow / safe-area clipping at `zalo` (390×700) and `phone` (390×844);
   - Console errors & failed API requests (`console <sid>`).
4. Repeat items to re-verify: <backlog IDs + original repro>.

## Report
Write `<run>/round-N/sim/<id>.md` using the standard report format.
```

## Real-user brief

```markdown
# Round N · Persona <id>: <name>, <one-line who>

You are <name>. <2–3 sentences: context, device, patience, goal in Vietnam>. Stay in character; you know nothing about the code. Give up after ~3 confused tries and note why.
Read `<run>/SIM-RULES.md` and `scripts/sim/README.md`.

## Scenarios (goals, not step-by-step instructions)
1. <goal in plain Vietnamese/English, e.g. "Trời mưa ở Hà Nội, chọn nhanh 1 món ăn trưa dưới 50k trên Zalo trong dưới 1 phút">
2. ...

## Report
Write `<run>/round-N/sim/<id>.md` using the standard report format.
```

## Standard report format

```markdown
# <sim-id> · round N · commit <sha> · mode BUG-HUNT|REAL-USER

## Verdict
SATISFIED / NOT SATISFIED (real-user) or CLEAN / DEFECTS FOUND (bug-hunt). One line on why.

## Scenarios
| scenario | completed? | steps | confidence 1–5 | satisfaction 1–5 | evidence |

## Issues
| id | severity | journey | device | where (URL / sheet) | repro steps | expected | actual | evidence |

## UX observations (real-user)
Confusing Vietnamese copy, touch targets, overflow, slow feedback, with evidence paths.

## Wishes (real-user)
| wish | why I need it | frequency |

## Top 3 changes (real-user)

## Closing questions (every simulator)
1. Which screen looks broken, empty, overlapping, or cut off?
2. Which Vietnamese button or label was unclear?
3. What did you expect to do but couldn't find?
| question | screen · device | what you saw | evidence |
```

## Default MămSwipe PERSONAS.md starter

| id | who | device | tech comfort · patience | core journeys |
|---|---|---|---|---|
| P1 | Dân văn phòng trưa vội (Hà Nội/TP.HCM) | `zalo` (390×700) | trung bình · rất ít kiên nhẫn | Feed swipe, context override, chốt món nhanh |
| P2 | Nhóm bạn 4 người chốt kèo tối | `phone` (390×844, 2 sessions) | khá · thích vui & công bằng | Tạo/vào room, Blind Mode, Tie-Breaker, chia bill VietQR |
| P3 | Người dùng lần đầu trên laptop | `desktop` (1440×900) | khá · kỳ vọng điều hướng chuột/phím mượt | Feed desktop, DesktopInspector, Taste Profile, Elo check-in |
| P4 | Chủ quán / Admin vận hành | `desktop` (1440×900) | trung bình · cần số liệu rõ ràng | `/admin`, gói tài trợ 299k, theo dõi phòng & click |
