/* VisualCS content — parallel speedup: speedup and efficiency, Amdahl's law and its ceiling 1/(1 − p), Gustafson's scaled speedup, overheads that make speedup peak, strong and weak scaling, the Karp–Flatt serial fraction, Flynn's taxonomy, throughput and latency (sections A–M). Simulation: js/viz/parallel-speedup.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** Amdahl: fixed problem, parallel fraction p on n processors. */
  const amdahl = (p, n) => 1 / ((1 - p) + p / n);
  /** Upper limit as n → ∞. */
  const ceiling = p => 1 / (1 - p);
  /** Gustafson: serial fraction s of the parallel run time, problem grows with n. */
  const gustafson = (s, n) => n - s * (n - 1);
  const efficiency = (S, n) => S / n;
  /** Karp–Flatt experimentally determined serial fraction from measured speedup S on n processors. */
  const karpFlatt = (S, n) => (1 / S - 1 / n) / (1 - 1 / n);
  /** Amdahl plus an overhead that grows like c·log₂ n (start-up, synchronisation, communication). */
  const withOverhead = (p, n, c) => 1 / ((1 - p) + p / n + c * Math.log2(n));
  /** Processor count that maximises the overhead model (integer search) and the calculus estimate p·ln2/c. */
  function bestN(p, c, max = 4096) { let best = 1, bs = 1; for (let n = 1; n <= max; n++) { const s = withOverhead(p, n, c); if (s > bs) { bs = s; best = n; } } return { n: best, S: bs, est: p * Math.LN2 / c }; }
  /** Processors needed to reach a target speedup under Amdahl (Infinity if unreachable). */
  const needed = (p, S) => S >= ceiling(p) ? Infinity : p / (1 / S - (1 - p));
  VCS.speedup = { amdahl, ceiling, gustafson, efficiency, karpFlatt, withOverhead, bestN, needed };

  VCS.defineTopic('parallel-speedup', {
    tagline: 'Ten processors rarely make a program ten times faster. <b>Amdahl’s law</b> says the serial part sets a hard ceiling of 1/(1 − p). <b>Gustafson’s law</b> answers that bigger machines usually run bigger problems. Real overheads make speedup peak and then fall.',
    A: {
      what: '<p>Parallel performance is measured by <b>speedup</b> S = T(1)/T(n), the old execution time divided by the new one on n processors, and by <b>efficiency</b> E = S/n, the fraction of the machine doing useful work. Perfect linear speedup means S = n and E = 1. In practice parallel programs pay for task start-up, synchronisation, data communication, library and OS overheads and task termination, so E &lt; 1.</p><p><b>Amdahl’s law</b> (1967) fixes the problem size. If a fraction p of the work can run in parallel, S(n) = 1/((1 − p) + p/n), and no number of processors can beat 1/(1 − p). <b>Gustafson’s law</b> (1988) fixes the run time instead: on a bigger machine you solve a bigger problem, so the serial part shrinks in relative terms and the scaled speedup is n − s(n − 1).</p>',
      why: 'These laws tell you, before you write a line of parallel code, whether buying more cores can possibly help, and where your effort should go: shrinking the serial part.',
      problem: 'Predict and measure how much faster a program gets on n processors, and explain why it stops getting faster.',
      where: 'Capacity planning for clusters and cloud jobs, GPU offload decisions, HPC scaling studies, database and web server tuning, choosing thread counts.',
      happens: 'Measure T(1) and T(n) → speedup and efficiency → split work into serial and parallel parts → Amdahl ceiling → if the problem grows, Gustafson → add overhead terms → find the processor count where speedup peaks.',
      model: '<b>A wedding banquet:</b> twenty cooks can chop vegetables twenty times faster, but the cake still bakes for an hour. However many cooks you hire, dinner can never come out faster than that hour (Amdahl). If you instead invite more guests as you hire more cooks, the cake hour becomes a small part of the evening (Gustafson).',
      outcomes: ['Compute speedup and efficiency from timings.', 'Apply Amdahl’s law and its ceiling 1/(1 − p).', 'Apply Gustafson’s scaled speedup.', 'Explain why overheads make speedup peak.', 'Estimate the serial fraction with the Karp–Flatt metric.', 'Classify machines with Flynn’s taxonomy.']
    },
    B: {
      title: 'The 64-core server that was barely faster',
      story: 'A team moves a report job from a 4-core laptop to a 64-core server and expects it to finish 16 times sooner. It finishes 3.2 times sooner. Profiling shows that loading and validating the input is single-threaded and takes 5% of the laptop run. Amdahl’s law with p = 0.95 gives 1/(0.05 + 0.95/64) ≈ 15.4 over one core, but already 3.48 on 4 cores, so going from 4 to 64 cores can give at most about 4.4×, and no machine can beat 20× over one core. Their measured 3.2× also includes thread start-up and merging. They parallelise the input parsing, and p rises to 0.995: now 64 cores give about 49× over one core. Later the job runs on a year of data instead of a month, and the speedup improves further, because the serial set-up stays the same while the parallel work grows. That is Gustafson’s point.',
      life: [['🎂', 'Banquet kitchen', 'The cake must bake for an hour.'], ['🚚', 'Moving house', 'More movers, but one staircase.'], ['🧾', 'Exam marking', 'One examiner signs every script.'], ['🏗️', 'Construction crew', 'Concrete sets at its own pace.'], ['🛒', 'Supermarket tills', 'More tills, one card machine.']],
      tech: [['Profilers', 'Find the serial fraction', ''], ['Strong scaling studies', 'Fixed size, more cores', ''], ['Weak scaling studies', 'Size grows with cores', ''], ['Roofline / HPC benchmarks', 'Peak vs achieved', '']],
      map: [['Cooks', 'Processors n', ''], ['Baking time', 'Serial fraction 1 − p', ''], ['Chopping', 'Parallel fraction p', ''], ['More guests', 'Scaled problem (Gustafson)', ''], ['Passing dishes', 'Communication overhead', '']],
      reality: 'Speedup can occasionally exceed n (superlinear speedup) when the per-processor data starts to fit in cache. That is a memory effect and does not contradict Amdahl, which assumes each unit of work costs the same.'
    },
    C: {
      intro: 'Speedup compares running times; the laws predict it from the parallel fraction.',
      math: `<div class="formula">S(n) = T(1) / T(n) &nbsp;·&nbsp; E(n) = S(n) / n &nbsp;·&nbsp; 0 &lt; E ≤ 1</div>
        <div class="formula">Amdahl: S(n) = 1 / ((1 − p) + p / n) &nbsp;→&nbsp; S(∞) = 1 / (1 − p)</div>
        <div class="formula">Gustafson: S(n) = n − s(n − 1) &nbsp;·&nbsp; s = serial share of the parallel run</div>
        <div class="formula">Karp–Flatt: e = (1/S − 1/n) / (1 − 1/n) &nbsp;·&nbsp; overhead model: S = 1 / ((1 − p) + p/n + c·log₂ n)</div>`,
      diagram: {
        w: 1100, h: 210, title: 'From timings to a scaling decision', desc: 'Measure, model, then decide where to spend effort.',
        nodes: [['t', 10, 75, 170, 60, 'Timings', 'T(1), T(n)', 'blue'], ['s', 230, 75, 170, 60, 'Speedup', 'S = T(1)/T(n)', 'green'], ['e', 450, 10, 180, 56, 'Efficiency', 'E = S/n', 'teal'], ['a', 450, 140, 180, 56, 'Amdahl', 'ceiling 1/(1−p)', 'red'], ['g', 690, 140, 180, 56, 'Gustafson', 'n − s(n − 1)', 'purple'], ['k', 690, 10, 180, 56, 'Karp–Flatt', 'serial fraction e', 'amber'], ['d', 930, 75, 160, 60, 'Decision', 'cores or code?', 'blue']],
        edges: [['t', 's', ''], ['s', 'e', ''], ['s', 'a', 'fixed size'], ['a', 'g', 'size grows'], ['e', 'k', ''], ['k', 'd', ''], ['g', 'd', '']]
      },
      legend: [['red', 'Fixed-size limit'], ['purple', 'Scaled problem'], ['amber', 'Measured serial fraction']]
    },
    D: {
      intro: 'Plot speedup against the number of processors on a log scale. Move the parallel fraction p and watch the Amdahl curve bend towards its ceiling, then compare Gustafson’s scaled speedup and a curve with overhead that peaks.',
      whatif: 'Set p = 0.99: how many processors do you need for half of the ceiling?',
      reality: 'Measured curves usually sit below Amdahl because overheads grow with n; occasional superlinear points come from cache effects.'
    },
    E: [
      ['Speedup & efficiency', 'S = T(1)/T(n), E = S/n.', 'How well cores are used.', 'Linear speedup S = n', 'Timings', 'S, E', 'Amdahl.'],
      ['Amdahl’s law', 'Fixed problem, fraction p parallel.', 'Serial part dominates.', 'p = 0.9, n = 10 → 5.26', 'p, n', 'S(n)', 'Ceiling.'],
      ['The ceiling', 'n → ∞ gives 1/(1 − p).', 'Hard upper bound.', '5% serial → 20×', 'p', 'Limit', 'Grow the problem.'],
      ['Gustafson’s law', 'Problem grows with n.', 'Scaled speedup.', 'n − s(n − 1)', 's, n', 'Scaled S', 'Overheads.'],
      ['Overheads & scalability', 'Start-up, sync, communication.', 'Speedup peaks.', 'c·log₂ n term', 'p, c', 'Best n', 'Measure.'],
      ['Measuring', 'Karp–Flatt serial fraction.', 'Diagnose poor scaling.', 'e from measured S', 'S, n', 'e', 'Done.']
    ],
    F: [
      { term: 'Speedup', alias: ['speedup', 'speed-up', 'linear speedup', 'superlinear speedup'], def: 'S(n) = T(1)/T(n): how many times faster the program runs on n processors than on one.', purpose: 'The headline measure of parallel benefit.', how: 'Time the best serial version and the parallel version.', example: '100 s on 1 core, 20 s on 8 cores → S = 5.', related: 'Efficiency', deep: '<p>Linear speedup means S = Θ(n); perfect linear speedup means S = n. Superlinear speedup (S &gt; n) usually comes from cache or memory effects.</p>' },
      { term: 'Efficiency', alias: ['efficiency', 'parallel efficiency'], def: 'E(n) = S(n)/n: the fraction of the processors’ time spent on useful work.', purpose: 'Shows how much of the machine is wasted.', how: 'Divide speedup by processor count.', example: 'S = 5 on 8 cores → E = 0.625.', related: 'Speedup', deep: '<p>0 &lt; E ≤ 1 for ordinary programs. Parallel programs trade efficiency for a shorter time to answer.</p>' },
      { term: 'Amdahl’s law', alias: ['amdahl', 'amdahls law', 'amdahl’s law', "amdahl's law", 'fixed-size speedup'], def: 'For a fixed problem with parallel fraction p, S(n) = 1/((1 − p) + p/n).', purpose: 'Bounds the benefit of adding processors.', how: 'Serial part unchanged; parallel part divided by n.', example: 'p = 0.9, n = 10 → 5.26.', related: 'Ceiling 1/(1 − p)', deep: '<p>As n → ∞ the speedup tends to 1/(1 − p). With 5% serial code the limit is 20, whatever the machine.</p>' },
      { term: 'Gustafson’s law', alias: ['gustafson', 'gustafsons law', 'gustafson’s law', "gustafson's law", 'scaled speedup', 'weak scaling'], def: 'If the problem grows with the machine so the run time stays fixed, the scaled speedup is n − s(n − 1).', purpose: 'Explains why big machines are still useful.', how: 's is the serial share measured on the parallel run.', example: 's = 0.05, n = 64 → 60.85.', related: 'Weak scaling', deep: '<p>Amdahl answers “how much faster for the same job?”; Gustafson answers “how much more work in the same time?”.</p>' },
      { term: 'Serial fraction', alias: ['serial fraction', 'sequential fraction', 'karp-flatt', 'karp–flatt', 'karp flatt metric'], def: 'The share 1 − p of the work that cannot run in parallel; Karp–Flatt estimates it from a measured speedup.', purpose: 'Diagnoses scaling problems.', how: 'e = (1/S − 1/n)/(1 − 1/n).', example: 'S = 5.26 on 10 → e ≈ 0.10.', related: 'Amdahl’s law', deep: '<p>If e grows as n grows, overheads (not the code’s serial part) are what limit scaling.</p>' },
      { term: 'Scalability', alias: ['scalability', 'strong scaling', 'scalable'], def: 'How performance changes as resources are added: strong scaling keeps the problem fixed, weak scaling grows it with n.', purpose: 'Judges whether more hardware helps.', how: 'Plot time or cost against n or problem size.', example: 'Weak scaling: 1 GB per node as nodes grow.', related: 'Gustafson’s law', deep: '<p>Scalability is measured with a cost versus problem-size graph; a scalable solution grows resources in proportion to the problem.</p>' },
      { term: 'Flynn’s taxonomy', alias: ['flynn', 'flynns taxonomy', 'sisd', 'simd', 'misd', 'mimd'], def: 'Classifies machines by instruction and data streams: SISD, SIMD, MISD, MIMD.', purpose: 'Names the kind of parallelism.', how: 'Single/multiple instruction × single/multiple data.', example: 'Multicore CPU = MIMD; GPU warps = SIMD.', related: 'Data parallelism', deep: '<p>SISD is a uniprocessor; SIMD is data parallelism (vector units, GPUs); MISD is rare; MIMD covers multicores and clusters.</p>' }
    ],
    G: function () {
      const M = VCS.speedup, ex = [0.6, 0.8, 0.9, 0.99].map(p => [p, M.amdahl(p, 10)]);
      const ceil95 = M.ceiling(0.95), g = M.gustafson(0.05, 64), kf = M.karpFlatt(M.amdahl(0.9, 10), 10), b = M.bestN(0.95, 0.01);
      const story = [M.amdahl(0.95, 64), M.amdahl(0.95, 64) / M.amdahl(0.95, 4), M.amdahl(0.995, 64)], need = M.needed(0.9, 8);
      return {
        intro: 'The standard Amdahl examples on 10 processors, the ceiling, Gustafson, Karp–Flatt and an overhead peak.',
        steps: [
          ['Amdahl on 10 processors', `<div class="calc">${ex.map(([p, s]) => `p = ${p}: S = ${s.toFixed(2)}`).join(' · ')}</div>`],
          ['Efficiency', `<div class="calc">${ex.map(([p, s]) => `p = ${p}: E = ${M.efficiency(s, 10).toFixed(3)}`).join(' · ')}</div>`],
          ['Ceiling', `<div class="calc">5% serial → S(∞) = 1/0.05 = ${ceil95.toFixed(0)}</div>`],
          ['Processors for S = 8 when p = 0.9', `<div class="calc">n = p / (1/S − (1 − p)) = 0.9 / (0.125 − 0.1) = ${need.toFixed(0)}</div>`],
          ['Gustafson', `<div class="calc">s = 0.05, n = 64: 64 − 0.05·63 = ${g.toFixed(2)}</div>`],
          ['Karp–Flatt check', `<div class="calc">S = ${M.amdahl(0.9, 10).toFixed(4)} on 10 → e = ${kf.toFixed(4)} (the 10% serial part)</div>`],
          ['Overhead peak', `<div class="calc">p = 0.95, c = 0.01: best n = ${b.n}, S = ${b.S.toFixed(2)} (calculus estimate p·ln2/c = ${b.est.toFixed(1)})</div>`]
        ],
        result: `<p>Even 90% parallel code gives only ${ex[2][1].toFixed(2)}× on ten processors, and adding processors past about ${b.n} makes the overhead model slower.</p>`,
        interpret: 'The serial fraction, not the processor count, decides the ceiling. Shrink the serial part or grow the problem.',
        tryit: ['p = 0.8: what is the maximum speedup on any machine?', '<div class="calc">1/(1 − 0.8) = <span class="hl">5</span></div>'],
        verify: { ex: ex.map(([, s]) => +s.toFixed(4)), ceil95, g, kf, best: b.n, bS: b.S, story, need }
      };
    },
    H: {
      tables: [
        { title: 'Amdahl vs Gustafson', head: ['', 'Amdahl', 'Gustafson'], rows: [['Fixed quantity', 'Problem size', 'Run time'], ['Formula', '1/((1 − p) + p/n)', 'n − s(n − 1)'], ['As n → ∞', 'Tends to 1/(1 − p)', 'Grows linearly'], ['Scaling study', 'Strong scaling', 'Weak scaling'], ['Message', 'Serial code caps you', 'Bigger machines solve bigger problems']] },
        { title: 'Flynn’s taxonomy', head: ['Class', 'Streams', 'Example'], rows: [['SISD', '1 instruction, 1 data', 'Classic uniprocessor'], ['SIMD', '1 instruction, many data', 'Vector units, GPU warps'], ['MISD', 'Many instructions, 1 data', 'Rare (fault-tolerant pipelines)'], ['MIMD', 'Many instructions, many data', 'Multicore CPUs, clusters']] },
        { title: 'Costs that keep E below 1', head: ['Cost', 'Where it comes from'], rows: [['Start-up / termination', 'Creating and joining threads or processes'], ['Synchronisation', 'Locks, barriers, waiting'], ['Communication', 'Messages, cache-line transfers'], ['Software overhead', 'Parallel libraries, compilers, OS'], ['Load imbalance', 'Some processors idle while others work']] }
      ],
      choose: { options: ['Reduce the serial part', 'Add processors', 'Grow the problem size'], questions: [['Profile shows 30% of time in single-threaded parsing', [3, 0, 1], [1, 0, 0], 'Ceiling is only 3.3×.'], ['Efficiency still 0.9 at 32 cores', [0, 3, 1], [0, 1, 0], 'Room to scale.'], ['You need finer simulation grids, not faster results', [1, 1, 3], [0, 0, 1], 'Weak scaling.']] }
    },
    I: {
      adv: [['Quick estimate', 'One number p predicts the ceiling.'], ['Guides effort', 'Shows the serial part matters most.'], ['Measurable', 'Karp–Flatt reads e from timings.'], ['Two views', 'Strong and weak scaling.']],
      dis: [['p is hard to know', 'Must be measured.'], ['Ignores overheads', 'Real curves sit lower.'], ['Ignores memory effects', 'Cannot explain superlinear speedup.']],
      lim: [['Assumes uniform work', 'Every unit costs the same.'], ['Static serial part', 'Serial work may grow with n.'], ['No communication model', 'Needs extra terms.']],
      apps: [['Cluster sizing', ''], ['Choosing thread counts', ''], ['GPU offload decisions', ''], ['HPC scaling reports', '']]
    },
    J: {
      defs: [['Speedup', `${kw('T(1)/T(n)')}: old time over new time on n processors.`], ['Amdahl’s law', `S = ${kw('1/((1 − p) + p/n)')}, bounded by ${kw('1/(1 − p)')}.`], ['Gustafson’s law', `${kw('Scaled speedup')} n − s(n − 1) when the problem grows with n.`]],
      two: [['Define efficiency.', `<p>${kw('E = S/n')}, between 0 and 1.</p>`], ['Ceiling with 10% serial code?', '<p>1/0.1 = 10.</p>'], ['Strong vs weak scaling?', `<p>${kw('Fixed problem')} vs ${kw('problem grows')} with n.</p>`]],
      five: [['Derive Amdahl’s law and its limit.', '<p>T(n) = (1 − p)T + pT/n, divide T by it, let n → ∞.</p>'], ['Why do measured speedups fall below Amdahl?', '<p>Start-up, synchronisation, communication, imbalance; speedup can even fall as n grows.</p>']],
      ten: [['Compare Amdahl’s and Gustafson’s laws with numerical examples and explain what limits real speedup.', '<p>Full answer with the 10-processor examples, the ceiling, scaled speedup and overheads.</p>']],
      numerical: [['p = 0.6, n = 10?', '<div class="calc">1/(0.4 + 0.06) = <span class="hl">2.17</span></div>'], ['p = 0.99, n = 10?', '<div class="calc">1/(0.01 + 0.099) = <span class="hl">9.17</span></div>'], ['Gustafson s = 0.05, n = 64?', '<div class="calc"><span class="hl">60.85</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 2.</li><li>Amdahl and ceiling with numbers: 4.</li><li>Gustafson and overheads: 4.</li></ul>',
      keywords: ['speedup', 'efficiency', 'linear speedup', 'superlinear speedup', 'Amdahl’s law', 'parallel fraction', 'serial fraction', 'ceiling 1/(1 − p)', 'Gustafson’s law', 'scaled speedup', 'strong scaling', 'weak scaling', 'overhead', 'load imbalance', 'Karp–Flatt metric', 'Flynn’s taxonomy', 'SIMD', 'MIMD', 'throughput', 'latency']
    },
    K: [
      { t: 'num', q: 'Amdahl: p = 0.9 on 10 processors. Speedup (2 d.p.)?', a: 5.26, tol: 0.01, why: '1/(0.1 + 0.09).' },
      { t: 'num', q: 'Maximum possible speedup when 5% of the work is serial?', a: 20, tol: 0, why: '1/0.05.' },
      { t: 'num', q: 'Speedup 6 on 8 processors. Efficiency?', a: 0.75, tol: 0.001, why: '6/8.' },
      { t: 'mcq', q: 'Amdahl’s law assumes that…', o: ['The problem size is fixed', 'The run time is fixed', 'Communication is free and the problem grows', 'Speedup can exceed n'], a: 0, why: 'Fixed-size speedup.', no: [null, 'That is Gustafson.', 'Problem does not grow.', 'Not in this model.'] },
      { t: 'mcq', q: 'Gustafson’s scaled speedup with serial share s on n processors is…', o: ['n − s(n − 1)', '1/(s + (1 − s)/n)', 'n/s', 's·n'], a: 0, why: 'Scaled speedup.', no: [null, 'That is Amdahl.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: with enough processors, any program can reach any speedup.', a: false, why: 'Capped at 1/(1 − p).' },
      { t: 'match', q: 'Match each Flynn class to an example.', o: [['SISD', 'Single-core processor'], ['SIMD', 'GPU warp / vector unit'], ['MIMD', 'Multicore CPU'], ['MISD', 'Rare redundant pipelines']], why: 'Instruction × data streams.' },
      { t: 'fill', q: 'Speedup divided by the number of processors is called ____.', a: ['efficiency'], why: 'E = S/n.' },
      { t: 'scn', q: 'Measured speedups give a Karp–Flatt serial fraction that rises from 0.05 at 4 cores to 0.12 at 32 cores. Most likely cause?', o: ['Overheads growing with n', 'The serial code got longer', 'Superlinear cache effects', 'The parallel fraction increased'], a: 0, why: 'A constant serial part gives a constant e.', no: [null, 'Code did not change.', 'That lowers e.', 'That lowers e.'] },
      { t: 'order', q: 'Order a scaling study.', o: ['Time the best serial version', 'Time the parallel version on n processors', 'Compute speedup and efficiency', 'Estimate the serial fraction and decide'], why: 'Measure, compute, diagnose.' },
      { t: 'num', q: 'p = 0.9: processors needed for a speedup of 8?', a: 36, tol: 0, why: '0.9/(1/8 − 0.1) = 36.' }
    ],
    L: { scenario: 'Explain why a parallel program does not run n times faster on n processors.', model: '<p>“<b>Speedup</b> is T(1)/T(n) and <b>efficiency</b> is speedup divided by n. If a fraction p of the work is parallel, <b>Amdahl’s law</b> gives S = 1/((1 − p) + p/n), which can never exceed <b>1/(1 − p)</b>: 90% parallel code gives 5.26 on ten processors and at most 10 on any machine. <b>Gustafson’s law</b> notes that larger machines run larger problems, giving a scaled speedup n − s(n − 1). Real programs also pay for start-up, synchronisation and communication, so speedup peaks and can fall. The <b>Karp–Flatt</b> metric estimates the serial fraction from measured speedups and shows whether overheads are growing.”</p>', checklist: ['Speedup and efficiency', 'Amdahl’s formula', 'Ceiling 1/(1 − p)', 'Worked example', 'Gustafson', 'Overheads', 'Karp–Flatt'] },
    M: {
      myths: [['n cores means n times faster.', 'Only if p = 1 and overheads are zero.', ''], ['Amdahl says big machines are useless.', 'Gustafson: grow the problem.', ''], ['Efficiency above 1 breaks the laws.', 'Cache effects, not more work done.', ''], ['The last 10% of serial code is not worth parallelising.', 'It sets the ceiling at 10×.', ''], ['More threads never slow you down.', 'Overheads can make speedup fall.', '']],
      sheet: { def: 'Speedup T(1)/T(n), limited by the serial fraction.', flow: 'time → S, E → p → Amdahl ceiling → Gustafson → overheads', points: ['S = T(1)/T(n).', 'E = S/n.', 'Amdahl 1/((1 − p) + p/n).', 'Ceiling 1/(1 − p).', 'Gustafson n − s(n − 1).', 'Karp–Flatt e.'], keywords: ['speedup', 'efficiency', 'Amdahl', 'Gustafson'], formula: 'S = 1/((1 − p) + p/n) ≤ 1/(1 − p)' }
    }
  });
})();
