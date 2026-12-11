#!/usr/bin/env node
/* =========================================================
   Dev tool: verify that every local href/src in the HTML pages
   exists, and that in-page anchors (#id) used in static HTML
   point to elements that exist (topic section ids are rendered
   by js/topic.js and are checked against its section list).
   Usage: node tools/check-links.js
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./lib');

const SECTION_IDS = ['a-overview', 'b-analogy', 'c-architecture', 'd-simulation', 'e-mechanism', 'f-terminology', 'g-example', 'h-comparison', 'i-pros-cons', 'j-exam', 'k-practice', 'l-explain', 'm-summary'];
const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith('.') || f === 'node_modules') continue;
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) files.push(p);
  }
})(ROOT);

let bad = 0, checked = 0;
for (const file of files) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const ref = m[1];
    if (/^(https?:|mailto:|data:|javascript:|\$\{|\/)/.test(ref) || ref.includes('${')) continue;
    checked++;
    const [p, hash] = ref.split('#');
    if (!p) { if (hash && !ids.has(hash) && !SECTION_IDS.includes(hash) && !/^(main|L-|cat-)/.test(hash)) { console.error(`✘ ${path.relative(ROOT, file)}: missing anchor #${hash}`); bad++; } continue; }
    const target = path.resolve(path.dirname(file), p.split('?')[0]);
    if (!fs.existsSync(target)) { console.error(`✘ ${path.relative(ROOT, file)}: broken link ${ref}`); bad++; }
  }
}
// registry paths
const reg = fs.readFileSync(path.join(ROOT, 'js/registry.js'), 'utf8');
for (const m of reg.matchAll(/T\('([a-z0-9-]+)', '[^']*', '([a-z-]+)'/g)) {
  checked++;
  const p = path.join(ROOT, 'topics', m[2], m[1] + '.html');
  if (!fs.existsSync(p)) { console.error(`✘ registry: page for ${m[1]} not found at ${path.relative(ROOT, p)}`); bad++; }
}
if (bad) { console.error(`\n${bad} broken reference(s) out of ${checked}.`); process.exit(1); }
console.log(`✔ ${checked} local references in ${files.length} HTML files resolve.`);
