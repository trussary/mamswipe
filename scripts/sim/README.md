# Simulating MămSwipe from the shell

Drive the real MămSwipe web app through `scripts/sim/browse.mjs` against a single shared server (`http://127.0.0.1:3000` by default, or pass `--base <url>`).

Each `open` creates an **isolated Playwright `BrowserContext`** (clean `localStorage`, cookies, and viewport) and prints `session=<id>`. Multiple simulators can run in parallel without colliding.

## 1. Open a session

```bash
B="node scripts/sim/browse.mjs"

# Zalo Mini App (390x700)
$B open --device zalo --start /zalo --out .team-lead/<slug>/artifacts/round-1/sim-a

# Mobile web (390x844)
$B open --device phone --start / --out .team-lead/<slug>/artifacts/round-1/sim-b

# Desktop (1440x900)
$B open --device desktop --start /admin --out .team-lead/<slug>/artifacts/round-1/sim-c
```

Flags: `--device zalo|phone|desktop` (default `zalo`), `--base <url>`, `--start <path>`, `--out <dir>`, `--slow` (Slow 4G).

## 2. Inspect and interact

Always run `snapshot` before clicking or filling:

```bash
$B snapshot <sid>          # prints interactive refs: e1, e2, ...
$B click <sid> e5          # click by ref or text/css
$B fill <sid> e8 MAM868    # fill input
$B press <sid> Enter
$B scroll <sid> down       # down | up | top | bottom
$B goto <sid> /room/MAM868
$B text <sid>              # visible page text (max 6000 chars)
```

## 3. Capture evidence & check errors

```bash
$B shot <sid> room-voted   # prints absolute PNG path
$B console <sid>           # pageerror, console.error, and 4xx/5xx responses since last call
```

Prefer `snapshot` and `text` over screenshots whenever text proves the claim. Take a screenshot for visual bugs, layout overflow, or key milestone evidence.

## 4. Multi-user group room simulation

To test Blind Mode, concurrent votes, or Tie-Breaker Wheel, open two sessions in the same script/run:
1. Session A (`host`) creates a room on `/zalo` or `/` and copies the room code from `url <sidA>`.
2. Session B (`guest`) opens `/room/<code>` in its own session and votes.
3. Verify both sessions with `snapshot` + `shot` + `console`.

## 5. Clean up

```bash
$B close <sid>             # always close your own sessions
$B list                    # inspect open sessions
```

Never run `$B stop` while another simulator is active — it shuts down the shared daemon.
