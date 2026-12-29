#!/usr/bin/env node
/* =========================================================
   Dev tool: deep content audit. Goes beyond check-topics.js:
   quiz answers are well-formed and unambiguous, decision tables
   match their options, worked examples run and render no NaN /
   undefined in computed output, HTML in every string is balanced, no placeholder
   text, no duplicate questions or glossary terms.
   Usage: node tools/audit-content.js [topic-id …]
   ========================================================= */
'use strict';
const { loadAll } = require('./lib');

const { VCS } = loadAll(false);
const only = process.argv.slice(2);
const errors = [];
const warn = [];
/* the site is organised by subject and topic, not by study programme */
const OFF_STYLE = /\b(semesters?|lectures?|lecturers?|courses?)\b/i;
const PLACEHOLDER = /\b(TODO|TBD|lorem ipsum|FIXME)\b|\[object Object\]|Full answer\./;
const BAD_VALUE = /\bundefined\b|\bNaN\b|Infinity/; /* only in computed worked-example output */
const TAGS = ['b', 'i', 'p', 'ul', 'ol', 'li', 'div', 'span', 'code', 'mark', 'sub', 'sup', 'em', 'strong', 'table', 'tr', 'td', 'th', 'pre', 'small'];

function strings(x, where, out) {
  if (typeof x === 'string') out.push([where, x]);
  else if (Array.isArray(x)) x.forEach((v, i) => strings(v, `${where}[${i}]`, out));
  else if (x && typeof x === 'object') Object.keys(x).forEach(k => strings(x[k], `${where}.${k}`, out));
  return out;
}
function balanced(s) {
  for (const t of TAGS) {
    const open = (s.match(new RegExp(`<${t}(\\s[^>]*)?>`, 'g')) || []).length, close = (s.match(new RegExp(`</${t}>`, 'g')) || []).length;
    if (open !== close) return `<${t}> ${open} open vs ${close} closed`;
  }
  return null;
}

for (const t of VCS.topics) {
  const id = t.id;
  if (only.length && !only.includes(id)) continue;
  const c = VCS.content[id];
  if (!c) continue;
  const bad = m => errors.push(`${id}: ${m}`);
  let g = null;
  try { g = typeof c.G === 'function' ? c.G() : c.G; } catch (e) { bad(`G() throws: ${e.message}`); }
  if (g) {
    if (!(g.steps || []).length) bad('G has no steps');
    if (!g.result) bad('G has no result');
  }
  for (const [where, s] of strings({ ...c, G: g }, id, [])) {
    const b = balanced(s); if (b) bad(`unbalanced HTML ${b} at ${where}`);
    if (PLACEHOLDER.test(s)) bad(`placeholder text at ${where}: “${s.match(PLACEHOLDER)[0]}”`);
    if (where.startsWith(id + '.G.') && BAD_VALUE.test(s)) bad(`computed value “${s.match(BAD_VALUE)[0]}” at ${where}`);
    if (OFF_STYLE.test(s)) bad(`off-style word “${s.match(OFF_STYLE)[0]}” at ${where}`);
  }
  /* exam answers: 2/5-mark and numerical answers must be written; an empty 10-mark answer is built from sections A, C, E, G and I */
  ['two', 'five', 'numerical'].forEach(k => ((c.J && c.J[k]) || []).forEach((x, i) => { if (!x[0] || !String(x[1] || '').replace(/<[^>]+>/g, '').trim()) bad(`J.${k}[${i}] has no answer`); }));
  if (((c.J && c.J.ten) || []).some(x => !x[1]) && !(c.A && c.A.what && c.A.why && c.A.happens && (c.E || []).length && c.I)) bad('J.ten essay cannot be built: A, E or I incomplete');
  const seen = new Set();
  (c.K || []).forEach((q, i) => {
    const at = `K[${i}]`, key = (q.q || '').trim().toLowerCase();
    if (!q.q) bad(`${at} has no question`);
    if (seen.has(key)) bad(`${at} duplicate question`); seen.add(key);
    if (q.t === 'mcq' || q.t === 'scn') {
      if (!Array.isArray(q.o) || q.o.length < 3) bad(`${at} needs ≥ 3 options`);
      else {
        if (new Set(q.o.map(o => String(o).trim())).size !== q.o.length) bad(`${at} duplicate options`);
        if (!(Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length)) bad(`${at} answer index out of range`);
        if (q.no && q.no.length !== q.o.length) bad(`${at} 'no' has ${q.no.length} entries for ${q.o.length} options`);
        if (q.no && q.no[q.a]) bad(`${at} 'no' explains the correct option as wrong`);
      }
    } else if (q.t === 'tf') { if (typeof q.a !== 'boolean') bad(`${at} true/false answer is not boolean`); }
    else if (q.t === 'num') { if (!Number.isFinite(q.a)) bad(`${at} numeric answer not finite`); if (!(q.tol >= 0)) bad(`${at} numeric tolerance missing`); }
    else if (q.t === 'fill') { if (!Array.isArray(q.a) || !q.a.length || q.a.some(a => typeof a !== 'string' || !a.trim())) bad(`${at} fill answers must be non-empty strings`); }
    else if (q.t === 'order') { if (!Array.isArray(q.o) || q.o.length < 3) bad(`${at} order needs ≥ 3 items`); else if (new Set(q.o).size !== q.o.length) bad(`${at} order has duplicate items`); }
    else if (q.t === 'match') {
      if (!Array.isArray(q.o) || q.o.length < 3 || q.o.some(p => !Array.isArray(p) || p.length !== 2)) bad(`${at} match needs ≥ 3 pairs`);
      else { if (new Set(q.o.map(p => p[0])).size !== q.o.length) bad(`${at} match has duplicate left items`); }
    } else bad(`${at} unknown type ${q.t}`);
  });
  const ch = c.H && c.H.choose;
  if (ch) (ch.questions || []).forEach((q, i) => {
    if (q[1].length !== ch.options.length || (q[2] && q[2].length !== ch.options.length)) bad(`H.choose[${i}] scores do not match ${ch.options.length} options`);
  });
  ((c.H && c.H.tables) || []).forEach((tb, i) => (tb.rows || []).forEach((r, j) => { if (r.length !== tb.head.length) bad(`H.tables[${i}] row ${j} has ${r.length} cells for ${tb.head.length} headings`); }));
  const terms = (c.F || []).map(f => f.term.toLowerCase());
  if (new Set(terms).size !== terms.length) bad('F has duplicate terms');
  if (c.E && c.E.length !== 6) warn.push(`${id}: E has ${c.E.length} stages (6 is the house style)`);
}
if (warn.length) console.log(`${warn.length} style note(s):\n` + warn.map(w => '• ' + w).join('\n'));
if (errors.length) { console.error(errors.map(e => '✘ ' + e).join('\n')); console.error(`\n${errors.length} problem(s).`); process.exit(1); }
console.log(`✔ Content audit passed for ${only.length || VCS.topics.length} topics.`);
