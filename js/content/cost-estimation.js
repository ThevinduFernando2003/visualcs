/* VisualCS content — software cost estimation: function points, size in KLOC, basic and intermediate COCOMO, three-point (PERT) expert estimates with Delphi rounds, and a combined algorithmic + expert model by inverse-variance weighting (sections A–M). Simulation: js/viz/cost-estimation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const FP_TYPES = [['EI', 'External inputs', [3, 4, 6]], ['EO', 'External outputs', [4, 5, 7]], ['EQ', 'External inquiries', [3, 4, 6]], ['ILF', 'Internal logical files', [7, 10, 15]], ['EIF', 'External interface files', [5, 7, 10]]];
  /* Bus e-ticket counts per complexity [simple, average, complex] */
  const COUNTS = { EI: [4, 6, 2], EO: [2, 4, 2], EQ: [5, 4, 1], ILF: [2, 3, 1], EIF: [1, 2, 0] };
  const GSC = [['Data communications', 4], ['Distributed processing', 3], ['Performance', 4], ['Heavily used configuration', 3], ['Transaction rate', 4], ['Online data entry', 4], ['End-user efficiency', 4], ['Online update', 3], ['Complex processing', 2], ['Reusability', 2], ['Installation ease', 2], ['Operational ease', 3], ['Multiple sites', 2], ['Facilitate change', 3]];
  function functionPoints(counts = COUNTS, gsc = GSC.map(g => g[1])) {
    const rows = FP_TYPES.map(([id, nm, w]) => ({ id, nm, n: counts[id], w, sub: counts[id].reduce((s, c, k) => s + c * w[k], 0) }));
    const ufp = rows.reduce((s, r) => s + r.sub, 0), tdi = gsc.reduce((s, x) => s + x, 0), vaf = 0.65 + 0.01 * tdi;
    return { rows, ufp, tdi, vaf: +vaf.toFixed(2), fp: +(ufp * vaf).toFixed(1) };
  }
  const LOC_PER_FP = 53; // typical for Java
  const MODES = { organic: [2.4, 1.05, 2.5, 0.38], 'semi-detached': [3.0, 1.12, 2.5, 0.35], embedded: [3.6, 1.20, 2.5, 0.32] };
  const MODES_INT = { organic: [3.2, 1.05], 'semi-detached': [3.0, 1.12], embedded: [2.8, 1.20] };
  const DRIVERS = [['RELY required reliability', 'high', 1.15], ['CPLX product complexity', 'high', 1.15], ['ACAP analyst capability', 'high', 0.86], ['PCAP programmer capability', 'nominal', 1.00], ['TOOL use of tools', 'high', 0.91], ['SCED schedule constraint', 'low (compressed)', 1.08]];
  function cocomo(kloc, mode = 'organic', drivers = DRIVERS) {
    const [a, b, c, d] = MODES[mode], E = a * Math.pow(kloc, b), D = c * Math.pow(E, d);
    const eaf = drivers.reduce((p, x) => p * x[2], 1), [ai, bi] = MODES_INT[mode], Ei = ai * Math.pow(kloc, bi) * eaf, Di = c * Math.pow(Ei, d);
    return { E: +E.toFixed(1), D: +D.toFixed(1), staff: +(E / D).toFixed(1), eaf: +eaf.toFixed(3), Ei: +Ei.toFixed(1), Di: +Di.toFixed(1), staffI: +(Ei / Di).toFixed(1) };
  }
  /* Expert estimates (person-months): optimistic, most likely, pessimistic */
  const EXPERTS = [['Expert A', 22, 30, 50], ['Expert B', 26, 36, 58], ['Expert C', 18, 27, 44]];
  const pert = ([, o, m, p]) => ({ mean: (o + 4 * m + p) / 6, sd: (p - o) / 6 });
  /** Wideband Delphi: each round every estimate moves halfway to the group median. */
  function delphi(rounds = 3) {
    let est = EXPERTS.map(e => pert(e).mean); const out = [est.slice()];
    for (let r = 0; r < rounds; r++) { const s = est.slice().sort((a, b) => a - b), med = s[Math.floor(s.length / 2)]; est = est.map(x => x + (med - x) / 2); out.push(est.slice()); }
    return out;
  }
  /** Combine algorithmic (σ = 20% of estimate) and expert (pooled PERT) by inverse-variance weights. */
  function combine(alg, algRel = 0.2) {
    const ps = EXPERTS.map(pert), exp = ps.reduce((s, x) => s + x.mean, 0) / ps.length, sdExp = Math.sqrt(ps.reduce((s, x) => s + x.sd * x.sd, 0)) / ps.length, sdAlg = alg * algRel;
    const wA = (1 / sdAlg ** 2) / (1 / sdAlg ** 2 + 1 / sdExp ** 2), E = wA * alg + (1 - wA) * exp, sd = Math.sqrt(1 / (1 / sdAlg ** 2 + 1 / sdExp ** 2));
    return { alg, sdAlg: +sdAlg.toFixed(2), exp: +exp.toFixed(2), sdExp: +sdExp.toFixed(2), wA: +wA.toFixed(3), E: +E.toFixed(1), sd: +sd.toFixed(2), lo: +(E - 1.645 * sd).toFixed(1), hi: +(E + 1.645 * sd).toFixed(1) };
  }
  const RATE = 6500; // cost per person-month (currency units)
  function pipelineEst(gscScale = 1, mode = 'organic') {
    const F = functionPoints(COUNTS, GSC.map(g => Math.min(5, Math.round(g[1] * gscScale)))), kloc = +(F.fp * LOC_PER_FP / 1000).toFixed(2), Co = cocomo(kloc, mode), Cb = combine(Co.Ei);
    return { F, kloc, Co, Cb, cost: Math.round(Cb.E * RATE) };
  }
  VCS.cost = { FP_TYPES, COUNTS, GSC, functionPoints, LOC_PER_FP, MODES, DRIVERS, cocomo, EXPERTS, pert, delphi, combine, RATE, pipelineEst };

  VCS.defineTopic('cost-estimation', {
    tagline: 'How many person-months will it take? Measure the system in <b>function points</b>, convert to <b>KLOC</b>, run <b>COCOMO</b> (with cost drivers), ask experts for <b>three-point estimates</b> and converge them with <b>Delphi</b> — then <b>combine</b> the algorithmic and expert estimates, weighting each by how certain it is.',
    A: {
      what: 'Software cost estimation predicts the effort (person-months), duration and cost of a project. The two main families are algorithmic cost modelling — a formula relating size and product, process and people attributes to effort, calibrated on past projects — and expert judgement — experienced people estimate, often with three values (optimistic O, most likely M, pessimistic P) combined as the PERT mean (O + 4M + P)/6 with standard deviation (P − O)/6, and converged in Wideband Delphi rounds. Size can be measured as lines of code or, earlier and language-independently, as function points: count external inputs, outputs, inquiries, internal logical files and external interface files, weight them by complexity (unadjusted FP), then multiply by a value adjustment factor VAF = 0.65 + 0.01 × Σ (14 general system characteristics rated 0–5). COCOMO (Boehm) estimates effort E = a·KLOCᵇ person-months and schedule D = c·Eᵈ months, with coefficients for organic, semi-detached and embedded projects; intermediate COCOMO multiplies by an effort adjustment factor (EAF), the product of cost drivers such as required reliability, complexity, analyst capability and tool use. Because b > 1, effort grows faster than size (diseconomy of scale). Combining an algorithmic and an expert estimate by inverse-variance weighting gives a result more precise than either.',
      why: 'Bids, budgets, staffing and deadlines all depend on estimates. Under-estimates cause overruns and death marches; over-estimates lose contracts. Using two independent methods and stating uncertainty makes estimates defensible.',
      problem: 'Predict effort, duration, staffing and cost early, from incomplete information, with a known uncertainty.',
      where: 'Tenders and fixed-price contracts, project planning, portfolio decisions, agile release planning (story points are a relative-size cousin).',
      happens: 'Count function points → convert to KLOC → COCOMO effort and schedule → adjust with cost drivers → gather expert three-point estimates → Delphi → combine → cost and contingency.',
      model: '<b>Estimating a house build:</b> a quantity surveyor measures floor area and applies a cost per square metre adjusted for finishes (algorithmic); experienced builders each give best/likely/worst guesses (expert); a careful client weights both by how reliable each has been.',
      outcomes: ['Compute unadjusted and adjusted function points.', 'Convert FP to KLOC.', 'Apply basic and intermediate COCOMO.', 'Compute PERT means and standard deviations.', 'Run Delphi rounds.', 'Derive a combined estimate with a confidence range.']
    },
    B: {
      title: 'Pricing the e-ticket system',
      story: 'The analyst counts the ticket system’s inputs (buy ticket, register, buy pass…), outputs (receipts, QR codes, reports), inquiries, internal files (passengers, tickets, routes…) and external files (fare table, payment provider) — 205 unadjusted function points. The fourteen system characteristics sum to 43, so VAF = 1.08 and the system is about 221 FP. At 53 lines of Java per FP that is about 12 KLOC. Basic organic COCOMO gives about 32 person-months over about 9.3 months; the cost drivers (high reliability and complexity, but strong analysts and good tools, slightly compressed schedule) adjust it. Three experts give optimistic / likely / pessimistic figures; their PERT means are around 28–38 person-months and Delphi rounds pull them together. The client asked for both methods combined: weight each by the inverse of its variance, giving one estimate with a 90% range — and a price.',
      life: [['🏠', 'Cost per m² for a house', 'Algorithmic model.'], ['👷', 'Builders’ best/likely/worst', 'Three-point estimate.'], ['🗳️', 'Anonymous rounds of opinions', 'Delphi.'], ['⚖️', 'Trusting the more reliable source more', 'Inverse-variance weighting.'], ['📏', 'Measuring rooms before pricing', 'Function points.']],
      tech: [['Function point', 'Size from features', ''], ['KLOC', 'Thousand lines', ''], ['COCOMO', 'E = a·KLOCᵇ', ''], ['EAF', 'Cost-driver product', ''], ['PERT', '(O + 4M + P)/6', '']],
      map: [['Floor area', 'Function points', ''], ['Finishes', 'Cost drivers', ''], ['Builders’ guesses', 'Expert estimates', ''], ['Weighted average', 'Combined model', '']],
      reality: 'COCOMO II (with scale factors and early-design / post-architecture models) replaced COCOMO 81, and organisations calibrate coefficients on their own history; agile teams estimate in story points and measure velocity, but contracts still need effort and cost ranges.'
    },
    C: {
      intro: 'Size → effort → time → cost.',
      math: `<div class="formula">FP = UFP × (0.65 + 0.01 Σ GSCᵢ) &nbsp;&nbsp; KLOC = FP × LOC/FP ÷ 1000 &nbsp;&nbsp; E = a·KLOCᵇ × EAF &nbsp;&nbsp; D = c·Eᵈ &nbsp;&nbsp; staff = E ÷ D</div>
        <div class="formula" style="font-size:1rem">PERT: μ = (O + 4M + P)/6, σ = (P − O)/6 &nbsp;&nbsp; combined: w = σₑ² ÷ (σₐ² + σₑ²), E = w·Eₐ + (1 − w)·Eₑ, σ² = 1 ÷ (1/σₐ² + 1/σₑ²)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Two independent estimates, combined', desc: 'Function points give a size that COCOMO turns into effort and schedule; experts give three-point estimates refined by Delphi; both are combined by their uncertainty into one estimate and a price.',
        nodes: [['f', 10, 20, 170, 56, 'Function points', 'counts × weights × VAF', 'blue'], ['k', 210, 20, 140, 56, 'KLOC', 'LOC per FP', 'blue'], ['c', 380, 20, 190, 56, 'COCOMO', 'a·KLOCᵇ × EAF', 'purple'], ['x', 10, 125, 200, 56, 'Experts', 'O / M / P', 'amber'], ['p', 250, 125, 160, 56, 'PERT + Delphi', 'μ, σ, rounds', 'amber'], ['w', 620, 70, 230, 60, 'Combine', 'inverse-variance weights', 'green'], ['$', 890, 70, 190, 60, 'Cost', 'effort × rate', 'red']],
        edges: [['f', 'k', ''], ['k', 'c', ''], ['x', 'p', ''], ['c', 'w', ''], ['p', 'w', ''], ['w', '$', '']]
      },
      legend: [['blue', 'Size'], ['purple', 'Algorithmic'], ['amber', 'Expert'], ['green', 'Combined']]
    },
    D: {
      intro: 'Count the e-ticket system’s function points and adjust them, convert to KLOC, see COCOMO’s effort curve for the three project modes, apply cost drivers, collect three experts’ PERT estimates and run Delphi rounds, and combine both methods into one estimate with a 90% range and a price.',
      whatif: 'Raise the system-characteristics slider: VAF grows, so FP, KLOC, effort and price all grow. Switch to embedded mode: the exponent 1.20 makes effort grow much faster with size.',
      reality: 'Every number is computed from the counts, ratings, coefficients and expert figures shown.'
    },
    E: [
      ['Function points', 'Weighted counts × VAF.', 'Language-independent size.', 'FP analysis', 'Requirements', 'FP', 'Size.'],
      ['Size in KLOC', 'FP × LOC per FP.', 'Input to COCOMO.', 'Backfiring', 'FP', 'KLOC', 'Effort.'],
      ['COCOMO', 'E = a·KLOCᵇ; D = c·Eᵈ; EAF.', 'Algorithmic estimate.', 'Diseconomy of scale', 'KLOC, drivers', 'PM, months', 'Experts.'],
      ['Expert estimates', 'PERT three-point; Delphi.', 'Independent estimate.', 'Expert judgement', 'Experience', 'μ, σ', 'Combine.'],
      ['Combined model', 'Inverse-variance weights.', 'More precise.', 'Estimate fusion', 'Both', 'E ± range', 'Price.'],
      ['Cost and staffing', 'Effort × rate; staff = E/D.', 'Budget and plan.', 'Costing', 'E, D', 'Price, team', 'Plan.']
    ],
    F: [
      { term: 'Function points', alias: ['function point', 'function points', 'fp', 'ufp', 'unadjusted function points', 'value adjustment factor', 'vaf', 'general system characteristics'], def: 'Size measured from inputs, outputs, inquiries and files, weighted and adjusted.', purpose: 'Early, language-independent size.', how: 'UFP × (0.65 + 0.01 Σ GSC).', example: '205 UFP × 1.08 ≈ 221 FP.', related: 'KLOC', deep: '<p>VAF ranges from 0.65 to 1.35.</p>' },
      { term: 'COCOMO', alias: ['cocomo', 'constructive cost model', 'organic', 'semi-detached', 'embedded', 'cocomo ii'], def: 'Boehm’s algorithmic model E = a·KLOCᵇ, D = c·Eᵈ.', purpose: 'Effort and schedule.', how: 'Coefficients per mode; EAF in intermediate.', example: 'Organic: 2.4·KLOC^1.05.', related: 'Cost drivers', deep: '<p>b > 1: larger projects are less productive per line.</p>' },
      { term: 'Cost drivers (EAF)', alias: ['cost driver', 'effort adjustment factor', 'eaf', 'effort multiplier'], def: 'Multipliers for product, platform, personnel and project attributes.', purpose: 'Adjust nominal effort.', how: 'Product of the selected multipliers.', example: 'RELY high 1.15, ACAP high 0.86.', related: 'COCOMO', deep: '<p>Capable analysts can cut effort more than tools.</p>' },
      { term: 'Three-point (PERT) estimate', alias: ['pert', 'three point estimate', 'optimistic', 'pessimistic', 'most likely', 'beta distribution'], def: 'μ = (O + 4M + P)/6 and σ = (P − O)/6.', purpose: 'Capture uncertainty.', how: 'Ask for best, likely and worst cases.', example: '(22 + 120 + 50)/6 = 32.', related: 'Risk', deep: '<p>Based on a beta distribution approximation.</p>' },
      { term: 'Delphi technique', alias: ['delphi', 'wideband delphi', 'expert judgement', 'expert judgment', 'planning poker'], def: 'Experts estimate anonymously, see the spread, discuss and re-estimate until they converge.', purpose: 'Reduce bias and anchoring.', how: 'Rounds with feedback.', example: 'Three rounds converge to ~32 PM.', related: 'Planning poker', deep: '<p>Planning poker is an agile variant.</p>' },
      { term: 'Combined estimate', alias: ['combined estimate', 'inverse variance weighting', 'estimate fusion', 'algorithmic and expert'], def: 'Weighted average of independent estimates, weights ∝ 1/variance.', purpose: 'Use both methods; smaller uncertainty.', how: 'w = σₑ² ÷ (σₐ² + σₑ²).', example: 'Combined σ is below both inputs.', related: 'Statistics', deep: '<p>The minimum-variance unbiased combination of independent estimates.</p>' }
    ],
    G: function () {
      const K = VCS.cost, P = K.pipelineEst(), F = P.F, Co = P.Co, Cb = P.Cb, ps = K.EXPERTS.map(K.pert), Dl = K.delphi();
      return {
        intro: 'The bus e-ticket system.',
        steps: [
          ['Unadjusted FP', `<div class="calc">${F.rows.map(r => `${r.id}: ${r.n.map((c, k) => `${c}×${r.w[k]}`).join(' + ')} = ${r.sub}`).join('\n')}\nUFP = ${F.ufp}</div>`],
          ['Adjusted FP', `<div class="calc">Σ GSC = ${F.tdi} → VAF = 0.65 + 0.01 × ${F.tdi} = ${F.vaf}\nFP = ${F.ufp} × ${F.vaf} = ${F.fp}</div>`],
          ['KLOC', `<div class="calc">${F.fp} × ${K.LOC_PER_FP} ÷ 1000 = <span class="hl">${P.kloc} KLOC</span></div>`],
          ['Basic COCOMO (organic)', `<div class="calc">E = 2.4 × ${P.kloc}^1.05 = ${Co.E} PM\nD = 2.5 × ${Co.E}^0.38 = ${Co.D} months → ${Co.staff} people</div>`],
          ['Intermediate COCOMO', `<div class="calc">EAF = ${K.DRIVERS.map(d => d[2]).join(' × ')} = ${Co.eaf}\nE = 3.2 × ${P.kloc}^1.05 × ${Co.eaf} = ${Co.Ei} PM, D = ${Co.Di} months, ${Co.staffI} people</div>`],
          ['Experts (PERT)', `<div class="calc">${K.EXPERTS.map((e, k) => `${e[0]}: (${e[1]} + 4×${e[2]} + ${e[3]})/6 = ${ps[k].mean.toFixed(2)}, σ = ${ps[k].sd.toFixed(2)}`).join('\n')}\nDelphi: ${Dl.map(r => r.map(x => x.toFixed(1)).join('/')).join(' → ')}</div>`],
          ['Combined', `<div class="calc">algorithmic ${Cb.alg} (σ ${Cb.sdAlg}), expert ${Cb.exp} (σ ${Cb.sdExp})\nw = ${Cb.wA} → E = ${Cb.E} PM, σ = ${Cb.sd}, 90%: ${Cb.lo}–${Cb.hi} PM\ncost = ${Cb.E} × ${K.RATE} = ${P.cost}</div>`]
        ],
        result: `<p>About ${Cb.E} person-months (90% range ${Cb.lo}–${Cb.hi}), roughly ${(2.5 * Math.pow(Cb.E, 0.38)).toFixed(1)} months with ${(Cb.E / (2.5 * Math.pow(Cb.E, 0.38))).toFixed(1)} people, costing about ${P.cost.toLocaleString('en')} at ${K.RATE} per person-month.</p>`,
        interpret: `The combined σ (${Cb.sd}) is smaller than either input’s — two independent estimates are better than one. The pooled expert estimate is more certain here, so it gets ${Math.round((1 - Cb.wA) * 100)}% of the weight.`,
        tryit: ['O = 10, M = 16, P = 28: PERT mean and σ?', '<div class="calc">(10 + 64 + 28)/6 = <span class="hl">17</span>, σ = 18/6 = <span class="hl">3</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Basic COCOMO coefficients', head: ['Mode', 'a', 'b', 'c', 'd', 'Typical project'], rows: [['Organic', '2.4', '1.05', '2.5', '0.38', 'Small team, familiar problem'], ['Semi-detached', '3.0', '1.12', '2.5', '0.35', 'Mixed experience, medium'], ['Embedded', '3.6', '1.20', '2.5', '0.32', 'Tight hardware/regulatory constraints']] },
        { title: 'Estimation methods', head: ['Method', 'Strength', 'Weakness'], rows: [['Algorithmic (COCOMO, FP)', 'Repeatable, explainable', 'Needs size estimate and calibration'], ['Expert judgement / Delphi', 'Uses context and experience', 'Bias, optimism'], ['Analogy', 'Real past data', 'Needs similar projects'], ['Parkinson / pricing to win', 'Fits budget', 'Not an estimate of real work'], ['Combined', 'Lower uncertainty', 'Needs independent inputs']] }
      ],
      choose: { options: ['Function points', 'COCOMO', 'Delphi'], questions: [['Size a system before any code or language is chosen', [3, 0, 1], [1, 0, 0], 'FP.'], ['Turn 12 KLOC into person-months and months', [0, 3, 0], [0, 1, 0], 'COCOMO.'], ['Five senior engineers disagree widely on effort', [0, 0, 3], [0, 0, 1], 'Converge.']] }
    },
    I: {
      adv: [['Explicit assumptions', 'Reviewable.'], ['Uncertainty stated', 'Ranges, not points.'], ['Two methods cross-check', 'Catch errors.'], ['Calibration improves accuracy', 'Learning from history.']],
      dis: [['Garbage in', 'Size is itself estimated.'], ['Calibration needed', 'Default coefficients are old.'], ['Expert bias', 'Optimism.']],
      lim: [['Early estimates ±400%', 'Cone of uncertainty.'], ['People effects', 'Brooks’ law.'], ['Requirements change', 'Re-estimate.']],
      apps: [['Tenders and contracts', ''], ['Budgeting', ''], ['Staffing plans', ''], ['Portfolio decisions', '']]
    },
    J: {
      defs: [['Function point', `A measure of ${kw('functional size')} from inputs, outputs, inquiries and files.`], ['COCOMO', `E = ${kw('a·KLOCᵇ')}, D = ${kw('c·Eᵈ')}.`], ['PERT estimate', `${kw('(O + 4M + P)/6')}.`]],
      two: [['Why is b > 1 in COCOMO?', `<p>${kw('Diseconomy of scale')}: communication and integration overheads grow with size.</p>`], ['What is the VAF range?', `<p>${kw('0.65 to 1.35')}.</p>`], ['Why combine estimates?', `<p>Independent estimates combined have ${kw('lower variance')}.</p>`]],
      five: [['A client wants algorithmic and expert estimation combined. Derive a combined model and state your assumptions.', '<p>Inverse-variance weighting; independence; σ from PERT and model accuracy.</p>'], ['Compute FP for given counts and GSC ratings.', '<p>UFP × (0.65 + 0.01Σ).</p>']],
      ten: [['Estimate effort, schedule, staffing and cost for a described system using function points and COCOMO, compare with expert three-point estimates, and recommend a figure with contingency.', '<p>Full pipeline with numbers and justification.</p>']],
      numerical: [['Organic, 20 KLOC: basic COCOMO effort?', '<div class="calc">2.4 × 20^1.05 = <span class="hl">56.0 PM</span></div>'], ['UFP 300, Σ GSC 35: FP?', '<div class="calc">300 × 1.00 = <span class="hl">300</span></div>']],
      marks: '<ul class="mb-0"><li>Method: 3.</li><li>Calculation: 4.</li><li>Assumptions + interpretation: 3.</li></ul>',
      keywords: ['function points', 'VAF', 'KLOC', 'COCOMO', 'organic', 'EAF', 'cost driver', 'PERT', 'Delphi', 'combined estimate']
    },
    K: [
      { t: 'num', q: 'Basic organic COCOMO for 10 KLOC: effort in person-months (1 dp)?', a: 26.9, tol: 0.1, why: '2.4 × 10^1.05.' },
      { t: 'num', q: 'PERT mean for O = 20, M = 30, P = 52?', a: 32, tol: 0.01, why: '(20 + 120 + 52)/6.' },
      { t: 'mcq', q: 'In COCOMO, b > 1 means…', o: ['Economies of scale', 'Effort grows faster than size', 'Effort is constant', 'Smaller projects are slower'], a: 1, why: 'Diseconomy of scale.', no: ['Opposite.', null, 'No.', 'No.'] },
      { t: 'num', q: 'UFP = 200 and Σ GSC = 50. Adjusted FP?', a: 230, tol: 0.01, why: '200 × 1.15.' },
      { t: 'tf', q: 'True or false: function points can be counted before the programming language is chosen.', a: true, why: 'Language-independent.' },
      { t: 'fill', q: 'Anonymous rounds of expert estimation with feedback is the ____ technique.', a: ['Delphi', 'Wideband Delphi', 'delphi'], why: 'Delphi.' },
      { t: 'scn', q: 'Two independent estimates have σ = 4 and σ = 4. The combined σ is…', o: ['8', '4', 'about 2.83', '0'], a: 2, why: '√(1/(1/16 + 1/16)) = √8.', no: ['No.', 'No.', null, 'No.'] },
      { t: 'mcq', q: 'A cost driver of 0.86 for high analyst capability…', o: ['Increases effort', 'Decreases effort', 'Has no effect', 'Changes KLOC'], a: 1, why: 'Multiplier < 1.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the algorithmic pipeline.', o: ['Count function points', 'Convert to KLOC', 'Compute effort', 'Compute schedule', 'Compute cost'], why: 'Size → effort → time → money.' },
      { t: 'match', q: 'Match.', o: [['VAF', '0.65 + 0.01 Σ GSC'], ['Effort', 'a·KLOCᵇ'], ['Schedule', 'c·Eᵈ'], ['PERT σ', '(P − O)/6']], why: 'Formulas.' },
      { t: 'num', q: 'Effort 40 PM over 10 months: average staff?', a: 4, tol: 0, why: 'E/D.' }
    ],
    L: { scenario: 'A client asks how you arrived at your project estimate and why they should trust it.', model: '<p>“I used two <b>independent</b> methods. Algorithmically: <b>function points</b> from the requirements, adjusted by the system characteristics, converted to <b>KLOC</b>, then <b>COCOMO</b> with <b>cost drivers</b> for reliability, complexity, team capability and tools. Separately three experts gave <b>three-point estimates</b>, converged with <b>Delphi</b>. I combined them by <b>inverse-variance weighting</b>, which gives a tighter range than either, and I quote a <b>90% range</b> with contingency rather than a single number.”</p>', checklist: ['FP', 'KLOC', 'COCOMO + EAF', 'PERT', 'Delphi', 'Combination', 'Range'] },
    M: {
      myths: [['Doubling the team halves the time.', 'Communication overhead (Brooks).', ''], ['Effort grows linearly with size.', 'b > 1.', ''], ['An estimate is a single number.', 'Give a range.', ''], ['Experts don’t need methods.', 'Delphi and PERT reduce bias.', ''], ['KLOC is known early.', 'FP is available earlier.', '']],
      sheet: { def: 'Predict effort, time and cost from size, attributes and expert judgement.', flow: 'FP → KLOC → COCOMO × EAF ⊕ PERT/Delphi → combined → cost', points: ['FP = UFP × VAF.', 'E = a·KLOCᵇ; D = c·Eᵈ.', 'EAF = Π drivers.', 'PERT (O + 4M + P)/6.', 'Inverse-variance combination.'], keywords: ['FP', 'COCOMO', 'EAF', 'PERT', 'Delphi'], formula: 'E = a·KLOCᵇ × EAF' }
    }
  });
})();
