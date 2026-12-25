/* VisualCS content — reward management: reward and total reward, transactional (extrinsic) vs relational (intrinsic) rewards, the total reward quadrants, reward strategy and its principles, evidence-based reward, distributive justice (need, equality, equity), and the theories behind reward (Maslow, reinforcement, Adams' equity theory) (sections A–M). Simulation: js/viz/reward-management.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('reward-management', {
    tagline: 'Reward is everything an employee values in return for work: pay and benefits (<b>transactional</b>) and recognition, growth and a good working life (<b>relational</b>). Reward management shares it out by principles of <b>need, equality or equity</b>, and people judge the result by comparing their own outcome-to-input ratio with others’.',
    A: {
      what: '<p><b>Reward</b> covers all the monetary, non-monetary and psychological payments an organisation gives in exchange for work, and is the core of the employment relationship. <b>Reward management</b> is the continuous process of designing and running strategies and policies that reward people fairly, equitably and consistently according to their value. Its aims are to become an employer of choice, attract, motivate and retain people, support the relational (psychological) contract and lift performance within budget. <b>Total reward</b> combines two families. <b>Transactional</b> (extrinsic) rewards are pay and benefits: base pay, contingent pay, bonuses, long-term incentives, shares, profit sharing, pensions, holidays and health care. <b>Relational</b> (intrinsic) rewards are learning and development and the work environment: quality of working life, leadership, recognition and work–life balance. The total-reward quadrants split them into individual and communal: pay (individual, transactional), benefits (communal, transactional), learning and development (individual, relational) and work environment (communal, relational). Money alone cannot sustain motivation and non-financial rewards alone cannot pay the bills; the power comes from combining them.</p><p>A <b>reward strategy</b> links clearly defined goals to business objectives through well-designed pay programmes and supportive processes; its principles include management and employee support, rewarding measurable contributions, simple group incentives, fitting the culture and size of the firm and communicating clearly. <b>Evidence-based reward</b> sets goals and success criteria, reviews current practice, measures effectiveness, pilots improvements and keeps reviewing. When a pool is shared out, three principles of <b>distributive justice</b> apply: <b>need</b> (to each according to need), <b>equality</b> (the same for all) and <b>equity</b> (in proportion to contribution). The theories behind reward include <b>Maslow’s hierarchy</b> (pay meets physiological and safety needs; recognition meets esteem; challenging work meets self-actualisation), <b>reinforcement theory</b> (rewarded behaviour is repeated, so reward promptly and contingently) and <b>Adams’ equity theory</b>: people compare the ratio of their outcomes to inputs with a referent’s; a lower ratio feels like under-reward and prompts reduced effort, demands or leaving, while a higher ratio can feel like over-reward.</p>',
      why: 'Pay is usually the largest cost an organisation controls, and perceived unfairness is one of the fastest ways to lose good people. Designing reward well buys motivation, retention and trust.',
      problem: 'Decide what to reward, how much and in what form, so that people feel fairly treated and are motivated towards the organisation’s goals.',
      where: 'Salary structures and reviews, bonus and commission schemes, benefits packages, recognition programmes, flexible working, employer branding.',
      happens: 'Business goals → reward strategy → total reward mix → allocation principles → pay and recognition decisions → employees compare ratios → motivation and retention → review the evidence.',
      model: '<b>A school sports day prize fund:</b> share it equally (equality), by points scored (equity) or to the families who most need kit (need). Each child also compares their medal and effort with a friend’s (equity theory); the medal (transactional) matters, but so does the coach’s praise and the chance to improve (relational).',
      outcomes: ['Define reward, total reward and reward management.', 'Classify transactional and relational rewards.', 'Explain reward strategy and evidence-based reward.', 'Allocate a pool by need, equality and equity.', 'Apply Maslow and reinforcement theory to reward.', 'Compute and interpret Adams’ equity ratios.']
    },
    B: {
      title: 'Sharing a bonus pool',
      story: 'A product team of three earned a 300 000 bonus pool. Splitting it equally gave 100 000 each. Splitting by contribution points (Asha 50, Ben 30, Chen 20) gave 150 000, 90 000 and 60 000. Splitting by need scores (Asha 1, Ben 3 with two young children, Chen 2) gave 50 000, 150 000 and 100 000. The manager chose equity for the bonus, kept equality for the team’s extra day off, and handled Ben’s need through the benefits scheme instead. Later, an engineer earning 100 000 a month for 40 hours of weekly effort learned that a colleague earned 150 000 for 50 hours. Her ratio was 2500 per hour against his 3000: she felt under-rewarded, until a pay review aligned the ratios. The firm also introduced quarterly recognition awards and a learning budget, reasoning that money alone would not keep people.',
      life: [['🏅', 'Sports day prizes', 'Need, equality, equity.'], ['⚖️', 'Weighing yourself against a friend', 'Equity theory.'], ['🐕', 'Treat after a trick', 'Reinforcement.'], ['🏠', 'Rent first, recognition later', 'Maslow.'], ['🎁', 'Pay plus praise', 'Total reward.']],
      tech: [['Pay benchmarking surveys', 'Market rates', ''], ['Compensation software', 'Reviews and budgets', ''], ['Recognition platforms', 'Peer awards', ''], ['Flexible benefits portals', 'Choice', '']],
      map: [['Prize money', 'Transactional reward', ''], ['Coach’s praise', 'Relational reward', ''], ['Points scored', 'Contribution', ''], ['Comparing with friend', 'Referent', ''], ['Treat after trick', 'Reinforcement', '']],
      reality: 'Equity comparisons use perceived inputs and outcomes, so transparency about how pay is set often matters as much as the amounts.'
    },
    C: {
      intro: 'Allocation rules and equity ratios.',
      math: `<div class="formula">equality: share = pool / n &nbsp;·&nbsp; equity: share = pool × contribution / Σ contribution &nbsp;·&nbsp; need: share = pool × need / Σ need</div>
        <div class="formula">Adams: outcomes<sub>self</sub>/inputs<sub>self</sub> vs outcomes<sub>referent</sub>/inputs<sub>referent</sub> → equal: equity · lower: under-reward · higher: over-reward</div>
        <div class="formula">total reward = transactional (pay, benefits) + relational (development, work environment)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Total reward', desc: 'Transactional and relational, individual and communal.',
        nodes: [['p', 20, 30, 250, 60, 'Pay', 'base, contingent, bonus', 'blue'], ['b', 20, 130, 250, 60, 'Benefits', 'pension, health, holidays', 'purple'], ['l', 830, 30, 250, 60, 'Learning & development', 'training, careers', 'amber'], ['w', 830, 130, 250, 60, 'Work environment', 'leadership, recognition, balance', 'green'], ['t', 420, 80, 260, 60, 'Total reward', 'synergy', 'red']],
        edges: [['p', 't', 'transactional'], ['b', 't', ''], ['l', 't', 'relational'], ['w', 't', '']]
      },
      legend: [['blue', 'Individual'], ['purple', 'Communal'], ['green', 'Relational']]
    },
    D: {
      intro: 'Sort rewards into the total-reward quadrants, share a bonus pool by equality, equity and need, climb Maslow’s hierarchy with matching rewards, and compare equity ratios with a referent. The sliders set the bonus pool and your own monthly pay.',
      whatif: 'What monthly pay makes your ratio equal to the referent’s at 40 hours?',
      reality: 'Most organisations blend principles: equality for base benefits, equity for bonuses, need for welfare support.'
    },
    E: [
      ['Reward & total reward', 'What employees value.', 'Scope.', 'pay + growth', 'Work', 'Package', 'Types.'],
      ['Transactional vs relational', 'Extrinsic vs intrinsic.', 'Classify.', 'quadrants', 'Rewards', 'Mix', 'Strategy.'],
      ['Reward strategy', 'Goals, programmes, processes.', 'Design.', 'evidence-based', 'Business goals', 'Policy', 'Allocate.'],
      ['Allocation principles', 'Need, equality, equity.', 'Fairness.', '150/90/60', 'Pool', 'Shares', 'Theories.'],
      ['Maslow & reinforcement', 'Needs; consequences.', 'Why rewards work.', 'esteem → recognition', 'Needs', 'Fit', 'Equity.'],
      ['Equity theory', 'Compare ratios.', 'Perceived fairness.', '2500 vs 3000', 'Outcomes, inputs', 'State', 'Done.']
    ],
    F: [
      { term: 'Reward management', alias: ['reward management', 'reward', 'compensation', 'remuneration', 'pay'], def: 'Designing and running strategies and policies to reward people fairly, equitably and consistently.', purpose: 'Attract, motivate, retain.', how: 'Strategy, structures, schemes, review.', example: 'Annual pay review.', related: 'Total reward', deep: '<p>Tripartite: pecuniary, non-pecuniary intrinsic and non-pecuniary extrinsic rewards.</p>' },
      { term: 'Total reward', alias: ['total reward', 'total rewards', 'towers perrin model', 'reward package'], def: 'All transactional and relational rewards combined.', purpose: 'A holistic offer.', how: 'Pay, benefits, development, environment.', example: 'Salary + pension + training + flexibility.', related: 'EVP', deep: '<p>The four-quadrant model splits individual vs communal and transactional vs relational.</p>' },
      { term: 'Transactional vs relational rewards', alias: ['transactional reward', 'relational reward', 'extrinsic reward', 'intrinsic reward', 'financial reward', 'non-financial reward'], def: 'Transactional: pay and benefits. Relational: development, recognition, work environment.', purpose: 'Balance the mix.', how: 'Combine both.', example: 'Bonus vs praise.', related: 'Motivation', deep: '<p>Relational rewards build the psychological contract.</p>' },
      { term: 'Distributive justice principles', alias: ['need principle', 'equality principle', 'equity principle', 'distributive justice', 'allocation'], def: 'Allocate by need, equally, or in proportion to contribution.', purpose: 'Fair allocation.', how: 'Choose the key: 1, need, or contribution.', example: '300 000 pool: 100/100/100 vs 150/90/60.', related: 'Equity theory', deep: '<p>Equity suits performance pay; equality suits basic entitlements; need suits welfare.</p>' },
      { term: 'Equity theory', alias: ['equity theory', 'adams', 'inequity', 'under-reward', 'over-reward', 'referent'], def: 'People compare their outcome/input ratio with a referent’s and act to restore balance.', purpose: 'Explain perceived fairness.', how: 'Compare ratios.', example: '2500 vs 3000 per hour → under-reward.', related: 'Distributive justice', deep: '<p>Responses: lower effort, ask for more, change referent, or leave.</p>' },
      { term: 'Maslow’s hierarchy', alias: ['maslow', 'hierarchy of needs', 'self-actualisation', 'self-actualization', 'esteem needs'], def: 'Needs from physiological and safety up to belonging, esteem and self-actualisation.', purpose: 'Match rewards to needs.', how: 'Pay for lower needs; recognition and challenge for higher.', example: 'Recognition meets esteem.', related: 'Total reward', deep: '<p>Real needs overlap; the hierarchy is a guide, not a ladder.</p>' },
      { term: 'Reinforcement theory', alias: ['reinforcement theory', 'reinforcement', 'positive reinforcement', 'contingent pay'], def: 'Behaviour followed by reward is repeated; unrewarded behaviour fades.', purpose: 'Design contingent rewards.', how: 'Reward promptly and clearly linked to behaviour.', example: 'Spot bonus right after a fix.', related: 'Performance pay', deep: '<p>Skinner’s operant conditioning.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, a = ['equality', 'equity', 'need'].map(r => H.allocate(300000, H.STAFF, r)), e = H.equity(100000, 40, 150000, 50);
      return {
        intro: 'Pool 300 000; contributions 50, 30, 20; need scores 1, 3, 2. Equity check: you 100 000 for 40 h, referent 150 000 for 50 h.',
        steps: [
          ['Equality', `<div class="calc">300 000 / 3 = ${a[0].join(', ')}</div>`],
          ['Equity (by contribution)', `<div class="calc">300 000 × 50/100, 30/100, 20/100 = ${a[1].join(', ')}</div>`],
          ['Need', `<div class="calc">300 000 × 1/6, 3/6, 2/6 = ${a[2].join(', ')}</div>`],
          ['Your ratio', `<div class="calc">100 000 / 40 = ${e.self}</div>`],
          ['Referent’s ratio', `<div class="calc">150 000 / 50 = ${e.other} → ${e.state}</div>`]
        ],
        result: `<p>The same pool gives very different shares under each principle; with ${e.self} against ${e.other}, you feel ${e.state}.</p>`,
        interpret: 'Choose the principle to fit the purpose of the reward, and explain it: perceived fairness depends on understanding how shares were set.',
        tryit: ['Pay at 40 h that equals the referent’s ratio of 3000?', '<div class="calc">40 × 3000 = <span class="hl">120 000</span></div>'],
        verify: { equality: a[0], equity: a[1], need: a[2], self: e.self, other: e.other, state: e.state }
      };
    },
    H: {
      tables: [
        { title: 'Total reward elements', head: ['Element', 'Family', 'Scope'], rows: VCS.hrm.TOTAL },
        { title: 'Maslow and matching rewards', head: ['Need', 'Reward'], rows: VCS.hrm.MASLOW },
        { title: 'Allocation principles', head: ['Principle', 'Rule', 'Best for'], rows: [['Need', 'By need', 'Welfare, hardship support'], ['Equality', 'Same for all', 'Basic benefits, holidays'], ['Equity', 'By contribution', 'Bonuses, merit pay']] }
      ],
      choose: { options: ['Equality', 'Equity', 'Need'], questions: [['Every employee gets the same health insurance', [3, 0, 0], [1, 0, 0], 'Same for all.'], ['Sales bonus proportional to revenue generated', [0, 3, 0], [0, 1, 0], 'By contribution.'], ['Hardship fund for staff hit by floods', [0, 0, 3], [0, 0, 1], 'By need.']] }
    },
    I: {
      adv: [['Motivation', 'Contingent rewards.'], ['Retention', 'Competitive total reward.'], ['Fairness', 'Clear principles.'], ['Employer of choice', 'Strong EVP.']],
      dis: [['Cost', 'Largest controllable cost.'], ['Perceived unfairness', 'Comparisons.'], ['Crowding out', 'Pay can weaken intrinsic motivation.']],
      lim: [['Measuring contribution', 'Hard for team work.'], ['Market pressures', 'Scarce skills.'], ['Budget limits', '']],
      apps: [['Pay structures', ''], ['Bonus schemes', ''], ['Benefits', ''], ['Recognition', '']]
    },
    J: {
      defs: [['Total reward', `All ${kw('transactional and relational')} rewards.`], ['Equity principle', `Reward in proportion to ${kw('contribution')}.`], ['Equity theory', `Comparing ${kw('outcome/input ratios')} with a referent.`]],
      two: [['Distinguish transactional and relational rewards.', '<p>Pay and benefits vs development and environment.</p>'], ['Name the three principles of distributive justice.', '<p>Need, equality, equity.</p>'], ['What does reinforcement theory imply for reward?', '<p>Reward promptly and contingently.</p>']],
      five: [['Allocate a 300 000 pool by each principle.', '<p>100/100/100; 150/90/60; 50/150/100.</p>'], ['Apply equity theory to the given salaries.', '<p>2500 vs 3000: under-reward.</p>']],
      ten: [['Discuss total reward, reward strategy and the theories that underpin reward management, with calculations.', '<p>Full answer.</p>']],
      numerical: [['300 000 × 30/100?', '<div class="calc"><span class="hl">90 000</span></div>'], ['100 000 / 40?', '<div class="calc"><span class="hl">2500</span></div>'], ['300 000 × 3/6?', '<div class="calc"><span class="hl">150 000</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions and total reward: 3.</li><li>Strategy and principles: 3.</li><li>Theories with numbers: 4.</li></ul>',
      keywords: ['reward', 'reward management', 'total reward', 'transactional reward', 'relational reward', 'extrinsic', 'intrinsic', 'base pay', 'contingent pay', 'benefits', 'recognition', 'reward strategy', 'evidence-based reward', 'need', 'equality', 'equity', 'Maslow', 'reinforcement theory', 'equity theory', 'referent']
    },
    K: [
      { t: 'num', q: 'A 300 000 pool is split by contribution 50 : 30 : 20. The 30 share?', a: 90000, tol: 0, why: '300 000 × 0.3.' },
      { t: 'num', q: 'You earn 100 000 for 40 hours; your outcome/input ratio?', a: 2500, tol: 0, why: '100 000/40.' },
      { t: 'mcq', q: 'A learning budget is which kind of reward?', o: ['Relational (individual)', 'Transactional (individual)', 'Transactional (communal)', 'Not a reward'], a: 0, why: 'Learning and development.', no: [null, 'That is pay.', 'That is benefits.', 'It is.'] },
      { t: 'tf', q: 'True or false: under the equality principle everyone receives the same reward regardless of contribution.', a: true, why: 'Equality.' },
      { t: 'tf', q: 'True or false: in Adams’ theory, a lower ratio than the referent’s leads to feelings of over-reward.', a: false, why: 'Under-reward.' },
      { t: 'fill', q: 'All monetary, non-monetary and psychological rewards together are called ____ reward.', a: ['total'], why: 'Total reward.' },
      { t: 'match', q: 'Match Maslow’s need to a reward.', o: [['Physiological', 'Base pay'], ['Safety', 'Pension and health cover'], ['Esteem', 'Recognition awards'], ['Self-actualisation', 'Challenging work and development']], why: 'Maslow.' },
      { t: 'scn', q: 'A high performer learns a peer with less effort earns more and starts doing the minimum. Which theory explains it?', o: ['Equity theory', 'Maslow', 'Reinforcement', 'Best fit'], a: 0, why: 'Restoring balance by lowering input.', no: [null, 'Needs, not comparison.', 'Partly, but comparison is key.', 'HR approach.'] },
      { t: 'mcq', q: 'Which principle best suits a hardship fund?', o: ['Need', 'Equity', 'Equality', 'Seniority'], a: 0, why: 'By need.', no: [null, 'By contribution.', 'Same for all.', 'Not one of the three.'] },
      { t: 'order', q: 'Order the steps of evidence-based reward management.', o: ['Set goals and success criteria', 'Review current reward', 'Measure effectiveness', 'Pilot improvements', 'Implement and keep reviewing'], why: 'Evidence cycle.' }
    ],
    L: { scenario: 'Explain how to design a fair and motivating reward system.', model: '<p>“<b>Reward</b> is all monetary, non-monetary and psychological payments for work; <b>reward management</b> designs strategies to reward fairly and consistently. <b>Total reward</b> combines <b>transactional</b> rewards (pay, bonuses, benefits) and <b>relational</b> rewards (development, recognition, work environment), in individual and communal quadrants; the power is in the combination. A <b>reward strategy</b> links goals to business objectives and is managed on <b>evidence</b>. Allocation follows <b>need</b>, <b>equality</b> or <b>equity</b>: a 300 000 pool gives 100/100/100, 150/90/60 by contribution 50:30:20, or 50/150/100 by need 1:3:2. Theories guide design: <b>Maslow</b> (pay for basic needs, recognition for esteem), <b>reinforcement</b> (prompt, contingent rewards) and <b>Adams’ equity theory</b>: 100 000 for 40 h (2500) against 150 000 for 50 h (3000) feels like under-reward, so transparency and alignment matter.”</p>', checklist: ['Definitions', 'Total reward quadrants', 'Strategy', 'Evidence-based', 'Three principles with numbers', 'Maslow', 'Reinforcement', 'Equity ratios'] },
    M: {
      myths: [['Money is the only motivator.', 'Relational rewards matter.', ''], ['Equal pay is always fair.', 'Equity may be fairer for bonuses.', ''], ['People judge pay in absolute terms.', 'They compare ratios.', ''], ['Benefits do not motivate.', 'They support retention and security.', ''], ['Reward strategy is just a pay scale.', 'It links reward to business goals.', '']],
      sheet: { def: 'Everything valued in return for work.', flow: 'goals → strategy → mix → allocate → compare → review', points: ['Transactional + relational.', 'Four quadrants.', 'Need, equality, equity.', 'Maslow matches rewards.', 'Reinforce promptly.', 'Equity: compare O/I.'], keywords: ['total reward', 'equity', 'Maslow', 'reinforcement'], formula: 'O₁/I₁ vs O₂/I₂' }
    }
  });
})();
