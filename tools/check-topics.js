#!/usr/bin/env node
/* =========================================================
   Dev tool: verify every registered topic has a page shell,
   a content file with all mandatory sections A–M (and enough
   material), and a simulation file.
   Usage: node tools/check-topics.js
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadAll, ROOT } = require('./lib');

const { VCS } = loadAll(false);
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };

for (const t of VCS.topics) {
  const id = t.id;
  need(fs.existsSync(path.join(ROOT, t.path)), `${id}: missing page ${t.path} (run node tools/build-pages.js)`);
  need(fs.existsSync(path.join(ROOT, 'js/viz', id + '.js')), `${id}: missing js/viz/${id}.js`);
  const c = VCS.content[id];
  if (!c) { errors.push(`${id}: missing js/content/${id}.js`); continue; }
  for (const L of 'ABCDEFGHIJKLM') need(c[L] !== undefined, `${id}: section ${L} missing`);
  if (c.A) ['what', 'why', 'problem', 'where', 'happens', 'model'].forEach(k => need(c.A[k], `${id}: A.${k} missing`));
  if (c.A) need((c.A.outcomes || []).length >= 3, `${id}: A.outcomes needs ≥ 3`);
  if (c.B) need((c.B.map || []).length >= 3, `${id}: B.map needs ≥ 3 rows`);
  if (c.E) need(c.E.length >= 3 && c.E.every(s => s.length === 7), `${id}: E needs ≥ 3 stages of 7 fields`);
  if (c.F) need(c.F.length >= 5 && c.F.every(f => f.term && f.def && f.purpose && f.how && f.example && f.deep), `${id}: F needs ≥ 5 complete terms`);
  if (c.H) need((c.H.tables || []).length >= 1, `${id}: H needs a comparison table`);
  if (c.I) ['adv', 'dis', 'lim', 'apps'].forEach(k => need((c.I[k] || []).length >= 3, `${id}: I.${k} needs ≥ 3`));
  if (c.J) {
    need((c.J.two || []).length >= 3, `${id}: J.two needs ≥ 3`);
    need((c.J.five || []).length >= 2, `${id}: J.five needs ≥ 2`);
    need((c.J.ten || []).length >= 1, `${id}: J.ten needs ≥ 1`);
    need((c.J.keywords || []).length >= 5, `${id}: J.keywords needs ≥ 5`);
  }
  if (c.K) {
    need(c.K.length >= 10, `${id}: K needs ≥ 10 questions (has ${c.K.length})`);
    const types = new Set(c.K.map(q => q.t));
    ['mcq', 'tf', 'fill', 'order'].forEach(tp => need(types.has(tp), `${id}: K missing a "${tp}" question`));
    c.K.forEach((q, i) => {
      need(q.why, `${id}: K[${i}] missing explanation`);
      if (q.t === 'mcq' || q.t === 'scn') need(Number.isInteger(q.a) && q.a < q.o.length, `${id}: K[${i}] bad answer index`);
    });
  }
  if (c.L) need(c.L.scenario && c.L.model && (c.L.checklist || []).length >= 3, `${id}: L incomplete`);
  if (c.M) need((c.M.myths || []).length >= 5 && c.M.sheet && (c.M.sheet.points || []).length >= 5, `${id}: M needs ≥ 5 myths and a 5-point sheet`);
}
const pathIds = new Set(VCS.topics.map(t => t.id));
VCS.paths.forEach(p => p.steps.forEach(s => need(pathIds.has(s), `path ${p.id}: unknown topic ${s}`)));
VCS.topics.forEach(t => [...t.prereq, ...t.related].forEach(r => need(pathIds.has(r), `${t.id}: unknown linked topic ${r}`)));

// curriculum: every module topic must exist; 'complete' modules need ≥ 1 topic and no plan left
for (const s of VCS.subjects || []) for (const a of s.areas) for (const id of [...a.topics, ...a.also]) need(VCS.topicById[id], `subject ${s.id} / ${a.id}: unknown topic id ${id}`);
for (const t of VCS.topics) need(VCS.placeOf(t.id).home, `topic ${t.id} has no home area in VCS.subjects`);
for (const c of VCS.connections || []) need(VCS.topicById[c[0]] && VCS.topicById[c[1]], `connection ${c[0]} ↔ ${c[1]}: unknown topic`);
if (errors.length) { console.error(errors.map(e => '✘ ' + e).join('\n')); console.error(`\n${errors.length} problem(s).`); process.exit(1); }
console.log(`✔ All ${VCS.topics.length} topics have sections A–M, ≥ 10 quiz questions, pages and simulations.`);
