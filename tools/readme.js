#!/usr/bin/env node
/* =========================================================
   Dev tool: regenerate the README's counts and topic table from js/registry.js + content files.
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
const nT = VCS.topics.length, nC = VCS.subjects.filter(x => x.areas.some(a => a.topics.length)).length, nA = VCS.subjects.reduce((n, x) => n + x.areas.filter(a => a.topics.length).length, 0);

const between = (tag, body) => {
  const re = new RegExp(`(<!-- ${tag}:start -->)[\\s\\S]*?(<!-- ${tag}:end -->)`);
  if (!re.test(md)) throw new Error('README is missing the ' + tag + ' markers');
  md = md.replace(re, `$1\n${body}\n$2`);
};
const link = t => `[${t.title}](${t.path})`;
between('topics', ['| Subject | Area | Topics |', '|---|---|---|', ...VCS.subjects.flatMap(sb => sb.areas.filter(a => a.topics.length).map((a, i) =>
  `| ${i ? '' : sb.icon + ' ' + sb.name} | ${a.name} | ${a.topics.map(id => link(VCS.topicById[id])).join(' · ')} |`))].join('\n'));
md = md.replace(/badge\/topics-(\d+|<!--n-->)-/, `badge/topics-${nT}-`)
  .replace(/\*\*\d+ topics, \d+ (?:categories|subjects)[^*]*\*\*/, `**${nT} topics, ${nC} subjects, ${nA} areas**`)
  .replace(/\*\*\d+ quiz questions\*\*/, `**${quiz} quiz questions**`);
fs.writeFileSync(file, md);
console.log(`README updated: ${nT} topics, ${nC} subjects, ${nA} areas, ${quiz} quiz questions.`);
