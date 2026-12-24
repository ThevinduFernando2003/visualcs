#!/usr/bin/env node
/* =========================================================
   Dev tool: browser smoke test via the Chrome DevTools Protocol
   (no npm packages; needs Node >= 22 and Chrome/Chromium/Edge).

   For every page: load it over file://, collect JS exceptions and
   console errors, check the 13 sections / quiz exist, step through
   EVERY simulation frame, press every "What if" button, and
   optionally save screenshots.

   Usage:
     node tools/smoke-test.js                 # all pages
     node tools/smoke-test.js kafka index     # selected pages
     node tools/smoke-test.js --shots kafka   # also write screenshots to .shots/
   Env: CHROME=/path/to/chrome · SIM_STEPS=n (frames to advance before the sim shot, default 4)
        SIM_SCROLL=px (extra scroll after the sim is in view, default 0)
        SIM_CLICK="label|label" (toolbar buttons to click, in order, before the sim shot)
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');
const { loadRegistry, ROOT } = require('./lib');

const args = process.argv.slice(2);
const SHOTS = args.includes('--shots');
const DARK = args.includes('--dark');
const only = args.filter(a => !a.startsWith('--'));
const VCS = loadRegistry();

const candidates = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
const CHROME = candidates.find(p => fs.existsSync(p));
if (!CHROME) { console.error('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(2); }

const SITE_PAGES = ['index', 'dashboard', 'concept-map', 'code-lab', 'glossary', 'mock-exam', 'cheatsheets', 'about', 'subjects', '404'];
let pages = [
  ...SITE_PAGES.map(p => ({ id: p, file: p + '.html', topic: false })),
  ...VCS.topics.map(t => ({ id: t.id, file: t.path, topic: true }))
].filter(p => fs.existsSync(path.join(ROOT, p.file)));
if (only.length) pages = pages.filter(p => only.includes(p.id));

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const port = 9300 + Math.floor(Math.random() * 400);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vcs-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--window-size=1400,1000', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let chromeErr = ''; chrome.stderr.on('data', d => { chromeErr = (chromeErr + d).slice(-2000); });
  let ver;
  for (let i = 0; i < 150 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch (e) { await sleep(200); } }
  if (!ver) { console.error('Chrome did not start within 30 s\n' + chromeErr); chrome.kill(); process.exit(2); }
  const tgt = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tgt.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const errors = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') errors.push('EXCEPTION ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).split('\n').slice(0, 3).join(' | '));
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error ' + m.params.args.map(a => a.value || a.description).join(' '));
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon/.test(m.params.entry.text)) errors.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJS = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });

  let failed = 0;
  if (SHOTS) fs.mkdirSync(path.join(ROOT, '.shots'), { recursive: true });
  for (const p of pages) {
    errors.length = 0;
    const url = pathToFileURL(path.join(ROOT, p.file)).href;
    await send('Page.navigate', { url });
    await sleep(300);
    for (let w = 0; w < 50; w++) {
      const ok = await evalJS(`document.readyState === 'complete' && location.href === ${JSON.stringify(url)}`);
      if (ok === true) break;
      await sleep(200);
    }
    await sleep(600);
    { const th = DARK ? 'dark' : 'light'; await evalJS(`VCS.theme.apply('${th}'); window.dispatchEvent(new CustomEvent('vcs:theme'))`); await sleep(200); }
    let info = {};
    if (p.topic) {
      info = await evalJS(`(async () => {
        window.__vcsDrawT0 = true;
        const out = { sections: document.querySelectorAll('.section').length, quiz: document.querySelectorAll('.qq').length,
          terms: document.querySelectorAll('.term-card').length, stages: document.querySelectorAll('.stage').length };
        const next = document.querySelector('[data-s=next]');
        let n = 0; if (next) { while (!next.disabled && n < 400) { next.click(); n++; await new Promise(r => setTimeout(r, 5)); } }
        out.frames = n + 1;
        const tools = Array.from(document.querySelectorAll('#sim-tools button'));
        out.buttons = tools.length;
        for (const b of tools) { b.click(); await new Promise(r => setTimeout(r, 30)); let k = 0; while (next && !next.disabled && k < 200) { next.click(); k++; await new Promise(r => setTimeout(r, 3)); } }
        const pause = document.querySelector('[data-s=play]'); if (pause && pause.textContent.includes('Pause')) pause.click();
        const stage = document.querySelector('.stage .stage-head'); if (stage) stage.click();
        document.querySelectorAll('.reveal-btn').forEach(b => b.click());
        return out;
      })()`);
      const probs = [];
      if (info.sections !== 13) probs.push(`sections=${info.sections}`);
      if (info.quiz < 10) probs.push(`quiz=${info.quiz}`);
      if (info.stages < 3) probs.push(`stages=${info.stages}`);
      if (info.frames < 3) probs.push(`frames=${info.frames}`);
      if (probs.length) errors.push('CHECK ' + probs.join(', '));
    } else {
      info = (await evalJS(`({ main: !!document.querySelector('.vcs-main'), text: document.body.innerText.length })`)) || {};
      if (!info.main || info.text < 200) errors.push('CHECK page looks empty');
    }
    if (SHOTS) {
      await evalJS(`window.scrollTo(0,0)`);
      const shot = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(ROOT, '.shots', p.id + (DARK ? '-dark' : '') + '.png'), Buffer.from(shot.result.data, 'base64'));
      if (p.topic) {
        await evalJS(`${JSON.stringify((process.env.SIM_CLICK || '').split('|').filter(Boolean))}.forEach(t => { const b = [...document.querySelectorAll('#sim button')].find(x => x.textContent.trim() === t); if (b) b.click(); });
          document.getElementById('d-simulation').scrollIntoView(); document.querySelector('[data-s=reset]').click();
          for (let i = 0; i < ${+process.env.SIM_STEPS || 4}; i++) document.querySelector('[data-s=next]').click(); window.scrollBy(0, ${+process.env.SIM_SCROLL || 0});`);
        await sleep(1800);
        const s2 = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(ROOT, '.shots', p.id + '-sim' + (DARK ? '-dark' : '') + '.png'), Buffer.from(s2.result.data, 'base64'));
      }
    }
    const ok = errors.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✔' : '✘'} ${p.id.padEnd(26)} ${p.topic ? `sections ${info.sections} · frames ${info.frames} · buttons ${info.buttons} · quiz ${info.quiz} · terms ${info.terms}` : ''}`);
    errors.slice(0, 8).forEach(e => console.log('    ' + e));
  }
  ws.close(); chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* locked on Windows */ }
  console.log(`\n${pages.length - failed}/${pages.length} pages passed.`);
  process.exit(failed ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
