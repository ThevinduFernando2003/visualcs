/* VisualCS content — project planning, scheduling, risk and people: activity networks, the critical path method (forward/backward pass, float), Gantt charts, PERT and Monte Carlo schedule risk, risk registers (probability × impact, strategies) and motivation with Maslow’s hierarchy (sections A–M). Simulation: js/viz/project-scheduling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* [id, name, optimistic, most likely, pessimistic (weeks), predecessors] */
  const ACTS = [
    ['A', 'Requirements', 2, 3, 5, []], ['B', 'Architecture', 1, 2, 4, ['A']], ['C', 'UI design', 2, 3, 5, ['A']],
    ['D', 'Back-end services', 4, 6, 10, ['B']], ['E', 'Mobile app', 3, 5, 8, ['B', 'C']], ['F', 'Payment integration', 2, 3, 6, ['D']],
    ['G', 'System testing', 2, 3, 5, ['E', 'F']], ['H', 'Deployment', 1, 1, 2, ['G']], ['I', 'User documentation', 1, 2, 3, ['C']]
  ];
  const pertOf = a => ({ mean: (a[2] + 4 * a[3] + a[4]) / 6, sd: (a[4] - a[2]) / 6 });
  /** Critical path method on durations dur[id]. */
  function cpm(dur = Object.fromEntries(ACTS.map(a => [a[0], a[3]]))) {
    const R = {}; ACTS.forEach(a => { R[a[0]] = { id: a[0], name: a[1], d: dur[a[0]], pre: a[5] }; });
    ACTS.forEach(a => { const r = R[a[0]]; r.es = Math.max(0, ...r.pre.map(p => R[p].ef)); r.ef = r.es + r.d; });
    const T = Math.max(...ACTS.map(a => R[a[0]].ef));
    [...ACTS].reverse().forEach(a => { const r = R[a[0]], succ = ACTS.filter(b => b[5].includes(a[0])).map(b => R[b[0]]); r.lf = succ.length ? Math.min(...succ.map(s => s.ls)) : T; r.ls = r.lf - r.d; r.float = +(r.ls - r.es).toFixed(6); });
    const crit = ACTS.map(a => a[0]).filter(id => Math.abs(R[id].float) < 1e-9);
    return { R, T, crit };
  }
  const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const tri = (r, a, m, b) => { const u = r(), f = (m - a) / (b - a); return u < f ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
  /** Monte Carlo: sample every activity from a triangular(O, M, P), run CPM, record finish time and which activities were critical. */
  function monteCarlo(n = 2000, seed = 11) {
    const r = rng(seed), T = [], critCount = Object.fromEntries(ACTS.map(a => [a[0], 0]));
    for (let k = 0; k < n; k++) { const dur = Object.fromEntries(ACTS.map(a => [a[0], tri(r, a[2], a[3], a[4])])), c = cpm(dur); T.push(c.T); c.crit.forEach(id => critCount[id]++); }
    T.sort((a, b) => a - b);
    const q = p => T[Math.min(n - 1, Math.floor(p * n))];
    return { T, n, mean: T.reduce((s, x) => s + x, 0) / n, p50: q(0.5), p80: q(0.8), p90: q(0.9), crit: Object.fromEntries(Object.entries(critCount).map(([k, v]) => [k, v / n])), pBy: d => T.filter(x => x <= d).length / n };
  }
  const erf = x => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); };
  /** Classic PERT: mean and σ along the (most-likely) critical path; P(finish ≤ d) by the normal approximation. */
  function pertProject(d) {
    const c = cpm(), mean = c.crit.reduce((s, id) => s + pertOf(ACTS.find(a => a[0] === id)).mean, 0), sd = Math.sqrt(c.crit.reduce((s, id) => s + pertOf(ACTS.find(a => a[0] === id)).sd ** 2, 0));
    return { path: c.crit, mean, sd, p: 0.5 * (1 + erf((d - mean) / (sd * Math.SQRT2))) };
  }
  /* Risk register: probability (0–1), impact (1–5), type, strategy */
  const RISKS = [
    ['R1', 'Payment provider changes its API', 0.3, 4, 'Product', 'Minimise: adapter layer + contract tests'],
    ['R2', 'Key back-end developer leaves', 0.2, 5, 'Project', 'Minimise: pair programming, documentation'],
    ['R3', 'Requirements change after design', 0.6, 3, 'Project', 'Minimise: iterative delivery, change control'],
    ['R4', 'App store review delays release', 0.4, 2, 'Business', 'Contingency: web ticket fallback'],
    ['R5', 'Peak-hour load exceeds capacity', 0.25, 5, 'Product', 'Avoid: load test + autoscaling before launch'],
    ['R6', 'Fare regulation changes', 0.15, 3, 'Business', 'Minimise: fare table as data, not code'],
    ['R7', 'Underestimated effort', 0.5, 4, 'Project', 'Contingency: buffer + de-scope Coulds']
  ];
  const band = e => (e >= 1.5 ? 'high' : e >= 0.75 ? 'moderate' : 'low');
  const riskTable = () => RISKS.map(r => ({ id: r[0], txt: r[1], p: r[2], i: r[3], type: r[4], plan: r[5], e: +(r[2] * r[3]).toFixed(2), band: band(r[2] * r[3]) })).sort((a, b) => b.e - a.e);
  const MASLOW = [
    ['Self-actualisation', 'Mastery, creative design work, autonomy over technical choices'],
    ['Esteem', 'Recognition in reviews, ownership of a component, promotion paths'],
    ['Social', 'Team belonging, mentoring, good communication, inclusion'],
    ['Safety', 'Job security, stable contracts, sustainable hours, psychological safety'],
    ['Physiological', 'Fair salary, healthy workspace, reasonable workload']
  ];
  VCS.pmsched = { ACTS, pertOf, cpm, monteCarlo, pertProject, RISKS, riskTable, band, MASLOW, tri, rng };

  VCS.defineTopic('project-scheduling', {
    tagline: 'Plan a project as a network of activities: the <b>critical path</b> decides the finish date and <b>float</b> shows where you have slack. Draw the <b>Gantt chart</b>, simulate uncertainty with <b>PERT</b> and <b>Monte Carlo</b>, rank risks by <b>probability × impact</b>, and keep people motivated with <b>Maslow’s hierarchy</b>.',
    A: {
      what: 'Software project management aims to deliver on time, within budget, meeting expectations, with a well-functioning team. Planning breaks work into activities with durations and dependencies (an activity network). The critical path method (CPM) computes earliest start/finish by a forward pass and latest start/finish by a backward pass; float (slack) = LS − ES is how long an activity can slip without delaying the project, and activities with zero float form the critical path. A Gantt chart shows activities against time. Because durations are uncertain, PERT uses three-point estimates (mean (O + 4M + P)/6, σ = (P − O)/6) and the normal approximation along the critical path, while Monte Carlo simulation samples every activity many times — revealing that near-critical paths can become critical, so the real finish is usually later than the single-path PERT estimate. Risk management identifies risks (project, product, business), analyses probability and impact (exposure = P × I, placed in bands on a matrix), plans responses (avoidance, minimisation, contingency) and monitors them. People management relies on consistency, respect, inclusion and honesty; Maslow’s hierarchy of needs (physiological, safety, social, esteem, self-actualisation) explains motivation — and why engineers change jobs when higher needs (growth, recognition) are unmet.',
      why: 'Software is intangible, often one-off and organisation-specific, so progress is hard to see and slips hide until late. Explicit schedules, quantified uncertainty and a living risk register make problems visible while there is still time to act.',
      problem: 'Decide when the project can finish, which activities must not slip, how likely the deadline is, which risks matter most, and how to keep the team effective.',
      where: 'Project plans and bids, sprint and release planning, construction-style programme management, portfolio reviews, team leadership.',
      happens: 'Activities + dependencies → forward pass (ES, EF) → backward pass (LS, LF) → float and critical path → Gantt → PERT/Monte Carlo for uncertainty → risk register → monitoring and people management.',
      model: '<b>Cooking a dinner party:</b> the roast takes longest and fixes when you can eat (critical path); the salad can be made any time in between (float); you might burn something (risk: likely? how bad?), so you buy a spare dessert (contingency) — and the helpers stay keen if they get to cook something they’re proud of (esteem).',
      outcomes: ['Draw an activity network.', 'Do forward and backward passes; compute float.', 'Identify the critical path and draw a Gantt chart.', 'Compute PERT probabilities and interpret Monte Carlo results.', 'Build and prioritise a risk register.', 'Apply Maslow’s hierarchy to team motivation.']
    },
    B: {
      title: 'Planning the e-ticket project',
      story: 'Nine activities: requirements, architecture, UI design, back-end services, mobile app, payment integration, system testing, deployment and documentation, each with optimistic, most-likely and pessimistic durations. With most-likely durations the forward pass gives a 18-week project along A → B → D → F → G → H; the mobile app has 3 weeks of float and the documentation 10. A PERT calculation along that path gives a mean of about 19.3 weeks and an 87% chance of meeting 21 weeks; 2,000 Monte Carlo runs over the full skewed duration ranges give an average of about 20.6 weeks and only a 59% chance — so an honest 80% commitment is about 22 weeks. The risk register ranks seven risks by exposure: unstable requirements and an underestimated effort top the list; a peak-hour overload is unlikely but severe and is avoided by load testing. And because good engineers leave when they stop growing, the manager plans for the upper levels of Maslow’s hierarchy as well as pay.',
      life: [['🍗', 'The roast fixes dinner time', 'Critical path.'], ['🥗', 'Salad any time', 'Float.'], ['🎲', 'Rolling the dice many times', 'Monte Carlo.'], ['🧯', 'Spare dessert in the freezer', 'Contingency plan.'], ['🏆', 'Helpers proud of their dish', 'Esteem needs.']],
      tech: [['Activity network', 'Dependencies', ''], ['CPM', 'ES, EF, LS, LF', ''], ['Float', 'LS − ES', ''], ['Monte Carlo', 'Sampled schedules', ''], ['Risk exposure', 'P × I', '']],
      map: [['Roast', 'Critical activity', ''], ['Salad', 'Activity with float', ''], ['Burnt food', 'Risk', ''], ['Spare dessert', 'Contingency', '']],
      reality: 'Tools like MS Project and Jira Advanced Roadmaps compute critical paths; schedule-risk tools run Monte Carlo. Agile teams plan in sprints but still manage cross-team dependencies and risks the same way.'
    },
    C: {
      intro: 'Two passes, one path, many simulations.',
      math: `<div class="formula">ES = max EF(predecessors) &nbsp; EF = ES + d &nbsp;&nbsp; LF = min LS(successors) &nbsp; LS = LF − d &nbsp;&nbsp; float = LS − ES</div>
        <div class="formula" style="font-size:1rem">PERT: μ = Σ μᵢ, σ = √Σ σᵢ² along the critical path; P(T ≤ d) = Φ((d − μ)/σ) &nbsp;&nbsp; risk exposure = probability × impact</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Project management loop', desc: 'Plan the activity network, schedule it with CPM, quantify uncertainty, manage risks and people, monitor progress, and re-plan.',
        nodes: [['a', 10, 70, 160, 60, 'Activities', 'durations, dependencies', 'slate'], ['c', 210, 70, 160, 60, 'CPM', 'forward/backward pass', 'blue'], ['g', 410, 20, 160, 56, 'Gantt', 'timeline, float', 'blue'], ['m', 410, 125, 160, 56, 'PERT / Monte Carlo', 'deadline risk', 'purple'], ['r', 610, 70, 180, 60, 'Risk register', 'P × I, strategies', 'amber'], ['p', 830, 20, 250, 56, 'People', 'motivation, Maslow', 'green'], ['o', 830, 125, 250, 56, 'Monitor & re-plan', 'progress, risks', 'red']],
        edges: [['a', 'c', ''], ['c', 'g', ''], ['c', 'm', ''], ['m', 'r', ''], ['g', 'r', ''], ['r', 'p', ''], ['r', 'o', ''], ['o', 'a', 're-plan']]
      },
      legend: [['blue', 'Schedule'], ['purple', 'Uncertainty'], ['amber', 'Risk'], ['green', 'People']]
    },
    D: {
      intro: 'See the activity network and its forward pass, the backward pass with float and the critical path, the Gantt chart, 2,000 Monte Carlo schedules with the deadline you choose (compared with PERT), the risk matrix and register, and Maslow’s hierarchy applied to a software team.',
      whatif: 'Move the deadline: PERT and Monte Carlo disagree most near the mean, because PERT ignores paths that are almost critical. Activities with high criticality index deserve the most attention.',
      reality: 'The passes, float, simulation, probabilities and risk ranking are all computed from the activity and risk tables.'
    },
    E: [
      ['Activity network', 'Activities and dependencies.', 'Structure of the work.', 'Activity-on-node', 'Work breakdown', 'Network', 'Schedule.'],
      ['CPM passes', 'Forward ES/EF, backward LS/LF; float.', 'Finish date, critical path.', 'Critical path method', 'Network', 'Float, path', 'Draw.'],
      ['Gantt chart', 'Bars on a timeline with slack.', 'Communicate the plan.', 'Scheduling', 'CPM', 'Chart', 'Uncertainty.'],
      ['PERT and Monte Carlo', 'Three-point durations; simulate.', 'Probability of the deadline.', 'Schedule risk', 'O/M/P', 'Distribution', 'Risks.'],
      ['Risk management', 'Identify, analyse (P × I), plan, monitor.', 'Prepare for trouble.', 'Exposure', 'Risks', 'Register', 'People.'],
      ['People', 'Consistency, respect, inclusion, honesty; Maslow.', 'Motivation and retention.', 'Hierarchy of needs', 'Team', 'Motivation plan', 'Deliver.']
    ],
    F: [
      { term: 'Critical path', alias: ['critical path', 'critical path method', 'cpm', 'critical activity'], def: 'The longest path through the activity network; its activities have zero float.', purpose: 'Determines the finish date.', how: 'Forward and backward passes.', example: 'A → B → D → F → G → H = 18 weeks.', related: 'Float', deep: '<p>Shortening a non-critical activity does not shorten the project.</p>' },
      { term: 'Float (slack)', alias: ['float', 'slack', 'total float', 'es', 'ef', 'ls', 'lf'], def: 'LS − ES: how long an activity can slip without delaying the project.', purpose: 'Where flexibility exists.', how: 'From the two passes.', example: 'Documentation: 10 weeks.', related: 'Critical path', deep: '<p>Free float: slip without delaying any successor.</p>' },
      { term: 'Gantt chart', alias: ['gantt', 'gantt chart', 'bar chart', 'milestone'], def: 'Activities as bars on a timeline.', purpose: 'Communicate schedule and progress.', how: 'Bars at ES with float shown.', example: 'Project schedule view.', related: 'Milestone', deep: '<p>Hides dependencies unless arrows are drawn.</p>' },
      { term: 'PERT and Monte Carlo', alias: ['pert', 'monte carlo', 'schedule risk', 'three point estimate', 'criticality index'], def: 'Three-point durations; PERT sums along the critical path, Monte Carlo simulates the whole network.', purpose: 'Probability of meeting dates.', how: 'μ, σ and Φ; or thousands of sampled runs.', example: 'P(≤ 21 weeks).', related: 'Risk', deep: '<p>Merge bias: parallel near-critical paths push the real finish later than PERT predicts.</p>' },
      { term: 'Risk management', alias: ['risk', 'risk management', 'risk register', 'risk exposure', 'probability impact matrix', 'avoidance', 'minimisation', 'minimization', 'contingency', 'project risk', 'product risk', 'business risk'], def: 'Identify, analyse, plan for and monitor risks.', purpose: 'Prepare for problems.', how: 'Exposure = P × I; strategies: avoid, minimise, contingency.', example: 'Load-test to avoid overload.', related: 'Monitoring', deep: '<p>Project risks hit schedule/resources; product risks hit quality; business risks hit the organisation.</p>' },
      { term: 'Maslow’s hierarchy', alias: ['maslow', 'hierarchy of needs', 'motivation', 'people management', 'self-actualisation', 'self actualization', 'esteem'], def: 'Needs from physiological and safety up to social, esteem and self-actualisation.', purpose: 'Understand motivation.', how: 'Lower needs first; higher needs drive engagement.', example: 'Engineers leave when growth stalls.', related: 'Team management', deep: '<p>In software, social, esteem and growth needs matter strongly; consistency, respect, inclusion and honesty underpin people management.</p>' }
    ],
    G: function () {
      const S = VCS.pmsched, c = S.cpm(), mc = S.monteCarlo(), dl = 21, pp = S.pertProject(dl), rt = S.riskTable();
      return {
        intro: 'Nine activities (weeks), most-likely durations for CPM; deadline 21 weeks.',
        steps: [
          ['Forward pass', `<div class="calc">${S.ACTS.map(a => `${a[0]} ${a[1]}: ES ${c.R[a[0]].es}, EF ${c.R[a[0]].ef}`).join('\n')}\nproject = ${c.T} weeks</div>`],
          ['Backward pass and float', `<div class="calc">${S.ACTS.map(a => `${a[0]}: LS ${c.R[a[0]].ls}, LF ${c.R[a[0]].lf}, float ${c.R[a[0]].float}`).join('\n')}\ncritical path ${c.crit.join(' → ')}</div>`],
          ['PERT', `<div class="calc">μ = ${pp.path.map(id => S.pertOf(S.ACTS.find(a => a[0] === id)).mean.toFixed(2)).join(' + ')} = ${pp.mean.toFixed(2)}\nσ = ${pp.sd.toFixed(2)} → P(T ≤ ${dl}) = Φ(${((dl - pp.mean) / pp.sd).toFixed(2)}) = ${(pp.p * 100).toFixed(1)}%</div>`],
          ['Monte Carlo (2,000 runs)', `<div class="calc">mean ${mc.mean.toFixed(2)}, median ${mc.p50.toFixed(2)}, 80% ${mc.p80.toFixed(2)}, 90% ${mc.p90.toFixed(2)} weeks\nP(T ≤ ${dl}) = ${(mc.pBy(dl) * 100).toFixed(1)}%\ncriticality: ${Object.entries(mc.crit).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ')}</div>`],
          ['Risk register', `<div class="calc">${rt.map(r => `${r.id} P ${r.p} × I ${r.i} = ${r.e} (${r.band}) — ${r.plan}`).join('\n')}</div>`]
        ],
        result: `<p>Critical path ${c.crit.join('→')}: ${c.T} weeks with most-likely durations; PERT gives ${pp.mean.toFixed(1)} ± ${pp.sd.toFixed(1)} and ${(pp.p * 100).toFixed(0)}% for ${dl} weeks, Monte Carlo ${(mc.pBy(dl) * 100).toFixed(0)}% (80th percentile ${mc.p80.toFixed(1)} weeks). Top risk: ${rt[0].txt}.</p>`,
        interpret: 'PERT is optimistic here for two reasons: it replaces each skewed range by a single mean and σ along one path, while the simulation samples the full long-tailed durations (the triangular mean (O + M + P)/3 exceeds the PERT mean); and it ignores other paths, which the simulation lets become critical in some runs (merge bias — small here, larger when parallel paths are nearly equal). Commit to a percentile, not the mean.',
        tryit: ['Activity with ES 4, LS 7: float?', '<div class="calc"><span class="hl">3 weeks</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Risk strategies', head: ['Strategy', 'Idea', 'Example'], rows: [['Avoidance', 'Remove the cause (reduce probability to ~0)', 'Load test and autoscale before launch'], ['Minimisation', 'Reduce probability or impact', 'Adapter layer for a changing API'], ['Contingency', 'Prepare a plan if it happens', 'Web ticket fallback if app store delays'], ['Monitoring', 'Watch indicators', 'Velocity, defect trends, staff morale']] },
        { title: 'Maslow’s hierarchy in a software team', head: ['Level', 'What engineers need'], rows: VCS.pmsched.MASLOW.map(m => [m[0], m[1]]) }
      ],
      choose: { options: ['Avoidance', 'Minimisation', 'Contingency'], questions: [['Change technology so a known library bug cannot occur', [3, 0, 0], [1, 0, 0], 'Remove the cause.'], ['Cross-train staff so losing one person hurts less', [0, 3, 1], [0, 1, 0], 'Reduce impact.'], ['Keep a backup supplier contract ready', [0, 1, 3], [0, 0, 1], 'Plan B.']] }
    },
    I: {
      adv: [['Visible schedule', 'Everyone sees the critical path.'], ['Quantified uncertainty', 'Deadlines with probabilities.'], ['Early warning', 'Risk register.'], ['Better retention', 'Motivated team.']],
      dis: [['Plans go stale', 'Must re-plan.'], ['Estimates are uncertain', 'Garbage in.'], ['Overhead', 'Tracking effort.']],
      lim: [['Resource conflicts', 'CPM ignores resources.'], ['Correlated risks', 'Simulation assumes independence.'], ['People are not formulas', 'Maslow is a model.']],
      apps: [['Project plans and bids', ''], ['Release planning', ''], ['Programme management', ''], ['Team leadership', '']]
    },
    J: {
      defs: [['Critical path', `The ${kw('longest path')}; activities with ${kw('zero float')}.`], ['Risk exposure', `${kw('Probability × impact')}.`], ['Float', `${kw('LS − ES')}.`]],
      two: [['Three categories of risk?', `<p>${kw('Project, product, business')}.</p>`], ['Three risk strategies?', `<p>${kw('Avoidance, minimisation, contingency')}.</p>`], ['Why is PERT optimistic?', `<p>It ignores ${kw('near-critical parallel paths')} (merge bias).</p>`]],
      five: [['Prepare a generic risk management model using severity and likelihood, with examples.', '<p>Identify → analyse (P × I matrix, bands) → plan (avoid/minimise/contingency) → monitor; examples.</p>'], ['Software engineers change employers often. Analyse this with Maslow’s hierarchy.', '<p>Lower needs met by salary; unmet esteem/self-actualisation (growth, recognition, autonomy) drive moves.</p>']],
      ten: [['Given an activity table, draw the network, compute ES/EF/LS/LF and float, identify the critical path, draw a Gantt chart and compute the probability of meeting a deadline.', '<p>Passes, path, chart, PERT.</p>']],
      numerical: [['Critical path μ = 20, σ = 2. P(T ≤ 22)?', '<div class="calc">Φ(1) = <span class="hl">84.1%</span></div>'], ['P = 0.4, impact 5: exposure?', '<div class="calc"><span class="hl">2.0</span> (high)</div>']],
      marks: '<ul class="mb-0"><li>Network + passes: 4.</li><li>Path + Gantt: 3.</li><li>Probability/risk: 3.</li></ul>',
      keywords: ['activity network', 'critical path', 'float', 'Gantt', 'PERT', 'Monte Carlo', 'risk exposure', 'avoidance', 'contingency', 'Maslow']
    },
    K: [
      { t: 'num', q: 'Activity: ES 5, duration 3, LF 12. Float?', a: 4, tol: 0, why: 'LS = 9, float = 9 − 5.' },
      { t: 'mcq', q: 'Activities on the critical path have…', o: ['Maximum float', 'Zero float', 'No predecessors', 'The longest single duration'], a: 1, why: 'No slack.', no: ['No.', null, 'No.', 'Path length matters, not one activity.'] },
      { t: 'tf', q: 'True or false: shortening an activity with positive float shortens the project.', a: false, why: 'Only critical activities matter.' },
      { t: 'num', q: 'Probability 0.3, impact 4. Risk exposure?', a: 1.2, tol: 0.001, why: 'P × I.' },
      { t: 'mcq', q: 'Key staff leaving is mainly a…', o: ['Product risk', 'Project risk', 'Business risk', 'Technical debt'], a: 1, why: 'Affects schedule/resources.', no: ['Quality.', null, 'Organisation.', 'No.'] },
      { t: 'fill', q: 'Preparing a plan B to execute if a risk occurs is a ____ strategy.', a: ['contingency', 'contingency plan'], why: 'Contingency.' },
      { t: 'num', q: 'PERT: O 2, M 5, P 14. Mean duration?', a: 6, tol: 0.001, why: '(2 + 20 + 14)/6.' },
      { t: 'scn', q: 'PERT says 85% on time but Monte Carlo says 70%. The most likely reason is…', o: ['A bug in Monte Carlo', 'Near-critical parallel paths (merge bias)', 'Float is negative', 'Too many simulations'], a: 1, why: 'PERT follows one path.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order Maslow’s levels from the bottom.', o: ['Physiological', 'Safety', 'Social', 'Esteem', 'Self-actualisation'], why: 'Hierarchy.' },
      { t: 'match', q: 'Match.', o: [['Forward pass', 'ES and EF'], ['Backward pass', 'LS and LF'], ['Gantt chart', 'Timeline bars'], ['Risk matrix', 'Probability × impact']], why: 'Tools.' },
      { t: 'tf', q: 'True or false: risk monitoring checks whether assumptions about risks have changed.', a: true, why: 'Monitoring.' }
    ],
    L: { scenario: 'A manager asks whether the team will hit a 21-week deadline and what could stop it.', model: '<p>“From the <b>activity network</b> I ran the <b>forward and backward passes</b>: the <b>critical path</b> is requirements → architecture → back end → payments → testing → deployment, 18 weeks on likely durations; documentation has lots of <b>float</b>. Using three-point estimates, <b>PERT</b> gives one probability but ignores near-critical paths, so I ran a <b>Monte Carlo</b> simulation and quote the <b>80th percentile</b>. The <b>risk register</b> ranks requirement churn and under-estimation highest, with <b>minimisation</b> and <b>contingency</b> plans; and I’ll keep the team motivated beyond pay — growth and recognition, the top of <b>Maslow</b>.”</p>', checklist: ['Network', 'CPM passes', 'Critical path/float', 'PERT vs Monte Carlo', 'Risk register', 'Strategies', 'Maslow'] },
    M: {
      myths: [['The critical path is the activity that takes longest.', 'It is the longest chain of dependent activities.', ''], ['Adding people speeds up any late project.', 'Brooks’ law: it can delay it.', ''], ['PERT gives the true probability.', 'It ignores merging paths.', ''], ['Risks are listed once.', 'They must be monitored.', ''], ['Salary alone retains engineers.', 'Higher needs matter.', '']],
      sheet: { def: 'Plan, schedule, quantify uncertainty, manage risks and people.', flow: 'activities → passes → critical path → Gantt → PERT/MC → risks → people', points: ['Float = LS − ES.', 'Critical path: zero float.', 'PERT μ, σ, Φ.', 'Exposure = P × I.', 'Avoid / minimise / contingency.'], keywords: ['CPM', 'float', 'Gantt', 'Monte Carlo', 'risk'], formula: 'P(T ≤ d) = Φ((d − μ)/σ)' }
    }
  });
})();
