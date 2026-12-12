/* VisualCS content — CPU Performance & Benchmarking (sections A–M). Simulation: js/viz/cpu-performance.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Performance engine ---- */
  function mix(classes, clockHz) {
    const ic = classes.reduce((s, c) => s + c.n, 0), cycles = classes.reduce((s, c) => s + c.n * c.cpi, 0);
    const cpi = cycles / ic, time = cycles / clockHz, mips = ic / time / 1e6;
    return { ic, cycles, cpi, time, mips };
  }
  const amdahl = (f, s) => 1 / ((1 - f) + f / s);
  const mean = { arith: a => a.reduce((s, x) => s + x, 0) / a.length, geo: a => Math.exp(a.reduce((s, x) => s + Math.log(x), 0) / a.length), harm: a => a.length / a.reduce((s, x) => s + 1 / x, 0) };
  // Classic example: machine times for two programs (seconds)
  const bench = { programs: ['P1', 'P2'], machines: { A: [1, 1000], B: [10, 100], C: [20, 20] } };
  function normalise(ref) {
    const out = {};
    for (const m in bench.machines) { const r = bench.machines[m].map((t, i) => t / bench.machines[ref][i]); out[m] = { ratios: r, am: mean.arith(r), gm: mean.geo(r), total: bench.machines[m].reduce((a, b) => a + b, 0) }; }
    return out;
  }
  const compilers = {
    c1: { name: 'Compiler 1', classes: [{ k: 'A (ALU)', n: 5e9, cpi: 1 }, { k: 'B (load/store)', n: 1e9, cpi: 2 }, { k: 'C (branch/mul)', n: 1e9, cpi: 3 }] },
    c2: { name: 'Compiler 2', classes: [{ k: 'A (ALU)', n: 10e9, cpi: 1 }, { k: 'B (load/store)', n: 1e9, cpi: 2 }, { k: 'C (branch/mul)', n: 1e9, cpi: 3 }] }
  };
  VCS.perf = { mix, amdahl, mean, bench, normalise, compilers, CLOCK: 4e9 };

  VCS.defineTopic('cpu-performance', {
    tagline: 'One equation explains almost every performance argument: <b>CPU time = instructions × cycles per instruction × seconds per cycle</b>. Change one factor and watch the others push back.',
    A: {
      what: 'Performance is the inverse of execution time. CPU time = Instruction Count × CPI × clock period (= IC × CPI / clock rate). Amdahl’s law limits the overall speedup from improving part of a system. Benchmarks — standard programs such as SPEC CPU — measure real workloads, and results are summarised with the geometric mean of normalised ratios.',
      why: 'Clock speed, core count or MIPS alone mislead. Comparing hardware, compilers or optimisations correctly requires measuring time on representative workloads and understanding which factor changed.',
      problem: 'Deciding fairly which computer, design change or compiler is faster, and by how much.',
      where: 'Buying hardware, choosing cloud instances, evaluating CPU design trade-offs (pipelining, caches), compiler optimisation, and benchmarking assignments comparing laptops, SBCs and servers.',
      happens: 'IC depends on the program, ISA and compiler; CPI on the microarchitecture (pipeline, caches, branch prediction) and instruction mix; clock rate on technology and pipeline depth. Benchmarks run real programs, report times, normalise to a reference machine and summarise.',
      model: '<b>A road trip:</b> time = number of stops (instructions) × minutes per stop (CPI) × … the speed of the clock. A faster car (clock) doesn’t help if your route has twice as many stops.',
      outcomes: ['Apply the CPU performance equation to compare designs.', 'Compute weighted CPI from an instruction mix.', 'Explain why MIPS and clock rate can mislead.', 'Apply Amdahl’s law and find the maximum speedup.', 'Normalise benchmark results and justify the geometric mean.']
    },
    B: {
      title: 'Planning a delivery route',
      story: 'A courier’s day depends on how many deliveries (instructions), how long each takes (CPI — parcels to big buildings take longer) and how fast they walk (clock). A faster walker who takes a route with twice as many stops can still finish later. And if 80% of the day is driving, making deliveries instant only saves 20% (Amdahl).',
      life: [['📦', 'Number of deliveries', 'Instruction count.'], ['⏱️', 'Minutes per delivery', 'CPI.'], ['🚶', 'Walking pace', 'Clock rate.'], ['🛣️', 'Part of the day you can speed up', 'Fraction f (Amdahl).'], ['📋', 'Standard test routes', 'Benchmarks.']],
      tech: [['IC', 'Instructions executed', 'Program, ISA, compiler.'], ['CPI', 'Average cycles per instruction', 'Microarchitecture, mix.'], ['f_clock', 'Cycles per second', 'Technology, pipeline.'], ['Speedup', 'Time_old / Time_new', 'Higher is better.'], ['SPEC ratio', 'Reference time / measured time', 'Summarised by geometric mean.']],
      map: [['Faster walker, longer route', 'Higher clock, more instructions', 'Time can increase.'], ['Optimising the delivery step only', 'Amdahl’s law', 'Unchanged part limits the gain.'], ['Comparing couriers on many routes', 'Benchmark suite', 'Geometric mean of ratios.']],
      reality: 'Modern CPUs also vary clock with temperature (turbo/thermal throttling), so benchmarking needs warm-up runs, repeated measurements and controlled conditions.'
    },
    C: {
      intro: 'How each layer influences the three factors of the performance equation.',
      math: `<div class="formula">CPU time = IC × CPI × T<sub>clk</sub> = IC × CPI / f &nbsp;&nbsp; CPI = Σ (CPIᵢ × ICᵢ) / IC &nbsp;&nbsp; MIPS = IC / (time × 10⁶) = f / (CPI × 10⁶)</div>
        <div class="formula" style="font-size:1.05rem">Amdahl: Speedup = 1 / ((1 − f) + f / s) &nbsp;&nbsp; max = 1 / (1 − f) &nbsp;&nbsp; GM = (Π ratioᵢ)<sup>1/n</sup></div>`,
      diagram: {
        w: 1100, h: 220, title: 'What affects the performance equation', desc: 'Algorithm, programming language and compiler affect instruction count and CPI. The ISA affects instruction count, CPI and clock. The microarchitecture affects CPI and clock. Technology affects the clock rate. Together they give CPU time.',
        nodes: [['alg', 20, 20, 170, 54, 'Algorithm', '', 'slate'], ['cmp', 20, 84, 170, 54, 'Language & compiler', '', 'slate'], ['isa', 20, 148, 170, 54, 'ISA', '', 'slate'], ['ic', 300, 20, 170, 60, 'Instruction count', 'IC', 'blue'], ['cpi', 300, 90, 170, 60, 'CPI', 'cycles / instr', 'amber'], ['clk', 300, 160, 170, 56, 'Clock period', '1 / f', 'purple'],
          ['ua', 560, 120, 190, 54, 'Microarchitecture', 'pipeline, caches, BP', 'slate'], ['tech', 560, 175, 190, 44, 'Technology', 'transistors, power', 'slate'], ['t', 840, 80, 220, 80, 'CPU time', 'IC × CPI × Tclk', 'green']],
        edges: [['alg', 'ic', ''], ['cmp', 'ic', ''], ['cmp', 'cpi', ''], ['isa', 'ic', ''], ['isa', 'cpi', ''], ['ua', 'cpi', ''], ['ua', 'clk', ''], ['tech', 'clk', ''], ['ic', 't', ''], ['cpi', 't', ''], ['clk', 't', '']]
      },
      legend: [['green', 'The only fully reliable metric: time'], ['amber', 'Depends on mix and microarchitecture']]
    },
    D: {
      intro: 'Three experiments: <b>MIPS trap</b> (two compilers on a 4 GHz CPU), <b>Amdahl</b> (drag the fraction f and the speedup s and watch the curve flatten), and <b>Benchmark means</b> (normalise to different reference machines and see the arithmetic mean change its mind while the geometric mean stays consistent).',
      whatif: 'With f = 0.5 even an infinite speedup of that part gives only 2×. Change the reference machine in “Benchmark means”: the arithmetic mean ranks the machines differently each time; the geometric mean ratio between any two machines never changes.',
      reality: 'SPEC CPU reports SPECratio = reference time / your time for each program and the geometric mean of the ratios; it also requires reporting the full configuration so results are reproducible.'
    },
    E: [
      ['Measure time', 'Run the workload and measure wall-clock or CPU time.', 'Time is the true performance metric.', 'Timer / OS', 'Program', 'Seconds', 'Explain via the equation.'],
      ['Count instructions', 'IC from profilers/hardware counters.', 'Reflects algorithm, ISA and compiler.', 'perf counters', 'Execution', 'IC', 'Compute CPI.'],
      ['Compute CPI', 'Weighted average of class CPIs by instruction mix.', 'Captures microarchitecture effects.', 'Analyst', 'Mix, CPIᵢ', 'CPI', 'Multiply out.'],
      ['Apply the equation', 'Time = IC × CPI / f; compare alternatives.', 'Shows which factor changed.', 'Analyst', 'IC, CPI, f', 'Predicted time', 'Bound improvements.'],
      ['Bound with Amdahl', 'Speedup limited by the unimproved fraction.', 'Prioritise the common case.', 'Analyst', 'f, s', 'Overall speedup', 'Benchmark.'],
      ['Benchmark and summarise', 'Run a suite, normalise to a reference, take the geometric mean.', 'Fair, reproducible comparison.', 'Benchmark suite', 'Times', 'Score', 'Report with configuration.']
    ],
    F: [
      { term: 'CPU performance equation', alias: ['iron law', 'cpu time'], def: 'CPU time = Instruction count × CPI × clock period.', purpose: 'Decomposes performance into three factors.', how: 'Each design change affects one or more factors.', example: '10⁹ instr × 1.5 × 0.25 ns = 0.375 s.', related: 'CPI', deep: '<p>Sometimes called the “iron law” of processor performance.</p>' },
      { term: 'CPI', alias: ['cycles per instruction', 'ipc'], def: 'Average clock cycles per instruction (IPC = 1/CPI).', purpose: 'Summarises microarchitecture efficiency for a workload.', how: 'Σ(CPIᵢ × fractionᵢ).', example: '50% ALU (1), 30% load (2), 20% branch (3) → CPI 1.7.', related: 'Instruction mix', deep: '<p>Superscalar cores can achieve CPI < 1 (IPC > 1).</p>' },
      { term: 'Clock rate', alias: ['frequency', 'clock period', 'ghz'], def: 'Cycles per second; period = 1/rate.', purpose: 'Sets the length of a cycle.', how: 'Limited by the slowest pipeline stage, power and heat.', example: '4 GHz → 0.25 ns period.', related: 'Power wall', deep: '<p>Since ~2005 the power wall stopped rapid clock increases; designers turned to multicore.</p>' },
      { term: 'MIPS', alias: ['million instructions per second', 'mflops'], def: 'Instruction rate in millions per second.', purpose: 'Simple throughput number — often misleading.', how: 'MIPS = f / (CPI × 10⁶).', example: 'A compiler that adds cheap instructions can raise MIPS while slowing the program.', related: 'Performance pitfalls', deep: '<p>MIPS ignores instruction count and differs across ISAs, so it cannot compare different machines.</p>' },
      { term: 'Amdahl’s law', alias: ['amdahl', 'speedup', 'law of diminishing returns'], def: 'Overall speedup when a fraction f is sped up by s: 1/((1 − f) + f/s).', purpose: 'Shows the limit of partial improvements; make the common case fast.', how: 'As s → ∞, speedup → 1/(1 − f).', example: 'f = 0.8, s = 4 → 2.5×; max 5×.', related: 'Parallelism', deep: '<p>Applied to parallel computing: the serial fraction limits multicore speedup. Gustafson’s law considers growing problem sizes.</p>' },
      { term: 'Benchmark', alias: ['spec', 'benchmark suite', 'workload'], def: 'A standard program or suite used to measure performance.', purpose: 'Fair, repeatable comparisons on realistic work.', how: 'SPEC CPU, Geekbench, PassMark, sysbench, Linpack, application-specific tests.', example: 'SPECrate measures throughput; SPECspeed single-task time.', related: 'Geometric mean', deep: '<p>Microbenchmarks test one component (memory bandwidth, cache latency); macrobenchmarks run whole applications.</p>' },
      { term: 'Geometric mean', alias: ['geomean', 'normalised'], def: 'nth root of the product of n ratios.', purpose: 'Summarise normalised ratios consistently regardless of reference machine.', how: 'GM(A)/GM(B) is independent of the reference.', example: 'Ratios 10 and 0.1 → GM 1.', related: 'Arithmetic mean', deep: '<p>Use arithmetic mean for times, harmonic mean for rates when the same work is done, geometric mean for normalised ratios.</p>' },
      { term: 'Throughput vs latency', alias: ['response time', 'bandwidth'], def: 'Latency: time for one task; throughput: tasks per unit time.', purpose: 'Different users care about different metrics.', how: 'Pipelining and multicore raise throughput; faster cores reduce latency.', example: 'A server farm optimises throughput; a game optimises latency.', related: 'Pipelining', deep: '<p>Improving one does not always improve the other.</p>' }
    ],
    G: function () {
      const P = VCS.perf, a = P.mix(P.compilers.c1.classes, P.CLOCK), b = P.mix(P.compilers.c2.classes, P.CLOCK);
      const nA = P.normalise('A'), nB = P.normalise('B');
      return {
        intro: 'A 4 GHz processor with three instruction classes (CPI 1, 2, 3). Two compilers produce different code for the same program. Then Amdahl and benchmark summaries.',
        steps: [
          ['Compiler 1', `<div class="calc">IC = 5 + 1 + 1 = 7 × 10⁹\ncycles = 5×1 + 1×2 + 1×3 = ${a.cycles / 1e9} × 10⁹ → CPI = ${VCS.fmt(a.cpi, 3)}\ntime = ${a.cycles / 1e9}e9 / 4e9 = ${VCS.fmt(a.time, 3)} s\nMIPS = 7e9 / ${VCS.fmt(a.time, 3)} / 1e6 = ${Math.round(a.mips)}</div>`],
          ['Compiler 2', `<div class="calc">IC = 10 + 1 + 1 = 12 × 10⁹\ncycles = 10 + 2 + 3 = ${b.cycles / 1e9} × 10⁹ → CPI = ${VCS.fmt(b.cpi, 3)}\ntime = ${VCS.fmt(b.time, 3)} s\nMIPS = ${Math.round(b.mips)}</div>`],
          ['Amdahl: speed up 80% of the work 4×', `<div class="calc">S = 1 / (0.2 + 0.8/4) = 1 / 0.4 = ${VCS.fmt(P.amdahl(0.8, 4), 2)}×\nmax (s → ∞) = 1 / 0.2 = ${VCS.fmt(1 / 0.2, 2)}×</div>`],
          ['Benchmark means (times: P1, P2)', `<div class="calc">A: 1, 1000   B: 10, 100   C: 20, 20\nNormalised to A: B → AM ${VCS.fmt(nA.B.am, 2)}, GM ${VCS.fmt(nA.B.gm, 2)};  C → AM ${VCS.fmt(nA.C.am, 2)}, GM ${VCS.fmt(nA.C.gm, 3)}\nNormalised to B: A → AM ${VCS.fmt(nB.A.am, 2)}, GM ${VCS.fmt(nB.A.gm, 2)};  C → AM ${VCS.fmt(nB.C.am, 2)}, GM ${VCS.fmt(nB.C.gm, 3)}</div>`]
        ],
        result: `<p>Compiler 2 has the <b>higher MIPS</b> (${Math.round(b.mips)} vs ${Math.round(a.mips)}) yet is <b>slower</b> (${VCS.fmt(b.time, 2)} s vs ${VCS.fmt(a.time, 2)} s). Amdahl caps the 80%-part optimisation at 5×. With arithmetic means of normalised times, machine C looks ${nA.C.am > nA.B.am ? 'slowest' : 'fastest'} when normalised to A but ${nB.C.am < nB.A.am ? 'fastest' : 'slowest'} when normalised to B; geometric means rank consistently.</p>`,
        interpret: 'Only execution time is trustworthy. MIPS rewards executing many cheap instructions; arithmetic means of ratios depend on the arbitrary reference machine.',
        tryit: ['A program spends 30% of its time in I/O that you cannot improve. Best possible speedup from a faster CPU?', '<p>f = 0.7 → max = 1/0.3 ≈ <b>3.33×</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Performance metrics', head: ['Metric', 'Formula', 'Pitfall'], rows: [['Execution time', 'measured seconds', 'Must use representative workloads'], ['Clock rate', 'cycles/s', 'Ignores CPI and IC'], ['CPI', 'cycles / instruction', 'Ignores IC and clock'], ['MIPS', 'IC / (time × 10⁶)', 'Ignores IC differences across ISAs/compilers'], ['MFLOPS', 'FP ops / (time × 10⁶)', 'Depends on op mix']] },
        { title: 'Which mean?', head: ['Data', 'Use', 'Why'], rows: [['Execution times (same weight)', 'Arithmetic mean', 'Total time is what you wait for'], ['Rates over the same amount of work', 'Harmonic mean', 'Averages time correctly'], ['Ratios normalised to a reference', 'Geometric mean', 'Independent of the reference machine']] }],
      choose: { options: ['Total/arithmetic time', 'Geometric mean of ratios', 'Throughput (rate)'], questions: [['Do you run exactly this fixed set of programs every day?', [3, 0, 1], [0, 2, 1], 'Total time is the real cost.'], ['Comparing machines across a standard suite with a reference?', [0, 3, 0], [2, 0, 1], 'SPEC-style reporting.'], ['Serving many independent requests concurrently?', [0, 1, 3], [1, 1, 0], 'Throughput matters.']] }
    },
    I: {
      adv: [['Simple model', 'Three understandable factors.'], ['Explains trade-offs', 'Pipelining vs CPI vs clock.'], ['Amdahl guides effort', 'Make the common case fast.'], ['Benchmarks are repeatable', 'Standardised comparisons.']],
      dis: [['Benchmarks may not match your workload', 'Representative?'], ['Vendors tune for benchmarks', 'Benchmark-specific optimisations.'], ['Variability', 'Thermal throttling, background load, turbo.'], ['Single numbers hide detail', 'Mean hides per-program behaviour.']],
      lim: [['Memory/IO bound programs', 'CPU equation alone is incomplete.'], ['Parallel scaling', 'Needs Amdahl/Gustafson and communication costs.'], ['Energy', 'Performance per watt matters for mobile/cloud.']],
      apps: [['Hardware purchasing', 'Compare laptops/servers.'], ['Cloud sizing', 'Cost per performance.'], ['Compiler evaluation', 'IC/CPI changes.'], ['CPU design', 'Trade-off studies.'], ['Course assignments', 'Benchmarking devices with sysbench, Geekbench, stress-ng.']]
    },
    J: {
      defs: [['CPU time', `${kw('IC × CPI × clock period')}.`], ['Amdahl’s law', `Overall speedup = ${kw('1 / ((1 − f) + f/s)')}; limited by the ${kw('unimproved fraction')}.`], ['Benchmark', `A ${kw('standard workload')} used to compare performance.`]],
      two: [['Why is MIPS a poor metric?', `<p>It ignores ${kw('instruction count')} and differs across ISAs/compilers; higher MIPS can mean slower programs.</p>`], ['Why use the geometric mean for SPEC ratios?', '<p>Result is <mark class="kw">independent of the reference machine</mark>.</p>'], ['What does CPI depend on?', '<p><mark class="kw">Microarchitecture</mark> (pipeline, caches, prediction) and the <mark class="kw">instruction mix</mark>.</p>']],
      five: [['Compare two compilers using CPU time and MIPS (given class CPIs and counts).', '<p>Section G: compute cycles, CPI, time, MIPS; conclude time decides.</p>'], ['Explain Amdahl’s law with an example and its implication for multicore.', '<p>Formula, 80%/4× example → 2.5×, limit 5×; serial fraction limits parallel speedup.</p>']],
      ten: [['Discuss how computer performance is defined, measured and compared, including the CPU performance equation, Amdahl’s law, benchmarks and common pitfalls.', '<p>Response time vs throughput → performance = 1/time → equation and factors → CPI from mix → MIPS/clock pitfalls → Amdahl → benchmarks (types, SPEC, normalisation, geometric mean) → benchmarking methodology (warm-up, repetitions, controlled conditions) → conclusion.</p>']],
      numerical: [['Program: 2 × 10⁹ instructions, CPI 1.25, 2.5 GHz. CPU time?', '<div class="calc">2e9 × 1.25 / 2.5e9 = <span class="hl">1.0 s</span></div>'], ['Speed up 60% of a program by 3×. Overall speedup?', `<div class="calc">1 / (0.4 + 0.6/3) = 1/0.6 = <span class="hl">${VCS.fmt(VCS.perf.amdahl(0.6, 3), 3)}×</span></div>`]],
      marks: '<ul class="mb-0"><li>Equation and terms: 3.</li><li>Calculation: 3.</li><li>Amdahl/limits: 2.</li><li>Benchmarking discussion: 2.</li></ul>',
      keywords: ['execution time', 'instruction count', 'CPI', 'clock rate', 'MIPS', 'Amdahl’s law', 'speedup', 'benchmark', 'SPEC', 'geometric mean', 'throughput', 'latency']
    },
    K: [
      { t: 'num', q: 'CPU time (s) for 4 × 10⁹ instructions, CPI 2, clock 2 GHz?', a: 4, tol: 0.001, why: '4e9 × 2 / 2e9 = 4 s.' },
      { t: 'mcq', q: 'Which change can raise MIPS but slow the program?', o: ['Lower CPI', 'A compiler emitting many more cheap instructions', 'Higher clock', 'Better cache'], a: 1, why: 'More instructions, each cheap: MIPS up, time up.', no: ['Speeds up.', null, 'Speeds up.', 'Speeds up.'] },
      { t: 'num', q: 'Amdahl: f = 0.9, s = 9. Speedup?', a: 5, tol: 0.01, why: '1/(0.1 + 0.1) = 5.' },
      { t: 'tf', q: 'True or false: doubling clock rate always halves execution time.', a: false, why: 'False — CPI may rise (memory stalls) and other factors stay.' },
      { t: 'fill', q: 'Normalised benchmark ratios are summarised with the ____ mean.', a: ['geometric', 'geometric mean'], why: 'Reference-independent.' },
      { t: 'scn', q: 'Your program is 50% disk I/O. A CPU 10× faster gives at most…', o: ['10×', '5×', 'about 1.8×', '2× only in the limit'], a: 2, why: '1/(0.5 + 0.05) ≈ 1.82.', no: ['Ignores I/O.', 'No.', null, 'That is the limit with infinite speedup; with 10× it is 1.82.'] },
      { t: 'num', q: 'Weighted CPI: 60% ALU (1), 25% load (3), 15% branch (2)?', a: 1.65, tol: 0.001, why: '0.6 + 0.75 + 0.3 = 1.65.' },
      { t: 'order', q: 'Order a benchmarking study.', o: ['Choose representative benchmarks', 'Fix and document configuration', 'Warm up and run multiple times', 'Normalise to a reference', 'Summarise with geometric mean and report'], why: 'Methodology.' },
      { t: 'match', q: 'Match factor to what mainly affects it.', o: [['Instruction count', 'Algorithm, compiler, ISA'], ['CPI', 'Microarchitecture, instruction mix'], ['Clock rate', 'Technology, pipeline depth'], ['Execution time', 'All of the above']], why: 'Performance equation.' },
      { t: 'mcq', q: 'Maximum speedup if 25% of a program cannot be improved?', o: ['1.33×', '4×', '25×', 'Unlimited'], a: 1, why: '1/0.25 = 4.', no: ['That is if 75% cannot.', null, 'No.', 'Amdahl limits it.'] },
      { t: 'tf', q: 'True or false: throughput and latency always improve together.', a: false, why: 'False — e.g. more cores raise throughput without reducing single-task latency.' }
    ],
    L: { scenario: 'A friend says “my new laptop has 5 GHz, so it’s twice as fast as my old 2.5 GHz one”.', model: '<p>“Speed is time to finish your work, and time = number of instructions × average cycles per instruction ÷ clock rate. Clock is only one factor: if the new CPU needs more cycles per instruction, or your program waits on memory or disk, the gain shrinks. And if only part of the work speeds up, Amdahl’s law caps the total — speed up 80% of the work and you can never be more than 5× faster. That’s why we compare with benchmarks: run the same real programs on both, normalise to a reference and take the geometric mean.”</p>', checklist: ['Time is the metric', 'IC × CPI / f', 'Clock alone misleads', 'Amdahl’s limit', 'Benchmarks + geometric mean'] },
    M: {
      myths: [['Higher GHz = faster.', 'CPI and IC matter too.', ''], ['Higher MIPS = faster.', 'Not across compilers/ISAs.', ''], ['Average ratios with the arithmetic mean.', 'Geometric mean for normalised ratios.', ''], ['Speeding up part of a program speeds it up proportionally.', 'Amdahl’s law.', ''], ['One benchmark run is enough.', 'Warm up and repeat; control conditions.', '']],
      sheet: { def: 'Performance = 1/time; time = IC × CPI / f; Amdahl bounds partial speedups; benchmarks with geometric means compare machines.', flow: 'measure time → IC, CPI, f → compare factors → Amdahl bound → benchmark suite → normalise → geometric mean', points: ['CPU time = IC × CPI × Tclk.', 'CPI = Σ CPIᵢ × fractionᵢ.', 'MIPS = f/(CPI × 10⁶) — misleading.', 'Speedup = 1/((1−f) + f/s); max 1/(1−f).', 'Geometric mean for normalised ratios.'], keywords: ['CPI', 'instruction count', 'Amdahl', 'benchmark', 'geometric mean'], formula: 'Time = IC × CPI / f' }
    }
  });
})();
