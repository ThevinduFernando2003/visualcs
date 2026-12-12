#!/usr/bin/env node
/* =========================================================
   Dev tool: regenerate the README's counts, topic table and
   semester/module table from js/registry.js + content files.
   Usage: node tools/readme.js
   ========================================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const { loadAll, ROOT } = require('./lib');

const { VCS } = loadAll(false);
const file = path.join(ROOT, 'README.md');
let md = fs.readFileSync(file, 'utf8');
const quiz = Object.values(VCS.content).reduce((s, c) => s + (typeof c.K === 'function' ? c.K() : c.K).length, 0);
const nT = VCS.topics.length, nC = VCS.categories.length;

const between = (tag, body) => {
  const re = new RegExp(`(<!-- ${tag}:start -->)[\\s\\S]*?(<!-- ${tag}:end -->)`);
  if (!re.test(md)) throw new Error('README is missing the ' + tag + ' markers');
  md = md.replace(re, `$1\n${body}\n$2`);
};
const link = t => `[${t.title}](${t.path})`;
between('topics', ['| Category | Topics |', '|---|---|', ...VCS.categories.filter(c => VCS.topics.some(t => t.cat === c.id))
  .map(c => `| ${c.icon} ${c.name} | ${VCS.topics.filter(t => t.cat === c.id).map(link).join(' · ')} |`)].join('\n'));
between('semesters', ['| Semester | Module | Topics | Status |', '|---|---|---|---|', ...VCS.semesters.flatMap(s => s.modules.map(m =>
  `| ${s.n} | ${m.code ? '`' + m.code + '` ' : ''}${m.name} | ${m.topics.map(id => link(VCS.topicById[id])).join(' · ') || '—'} | ${m.status === 'complete' ? '✅ complete' : '🛠️ in progress'} |`))].join('\n'));
md = md.replace(/badge\/topics-(\d+|<!--n-->)-/, `badge/topics-${nT}-`)
  .replace(/\*\*\d+ topics, \d+ categories\*\*/, `**${nT} topics, ${nC} categories**`)
  .replace(/\*\*\d+ quiz questions\*\*/, `**${quiz} quiz questions**`);
fs.writeFileSync(file, md);
console.log(`README updated: ${nT} topics, ${nC} categories, ${quiz} quiz questions, ${VCS.semesters.reduce((s, x) => s + x.modules.length, 0)} modules.`);
