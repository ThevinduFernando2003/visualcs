/* VisualCS content — Branch Prediction (sections A–M). Simulation: js/viz/branch-prediction.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Predictor engine: static not-taken, 1-bit, 2-bit saturating (per-PC BHT) and gshare ---- */
  const BITS = 4, SIZE = 1 << BITS, MASK = SIZE - 1;
  const STATE = ['SN', 'WN', 'WT', 'ST'];
  function traces(seed) {
    const r = VCS.rng ? VCS.rng(seed || 3) : { next: Math.random };
    const loop = []; for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) loop.push([0x40, j < 3]);
    const nested = []; for (let o = 0; o < 4; o++) { for (let j = 0; j < 4; j++) nested.push([0x18, j < 3]); nested.push([0x24, o < 3]); }
    const alt = []; for (let k = 0; k < 32; k++) alt.push([0x30, k % 2 === 0]);
    const corr = []; for (let k = 0; k < 32; k++) { const x = r.next() < 0.5; corr.push([0x10, x]); corr.push([0x14, x]); }
    return {
      loop: { name: 'Loop (T T T N) × 8', ev: loop, note: 'A 4-iteration loop: taken 3 times, then falls through.' },
      nested: { name: 'Nested loops', ev: nested, note: 'Inner loop TTTN at 0x18, outer loop branch at 0x24.' },
      alt: { name: 'Alternating T N T N', ev: alt, note: 'A branch that flips every time (e.g. if (i % 2)).' },
      corr: { name: 'Correlated branches', ev: corr, note: 'Branch at 0x14 always does what 0x10 just did (if (x) … if (x) …), but 0x10 is random.' }
    };
  }
  function simulate(ev) {
    const bht1 = Array(SIZE).fill(0), bht2 = Array(SIZE).fill(1), pht = Array(SIZE).fill(1); let ghr = 0;
    const out = [], score = { nt: 0, one: 0, two: 0, gs: 0 };
    ev.forEach(([pc, t], k) => {
      const li = (pc >> 2) & MASK, gi = ((pc >> 2) ^ ghr) & MASK;
      const p = { nt: false, one: !!bht1[li], two: bht2[li] >= 2, gs: pht[gi] >= 2 };
      const rec = { k, pc, t, li, gi, ghr, p, two0: bht2[li], gs0: pht[gi] };
      for (const key in p) if (p[key] === t) score[key]++;
      bht1[li] = t ? 1 : 0;
      bht2[li] = t ? Math.min(3, bht2[li] + 1) : Math.max(0, bht2[li] - 1);
      pht[gi] = t ? Math.min(3, pht[gi] + 1) : Math.max(0, pht[gi] - 1);
      ghr = ((ghr << 1) | (t ? 1 : 0)) & MASK;
      Object.assign(rec, { two1: bht2[li], gs1: pht[gi], ghr1: ghr, bht2: bht2.slice(), pht: pht.slice(), score: Object.assign({}, score) });
      out.push(rec);
    });
    return out;
  }
  VCS.bp = { traces, simulate, BITS, SIZE, STATE, NAMES: { nt: 'Static not-taken', one: '1-bit', two: '2-bit saturating', gs: 'gshare' } };

  VCS.defineTopic('branch-prediction', {
    tagline: 'A pipeline must fetch the next instruction <b>before</b> it knows where a branch goes. Guess well — 95%+ of the time — and the pipeline never notices branches at all.',
    A: {
      what: 'Branch prediction guesses the outcome (taken/not taken) and target of a branch at fetch time so the pipeline can keep fetching. Static schemes always guess the same way; dynamic predictors learn from history using a Branch History Table (BHT) of 2-bit saturating counters, optionally indexed with a Global History Register (gshare). A Branch Target Buffer (BTB) supplies the target address.',
      why: 'About 1 in 5 instructions is a branch. With a 2–20 cycle misprediction penalty, poor prediction can double CPI; good prediction removes most control-hazard stalls.',
      problem: 'Knowing the next PC immediately, without waiting for the branch to execute.',
      where: 'Every pipelined processor: the gshare predictor with BHT/BTB in the SweRV EH1 RISC-V core, TAGE/perceptron predictors in modern x86/ARM cores.',
      happens: 'In IF, the PC (and global history) index the BHT and BTB. If the BHT says taken and the BTB hits, fetch continues at the stored target; otherwise PC + 4. When the branch resolves in EX, the counter and history are updated; a misprediction flushes the wrong-path instructions and restarts fetch.',
      model: '<b>A weather forecaster:</b> “it rained yesterday, so probably rain today” (1-bit). Smarter: only change the forecast after two surprises in a row (2-bit). Smartest: “after three sunny days then rain, it usually rains again” — use the pattern of recent days (global history).',
      outcomes: ['Explain static vs dynamic prediction and the role of BHT and BTB.', 'Trace a 2-bit saturating counter through a branch sequence.', 'Explain why 1-bit predictors mispredict twice per loop.', 'Compute a gshare index from PC and GHR.', 'Compute the CPI impact of mispredictions.']
    },
    B: {
      title: 'Guessing at a fork in the road',
      story: 'A delivery van drives at speed and reaches forks where a sign is only readable after passing them. The driver guesses. If wrong, they must reverse and lose time. A good driver remembers which way they went at each fork before (BHT), where each fork leads (BTB), and notices patterns — “after the bridge, the next fork is always left” (global history).',
      life: [['🛣️', 'Fork in the road', 'Branch instruction.'], ['🤔', 'Guess before reading the sign', 'Prediction at fetch.'], ['↩️', 'Reversing', 'Pipeline flush.'], ['📓', 'Notebook per fork', 'BHT (per-branch counters).'], ['🧭', 'Remembering the last few turns', 'Global history register.']],
      tech: [['BHT/PHT', 'Table of 2-bit counters', 'Taken if counter ≥ 2.'], ['GHR', 'Shift register of recent outcomes', '1 = taken.'], ['gshare', 'Index = PC ⊕ GHR', 'Combines where and when.'], ['BTB', 'Cache of branch targets', 'Next PC without decoding.'], ['Penalty', 'Cycles lost on a mispredict', 'Pipeline depth to resolution.']],
      map: [['Change your guess only after two wrong turns', '2-bit saturating counter', 'Hysteresis: one odd outcome does not flip the prediction.'], ['Pattern of recent turns', 'GHR', 'Captures correlation between branches.'], ['Address book of destinations', 'BTB', 'Gives the target before decode.']],
      reality: 'Modern predictors (TAGE, perceptron) exceed 97% accuracy on typical code; remaining mispredictions are a major performance limiter in deep pipelines.'
    },
    C: {
      intro: 'gshare as used in the SweRV EH1 core: PC and GHR are hashed to index a table of 2-bit counters, checked together with the BTB during fetch.',
      math: `<div class="formula">index = (PC ≫ 2) ⊕ GHR (mod 2ⁿ) &nbsp;&nbsp; predict taken ⇔ counter ∈ {10, 11} &nbsp;&nbsp; counter ← sat(counter ± 1)</div>
        <div class="formula" style="font-size:1.05rem">CPI = CPI<sub>base</sub> + f<sub>branch</sub> × misprediction rate × penalty &nbsp;&nbsp; GHR ← (GHR ≪ 1) | outcome</div>`,
      diagram: {
        w: 1100, h: 240, title: 'gshare predictor with BTB in the fetch stage', desc: 'The PC and the global history register are XORed to form an index into the pattern history table of 2-bit counters. In parallel the BTB is looked up with the PC. If the counter predicts taken and the BTB hits, the next PC is the BTB target; otherwise PC plus 4. When the branch resolves, the counter and GHR are updated and a misprediction flushes the pipeline.',
        nodes: [['pc', 20, 30, 130, 60, 'PC', 'fetch address', 'blue'], ['ghr', 20, 140, 130, 60, 'GHR', 'last n outcomes', 'purple'], ['x', 200, 85, 100, 60, 'XOR', 'hash', 'amber'], ['pht', 350, 70, 180, 90, 'PHT / BHT', '2-bit counters', 'green'], ['btb', 350, 180, 180, 56, 'BTB', 'PC → target', 'cyan'],
          ['mux', 590, 100, 150, 70, 'Next-PC select', 'target / PC+4', 'p'], ['ex', 800, 100, 130, 70, 'EX: resolve', 'actual outcome', 'red'], ['up', 970, 100, 120, 70, 'Update', 'counter, GHR, flush?', 'slate']],
        edges: [['pc', 'x', ''], ['ghr', 'x', ''], ['x', 'pht', 'index'], ['pc', 'btb', '', { via: [[170, 208]] }], ['pht', 'mux', 'T/N'], ['btb', 'mux', 'target'], ['mux', 'ex', 'speculative path'], ['ex', 'up', ''], ['up', 'ghr', 'shift in', { via: [[1030, 228], [85, 228]], dash: true }]]
      },
      legend: [['green', 'Learns per pattern'], ['red', 'Truth arrives late (EX)']]
    },
    D: {
      intro: 'Pick a branch pattern and step through each dynamic branch. All four predictors guess at once (✔/✘). The panels show the 2-bit BHT entry for this PC and the gshare computation (PC ⊕ GHR → index → counter). Accuracy bars update live.',
      whatif: '“Alternating” defeats 1-bit and 2-bit counters but gshare learns it after a few branches. “Correlated” — 0x10 is random, so nobody can predict it, but once warmed up gshare predicts 0x14 almost perfectly (a 2-bit counter manages only about half) because the history tells it what 0x10 just did.',
      reality: 'The 16-entry tables and 4-bit history here are tiny; real predictors have thousands of entries, so aliasing (two branches sharing a counter) is rarer.'
    },
    E: [
      ['Look up at fetch', 'Index the BHT/PHT (and BTB) using the PC — and GHR for gshare.', 'Prediction must be ready in the IF stage.', 'Predictor tables', 'PC, GHR', 'Counter, target', 'Predict.'],
      ['Predict direction and target', 'Counter ≥ 2 → taken; BTB hit gives the target.', 'Start fetching the likely path immediately.', 'Next-PC logic', 'Counter, BTB', 'Speculative next PC', 'Keep fetching.'],
      ['Execute speculatively', 'Instructions on the predicted path enter the pipeline.', 'No stall while waiting.', 'Pipeline', 'Predicted path', 'In-flight instructions', 'Resolve.'],
      ['Resolve the branch', 'EX compares operands and computes the real target.', 'Ground truth.', 'Branch unit', 'Operands', 'Actual outcome', 'Compare with prediction.'],
      ['Update predictor', 'Increment/decrement the counter (saturating); shift outcome into GHR; update BTB.', 'Learning.', 'Predictor', 'Outcome', 'New state', 'Next branch.'],
      ['Recover from misprediction', 'Flush wrong-path instructions; redirect fetch to the correct PC.', 'Correctness.', 'Pipeline control', 'Mismatch', 'Penalty cycles', 'Continue.']
    ],
    F: [
      { term: 'Static prediction', alias: ['predict not taken', 'predict taken', 'btfn'], def: 'A fixed guess that does not depend on runtime history.', purpose: 'Zero hardware cost.', how: 'Always not-taken; or backward-taken/forward-not-taken (loops branch backwards).', example: 'Predict not-taken mispredicts every loop iteration except the last.', related: 'Dynamic prediction', deep: '<p>Compilers can provide hints by laying out likely paths as fall-through.</p>' },
      { term: '2-bit saturating counter', alias: ['saturating counter', 'bimodal', '2-bit predictor'], def: 'A counter 0–3 per branch; ≥ 2 predicts taken; increments on taken, decrements on not-taken, saturating at the ends.', purpose: 'Hysteresis: one anomaly does not flip the prediction.', how: 'States SN (00), WN (01), WT (10), ST (11).', example: 'Loop TTTN: only the exit mispredicts.', related: '1-bit predictor', deep: '<p>A 1-bit predictor mispredicts twice per loop execution (exit and re-entry).</p>' },
      { term: 'Branch History Table', alias: ['bht', 'pht', 'pattern history table'], def: 'A small memory of 2-bit counters indexed by (bits of) the PC or a hash.', purpose: 'Stores learned direction.', how: 'Indexed at fetch, updated at resolve.', example: 'SweRV’s BHT is indexed by the gshare hash.', related: 'Aliasing', deep: '<p>Different branches mapping to the same entry interfere (aliasing).</p>' },
      { term: 'Global History Register', alias: ['ghr', 'global history'], def: 'A shift register of the outcomes of the most recent branches.', purpose: 'Captures correlation between branches.', how: 'GHR ← (GHR ≪ 1) | outcome.', example: 'If the last outcomes were T,T,N the GHR is …110.', related: 'gshare', deep: '<p>Two-level adaptive predictors (Yeh & Patt) use history to select a counter.</p>' },
      { term: 'gshare', alias: ['global share'], def: 'Indexes the counter table with PC ⊕ GHR.', purpose: 'Uses both branch identity and recent behaviour with one table.', how: 'XOR spreads entries and reduces aliasing compared with concatenation.', example: 'PC index 0101, GHR 0011 → index 0110.', related: 'BHT', deep: '<p>Proposed by McFarling (1993); still a building block of tournament predictors.</p>' },
      { term: 'Branch Target Buffer', alias: ['btb', 'target buffer'], def: 'A cache mapping branch PCs to their last taken target.', purpose: 'Provides the target address in IF.', how: 'Hit + predicted taken → fetch target next cycle.', example: 'Loop back-edge target cached after the first iteration.', related: 'Return address stack', deep: '<p>Returns use a return-address stack because their target varies.</p>' },
      { term: 'Misprediction penalty', alias: ['penalty', 'flush'], def: 'Cycles lost when the guess was wrong.', purpose: 'Determines the value of accuracy.', how: 'Number of stages between fetch and resolution.', example: '15-stage pipeline: ~15 cycles per mispredict.', related: 'CPI', deep: '<p>Effective CPI = base + branch frequency × miss rate × penalty.</p>' }
    ],
    G: function () {
      const B = VCS.bp, ev = B.traces().loop.ev.slice(0, 12), r = B.simulate(ev);
      const penalty = 3, fb = 0.2;
      const rate = k => 1 - B.simulate(B.traces().loop.ev).slice(-1)[0].score[k] / 32;
      return {
        intro: 'A loop branch with pattern T T T N (4 iterations), run 3 times. Counters start at WN (01).',
        steps: [
          ['2-bit counter trace', `<div class="calc">${r.map(x => `#${String(x.k + 1).padStart(2)} actual ${x.t ? 'T' : 'N'}  counter ${B.STATE[x.two0]} → predict ${x.p.two ? 'T' : 'N'} ${x.p.two === x.t ? '✔' : '✘'} → ${B.STATE[x.two1]}`).join('\n')}</div>`],
          ['1-bit vs 2-bit on the same 12 branches', `<div class="calc">1-bit correct: ${r.slice(-1)[0].score.one}/12   2-bit correct: ${r.slice(-1)[0].score.two}/12   static NT: ${r.slice(-1)[0].score.nt}/12</div><p>After warm-up the 1-bit predictor misses twice per loop (the exit and the first iteration of the next run); the 2-bit counter misses only the exit.</p>`],
          ['gshare index example', (() => { const x = B.simulate(B.traces().loop.ev)[9]; return `<div class="calc">PC = 0x${x.pc.toString(16)} → PC≫2 = ${((x.pc >> 2) & 15).toString(2).padStart(4, '0')}\nGHR = ${x.ghr.toString(2).padStart(4, '0')}\nindex = ${((x.pc >> 2) & 15).toString(2).padStart(4, '0')} ⊕ ${x.ghr.toString(2).padStart(4, '0')} = ${x.gi.toString(2).padStart(4, '0')} (entry ${x.gi})</div>`; })()],
          ['CPI impact (20% branches, penalty 3 cycles)', `<div class="calc">${['nt', 'one', 'two', 'gs'].map(k => `${B.NAMES[k].padEnd(18)} miss ${VCS.fmt(rate(k) * 100, 1)}% → CPI = 1 + 0.2 × ${VCS.fmt(rate(k), 3)} × 3 = ${VCS.fmt(1 + fb * rate(k) * penalty, 3)}`).join('\n')}</div>`]
        ],
        result: `<p>On 32 loop branches: static ${B.simulate(B.traces().loop.ev).slice(-1)[0].score.nt}/32, 1-bit ${B.simulate(B.traces().loop.ev).slice(-1)[0].score.one}/32, 2-bit ${B.simulate(B.traces().loop.ev).slice(-1)[0].score.two}/32, gshare ${B.simulate(B.traces().loop.ev).slice(-1)[0].score.gs}/32 correct.</p>`,
        interpret: 'With 4 bits of history gshare sees “TTT” before the exit and learns it as a separate pattern, so after warm-up it predicts the exit too.',
        tryit: ['A 2-bit counter is in state ST (11). The branch is not taken once, then taken. What are the predictions?', '<p>ST predicts T (miss) → WT; WT still predicts <b>T</b> (hit) → ST. One anomaly costs only one misprediction.</p>']
      };
    },
    H: {
      tables: [{ title: 'Predictors compared', head: ['Predictor', 'Hardware', 'Learns', 'Weakness'], rows: [['Static not-taken', 'None', 'Nothing', 'Loops'], ['1-bit', '1 bit/entry', 'Last outcome', '2 misses per loop'], ['2-bit saturating', '2 bits/entry', 'Bias of each branch', 'Patterns/correlation'], ['gshare', 'Counters + GHR', 'Global patterns', 'Warm-up, aliasing'], ['Tournament / TAGE', 'Multiple tables + chooser', 'Best of several', 'Complexity']] },
        { title: 'Control-hazard handling', head: ['Scheme', 'Hardware', 'Penalty'], rows: [['Freeze/flush', 'None', 'Every branch'], ['Predict not-taken', 'Flush logic', 'Taken branches'], ['Delayed branch', 'Compiler', 'Unfilled slots'], ['Dynamic + BTB', 'Tables', 'Mispredictions only']] }],
      choose: { options: ['Static not-taken', '2-bit BHT', 'gshare'], questions: [['Tiny microcontroller, area is critical?', [3, 1, 0], [0, 2, 2], 'No tables needed.'], ['Code is dominated by loops with stable behaviour?', [0, 3, 2], [2, 0, 1], 'Bimodal counters handle loops well.'], ['Branches depend on the outcome of earlier branches?', [0, 0, 3], [1, 2, 0], 'Global history captures correlation.']] }
    },
    I: {
      adv: [['Removes most control stalls', '>90% accuracy typical.'], ['Cheap for its benefit', 'A few KB of SRAM.'], ['Transparent', 'No software changes.'], ['Enables deep pipelines', 'Speculation keeps them full.']],
      dis: [['Mispredictions still cost', 'Penalty grows with depth.'], ['Warm-up', 'Cold tables mispredict.'], ['Aliasing', 'Shared entries interfere.'], ['Security', 'Speculative execution side channels (Spectre).']],
      lim: [['Truly random branches', 'Unpredictable by any method.'], ['Indirect branches', 'Need target predictors.'], ['Context switches', 'Pollute history.']],
      apps: [['All pipelined CPUs', 'Fetch-stage prediction.'], ['SweRV EH1 core', 'gshare + BTB.'], ['GPUs', 'Prefer predication/divergence handling instead.'], ['Compilers', 'Profile-guided layout.']]
    },
    J: {
      defs: [['Branch prediction', `Guessing a branch’s ${kw('outcome and target at fetch')} to avoid control stalls.`], ['2-bit saturating counter', `Per-branch counter 0–3; ${kw('≥ 2 predicts taken')}; changes prediction only after ${kw('two consecutive mispredictions')} from a strong state.`], ['BTB', `Cache of ${kw('branch target addresses')} looked up with the PC.`]],
      two: [['Why is a 2-bit counter better than 1-bit for loops?', `<p>1-bit mispredicts at the ${kw('exit and re-entry')}; 2-bit only at the ${kw('exit')}.</p>`], ['What does gshare XOR?', '<p>The <mark class="kw">PC bits</mark> with the <mark class="kw">global history register</mark>.</p>'], ['Difference between BHT and BTB?', '<p>BHT predicts <mark class="kw">direction</mark>; BTB provides the <mark class="kw">target address</mark>.</p>']],
      five: [['Explain how gshare is implemented in a processor (GHR, hashing, BHT, BTB).', '<p>Section C diagram and steps: hash PC ⊕ GHR → BHT counter; BTB lookup in parallel; predicted-taken + BTB hit → fetch target; update on resolve; flush on mispredict.</p>'], ['Trace a 2-bit counter for T T T N T T T N.', '<p>Section G trace table.</p>']],
      ten: [['Discuss control hazards and branch prediction techniques from static schemes to gshare, with performance analysis.', '<p>Control hazards → freeze/flush, predict not-taken/taken, delayed branch → dynamic: 1-bit, 2-bit (state diagram), BHT/BTB → correlating/gshare → worked trace → CPI formula with numbers → limitations → conclusion.</p>']],
      numerical: [['20% branches, 8% misprediction rate, 12-cycle penalty, base CPI 1. Effective CPI?', '<div class="calc">1 + 0.2 × 0.08 × 12 = <span class="hl">1.192</span></div>'], ['gshare with 6-bit index: PC≫2 = 101101, GHR = 110011. Index?', '<div class="calc">101101 ⊕ 110011 = <span class="hl">011110</span> (30)</div>']],
      marks: '<ul class="mb-0"><li>Control hazard explanation: 2.</li><li>Predictor mechanisms: 4.</li><li>Trace/diagram: 2.</li><li>Performance calculation: 2.</li></ul>',
      keywords: ['control hazard', 'static prediction', 'dynamic prediction', '2-bit saturating counter', 'BHT', 'BTB', 'GHR', 'gshare', 'misprediction penalty', 'flush']
    },
    K: [
      { t: 'mcq', q: 'A 2-bit counter predicts taken in which states?', o: ['00 and 01', '10 and 11', 'Only 11', 'Only 01'], a: 1, why: 'Weakly and strongly taken.', no: ['Those predict not-taken.', null, 'WT also predicts taken.', 'WN predicts not-taken.'] },
      { t: 'num', q: 'A 1-bit predictor on a loop that runs 10 iterations, executed many times: mispredictions per loop execution (steady state)?', a: 2, tol: 0, why: 'Exit and the first iteration of the next execution.' },
      { t: 'tf', q: 'True or false: the BTB predicts whether a branch is taken.', a: false, why: 'False — it supplies the target; the BHT predicts direction.' },
      { t: 'fill', q: 'gshare indexes its table with PC XOR the ____.', a: ['global history register', 'ghr', 'global history'], why: 'Global history register.' },
      { t: 'scn', q: 'Branch B2 always repeats the outcome of B1 just before it; B1 is random. Which predictor can predict B2 well?', o: ['Static not-taken', '2-bit per-branch counter', 'gshare', 'None'], a: 2, why: 'Global history contains B1’s outcome.', no: ['Fixed guess.', 'Sees only B2’s own (random) bias.', null, 'gshare can.'] },
      { t: 'num', q: 'CPI with 25% branches, 10% mispredict rate, penalty 4, base 1?', a: 1.1, tol: 0.001, why: '1 + 0.25 × 0.1 × 4 = 1.1.' },
      { t: 'mcq', q: 'What happens on a misprediction?', o: ['Nothing', 'Wrong-path instructions are flushed and fetch restarts at the correct PC', 'The program crashes', 'The BTB is cleared'], a: 1, why: 'Recovery via flush.', no: ['Results would be wrong.', null, 'Hardware recovers.', 'Only the entry is updated.'] },
      { t: 'order', q: 'Order the gshare prediction steps.', o: ['Hash PC with GHR', 'Read the 2-bit counter', 'Check BTB for target', 'Fetch predicted path', 'Resolve and update counter/GHR'], why: 'Index → predict → target → speculate → update.' },
      { t: 'match', q: 'Match state to meaning.', o: [['00', 'Strongly not taken'], ['01', 'Weakly not taken'], ['10', 'Weakly taken'], ['11', 'Strongly taken']], why: '2-bit counter states.' },
      { t: 'mcq', q: 'Why XOR instead of concatenating PC and history in gshare?', o: ['Faster clock', 'Uses the whole table with fewer index bits and spreads entries', 'XOR is required by RISC-V', 'It is more secure'], a: 1, why: 'Hashing makes better use of a fixed-size table.', no: ['Negligible.', null, 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: deeper pipelines make accurate branch prediction more important.', a: true, why: 'True — the misprediction penalty grows with pipeline depth.' }
    ],
    L: { scenario: 'Explain to a friend why their CPU “guesses” and how gshare guesses well.', model: '<p>“The CPU fetches instructions many cycles before it knows which way an if-statement goes, so it guesses. For each branch it keeps a tiny 2-bit counter: taken pushes it up, not-taken pushes it down, and it predicts ‘taken’ in the top two states — so one odd result doesn’t flip the guess, which is great for loops. Gshare goes further: it also remembers the last few branch outcomes in a history register and XORs that with the branch address to choose a counter, so the same branch can have different predictions depending on what just happened. A target buffer remembers where taken branches go. A wrong guess means throwing away the instructions fetched after the branch.”</p>', checklist: ['Why predict (fetch before resolve)', '2-bit counter hysteresis', 'Global history', 'PC ⊕ GHR index', 'BTB for targets', 'Flush on mispredict'] },
    M: {
      myths: [['The BTB predicts direction.', 'BTB = target; BHT = direction.', ''], ['1-bit is as good as 2-bit for loops.', '1-bit misses twice per loop.', ''], ['Prediction changes results.', 'Only timing; wrong paths are flushed.', ''], ['Bigger history is always better.', 'Longer warm-up and more aliasing.', ''], ['Random branches can be predicted.', 'No — expect ~50%.', '']],
      sheet: { def: 'Guess branch direction (BHT counters) and target (BTB) at fetch; update on resolve; flush on mispredict.', flow: 'PC (⊕ GHR) → counter → T/N + BTB target → speculative fetch → resolve in EX → update / flush', points: ['2-bit: ≥ 2 predicts taken; saturating ±1.', 'Loop TTTN: 1-bit misses 2, 2-bit misses 1.', 'gshare index = PC ⊕ GHR.', 'GHR ← (GHR ≪ 1) | outcome.', 'CPI = base + f_b × miss × penalty.'], keywords: ['BHT', 'BTB', 'GHR', 'gshare', 'saturating counter'], formula: 'CPI = CPI_base + f_branch × miss rate × penalty' }
    }
  });
})();
