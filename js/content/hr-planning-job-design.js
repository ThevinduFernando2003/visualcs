/* VisualCS content — HR planning and job design: HRP as part of strategic planning, forecasting demand (ratio trend) and supply (Markov transition matrix), gaps and gap-closing strategies (make or buy), job analysis, job descriptions and specifications, job range and depth, the job characteristics and motivating potential score, job design techniques and employment terms (sections A–M). Simulation: js/viz/hr-planning-job-design.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('hr-planning-job-design', {
    tagline: 'HR planning forecasts how many people with which skills the business will need (<b>demand</b>), how many it will still have (<b>supply</b>), and closes the <b>gap</b> by making or buying talent. It rests on <b>job analysis</b>, which says what each job involves and what kind of person it needs, and on good <b>job design</b>.',
    A: {
      what: '<p><b>Human resource planning</b> (HRP) is the process of identifying an organisation’s human resource requirements and making plans to satisfy them: the right number of people with the right skills in the right places at the right time and cost, avoiding both shortage and surplus. It is part of strategic planning: corporate strategy (which businesses), business strategy (how to compete) and functional strategies such as the HR strategy. The process scans the internal and external context, forecasts <b>demand</b>, forecasts <b>supply</b>, computes the <b>gap</b> and chooses gap-closing actions. Demand can be forecast by <b>ratio-trend analysis</b> (planned output divided by output per person), work study, managerial judgement or scenarios. Internal supply can be forecast with a <b>Markov transition matrix</b> that gives, for each grade, the share who stay, are promoted or leave in a year; multiplying this year’s headcount by the matrix gives next year’s. A shortage is closed by <b>making</b> (promoting, training, succession planning, overtime) or <b>buying</b> (external hiring, contractors, outsourcing, gig workers); a surplus by hiring freezes, redeployment, reduced hours or, last, redundancy. Hard HRP is quantitative; soft HRP looks at culture, commitment and skills.</p><p><b>Job analysis</b> systematically collects information about jobs and the people who do them. It produces a <b>job description</b> (title, reporting line, purpose, duties, conditions, tools) and a <b>job specification</b> (the knowledge, skills, abilities, other characteristics and experience required), and it feeds recruitment, appraisal, training, pay and safety. Job design decides the <b>range</b> of a job (how many different tasks: low range means specialisation, high range means enlargement) and its <b>depth</b> (how much discretion and control: high depth means enrichment). Hackman and Oldham’s job characteristics are skill variety, task identity, task significance, autonomy and feedback; their <b>motivating potential score</b> MPS = ((variety + identity + significance)/3) × autonomy × feedback, each rated 1–7, shows that a job with no autonomy or feedback cannot motivate however varied it is. Design techniques include rotation, enlargement, simplification, enrichment, job sharing and re-engineering, and work can be designed for functional, cross-functional, project, self-directed or virtual teams. Employment terms range from full-time and part-time to temporary, contract, seasonal, on-demand and gig work.</p>',
      why: 'Without a plan, firms scramble to hire at the last minute, overpay, or carry idle staff. Without job analysis, every later HR practice, from adverts to appraisal, is guesswork.',
      problem: 'Match the people the business will have to the people it will need, and design jobs that are clear and motivating.',
      where: 'Annual workforce plans, opening a new plant, succession planning for key roles, restructuring, writing job descriptions, redesigning call-centre or factory work.',
      happens: 'Strategy → demand forecast → supply forecast (Markov) → gap → make or buy → job analysis → JD and JS → job design → recruitment and development plans.',
      model: '<b>A school timetable for next year:</b> count the classes you will run (demand), the teachers who will still be there after retirements and moves (supply), and fill the gap by retraining a teacher or hiring a new one. Each post needs a description (what is taught) and a specification (the qualification required).',
      outcomes: ['Explain HRP and its link to strategy.', 'Forecast demand by ratio trend.', 'Forecast supply with a Markov matrix.', 'Compute gaps and choose make or buy.', 'Write the parts of a JD and JS.', 'Compute and interpret the MPS.']
    },
    B: {
      title: 'Planning for a new product line',
      story: 'A software firm expected to deliver 9000 story points of work next year. Its engineers averaged 120 points each, so it needed 75 engineers; at 100 points per senior on design work, 30 seniors; and 12 managers to keep spans of control reasonable. It had 60 engineers, 25 seniors and 10 managers. Past records showed that each year 70 % of engineers stayed, 15 % were promoted and 15 % left; 75 % of seniors stayed, 10 % became managers and 15 % left; and 85 % of managers stayed. Next year’s internal supply was therefore 42 engineers, 27.8 seniors and 11 managers, with about 14 people leaving. The gaps were 33 engineers, 2.2 seniors and 1 manager. The firm chose to buy engineers (campus and experienced hiring), make seniors (a promotion and training track), and promote one senior to manager. It also rewrote the engineer job description and redesigned the role to give teams ownership of whole features, raising its MPS from 9 to 100.',
      life: [['🏫', 'School timetable', 'Demand vs supply.'], ['🧑‍🍳', 'Restaurant rota', 'Ratio trend.'], ['🚌', 'Bus passengers moving seats', 'Markov transitions.'], ['📋', 'Job advert', 'JD and JS.'], ['🧩', 'Whole jigsaw vs one piece', 'Task identity.']],
      tech: [['HRIS and workforce analytics', 'Headcount data', ''], ['Succession planning tools', 'Make strategy', ''], ['Skills inventories', 'Internal supply', ''], ['O*NET', 'Job analysis data', '']],
      map: [['Classes to run', 'Demand', ''], ['Teachers staying', 'Supply', ''], ['Vacant posts', 'Gap', ''], ['Retraining', 'Make', ''], ['New hire', 'Buy', '']],
      reality: 'Forecasts are uncertain, so planners run scenarios and revisit the plan quarterly rather than treating one number as fact.'
    },
    C: {
      intro: 'Demand from output, supply from transitions.',
      math: `<div class="formula">demand = ⌈planned output / output per person⌉ &nbsp;·&nbsp; next headcount<sub>j</sub> = Σ<sub>i</sub> headcount<sub>i</sub> × P<sub>ij</sub></div>
        <div class="formula">gap = demand − supply (positive: shortage → make or buy; negative: surplus)</div>
        <div class="formula">MPS = ((skill variety + task identity + task significance)/3) × autonomy × feedback</div>`,
      diagram: {
        w: 1100, h: 220, title: 'The HR planning process', desc: 'From strategy to action plans.',
        nodes: [['s', 10, 80, 170, 60, 'Strategy', 'objectives, context', 'blue'], ['d', 210, 80, 170, 60, 'Demand', 'ratio trend', 'purple'], ['u', 410, 80, 170, 60, 'Supply', 'Markov matrix', 'amber'], ['g', 610, 80, 170, 60, 'Gap', 'demand − supply', 'red'], ['a', 810, 80, 280, 60, 'Close the gap', 'make · buy · redeploy', 'green']],
        edges: [['s', 'd', ''], ['d', 'u', ''], ['u', 'g', ''], ['g', 'a', '']]
      },
      legend: [['purple', 'Need'], ['amber', 'Have'], ['red', 'Gap']]
    },
    D: {
      intro: 'Forecast demand from planned output, push this year’s headcount through a Markov matrix to forecast supply, see the gap per grade and the make-or-buy choice, build a JD and JS, and score a job’s motivating potential. The sliders set the planned output and the job’s autonomy.',
      whatif: 'If engineer attrition falls from 15 % to 5 % (staying 80 %), how does the gap change?',
      reality: 'Markov models assume transition rates are stable; a recession or a competitor opening nearby can change them quickly.'
    },
    E: [
      ['HRP and strategy', 'Plan people for strategy.', 'Purpose.', 'corporate → functional', 'Strategy', 'HR needs', 'Demand.'],
      ['Demand', 'Output / productivity.', 'Need.', '9000 / 120 = 75', 'Output', 'Headcount', 'Supply.'],
      ['Supply', 'Markov transitions.', 'Have.', '42, 27.8, 11', 'Headcount, P', 'Next year', 'Gap.'],
      ['Gap & actions', 'Make or buy.', 'Close.', '33, 2.2, 1', 'Gap', 'Plan', 'Analysis.'],
      ['Job analysis', 'JD and JS.', 'Foundation.', 'duties, KSAOs', 'Job data', 'Documents', 'Design.'],
      ['Job design', 'Range, depth, MPS.', 'Motivation.', 'MPS 100', 'Ratings', 'Score', 'Done.']
    ],
    F: [
      { term: 'Human resource planning', alias: ['hrp', 'human resource planning', 'workforce planning', 'manpower planning', 'hr planning'], def: 'Identifying future HR requirements and planning to meet them.', purpose: 'Avoid shortage and surplus.', how: 'Forecast demand and supply; close gaps.', example: 'A three-year workforce plan.', related: 'Strategy', deep: '<p>Hard HRP is numbers; soft HRP covers culture and capability.</p>' },
      { term: 'Ratio-trend analysis', alias: ['ratio trend', 'ratio-trend analysis', 'demand forecasting', 'productivity ratio'], def: 'Forecasting staff from planned activity divided by output per person.', purpose: 'Estimate demand.', how: '⌈output / productivity⌉.', example: '9000 / 120 = 75 engineers.', related: 'Work study', deep: '<p>Adjust ratios for expected productivity gains.</p>' },
      { term: 'Markov transition matrix', alias: ['markov', 'transition matrix', 'markov analysis', 'supply forecasting', 'internal supply'], def: 'A table of yearly probabilities of staying, moving or leaving per grade.', purpose: 'Forecast internal supply.', how: 'Headcount × matrix.', example: 'Engineers: 70 % stay, 15 % promoted, 15 % leave.', related: 'Succession planning', deep: '<p>Rows sum to 1 including the exit column.</p>' },
      { term: 'Gap-closing strategies', alias: ['make or buy', 'make strategy', 'buy strategy', 'gap analysis', 'succession planning', 'redeployment', 'outsourcing'], def: 'Actions to remove a shortage or surplus: develop internally, hire externally, redeploy, outsource, reduce.', purpose: 'Balance supply and demand.', how: 'Weigh cost, time and capability.', example: 'Promote seniors; hire engineers.', related: 'HRP', deep: '<p>Make builds loyalty but takes time; buy is fast but costly.</p>' },
      { term: 'Job analysis', alias: ['job analysis', 'job description', 'job specification', 'jd', 'js', 'person specification'], def: 'Systematic study of jobs, producing job descriptions (the job) and specifications (the person).', purpose: 'Foundation for all HR practices.', how: 'Interviews, questionnaires, observation.', example: 'JD: duties; JS: degree and 2 years’ experience.', related: 'KSAOs', deep: '<p>Descriptive, prescriptive or predictive (future-oriented).</p>' },
      { term: 'Job range and depth', alias: ['job range', 'job depth', 'job enlargement', 'job enrichment', 'job rotation', 'job simplification', 'job design'], def: 'Range: number of different tasks. Depth: discretion and control.', purpose: 'Design motivating jobs.', how: 'Enlarge range; enrich depth.', example: 'Letting a team plan its own work.', related: 'MPS', deep: '<p>Rotation moves people between jobs; enlargement adds tasks; enrichment adds responsibility.</p>' },
      { term: 'Motivating potential score', alias: ['mps', 'motivating potential score', 'job characteristics model', 'skill variety', 'task identity', 'task significance', 'autonomy', 'feedback'], def: 'MPS = ((SV + TI + TS)/3) × A × F from the job characteristics model.', purpose: 'Diagnose job design.', how: 'Rate each characteristic 1–7.', example: '(5 + 4 + 6)/3 × 5 × 4 = 100.', related: 'Job enrichment', deep: '<p>Autonomy and feedback multiply, so either at 1 caps the score.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, dem = [H.demand(9000, 120), H.demand(3000, 100), 12], m = H.markov(H.HEADS, H.TRANS), g = H.gaps(dem, m.next), a = H.mps(5, 4, 6, 5, 4), b = H.mps(2, 2, 3, 2, 2);
      return {
        intro: 'Grades: engineer, senior, manager. Headcount 60, 25, 10. Planned output 9000 story points (120 per engineer) and 3000 design points (100 per senior); 12 managers.',
        steps: [
          ['Demand', `<div class="calc">⌈9000/120⌉ = ${dem[0]} · ⌈3000/100⌉ = ${dem[1]} · ${dem[2]}</div>`],
          ['Transition matrix', '<div class="calc">engineer [0.70 stay, 0.15 → senior, 0.15 exit] · senior [0.75, 0.10 → manager, 0.15] · manager [0.85, 0.15]</div>'],
          ['Supply', `<div class="calc">engineers 60 × 0.70 = ${m.next[0]} · seniors 60 × 0.15 + 25 × 0.75 = ${m.next[1]} · managers 25 × 0.10 + 10 × 0.85 = ${m.next[2]}; exits ${m.exits}</div>`],
          ['Gap', `<div class="calc">${g.join(', ')}</div>`],
          ['MPS of redesigned job', `<div class="calc">(5 + 4 + 6)/3 × 5 × 4 = ${a}</div>`],
          ['MPS of old job', `<div class="calc">(2 + 2 + 3)/3 × 2 × 2 = ${b}</div>`]
        ],
        result: `<p>Shortages of ${g[0]} engineers, ${g[1]} seniors and ${g[2]} manager; buy engineers, make seniors and a manager. The redesigned job’s MPS rises from ${b} to ${a}.</p>`,
        interpret: 'The biggest gap is at entry level, which the external market can fill; promotions keep senior roles filled from within.',
        tryit: ['MPS with variety 6, identity 6, significance 6, autonomy 1, feedback 7?', '<div class="calc">6 × 1 × 7 = <span class="hl">42</span></div>'],
        verify: { dem, next: m.next, exits: m.exits, gap: g, mps: [a, b] }
      };
    },
    H: {
      tables: [
        { title: 'Closing gaps', head: ['Situation', 'Make', 'Buy / other'], rows: [['Shortage', 'Promote, train, succession, overtime', 'Hire, contract, outsource, gig'], ['Surplus', 'Redeploy, retrain', 'Freeze hiring, reduce hours, early retirement, redundancy']] },
        { title: 'Job description vs job specification', head: ['Job description', 'Job specification'], rows: [['Job title, department, reporting', 'Knowledge'], ['Summary and scope', 'Skills'], ['Duties and tasks', 'Abilities'], ['Working conditions', 'Other characteristics'], ['Tools and equipment', 'Experience, physical or mental requirements']] },
        { title: 'Job design techniques', head: ['Technique', 'Change'], rows: [['Rotation', 'Move between jobs'], ['Enlargement', 'More tasks (range)'], ['Enrichment', 'More control (depth)'], ['Simplification', 'Fewer, simpler tasks'], ['Job sharing', 'Two people share one job'], ['Re-engineering', 'Redesign the process']] }
      ],
      choose: { options: ['Make', 'Buy', 'Redeploy'], questions: [['Need a manager in 2 years; strong seniors exist', [3, 0, 0], [1, 0, 0], 'Promote and develop.'], ['Need 30 engineers in 3 months', [0, 3, 0], [0, 1, 0], 'External hiring.'], ['One department has surplus staff while another is short', [0, 0, 3], [0, 0, 1], 'Move people.']] }
    },
    I: {
      adv: [['No surprises', 'Shortages seen early.'], ['Lower cost', 'Planned hiring is cheaper.'], ['Better jobs', 'Design raises motivation.'], ['Foundation', 'JDs feed every practice.']],
      dis: [['Uncertainty', 'Forecasts go wrong.'], ['Time and cost', 'Data heavy.'], ['Rigid documents', 'JDs date quickly.']],
      lim: [['Stable rates assumed', 'Markov.'], ['Management support needed', ''], ['Hard to quantify skills', '']],
      apps: [['Workforce plans', ''], ['Succession planning', ''], ['Restructuring', ''], ['Job redesign', '']]
    },
    J: {
      defs: [['HRP', `Planning to meet ${kw('future HR requirements')}.`], ['Job specification', `States the ${kw('KSAOs and experience')} required.`], ['MPS', `((SV + TI + TS)/3) × ${kw('A × F')}.`]],
      two: [['Distinguish a JD and a JS.', '<p>The job vs the person.</p>'], ['What is a Markov transition matrix?', '<p>Yearly stay, move and leave probabilities per grade.</p>'], ['Distinguish job range and depth.', '<p>Number of tasks vs discretion.</p>']],
      five: [['Forecast next year’s supply from the given headcount and matrix.', '<p>42, 27.8, 11.</p>'], ['Compute the MPS of two jobs and recommend redesign.', '<p>100 vs 9.33.</p>']],
      ten: [['Explain the HR planning process with a numerical forecast and the role of job analysis and job design.', '<p>Full answer.</p>']],
      numerical: [['9000 output / 120 per person?', '<div class="calc"><span class="hl">75</span></div>'], ['60 engineers × 0.7 stay?', '<div class="calc"><span class="hl">42</span></div>'], ['MPS (5,4,6,5,4)?', '<div class="calc"><span class="hl">100</span></div>']],
      marks: '<ul class="mb-0"><li>HRP process: 3.</li><li>Forecast and gaps: 4.</li><li>Job analysis and design: 3.</li></ul>',
      keywords: ['HR planning', 'demand forecasting', 'ratio trend', 'supply forecasting', 'Markov matrix', 'gap analysis', 'make or buy', 'succession planning', 'job analysis', 'job description', 'job specification', 'job range', 'job depth', 'enlargement', 'enrichment', 'rotation', 'MPS', 'skill variety', 'autonomy', 'feedback']
    },
    K: [
      { t: 'num', q: 'Planned output 9000 units; each employee produces 120. Employees needed?', a: 75, tol: 0, why: '9000/120.' },
      { t: 'num', q: '60 engineers; 70 % stay, 15 % promoted, 15 % leave. Engineers staying next year?', a: 42, tol: 0, why: '60 × 0.7.' },
      { t: 'num', q: 'MPS for variety 5, identity 4, significance 6, autonomy 5, feedback 4?', a: 100, tol: 0, why: '5 × 5 × 4.' },
      { t: 'mcq', q: 'A job specification describes…', o: ['The KSAOs and experience a person needs', 'The duties of the job', 'The salary scale', 'The reporting line'], a: 0, why: 'Person.', no: [null, 'JD.', 'Pay structure.', 'JD.'] },
      { t: 'tf', q: 'True or false: job enrichment increases a job’s depth.', a: true, why: 'More discretion.' },
      { t: 'tf', q: 'True or false: a job with autonomy rated 1 can still have a high MPS if it has great skill variety.', a: false, why: 'Autonomy multiplies.' },
      { t: 'fill', q: 'Developing existing staff to fill a gap is a ____ strategy; hiring externally is a buy strategy.', a: ['make'], why: 'Make or buy.' },
      { t: 'match', q: 'Match the design technique to its change.', o: [['Job rotation', 'Move between jobs'], ['Job enlargement', 'Add more tasks'], ['Job enrichment', 'Add responsibility and control'], ['Job sharing', 'Two people share one job']], why: 'Techniques.' },
      { t: 'scn', q: 'The forecast shows a surplus of 10 clerks and a shortage of 8 analysts. Best first step?', o: ['Retrain and redeploy clerks into analyst roles where possible', 'Make all clerks redundant and hire analysts', 'Ignore it', 'Raise clerk pay'], a: 0, why: 'Make and redeploy.', no: [null, 'Costly and harmful.', 'No.', 'No.'] },
      { t: 'order', q: 'Order the HR planning process.', o: ['Analyse strategy and context', 'Forecast demand', 'Forecast supply', 'Compute the gap', 'Choose gap-closing actions'], why: 'Process.' }
    ],
    L: { scenario: 'Explain HR planning with a worked forecast and the role of job analysis.', model: '<p>“HR planning identifies future requirements and plans to meet them as part of strategy. <b>Demand</b> by ratio trend: 9000 story points at 120 per engineer needs 75 engineers, plus 30 seniors and 12 managers. <b>Supply</b> by a <b>Markov matrix</b>: with 70 % of engineers staying and 15 % promoted, 75 % of seniors staying and 10 % promoted, and 85 % of managers staying, 60/25/10 becomes 42/27.8/11 with 14.3 exits. <b>Gaps</b> are 33, 2.2 and 1: buy engineers, make seniors and a manager through promotion and training. Plans rest on <b>job analysis</b>, giving <b>job descriptions</b> (duties) and <b>specifications</b> (KSAOs). <b>Job design</b> sets range and depth; the MPS ((SV + TI + TS)/3 × A × F) rose from 9.33 to 100 when teams owned whole features.”</p>', checklist: ['HRP definition', 'Demand calc', 'Markov supply', 'Gaps', 'Make or buy', 'JD vs JS', 'Range/depth', 'MPS'] },
    M: {
      myths: [['HRP is only headcount.', 'Skills and culture too (soft HRP).', ''], ['Forecasts are exact.', 'Use scenarios.', ''], ['JDs never change.', 'Update them as jobs evolve.', ''], ['More tasks always motivate.', 'Depth (autonomy) matters more.', ''], ['Buying talent is always faster and better.', 'Make builds loyalty and fit.', '']],
      sheet: { def: 'Forecast, close gaps, analyse and design jobs.', flow: 'strategy → demand → supply → gap → make/buy → JD/JS → design', points: ['Demand = output/productivity.', 'Supply = heads × P.', 'Gap = demand − supply.', 'JD = job; JS = person.', 'Range vs depth.', 'MPS = mean(SV,TI,TS) × A × F.'], keywords: ['HRP', 'Markov', 'JD', 'MPS'], formula: 'MPS = (SV+TI+TS)/3 · A · F' }
    }
  });
})();
