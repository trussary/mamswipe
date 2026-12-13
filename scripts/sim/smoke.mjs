#!/usr/bin/env node
/**
 * Smoke test for scripts/sim/browse.mjs:
 * Opens 2 parallel isolated sessions (zalo + desktop), checks snapshots & console errors, closes both.
 */

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BROWSE = path.join(__dirname, 'browse.mjs');
const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';

function run(...args) {
  return execFileSync(process.execPath, [BROWSE, ...args], { encoding: 'utf8' }).trim();
}

function extractSid(line) {
  const m = line.match(/session=(s[a-f0-9]+)/);
  if (!m) throw new Error(`Failed to parse session id from: ${line}`);
  return m[1];
}

let sZalo;
let sDesktop;
try {
  sZalo = extractSid(run('open', '--device', 'zalo', '--base', BASE, '--start', '/zalo'));
  sDesktop = extractSid(run('open', '--device', 'desktop', '--base', BASE, '--start', '/'));

  const snapZalo = run('snapshot', sZalo);
  const snapDesktop = run('snapshot', sDesktop);
  const errZalo = run('console', sZalo);
  const errDesktop = run('console', sDesktop);

  if (!snapZalo.includes('/zalo')) throw new Error('Zalo snapshot missing /zalo URL');
  if (!snapDesktop.includes('url=')) throw new Error('Desktop snapshot missing URL');
  if (errZalo !== '(no errors)') throw new Error(`Zalo console errors:\n${errZalo}`);
  if (errDesktop !== '(no errors)') throw new Error(`Desktop console errors:\n${errDesktop}`);

  console.log(`PASS (${sZalo} zalo + ${sDesktop} desktop, 0 console errors)`);
} finally {
  if (sZalo) run('close', sZalo);
  if (sDesktop) run('close', sDesktop);
}
