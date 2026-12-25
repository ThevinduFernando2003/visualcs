/* VisualCS content — performance management: performance as inputs and outputs, AMO theory and discretionary behaviour, performance management vs appraisal, the plan–monitor–review–reward cycle, appraisal methods (self-evaluation, rating scales, checklists, ranking and paired comparison, critical incidents, 360-degree feedback, MBO, balanced scorecard), rater errors, review meetings and under-performance (sections A–M). Simulation: js/viz/performance-management.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('performance-management', {
    tagline: '<b>Performance management</b> is the continuous cycle of planning, monitoring, reviewing and rewarding performance so that individual goals line up with organisational ones. <b>Appraisal</b> is the periodic measurement inside that cycle, and it is only as good as its methods and its raters.',
    A: {
      what: '<p>Performance is both <b>output</b> (what people achieve: targets) and <b>input</b> (how they achieve it: behaviour). <b>AMO theory</b> says performance = f(Ability, Motivation, Opportunity): it shifts the focus from blaming employees to designing systems that give them the skills, the will and the chance to perform. High performance depends on <b>discretionary behaviour</b>, the choices people make about how much effort, care and innovation to give, which good management encourages. <b>Performance management</b> (PM) is a systematic, continuous, line-managed process for developing individuals and teams towards organisational objectives. <b>Performance appraisal</b> is narrower: a regular (often annual) measurement of an employee’s performance against agreed standards, linked to training and rewards. The PM cycle has four phases: <b>plan</b> (organisational goals → employee objectives, review job descriptions, set metrics, choose the evaluator and method), <b>monitor</b> (interim checks, find and remove obstacles), <b>review</b> (appraise performance with the right method, avoid rater errors, record results) and <b>reward</b> (feedback, recognition, incentives for high performers, training for poor performers).</p><p>Appraisal methods include <b>self-evaluation</b>; <b>rating scales</b> (scoring traits or behaviours, say 1–5); <b>checklists</b>; <b>comparison</b> methods such as ranking or <b>paired comparison</b>, which needs n(n − 1)/2 comparisons for n people; the <b>critical incident</b> method (recording examples of very good and poor behaviour); <b>360-degree feedback</b> from managers, peers, subordinates, customers and self, which is broad and reliable but costly; <b>management by objectives</b> (MBO), where manager and employee agree measurable objectives and achievement against them is scored; and the <b>balanced scorecard</b>, rating financial, customer, process and learning perspectives. Ratings suffer <b>rater errors</b>: <b>halo/horns</b> (one trait colours everything), <b>leniency</b> or <b>strictness</b> (everyone too high or too low), <b>central tendency</b> (everyone in the middle), <b>recency</b> and <b>primacy</b> (late or early events weigh too much) and <b>contrast</b> (judging against the previous person). Simple statistics expose some of them: a rater whose mean is near the top of the scale is lenient, one whose spread is near zero shows central tendency. Good review meetings are prepared, structured, two-way, focused on performance not personality, free of surprise criticism and end with agreed measurable objectives; under-performance is handled by agreeing the problem, its cause and the action, resourcing it and monitoring progress.</p>',
      why: 'Without a shared view of what good looks like and honest feedback, effort drifts, good people go unrecognised and poor performance goes unaddressed.',
      problem: 'Align, measure, develop and reward performance fairly and continuously, not just once a year.',
      where: 'Annual and quarterly reviews, OKR and MBO systems, sales targets, 360 programmes for managers, probation reviews, promotion and bonus decisions.',
      happens: 'Plan objectives → monitor and coach → review with a sound method → feedback → reward or develop → next cycle.',
      model: '<b>A coach and an athlete:</b> they agree targets for the season (plan), check times every week and fix technique (monitor), review the season’s results with video evidence rather than memory of the last race (review, avoiding recency), and decide on a new contract or extra training (reward). Feedback from the physio, team-mates and the athlete themself gives a 360-degree view.',
      outcomes: ['Explain AMO and discretionary behaviour.', 'Distinguish PM from appraisal.', 'Describe the four-phase cycle.', 'Apply rating, ranking, 360, MBO and scorecard methods.', 'Detect rater errors from rating statistics.', 'Run a good review meeting.']
    },
    B: {
      title: 'Four managers, one rating form',
      story: 'A company noticed that bonus outcomes depended more on who your manager was than on what you did. HR looked at four managers’ ratings of six staff each on a 1–5 scale. Manager P averaged 4.67 (leniency), Manager Q gave everyone exactly 3 (central tendency, spread 0), Manager S averaged 1.5 (strictness) and only Manager R used the whole scale with a mean of 3.17. HR trained managers on rater errors, introduced calibration meetings and added evidence: each objective was now scored MBO-style as actual over target. An engineer with four weighted objectives (30 % at 110 % of target, 30 % at 75 %, 20 % at 100 %, 20 % at 67 %) scored 88.8 %. Team leaders also received 360-degree feedback weighted 40 % manager, 25 % peers, 20 % subordinates, 10 % customers and 5 % self, which gave one leader a score of about 4.0 even though their self-rating was 4.8.',
      life: [['🏃', 'Coach and athlete', 'PM cycle.'], ['🎥', 'Season video, not last race', 'Recency.'], ['👥', 'Physio, team-mates, self', '360.'], ['🎯', 'Season targets', 'MBO.'], ['🧭', 'Four dials', 'Balanced scorecard.']],
      tech: [['Performance software', 'Lattice, Workday', ''], ['OKR tools', 'Objectives', ''], ['Calibration meetings', 'Reduce rater error', ''], ['Pulse check-ins', 'Continuous feedback', '']],
      map: [['Season targets', 'Objectives', ''], ['Weekly times', 'Monitoring', ''], ['Season review', 'Appraisal', ''], ['New contract', 'Reward', ''], ['Extra training', 'Development', '']],
      reality: 'Many firms have moved from annual ratings to frequent check-ins, but most still need some formal rating for pay and promotion decisions.'
    },
    C: {
      intro: 'Statistics and weights turn judgements into comparable numbers.',
      math: `<div class="formula">performance = f(Ability, Motivation, Opportunity) &nbsp;·&nbsp; paired comparisons = n(n − 1)/2</div>
        <div class="formula">360 score = Σ source mean × weight / Σ weight &nbsp;·&nbsp; MBO score = Σ w<sub>i</sub> × min(1.2, actual<sub>i</sub>/target<sub>i</sub>) / Σ w<sub>i</sub></div>
        <div class="formula">rater mean ≥ 4.2 → leniency · ≤ 1.8 → strictness · standard deviation &lt; 0.5 → central tendency (on a 1–5 scale)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'The performance management cycle', desc: 'Plan, monitor, review, reward, repeat.',
        nodes: [['p', 20, 80, 230, 60, 'Plan', 'goals, objectives, metrics', 'blue'], ['m', 300, 80, 230, 60, 'Monitor', 'check-ins, obstacles', 'purple'], ['r', 580, 80, 230, 60, 'Review', 'appraise, avoid errors', 'amber'], ['w', 860, 80, 220, 60, 'Reward', 'feedback, incentives, T&D', 'green']],
        edges: [['p', 'm', ''], ['m', 'r', ''], ['r', 'w', ''], ['w', 'p', 'next cycle']]
      },
      legend: [['blue', 'Agree'], ['amber', 'Measure'], ['green', 'Act']]
    },
    D: {
      intro: 'See AMO, walk the PM cycle, compare four raters’ distributions and diagnose their errors, count paired comparisons, compute a weighted 360 score and an MBO score. The sliders set the number of employees to rank and the weight of the manager in the 360.',
      whatif: 'How many paired comparisons rank a team of 10?',
      reality: 'Forced distributions (fixed shares in each band) remove leniency but can damage teamwork, and many firms dropped them.'
    },
    E: [
      ['Performance & AMO', 'Inputs and outputs.', 'What drives it.', 'A × M × O', 'People, system', 'Performance', 'PM.'],
      ['PM cycle', 'Plan, monitor, review, reward.', 'Process.', '4 phases', 'Goals', 'Results', 'Methods.'],
      ['Rating & ranking', 'Scales, checklists, comparison.', 'Measure.', 'n(n−1)/2', 'Employees', 'Ranks', '360.'],
      ['360 & MBO', 'Many sources; objectives.', 'Measure.', '4.0; 88.8 %', 'Sources, targets', 'Scores', 'Errors.'],
      ['Rater errors', 'Halo, leniency, central…', 'Bias.', 'mean, spread', 'Ratings', 'Flags', 'Meetings.'],
      ['Reviews & action', 'Meetings, under-performance.', 'Act.', '12 golden rules', 'Results', 'Plan', 'Done.']
    ],
    F: [
      { term: 'Performance management', alias: ['performance management', 'pm', 'performance cycle'], def: 'A continuous, systematic process for developing individuals and teams to achieve organisational objectives.', purpose: 'Align and improve performance.', how: 'Plan, monitor, review, reward.', example: 'Quarterly objectives and check-ins.', related: 'Appraisal', deep: '<p>Owned by line managers, supported by HR.</p>' },
      { term: 'Performance appraisal', alias: ['performance appraisal', 'appraisal', 'performance review', 'performance evaluation'], def: 'Periodic measurement of performance against agreed standards.', purpose: 'Inform feedback, pay and training.', how: 'Annual or bi-annual rating.', example: 'Year-end review.', related: 'PM', deep: '<p>Appraisal is one part of PM.</p>' },
      { term: 'AMO theory', alias: ['amo', 'ability motivation opportunity', 'discretionary behaviour', 'discretionary behavior'], def: 'Performance depends on ability, motivation and opportunity; discretionary effort is key.', purpose: 'Design systems, not blame.', how: 'Train (A), reward (M), empower (O).', example: 'Skilled, keen staff blocked by poor tools.', related: 'Motivation', deep: '<p>Underpins high-performance work systems.</p>' },
      { term: '360-degree feedback', alias: ['360', '360-degree feedback', '360 degree appraisal', 'multi-rater feedback'], def: 'Feedback from manager, peers, subordinates, customers and self.', purpose: 'Broad, balanced view.', how: 'Weighted average of sources.', example: 'Leadership development.', related: 'Rating scales', deep: '<p>Self-ratings are usually higher than others’ ratings.</p>' },
      { term: 'Management by objectives', alias: ['mbo', 'management by objectives', 'okr', 'objectives', 'kpi'], def: 'Manager and employee agree measurable objectives and evaluate achievement against them.', purpose: 'Results-focused appraisal.', how: 'Score actual / target, weighted.', example: '30 % sales, 30 % leads, 20 % NPS, 20 % projects.', related: 'Balanced scorecard', deep: '<p>Best for roles with measurable outputs; risks ignoring how results were achieved.</p>' },
      { term: 'Comparison methods', alias: ['ranking', 'paired comparison', 'forced distribution', 'comparison method', 'critical incident', 'checklist'], def: 'Ranking employees against each other, e.g. by comparing every pair; or recording critical incidents.', purpose: 'Differentiate performers.', how: 'n(n − 1)/2 pairs.', example: '6 people → 15 pairs.', related: 'Rating scales', deep: '<p>Comparisons are relative, so a strong team can still have a “last”.</p>' },
      { term: 'Rater errors', alias: ['rater error', 'halo', 'horns', 'leniency', 'strictness', 'central tendency', 'recency', 'primacy', 'contrast effect'], def: 'Systematic distortions in ratings: halo/horns, leniency/strictness, central tendency, recency, primacy, contrast.', purpose: 'Recognise and correct bias.', how: 'Training, evidence, calibration, statistics.', example: 'All staff rated 3.', related: 'Appraisal', deep: '<p>Means and spreads per rater reveal leniency and central tendency.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, rs = H.RATERS.map(r => H.rater(r[1])), d = H.deg360(H.SOURCES.map(s => s[1]), H.SOURCES.map(s => s[2])), m = H.mbo(H.OBJS);
      return {
        intro: 'Four raters scoring six staff (1–5); a 360 with weights 40/25/20/5/10; MBO objectives [weight, target, actual]: [30, 100, 110], [30, 20, 15], [20, 4, 4], [20, 3, 2].',
        steps: [
          ['Rater statistics', `<div class="calc">${H.RATERS.map((r, k) => `${r[0]} mean ${rs[k].mean}, sd ${rs[k].sd} → ${rs[k].flag}`).join('<br>')}</div>`],
          ['Paired comparisons for 6', `<div class="calc">6 × 5 / 2 = ${H.pairs(6)}</div>`],
          ['360 score', `<div class="calc">(4.0×40 + 3.5×25 + 4.5×20 + 4.8×5 + 3.8×10)/100 = ${d}</div>`],
          ['MBO achievement', '<div class="calc">110 % × 30 + 75 % × 30 + 100 % × 20 + 66.7 % × 20</div>'],
          ['MBO score', `<div class="calc">${m} %</div>`]
        ],
        result: `<p>P is lenient, Q shows central tendency, S is strict; only R differentiates. The leader’s 360 score is ${d} (self 4.8); the engineer’s MBO score is ${m} %.</p>`,
        interpret: 'Rater statistics and weighted evidence make reviews fairer; calibration across managers removes much of the rater effect.',
        tryit: ['Paired comparisons for 10 people?', '<div class="calc">10 × 9 / 2 = <span class="hl">45</span></div>'],
        verify: { raters: rs.map(r => [r.mean, r.sd, r.flag]), pairs: H.pairs(6), d360: d, mbo: m }
      };
    },
    H: {
      tables: [
        { title: 'PM vs appraisal', head: ['Aspect', 'Performance management', 'Performance appraisal'], rows: [['Scope', 'Whole system: plan to reward', 'Measurement step'], ['Timing', 'Continuous', 'Annual or bi-annual'], ['Focus', 'Development and alignment', 'Rating against standards'], ['Owner', 'Line managers, shared', 'Manager as rater']] },
        { title: 'Appraisal methods', head: ['Method', 'Strength', 'Weakness'], rows: [['Rating scale', 'Simple, comparable', 'Rater errors'], ['Paired comparison', 'Forces differentiation', 'n(n−1)/2 grows fast'], ['Critical incident', 'Evidence-based', 'Time to record'], ['360-degree', 'Broad, reliable', 'Costly, complex'], ['MBO', 'Results-focused', 'Ignores how'], ['Balanced scorecard', 'Balanced view', 'Design effort']] },
        { title: 'Rater errors', head: ['Error', 'Meaning'], rows: VCS.hrm.RATER_ERRORS }
      ],
      choose: { options: ['MBO', '360-degree', 'Critical incident'], questions: [['Sales manager with clear revenue targets', [3, 1, 0], [1, 0, 0], 'Measurable results.'], ['Developing a team leader’s people skills', [0, 3, 1], [0, 1, 0], 'Many viewpoints.'], ['Building evidence of specific good and poor behaviours', [0, 0, 3], [0, 0, 1], 'Record incidents.']] }
    },
    I: {
      adv: [['Alignment', 'Goals cascade.'], ['Development', 'Feedback and training.'], ['Fair rewards', 'Evidence-based.'], ['Early action', 'Under-performance spotted.']],
      dis: [['Rater bias', 'Errors distort.'], ['Paperwork', 'Form-filling.'], ['Anxiety', 'Many dislike appraisals.']],
      lim: [['Hard-to-measure jobs', 'Knowledge work.'], ['Team outputs', 'Individual credit unclear.'], ['Gaming targets', 'MBO.']],
      apps: [['Bonus decisions', ''], ['Promotion', ''], ['Training needs', ''], ['Probation', '']]
    },
    J: {
      defs: [['Performance management', `A ${kw('continuous')} cycle to align and develop performance.`], ['AMO', `Performance = f(${kw('Ability, Motivation, Opportunity')}).`], ['Central tendency', `Rating ${kw('everyone in the middle')}.`]],
      two: [['Distinguish PM and appraisal.', '<p>System vs measurement step.</p>'], ['Name four rater errors.', '<p>Halo, leniency, central tendency, recency.</p>'], ['What is 360-degree feedback?', '<p>Ratings from all around the employee.</p>']],
      five: [['Diagnose the four raters from their ratings.', '<p>Lenient, central, none, strict.</p>'], ['Compute the 360 and MBO scores.', '<p>≈ 4.0; 88.83 %.</p>']],
      ten: [['Discuss the performance management process, appraisal methods and rater errors, with calculations.', '<p>Full answer.</p>']],
      numerical: [['Pairs for 6 people?', '<div class="calc"><span class="hl">15</span></div>'], ['Mean of 5,5,4,5,4,5?', '<div class="calc"><span class="hl">4.67</span></div>'], ['110/100 × 30 %?', '<div class="calc"><span class="hl">33 points</span></div>']],
      marks: '<ul class="mb-0"><li>Concepts and cycle: 3.</li><li>Methods and calculations: 4.</li><li>Errors and meetings: 3.</li></ul>',
      keywords: ['performance', 'AMO', 'discretionary behaviour', 'performance management', 'performance appraisal', 'plan', 'monitor', 'review', 'reward', 'rating scale', 'checklist', 'ranking', 'paired comparison', 'critical incident', '360-degree feedback', 'MBO', 'balanced scorecard', 'halo', 'leniency', 'central tendency', 'recency', 'calibration']
    },
    K: [
      { t: 'num', q: 'Paired comparisons needed to rank 6 employees?', a: 15, tol: 0, why: '6 × 5 / 2.' },
      { t: 'num', q: 'Objectives (weight, achievement): 50 % at 120 % and 50 % at 80 %. MBO score %?', a: 100, tol: 0.01, why: '60 + 40.' },
      { t: 'mcq', q: 'A manager rates every employee 3 out of 5. This is…', o: ['Central tendency', 'Leniency', 'Halo', 'Recency'], a: 0, why: 'Middle.', no: [null, 'Too high.', 'One trait.', 'Recent events.'] },
      { t: 'tf', q: 'True or false: performance appraisal is a broader concept than performance management.', a: false, why: 'Appraisal is part of PM.' },
      { t: 'tf', q: 'True or false: AMO theory says performance depends on ability, motivation and opportunity.', a: true, why: 'AMO.' },
      { t: 'fill', q: 'Feedback collected from manager, peers, subordinates, customers and self is ____-degree feedback.', a: ['360'], why: '360.' },
      { t: 'match', q: 'Match the error to its description.', o: [['Halo', 'One good trait lifts every rating'], ['Recency', 'Last month outweighs the year'], ['Leniency', 'Everyone rated too high'], ['Contrast', 'Judged against the previous person']], why: 'Errors.' },
      { t: 'scn', q: 'Two managers rate similar teams; one averages 4.7, the other 2.9. Best fix?', o: ['Calibration meetings with evidence and rater training', 'Average the two', 'Ignore it', 'Let employees rate themselves only'], a: 0, why: 'Remove rater effect.', no: [null, 'Hides the problem.', 'Unfair.', 'Self-ratings inflate.'] },
      { t: 'mcq', q: 'Which method best suits measuring a senior manager on agreed results?', o: ['Management by objectives', 'Checklist', 'Paired comparison', 'Graphology'], a: 0, why: 'MBO.', no: [null, 'Too simple.', 'Relative.', 'Not appraisal.'] },
      { t: 'order', q: 'Order the performance management cycle.', o: ['Plan', 'Monitor', 'Review', 'Reward'], why: 'Cycle.' }
    ],
    L: { scenario: 'Explain how to design a fair performance management system.', model: '<p>“Performance covers outputs and behaviours; <b>AMO</b> says it needs ability, motivation and opportunity, so PM designs systems rather than blaming people. <b>PM</b> is a continuous cycle: <b>plan</b> objectives aligned with organisational goals, <b>monitor</b> with check-ins, <b>review</b> with sound methods, and <b>reward</b> with feedback, incentives and training; <b>appraisal</b> is its measurement step. Methods include rating scales, checklists, <b>paired comparison</b> (15 pairs for 6 people), critical incidents, <b>360-degree feedback</b> (a weighted score of about 4.0 against a self-rating of 4.8) and <b>MBO</b> (88.8 % for four weighted objectives). Ratings suffer <b>rater errors</b>: statistics showed one lenient manager (mean 4.67), one with central tendency (sd 0) and one strict (1.5), fixed by training and calibration. Reviews should be prepared, two-way, about performance not personality, and end with agreed measurable objectives.”</p>', checklist: ['AMO', 'PM vs appraisal', 'Cycle', 'Methods with numbers', 'Rater errors with stats', 'Calibration', 'Review meetings'] },
    M: {
      myths: [['PM is the annual form.', 'It is a continuous cycle.', ''], ['Self-ratings are accurate.', 'They tend to be high.', ''], ['Numbers remove bias.', 'Raters still bias numbers.', ''], ['MBO captures everything.', 'It misses how results were achieved.', ''], ['Poor performance is the employee’s fault.', 'Check ability and opportunity (AMO).', '']],
      sheet: { def: 'Plan, monitor, review, reward.', flow: 'plan → monitor → review → reward → plan', points: ['AMO.', 'PM ⊃ appraisal.', 'Pairs = n(n−1)/2.', '360 = weighted mean.', 'MBO = Σ w·actual/target.', 'Flag leniency, central tendency.'], keywords: ['AMO', '360', 'MBO', 'rater error'], formula: 'pairs = n(n−1)/2' }
    }
  });
})();
