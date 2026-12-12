#!/usr/bin/env node
/* =========================================================
   Dev tool: re-compute key worked-example numbers independently
   and compare them with the values the site's own code produces
   (worked examples are generated from the same code at runtime,
   so this guards the shared maths against regressions).
   Usage: node tools/verify-math.js
   ========================================================= */
'use strict';
const { sandbox, run } = require('./lib');

const ctx = sandbox();
['js/registry.js', 'js/core.js', 'js/algos.js'].forEach(f => run(ctx, f));
const VCS = ctx.VCS;
for (const t of VCS.topics) run(ctx, `js/content/${t.id}.js`);

let fails = 0, passes = 0;
const close = (name, got, want, tol = 1e-4) => {
  if (Math.abs(got - want) <= tol) passes++;
  else { fails++; console.error(`✘ ${name}: got ${got}, expected ${want}`); }
};
const eq = (name, got, want) => { if (JSON.stringify(got) === JSON.stringify(want)) passes++; else { fails++; console.error(`✘ ${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); } };

// --- Logistic regression worked example (hand-derived values) ---
const lr = VCS.content['logistic-regression'].G().verify;
close('LR mean log-loss', lr.loss, 0.25199, 2e-4);
close('LR dL/dw1', lr.gw1, -0.36262, 2e-4);
close('LR dL/dw2', lr.gw2, -0.17827, 2e-4);
close('LR dL/db', lr.gb, -0.02462, 2e-4);
close('LR w1 after update', lr.w1, 0.53626, 2e-4);
close('LR b after update', lr.b, -2.99754, 2e-4);

// --- Kafka partitioner: murmur2 must be deterministic and positive-masked ---
const p = VCS.kafkaPartition('C7', 3);
close('Kafka partition in range', p.p >= 0 && p.p < 3 ? 1 : 0, 1);
eq('Kafka murmur2 deterministic', VCS.murmur2('C7'), VCS.murmur2('C7'));

// --- MapReduce: Java String.hashCode and word counts ---
eq('Java hashCode("big")', VCS.javaHash('big'), 97536);
eq('Java hashCode("hello")', VCS.javaHash('hello'), 99162322);
const mr = VCS.content.mapreduce.G().verify;
eq('MapReduce pairs before/after combiner', [mr.pairs, mr.combined], [11, 9]);

// --- Regression OLS example ---
const ols = VCS.reg.ols(VCS.reg.example.x, VCS.reg.example.y);
close('OLS slope', ols.w, 6); close('OLS intercept', ols.b, 46);

// --- Decision tree entropy & gains (Quinlan) ---
close('Play-Tennis root entropy', VCS.dt.entropy(VCS.dt.rows), 0.9403, 1e-4);
close('Gain(Outlook)', VCS.dt.gain(VCS.dt.rows, 0).gain, 0.2467, 1e-3);
close('Gain(Humidity)', VCS.dt.gain(VCS.dt.rows, 2).gain, 0.1518, 1e-3);

// --- Naive Bayes classic example ---
const nb = VCS.nb.posterior(['Sunny', 'Cool', 'High', 'Strong'], 0);
close('NB P(No|x)', nb.post[1], 0.7954, 1e-3);

// --- Apriori (Han & Kamber) ---
const ap = VCS.algo.apriori(VCS.algo.basket.tx.map(t => t[1]), 2);
eq('Apriori L3', ap.levels[2].L.map(l => l.set.join(',')), ['I1,I2,I3', 'I1,I2,I5']);
eq('Apriori L2 size', ap.levels[1].L.length, 6);

// --- SQL joins row counts ---
eq('Join row counts', ['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS'].map(t => VCS.sqlj.join(t).length), [3, 5, 4, 6, 16]);

// --- B+ tree invariants ---
const bt = VCS.bptree(VCS.bpKeys);
const leaves = []; (function walk(n) { if (n.leaf) leaves.push(n); else n.children.forEach(walk); })(bt.root());
eq('B+ tree leaves sorted & complete', leaves.flatMap(l => l.keys), VCS.bpKeys.slice().sort((a, b) => a - b));

// --- Classification metrics ---
const cm = VCS.cls.confusion(VCS.cls.example.y, VCS.cls.example.p, 0.5);
eq('Confusion matrix', [cm.TP, cm.FP, cm.FN, cm.TN], [4, 1, 1, 4]);

// --- Attention rows sum to 1 ---
const at = VCS.attn.run(true);
close('Attention row sums', Math.max(...at.W.map(r => Math.abs(r.reduce((a, b) => a + b, 0) - 1))), 0, 1e-9);

// --- Time-series seasonal indices sum to zero ---
const d = VCS.ts.decompose(VCS.ts.quarterly, 4);
close('Seasonal indices sum', d.S.reduce((a, b) => a + b, 0), 0, 1e-9);

// --- Digital logic: K-map minimisation must equal the truth table (every preset, every input) ---
for (const [k, p] of Object.entries(VCS.logic.presets)) {
  const r = VCS.logic.qm(p.ones, 4, p.dc);
  let bad = 0;
  for (let x = 0; x < 16; x++) if (!p.dc.includes(x) && VCS.logic.evalTerms(r.chosen, x, 4) !== (p.ones.includes(x) ? 1 : 0)) bad++;
  eq(`QM ${k} matches truth table`, bad, 0);
}
eq('7-seg a literal count', VCS.logic.literals(VCS.logic.qm(VCS.logic.presets.seg.ones, 4).chosen), 14);

// --- Adder: exhaustive 4-bit add/sub against integer arithmetic; CLA carries = ripple carries ---
{
  let bad = 0;
  for (let a = -8; a < 8; a++) for (let b = -8; b < 8; b++) for (const s of [false, true]) {
    const r = VCS.adder.rca(a, b, s, 4), want = s ? a - b : a + b, ov = want < -8 || want > 7;
    if (r.overflow !== (ov ? 1 : 0) || (!ov && r.ss !== want)) bad++;
  }
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) if (VCS.adder.cla(a, b, 0).C[4] !== VCS.adder.rca(a, b, false).cout) bad++;
  eq('Adder exhaustive 4-bit', bad, 0);
}

// --- Sequential: counter bit k has period 2^(k+1) clock periods; latch/FF semantics ---
{
  const S = VCS.seq, clk = S.clockWave(32), c = S.counter(clk, 3);
  eq('Counter final count', c.count[31], 0);
  const F = S.dFlipFlop(S.defaultD, clk);
  let bad = 0; for (let t = 1; t < 32; t++) if (F[t] !== F[t - 1] && !S.rising(clk, t)) bad++;
  eq('Flip-flop changes only at rising edges', bad, 0);
}

// --- Nanoprocessor programs produce their documented results ---
{
  const N = VCS.nano, out = k => N.run(N.assemble(N.programs[k].src).words);
  eq('Nano sum R7', out('sum').R[7], 6);
  eq('Nano mul R7', out('mul').R[7], 6);
  eq('Nano countdown R7', out('down').R[7], 0);
  eq('Nano overflow flag', out('ovf').trace[2].V, 1);
  eq('Nano encode ADD R3,R5', N.assemble('ADD R3, R5').words[0], 0b000111010000);
}

if (fails) { console.error(`\n${fails} check(s) failed, ${passes} passed.`); process.exit(1); }
console.log(`✔ ${passes} numerical checks passed.`);
