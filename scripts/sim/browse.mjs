#!/usr/bin/env node
/**
 * Lightweight Playwright session daemon + CLI for MămSwipe simulators.
 * Each `open` creates an isolated BrowserContext (clean localStorage/cookies)
 * with device presets tailored to MămSwipe: zalo (390x700), phone (390x844), desktop (1440x900).
 */

import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const RUN_DIR = process.env.MAMSWIPE_SIM_RUN_DIR || path.join(os.tmpdir(), 'mamswipe-sim');
const SOCK_PATH = path.join(RUN_DIR, 'daemon.sock');
const LOG_PATH = path.join(RUN_DIR, 'daemon.log');
const IDLE_MS = 30 * 60 * 1000;

const DEVICES = {
  zalo: {
    viewport: { width: 390, height: 700 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Zalo',
  },
  phone: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  },
  desktop: {
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
  },
};

function printHelp() {
  console.log(`MămSwipe Simulation CLI (scripts/sim/browse.mjs)

Usage:
  node scripts/sim/browse.mjs open [--device zalo|phone|desktop] [--base URL] [--start /path] [--out dir] [--slow]
  node scripts/sim/browse.mjs snapshot <sid>
  node scripts/sim/browse.mjs click <sid> <ref|target>
  node scripts/sim/browse.mjs fill <sid> <ref|target> <text...>
  node scripts/sim/browse.mjs press <sid> <key>
  node scripts/sim/browse.mjs goto <sid> <path-or-url>
  node scripts/sim/browse.mjs scroll <sid> <down|up|top|bottom>
  node scripts/sim/browse.mjs text <sid> [selector]
  node scripts/sim/browse.mjs shot <sid> [label]
  node scripts/sim/browse.mjs console <sid>
  node scripts/sim/browse.mjs wait <sid> <ms-or-text>
  node scripts/sim/browse.mjs back|reload|url <sid>
  node scripts/sim/browse.mjs close <sid>
  node scripts/sim/browse.mjs list
  node scripts/sim/browse.mjs stop`);
}

// ---------------------------------------------------------------------------
// Daemon mode
// ---------------------------------------------------------------------------
async function runDaemon() {
  fs.mkdirSync(RUN_DIR, { recursive: true });
  try {
    fs.unlinkSync(SOCK_PATH);
  } catch {
    // ignore
  }

  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  const sessions = new Map();
  let lastActivity = Date.now();

  const idleTimer = setInterval(async () => {
    if (Date.now() - lastActivity > IDLE_MS) {
      clearInterval(idleTimer);
      await shutdown();
    }
  }, 60_000);
  idleTimer.unref();

  async function shutdown() {
    for (const s of sessions.values()) {
      await s.context.close().catch(() => {});
    }
    sessions.clear();
    await browser.close().catch(() => {});
    server.close();
    try {
      fs.unlinkSync(SOCK_PATH);
    } catch {
      // ignore
    }
    process.exit(0);
  }

  async function resolveLocator(session, target) {
    if (/^e\d+$/.test(target)) {
      const selector = session.refs.get(target);
      if (!selector) {
        throw new Error(`Unknown ref "${target}". Run snapshot first.`);
      }
      return session.page.locator(selector).first();
    }
    if (target.startsWith('css=')) {
      return session.page.locator(target.slice(4)).first();
    }
    if (target.startsWith('text=')) {
      return session.page.getByText(target.slice(5), { exact: false }).first();
    }
    if (target.startsWith('role=')) {
      return session.page.locator(target).first();
    }
    const byText = session.page.getByText(target, { exact: true });
    if ((await byText.count()) > 0) return byText.first();
    const byPartial = session.page.getByText(target, { exact: false });
    if ((await byPartial.count()) > 0) return byPartial.first();
    const byPlaceholder = session.page.getByPlaceholder(target);
    if ((await byPlaceholder.count()) > 0) return byPlaceholder.first();
    const byLabel = session.page.getByLabel(target);
    if ((await byLabel.count()) > 0) return byLabel.first();
    return session.page.locator(target).first();
  }

  async function takeSnapshot(session) {
    session.refs.clear();
    const items = await session.page.evaluate(() => {
      const results = [];
      const isVisible = (el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        const style = window.getComputedStyle(el);
        return style.visibility !== 'hidden' && style.display !== 'none' && style.opacity !== '0';
      };

      const dialog = document.querySelector('[role="dialog"], [aria-modal="true"]');
      const root = dialog && isVisible(dialog) ? dialog : document.body;
      const inModal = root !== document.body;

      const selector =
        'a[href], button, input, textarea, select, [role="button"], [role="tab"], [role="switch"], h1, h2, h3';
      const nodes = Array.from(root.querySelectorAll(selector)).filter(isVisible);

      let idx = 0;
      for (const el of nodes.slice(0, 140)) {
        const tag = el.tagName.toLowerCase();
        const role = el.getAttribute('role') || tag;
        const text = (
          el.getAttribute('aria-label') ||
          el.textContent ||
          el.getAttribute('placeholder') ||
          el.getAttribute('title') ||
          ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 90);
        if (!text && !['input', 'textarea', 'select'].includes(tag)) continue;

        idx += 1;
        const ref = `e${idx}`;
        el.setAttribute('data-sim-ref', ref);

        const extra = [];
        if (tag === 'a') extra.push(`-> ${el.getAttribute('href')}`);
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') extra.push('[disabled]');
        if (el.getAttribute('aria-pressed') === 'true') extra.push('[pressed]');
        if (el.getAttribute('aria-selected') === 'true') extra.push('[selected]');
        if (tag === 'input' || tag === 'textarea') {
          const val = el.value;
          if (val) extra.push(`value="${String(val).slice(0, 40)}"`);
        }

        results.push({ ref, role, text, extra: extra.join(' ') });
      }
      return {
        inModal,
        title: document.title,
        url: window.location.href,
        items: results,
      };
    });

    for (const item of items.items) {
      session.refs.set(item.ref, `[data-sim-ref="${item.ref}"]`);
    }

    const lines = [`url=${items.url} title="${items.title}"${items.inModal ? ' [MODAL]' : ''}`];
    for (const item of items.items) {
      lines.push(`  ${item.role} "${item.text}" [ref=${item.ref}]${item.extra ? ' ' + item.extra : ''}`);
    }
    return lines.join('\n');
  }

  async function handleCommand(payload) {
    lastActivity = Date.now();
    const { cmd, args, flags } = payload;

    if (cmd === 'stop') {
      setTimeout(() => shutdown(), 50);
      return { ok: true, output: 'Daemon stopping.' };
    }

    if (cmd === 'list') {
      if (sessions.size === 0) return { ok: true, output: '(no open sessions)' };
      const rows = Array.from(sessions.values()).map(
        (s) => `${s.id}  device=${s.device}  url=${s.page.url()}  out=${s.outDir}`
      );
      return { ok: true, output: rows.join('\n') };
    }

    if (cmd === 'open') {
      const deviceName = flags.device || 'zalo';
      const preset = DEVICES[deviceName];
      if (!preset) {
        return { ok: false, error: `Unknown device "${deviceName}". Use: zalo | phone | desktop` };
      }
      const base = (flags.base || process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000').replace(
        /\/$/,
        ''
      );
      const start = flags.start || '/';
      const sid = 's' + crypto.randomBytes(2).toString('hex');
      const outDir = path.resolve(flags.out || path.join(RUN_DIR, 'shots', sid));
      fs.mkdirSync(outDir, { recursive: true });

      const context = await browser.newContext({
        ...preset,
        locale: 'vi-VN',
        timezoneId: 'Asia/Ho_Chi_Minh',
      });
      const page = await context.newPage();

      if (flags.slow) {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 400,
          downloadThroughput: (400 * 1024) / 8,
          uploadThroughput: (400 * 1024) / 8,
        });
      }

      const logs = [];
      page.on('pageerror', (err) => logs.push(`[pageerror] ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') logs.push(`[console.error] ${msg.text()}`);
      });
      page.on('response', (res) => {
        if (res.status() >= 400) logs.push(`[http ${res.status()}] ${res.request().method()} ${res.url()}`);
      });

      const targetUrl = start.startsWith('http') ? start : `${base}${start.startsWith('/') ? '' : '/'}${start}`;
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 25_000 });
      await page.waitForTimeout(400);

      sessions.set(sid, {
        id: sid,
        device: deviceName,
        base,
        outDir,
        shotCount: 0,
        context,
        page,
        logs,
        refs: new Map(),
      });

      return {
        ok: true,
        output: `session=${sid} device=${deviceName} url=${page.url()} out=${outDir}`,
      };
    }

    const sid = args[0];
    const session = sessions.get(sid);
    if (!session) {
      return { ok: false, error: `Unknown session "${sid}". Open one first or run "list".` };
    }

    const { page } = session;

    switch (cmd) {
      case 'close': {
        await session.context.close().catch(() => {});
        sessions.delete(sid);
        return { ok: true, output: `closed=${sid}` };
      }
      case 'url': {
        return { ok: true, output: page.url() };
      }
      case 'snapshot': {
        return { ok: true, output: await takeSnapshot(session) };
      }
      case 'goto': {
        const dest = args[1];
        if (!dest) return { ok: false, error: 'Usage: goto <sid> <path-or-url>' };
        const full = dest.startsWith('http') ? dest : `${session.base}${dest.startsWith('/') ? '' : '/'}${dest}`;
        await page.goto(full, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        await page.waitForTimeout(300);
        return { ok: true, output: `ok: goto url=${page.url()}` };
      }
      case 'click': {
        const target = args.slice(1).join(' ');
        if (!target) return { ok: false, error: 'Usage: click <sid> <ref|target>' };
        const loc = await resolveLocator(session, target);
        await loc.click({ timeout: 8_000 });
        await page.waitForTimeout(250);
        return { ok: true, output: `ok: click ${target} url=${page.url()}` };
      }
      case 'fill': {
        const target = args[1];
        const value = args.slice(2).join(' ');
        if (!target) return { ok: false, error: 'Usage: fill <sid> <ref|target> <text>' };
        const loc = await resolveLocator(session, target);
        await loc.fill(value, { timeout: 8_000 });
        return { ok: true, output: `ok: fill ${target} (${value.length} chars)` };
      }
      case 'press': {
        const key = args[1];
        if (!key) return { ok: false, error: 'Usage: press <sid> <key>' };
        await page.keyboard.press(key);
        await page.waitForTimeout(200);
        return { ok: true, output: `ok: press ${key} url=${page.url()}` };
      }
      case 'scroll': {
        const dir = args[1] || 'down';
        await page.evaluate((d) => {
          const h = window.innerHeight;
          if (d === 'down') window.scrollBy(0, Math.round(h * 0.8));
          else if (d === 'up') window.scrollBy(0, -Math.round(h * 0.8));
          else if (d === 'top') window.scrollTo(0, 0);
          else if (d === 'bottom') window.scrollTo(0, document.body.scrollHeight);
        }, dir);
        await page.waitForTimeout(200);
        return { ok: true, output: `ok: scroll ${dir}` };
      }
      case 'text': {
        const selector = args[1] || 'body';
        const txt = await page.locator(selector).first().innerText({ timeout: 5_000 });
        return { ok: true, output: txt.slice(0, 6000) };
      }
      case 'shot': {
        session.shotCount += 1;
        const label = (args[1] || 'view').replace(/[^a-zA-Z0-9_-]/g, '-');
        const filename = `${String(session.shotCount).padStart(2, '0')}-${label}.png`;
        const filePath = path.join(session.outDir, filename);
        await page.screenshot({ path: filePath, fullPage: false });
        return { ok: true, output: filePath };
      }
      case 'console': {
        const out = session.logs.splice(0, session.logs.length);
        return { ok: true, output: out.length ? out.join('\n') : '(no errors)' };
      }
      case 'wait': {
        const arg = args[1] || '500';
        if (/^\d+$/.test(arg)) {
          await page.waitForTimeout(Math.min(Number(arg), 15_000));
        } else {
          await page.getByText(arg, { exact: false }).first().waitFor({ timeout: 15_000 });
        }
        return { ok: true, output: `ok: wait ${arg}` };
      }
      case 'back': {
        await page.goBack({ waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
        return { ok: true, output: `ok: back url=${page.url()}` };
      }
      case 'reload': {
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 25_000 });
        return { ok: true, output: `ok: reload url=${page.url()}` };
      }
      default:
        return { ok: false, error: `Unknown command "${cmd}". Run --help.` };
    }
  }

  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body || '{}');
        const result = await handleCommand(payload);
        res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
      }
    });
  });

  server.listen(SOCK_PATH);
}

// ---------------------------------------------------------------------------
// Client mode
// ---------------------------------------------------------------------------
function sendRequest(payload) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath: SOCK_PATH,
        path: '/',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error(`Invalid daemon response: ${data}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.write(JSON.stringify(payload));
    req.end();
  });
}

async function ensureDaemon() {
  if (fs.existsSync(SOCK_PATH)) {
    try {
      await sendRequest({ cmd: 'list', args: [], flags: {} });
      return;
    } catch {
      try {
        fs.unlinkSync(SOCK_PATH);
      } catch {
        // ignore
      }
    }
  }

  fs.mkdirSync(RUN_DIR, { recursive: true });
  const logFd = fs.openSync(LOG_PATH, 'a');
  const child = spawn(process.execPath, [__filename, '--daemon'], {
    detached: true,
    stdio: ['ignore', logFd, logFd],
    env: process.env,
  });
  child.unref();

  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    if (fs.existsSync(SOCK_PATH)) {
      try {
        await sendRequest({ cmd: 'list', args: [], flags: {} });
        return;
      } catch {
        // wait
      }
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Simulation daemon failed to start. Check ${LOG_PATH}`);
}

function parseCli(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--slow') {
      flags.slow = true;
    } else if (a.startsWith('--') && i + 1 < argv.length) {
      flags[a.slice(2)] = argv[i + 1];
      i += 1;
    } else {
      positional.push(a);
    }
  }
  return { cmd: positional[0], args: positional.slice(1), flags };
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--daemon') {
    await runDaemon();
    return;
  }
  if (!argv.length || argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    return;
  }

  const parsed = parseCli(argv);
  if (parsed.cmd === 'stop' && !fs.existsSync(SOCK_PATH)) {
    console.log('Daemon is not running.');
    return;
  }

  await ensureDaemon();
  const res = await sendRequest(parsed);
  if (!res.ok) {
    console.error(`error: ${res.error}`);
    process.exit(1);
  }
  if (res.output) console.log(res.output);
}

main().catch((err) => {
  console.error(`error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
