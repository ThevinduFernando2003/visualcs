#!/usr/bin/env node
/* =========================================================
   Dev tool: render 1200×630 Open Graph images for the home page
   and every topic into assets/og/<id>.jpg using headless Chrome
   (no npm packages; Node >= 22).
   Usage: node tools/make-og.js        Env: CHROME=/path/to/chrome
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { loadRegistry, ROOT } = require('./lib');

const VCS = loadRegistry();
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(p => fs.existsSync(p));
if (!CHROME) { console.error('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(2); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const port = 9700 + Math.floor(Math.random() * 200), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vcs-og-'));
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files', '--hide-scrollbars', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  let ok = false; for (let i = 0; i < 50 && !ok; i++) { try { await fetch(`http://127.0.0.1:${port}/json/version`); ok = true; } catch (e) { await sleep(200); } }
  const tgt = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  const out = path.join(ROOT, 'assets/og'); fs.mkdirSync(out, { recursive: true });
  const ids = ['home', ...VCS.topics.map(t => t.id)];
  for (const pid of ids) {
    await send('Page.navigate', { url: pathToFileURL(path.join(ROOT, 'tools/og-template.html')).href + '?id=' + pid });
    await sleep(350);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
    fs.writeFileSync(path.join(out, pid + '.jpg'), Buffer.from(shot.result.data, 'base64'));
  }
  ws.close(); chrome.kill();
  console.log(`Wrote ${ids.length} images to assets/og/.`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
