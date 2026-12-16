/* VisualCS content — strategic planning for sport organisations: SWOT and TOWS, weighted multi-criteria decisions with sensitivity analysis, volunteer workforce modelling (recruitment, retention, training), and a balanced scorecard aligned with the SDGs (sections A–M). Simulation: js/viz/strategic-planning.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const SWOT = {
    S: ['Strong grassroots participation', 'Committed volunteer base', 'Recognised national brand'],
    W: ['Few qualified coaches', 'Informal governance and record-keeping', 'Women under-represented in leadership'],
    O: ['Sponsors seeking sustainability partners', 'Digital platforms for fans and members', 'Government health and youth programmes'],
    T: ['Volunteer burnout and turnover', 'Rising venue and travel costs', 'Competition from other leisure activities']
  };
  /** TOWS: pair internal and external factors into strategies. */
  const TOWS = {
    SO: 'Use the grassroots base and brand to win a sustainability-focused sponsor for youth programmes',
    WO: 'Use digital platforms and government programmes to train and certify coaches',
    ST: 'Use committed volunteers to run low-cost community events that compete with other leisure options',
    WT: 'Formalise governance and volunteer management to reduce burnout and cost overruns'
  };
  const CRITERIA = [['Impact on participation', 0.30], ['Cost (higher = cheaper)', 0.20], ['Feasibility', 0.20], ['SDG alignment', 0.15], ['Risk (higher = safer)', 0.15]];
  const OPTIONS = [
    ['Coach education programme', [8, 5, 7, 7, 8]],
    ['Digital membership platform', [6, 6, 6, 5, 6]],
    ['Women in leadership initiative', [7, 8, 7, 9, 8]],
    ['New regional training centre', [9, 2, 4, 6, 4]]
  ];
  function score(weights = CRITERIA.map(c => c[1]), opts = OPTIONS) {
    const s = weights.reduce((a, b) => a + b, 0), w = weights.map(x => x / s);
    return opts.map(([n, v]) => ({ n, v, total: v.reduce((acc, x, k) => acc + x * w[k], 0) })).sort((a, b) => b.total - a.total);
  }
  /** Vary one criterion’s weight from 0 to 0.7 (others rescaled proportionally); record scores and where the leader changes. */
  function sensitivity(ci = 0, steps = 36) {
    const base = CRITERIA.map(c => c[1]), rest = base.reduce((a, b, k) => (k === ci ? a : a + b), 0), rows = [];
    for (let s = 0; s <= steps; s++) { const wi = 0.7 * s / steps, w = base.map((b, k) => (k === ci ? wi : b / rest * (1 - wi))); const sc = OPTIONS.map(([n, v]) => v.reduce((acc, x, k) => acc + x * w[k], 0)); rows.push({ wi, sc, lead: OPTIONS[sc.indexOf(Math.max(...sc))][0] }); }
    const switches = []; rows.forEach((r, k) => { if (k && r.lead !== rows[k - 1].lead) switches.push({ at: r.wi, from: rows[k - 1].lead, to: r.lead }); });
    return { rows, switches, ci };
  }
  /** Volunteer pool over seasons: active(t+1) = retained + recruits; retention depends on training and recognition. */
  function volunteers(seasons = 8, need = 400, recruit = 150, retain = 0.55, start = 300) {
    const out = [{ s: 0, active: start, short: Math.max(0, need - start) }]; let a = start;
    for (let k = 1; k <= seasons; k++) { a = Math.round(a * retain + recruit); out.push({ s: k, active: a, short: Math.max(0, need - a) }); }
    return { out, steady: recruit / (1 - retain), need };
  }
  const BSC = [
    ['Members & community', ['Registered players +10%/yr', 'Women participants 40%'], 'SDG 3, SDG 5'],
    ['Financial', ['Non-government income 50%', 'Cost per event −10%'], 'SDG 8'],
    ['Internal processes', ['Board meets governance code', 'Carbon footprint reported yearly'], 'SDG 12, SDG 13, SDG 16'],
    ['Learning & growth', ['Certified coaches ×2 in 3 years', 'Volunteer retention ≥ 70%'], 'SDG 4']
  ];
  VCS.splan = { SWOT, TOWS, CRITERIA, OPTIONS, score, sensitivity, volunteers, BSC };

  VCS.defineTopic('strategic-planning', {
    tagline: 'How does a sports organisation decide where to go? Scan the situation with <b>SWOT</b>, turn it into strategies with <b>TOWS</b>, choose between options with a <b>weighted decision matrix</b> (and test how sensitive the choice is), plan the <b>volunteer workforce</b> that will deliver it, and track progress on a <b>balanced scorecard</b> linked to the SDGs.',
    A: {
      what: 'Strategic planning sets an organisation’s long-term direction and the means to get there: mission and vision, analysis of the environment, strategic options, choice, implementation and monitoring. SWOT analysis lists internal Strengths and Weaknesses and external Opportunities and Threats (external factors are often found with PESTLE: political, economic, social, technological, legal, environmental). The TOWS matrix turns SWOT into action by pairing them: SO strategies use strengths to seize opportunities, WO strategies fix weaknesses by exploiting opportunities, ST strategies use strengths to counter threats, WT strategies minimise weaknesses and avoid threats. Choosing between options is a multi-criteria decision: score each option on weighted criteria (impact, cost, feasibility, risk, alignment with the UN Sustainable Development Goals) and rank by weighted sum; sensitivity analysis checks whether the winner changes when weights shift — a robust choice survives reasonable disagreement. Human resources are often the critical capability: many sport organisations rely on a small paid core and a large volunteer base, so workforce planning models recruitment, retention and training (retention improved by training, recognition and good management directly raises the sustainable pool, which tends to recruits ÷ (1 − retention)). Formalising governance — clear roles, transparent decisions, policies — makes operations sustainable beyond individuals. A balanced scorecard tracks objectives across four perspectives (stakeholders/members, financial, internal processes, learning and growth) with measurable KPIs.',
      why: 'Resources are scarce and stakeholders many. A structured plan makes choices explicit and defensible, aligns people around them, and shows funders and members how progress will be measured.',
      problem: 'Choose and implement the strategies that best serve an organisation’s mission under limited resources and uncertainty.',
      where: 'Sports federations and clubs, NGOs, universities, companies — strategic plans, funding bids, board decisions, volunteer and HR planning, sustainability strategies.',
      happens: 'Mission → PESTLE/SWOT → TOWS strategies → criteria and weights → score options → sensitivity → choose → resource (HR) plan → scorecard KPIs → review.',
      model: '<b>Planning a long hike with friends:</b> check your fitness and gear (strengths, weaknesses), the weather and trail reports (opportunities, threats), list possible routes, score them on scenery, difficulty and time with weights everyone agrees on, check whether a small change in priorities flips the choice, make sure enough people will carry the supplies — and keep checking the map along the way.',
      outcomes: ['Build a SWOT and derive TOWS strategies.', 'Use PESTLE to find external factors.', 'Score options with a weighted decision matrix.', 'Run a sensitivity analysis on weights.', 'Model a volunteer workforce over seasons.', 'Design a balanced scorecard with KPIs and SDG links.']
    },
    B: {
      title: 'A national federation’s five-year plan',
      story: 'The federation has strong grassroots participation and committed volunteers, but few qualified coaches, informal governance and few women in leadership; sponsors are looking for sustainability partners and the government is funding youth health programmes, while volunteer burnout and rising costs threaten. The TOWS matrix turns these into four candidate strategies. Four concrete options are scored on five weighted criteria: the women-in-leadership initiative wins (7.65) over coach education (7.05), while the expensive regional training centre has the highest impact but scores poorly on cost and feasibility. Sensitivity analysis shows the leader only changes — to coach education — if “impact on participation” gets more than about 56% of all the weight, and the training centre never wins: the choice is robust. Delivering any plan needs about 400 volunteers per season: with 150 recruits a season and 55% retention the pool settles near 333 — always short — but lifting retention to 75% through training and recognition settles it near 600. Finally a balanced scorecard sets KPIs in four perspectives, each tied to SDGs.',
      life: [['🥾', 'Planning a hike with friends', 'Strategy under constraints.'], ['🪞', 'Honest self-assessment', 'SWOT.'], ['⚖️', 'Choosing a university by weighted criteria', 'Decision matrix.'], ['🪣', 'A leaky bucket being refilled', 'Volunteer retention.'], ['🧭', 'A dashboard on the way', 'Balanced scorecard.']],
      tech: [['SWOT', 'Internal / external scan', ''], ['TOWS', 'Pairs into strategies', ''], ['Weighted sum', 'Σ weight × score', ''], ['Sensitivity', 'Rank changes with weights', ''], ['Balanced scorecard', '4 perspectives, KPIs', '']],
      map: [['Fitness, gear', 'Strengths/weaknesses', ''], ['Weather', 'Opportunities/threats', ''], ['Route scores', 'Decision matrix', ''], ['Leaky bucket', 'Retention', '']],
      reality: 'Weighted scoring is only as good as its weights; good practice involves stakeholders in setting them and always shows the sensitivity analysis. Volunteer management (recognition, training, flexible roles) is usually the cheapest way to raise capacity.'
    },
    C: {
      intro: 'Analyse, choose, resource, measure.',
      math: `<div class="formula">score(option) = Σ wₖ × sₖ, Σ wₖ = 1 &nbsp;&nbsp; sensitivity: vary wᵢ, rescale others ∝ original, find rank switches</div>
        <div class="formula" style="font-size:1rem">volunteers: Aₜ₊₁ = r·Aₜ + R → steady state A* = R ÷ (1 − r) &nbsp;&nbsp; TOWS: SO, WO, ST, WT</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The strategic planning cycle', desc: 'Mission and environmental scanning feed SWOT and TOWS; options are scored and tested; the chosen strategy is resourced (especially people) and monitored with a scorecard, feeding back into the next cycle.',
        nodes: [['m', 10, 70, 140, 60, 'Mission', 'vision, values', 'slate'], ['s', 190, 70, 150, 60, 'SWOT / PESTLE', 'scan', 'blue'], ['t', 380, 70, 140, 60, 'TOWS', 'strategies', 'blue'], ['d', 560, 10, 180, 56, 'Decision matrix', 'weights + sensitivity', 'purple'], ['h', 560, 130, 180, 56, 'HR plan', 'volunteers, coaches', 'amber'], ['b', 790, 70, 290, 60, 'Balanced scorecard', 'KPIs, SDGs, review', 'green']],
        edges: [['m', 's', ''], ['s', 't', ''], ['t', 'd', ''], ['d', 'h', ''], ['d', 'b', ''], ['h', 'b', ''], ['b', 'm', 'review']]
      },
      legend: [['blue', 'Analysis'], ['purple', 'Choice'], ['amber', 'Resources'], ['green', 'Monitoring']]
    },
    D: {
      intro: 'See the federation’s SWOT grid, the TOWS strategies built from it, a weighted decision matrix ranking four options, a sensitivity chart for the weight you choose, the volunteer pool over eight seasons with and without better retention, and a balanced scorecard tied to the SDGs.',
      whatif: 'Push the retention slider up: each extra point of retention raises the long-run pool by more than one extra recruit would. Pick “Cost” for the sensitivity chart: the cheap digital platform never wins — the ranking is robust.',
      reality: 'Rankings, switch points and volunteer numbers are computed from the scores, weights and rates shown.'
    },
    E: [
      ['SWOT', 'Internal strengths/weaknesses; external opportunities/threats.', 'Honest situation.', 'Environmental scan', 'Organisation', 'SWOT grid', 'Strategies.'],
      ['TOWS', 'Pair factors into SO, WO, ST, WT.', 'From analysis to action.', 'TOWS matrix', 'SWOT', 'Strategies', 'Choose.'],
      ['Decision matrix', 'Weighted scores of options.', 'Transparent choice.', 'MCDA', 'Options, criteria', 'Ranking', 'Test.'],
      ['Sensitivity', 'Vary a weight; watch the leader.', 'Robustness.', 'Sensitivity analysis', 'Weights', 'Switch points', 'Resource.'],
      ['Workforce plan', 'Recruitment, retention, training.', 'Capacity to deliver.', 'Stock-and-flow', 'Rates', 'Pool over time', 'Measure.'],
      ['Balanced scorecard', 'KPIs in four perspectives + SDGs.', 'Track progress.', 'Performance management', 'Objectives', 'KPIs', 'Review.']
    ],
    F: [
      { term: 'SWOT analysis', alias: ['swot', 'strengths weaknesses opportunities threats', 'situation analysis'], def: 'Internal strengths and weaknesses; external opportunities and threats.', purpose: 'Understand the strategic position.', how: 'Evidence-based lists; PESTLE for external factors.', example: 'Few qualified coaches (W).', related: 'PESTLE', deep: '<p>Weak SWOTs are vague; good ones are specific and evidenced.</p>' },
      { term: 'TOWS matrix', alias: ['tows', 'so strategy', 'wo strategy', 'st strategy', 'wt strategy'], def: 'Combines SWOT factors into strategies.', purpose: 'Turn analysis into action.', how: 'SO, WO, ST, WT quadrants.', example: 'WO: train coaches via digital platforms.', related: 'SWOT', deep: '<p>Forces each strategy to address specific factors.</p>' },
      { term: 'PESTLE', alias: ['pestle', 'pest', 'pestel', 'macro environment'], def: 'Political, Economic, Social, Technological, Legal, Environmental factors.', purpose: 'Scan the external environment.', how: 'Checklist of trends.', example: 'Government youth health funding (P/S).', related: 'Opportunities, threats', deep: '<p>Feeds the O and T of SWOT.</p>' },
      { term: 'Weighted decision matrix', alias: ['decision matrix', 'weighted scoring', 'multi-criteria decision analysis', 'mcda', 'weighted sum'], def: 'Rank options by Σ weight × score over criteria.', purpose: 'Transparent, comparable choices.', how: 'Agree weights; score 1–10; sum.', example: 'Women-in-leadership initiative ranks first.', related: 'Sensitivity analysis', deep: '<p>Scores must point the same way (higher = better).</p>' },
      { term: 'Volunteer workforce planning', alias: ['volunteer management', 'human resource planning', 'retention', 'recruitment', 'workforce planning', 'hr'], def: 'Matching volunteer supply to need through recruitment, retention and training.', purpose: 'Capacity to deliver.', how: 'Pool A* = recruits ÷ (1 − retention).', example: '150/(1 − 0.75) = 600.', related: 'Motivation', deep: '<p>Retention is the strongest lever.</p>' },
      { term: 'Balanced scorecard', alias: ['balanced scorecard', 'kpi', 'key performance indicator', 'performance management', 'sdg'], def: 'Objectives and KPIs in customer, financial, process and learning perspectives.', purpose: 'Track strategy beyond finance.', how: 'Measurable targets per perspective.', example: 'Volunteer retention ≥ 70%.', related: 'SDGs', deep: '<p>Link KPIs to SDGs for funders and partners.</p>' }
    ],
    G: function () {
      const P = VCS.splan, R = P.score(), Sn = P.sensitivity(0), V1 = P.volunteers(8, 400, 150, 0.55), V2 = P.volunteers(8, 400, 150, 0.75);
      return {
        intro: 'Four options, five criteria (weights 0.30, 0.20, 0.20, 0.15, 0.15).',
        steps: [
          ['Weighted scores', `<div class="calc">${R.map(r => `${r.n}: ${r.v.map((x, k) => `${x}×${P.CRITERIA[k][1]}`).join(' + ')} = ${r.total.toFixed(2)}`).join('\n')}</div>`],
          ['Ranking', `<div class="calc">${R.map((r, k) => `${k + 1}. ${r.n} (${r.total.toFixed(2)})`).join('\n')}</div>`],
          ['Sensitivity to “impact” weight', `<div class="calc">${Sn.switches.map(s => `at w = ${s.at.toFixed(2)}: ${s.from} → ${s.to}`).join('\n') || 'no change in leader'}</div>`],
          ['Volunteers, 55% retention', `<div class="calc">${V1.out.map(o => o.active).join(' → ')}; steady state 150/(1 − 0.55) = ${V1.steady.toFixed(0)} (need 400)</div>`],
          ['Volunteers, 75% retention', `<div class="calc">${V2.out.map(o => o.active).join(' → ')}; steady state 150/(1 − 0.75) = ${V2.steady.toFixed(0)}</div>`]
        ],
        result: `<p>${R[0].n} ranks first (${R[0].total.toFixed(2)}); the leader only changes if impact gets more than about ${Math.round((Sn.switches[0] || { at: 0.7 }).at * 100)}% of the weight. Raising retention from 55% to 75% turns a permanent volunteer shortfall into a surplus.</p>`,
        interpret: 'The analysis is only as credible as its weights and scores — but making them explicit, and testing how much they matter, is exactly what makes a plan defensible.',
        tryit: ['Recruit 100 per season, retention 80%: long-run pool?', '<div class="calc">100 ÷ 0.2 = <span class="hl">500</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'TOWS strategies', head: ['', 'Opportunities', 'Threats'], rows: [['Strengths', 'SO: ' + VCS.splan.TOWS.SO, 'ST: ' + VCS.splan.TOWS.ST], ['Weaknesses', 'WO: ' + VCS.splan.TOWS.WO, 'WT: ' + VCS.splan.TOWS.WT]] },
        { title: 'Balanced scorecard', head: ['Perspective', 'KPIs', 'SDGs'], rows: VCS.splan.BSC.map(b => [b[0], b[1].join('; '), b[2]]) }
      ],
      choose: { options: ['SWOT/PESTLE', 'Weighted decision matrix', 'Balanced scorecard'], questions: [['Understand the organisation’s position before planning', [3, 0, 0], [1, 0, 0], 'Analysis.'], ['Board must pick one of four funded projects', [0, 3, 0], [0, 1, 0], 'Choice.'], ['Report yearly progress to funders on several dimensions', [0, 0, 3], [0, 0, 1], 'Monitoring.']] }
    },
    I: {
      adv: [['Explicit reasoning', 'Defensible decisions.'], ['Stakeholder alignment', 'Shared weights and goals.'], ['Robustness checks', 'Sensitivity.'], ['Measurable', 'KPIs.']],
      dis: [['Subjective scores', 'Bias.'], ['Time-consuming', 'Workshops, data.'], ['Plans can ossify', 'Need review.']],
      lim: [['Weighted sums hide trade-offs', 'Compensation between criteria.'], ['Uncertain futures', 'Scenarios help.'], ['Volunteers are people', 'Models simplify motivation.']],
      apps: [['Federation plans', ''], ['Funding bids', ''], ['Volunteer programmes', ''], ['Sustainability strategies', '']]
    },
    J: {
      defs: [['SWOT', `${kw('Internal')} strengths/weaknesses and ${kw('external')} opportunities/threats.`], ['TOWS', `Strategies pairing SWOT factors: ${kw('SO, WO, ST, WT')}.`], ['Balanced scorecard', `KPIs across ${kw('four perspectives')}.`]],
      two: [['Why run a sensitivity analysis?', `<p>To check the choice is ${kw('robust')} to the weights.</p>`], ['Steady-state volunteer pool formula?', `<p>${kw('R ÷ (1 − r)')}.</p>`], ['One WO strategy?', `<p>Fix a ${kw('weakness')} using an ${kw('opportunity')}.</p>`]],
      five: [['Carry out a SWOT and derive one strategy for each TOWS quadrant for a local sports club.', '<p>Specific factors; four strategies.</p>'], ['Explain why HR analysis is critical for sport organisations with a volunteer workforce.', '<p>Capacity, competency gaps, retention, formalisation.</p>']],
      ten: [['Develop a strategic plan for a sports federation: analysis, strategic options with a weighted evaluation and sensitivity check, an HR/volunteer plan and a balanced scorecard aligned with the SDGs.', '<p>Full plan with justification.</p>']],
      numerical: [['Scores (8, 6) with weights (0.7, 0.3)?', '<div class="calc">5.6 + 1.8 = <span class="hl">7.4</span></div>'], ['Recruit 120/season, retention 60%: steady pool?', '<div class="calc">120 ÷ 0.4 = <span class="hl">300</span></div>']],
      marks: '<ul class="mb-0"><li>Analysis: 3.</li><li>Options + evaluation: 4.</li><li>Implementation/KPIs: 3.</li></ul>',
      keywords: ['strategic planning', 'mission', 'SWOT', 'PESTLE', 'TOWS', 'decision matrix', 'sensitivity', 'volunteers', 'retention', 'balanced scorecard', 'SDGs']
    },
    K: [
      { t: 'mcq', q: '“Rising venue costs” in a SWOT is a…', o: ['Strength', 'Weakness', 'Opportunity', 'Threat'], a: 3, why: 'External negative.', no: ['No.', 'Internal.', 'Positive.', null] },
      { t: 'num', q: 'Weights (0.5, 0.3, 0.2), scores (6, 9, 5). Weighted score?', a: 6.7, tol: 0.001, why: '3 + 2.7 + 1.' },
      { t: 'tf', q: 'True or false: a WT strategy uses strengths to exploit opportunities.', a: false, why: 'That is SO; WT minimises weaknesses and avoids threats.' },
      { t: 'num', q: 'Recruit 200 per season with 50% retention. Long-run volunteer pool?', a: 400, tol: 0, why: '200 ÷ 0.5.' },
      { t: 'fill', q: 'Political, economic, social, technological, legal and environmental factors form a ____ analysis.', a: ['PESTLE', 'pestle', 'PESTEL'], why: 'PESTLE.' },
      { t: 'mcq', q: 'Which is a balanced scorecard perspective?', o: ['Learning and growth', 'Marketing mix', 'Product life cycle', 'Porter’s five forces'], a: 0, why: 'One of four.', no: [null, 'Marketing.', 'Product.', 'Industry analysis.'] },
      { t: 'scn', q: 'The top option changes if one weight moves slightly. You should…', o: ['Ignore it', 'Treat the choice as fragile and discuss the weights', 'Pick at random', 'Drop the criterion'], a: 1, why: 'Not robust.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the planning steps.', o: ['Mission and vision', 'SWOT/PESTLE analysis', 'Generate strategies (TOWS)', 'Evaluate and choose', 'Implement and monitor'], why: 'Cycle.' },
      { t: 'match', q: 'Match.', o: [['SO', 'Strengths + opportunities'], ['WO', 'Fix weaknesses via opportunities'], ['ST', 'Strengths against threats'], ['WT', 'Defensive']], why: 'TOWS.' },
      { t: 'tf', q: 'True or false: raising volunteer retention can increase capacity more cheaply than recruiting more volunteers.', a: true, why: 'Pool ∝ 1/(1 − r).' },
      { t: 'num', q: 'Retention rises from 60% to 80% with 100 recruits/season. Increase in steady pool?', a: 250, tol: 0, why: '500 − 250.' }
    ],
    L: { scenario: 'A federation board asks how you would build its next five-year strategy.', model: '<p>“Start from the <b>mission</b>, then scan with <b>PESTLE</b> and a <b>SWOT</b>. Turn it into options with a <b>TOWS</b> matrix — SO, WO, ST, WT. Score the options on agreed, weighted criteria (impact, cost, feasibility, risk, <b>SDG</b> alignment) and run a <b>sensitivity analysis</b> so the board sees whether the choice is robust. Plan the <b>people</b>: volunteer pool ≈ recruits ÷ (1 − retention), so invest in training and recognition. Then track a <b>balanced scorecard</b> with clear KPIs and review yearly.”</p>', checklist: ['Mission', 'PESTLE/SWOT', 'TOWS', 'Weighted matrix', 'Sensitivity', 'HR plan', 'Scorecard'] },
    M: {
      myths: [['A SWOT is a strategy.', 'It is analysis; TOWS turns it into strategies.', ''], ['The highest score always wins.', 'Check sensitivity and judgement.', ''], ['Volunteers are free.', 'They need training, management and recognition.', ''], ['Strategy is only about money.', 'Balanced scorecard: four perspectives.', ''], ['Plans are fixed for five years.', 'Review and adapt.', '']],
      sheet: { def: 'Set direction, choose options, resource and measure.', flow: 'mission → PESTLE/SWOT → TOWS → weighted matrix → sensitivity → HR → scorecard', points: ['SWOT internal/external.', 'TOWS: SO, WO, ST, WT.', 'Σ w × s.', 'Sensitivity: rank switches.', 'Pool = R/(1 − r).'], keywords: ['SWOT', 'TOWS', 'MCDA', 'retention', 'KPI'], formula: 'A* = R ÷ (1 − r)' }
    }
  });
})();
