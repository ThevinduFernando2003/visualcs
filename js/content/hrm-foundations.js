/* VisualCS content — HRM foundations: definitions, human capital and KSAOs, the purpose and five objectives of HRM, its scope and multidisciplinary nature, hard vs soft and best-fit vs best-practice approaches, the HR function and department, vertical and horizontal fit, commitment vs control HR strategies, and Ulrich's HR roles (sections A–M). Simulation: js/viz/hrm-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('hrm-foundations', {
    tagline: 'Human resource management is the strategic, integrated management of people so that what they know and can do (their <b>human capital</b>) serves the organisation’s goals. It plans, acquires, develops, motivates and retains people, and its practices must fit both the business strategy (<b>vertical fit</b>) and each other (<b>horizontal fit</b>).',
    A: {
      what: '<p><b>Human resource management</b> (HRM) has been defined as “a strategic, integrated and coherent approach to the employment, development and well-being of the people working in organisations”, and more practically as acquiring, training, appraising and compensating employees and attending to their labour relations, health, safety and fairness. Its raw material is <b>human capital</b>: the knowledge, skills, abilities and other characteristics (<b>KSAOs</b>) that people bring. Knowledge is what you know (laws, procedures); skills are what you can do (analysis, negotiation); abilities are how you would do it (speed, agility, creativity); other characteristics are what you possess (personality, values, motivation). The purpose of HRM is to raise people’s productive contribution in ways that are strategically, ethically and socially responsible, at the personal, functional, strategic and societal levels. Its five objectives form a cycle: <b>planning</b> (the right quality and quantity of people at the right time and cost), <b>acquisition</b> (attracting, hiring, placing), <b>development</b> (education, training), <b>motivation</b> (recognition, pay, benefits) and <b>retention</b> (career, culture, employer brand, safety).</p><p>The HR function covers job analysis and design, job evaluation, recruitment and selection, placement and induction, performance management, training, rewards, grievance handling, health and safety and industrial relations, drawing on economics, management, law, psychology, sociology and communication. Approaches differ. <b>Hard HRM</b> treats people as a cost to control (task focus, minimum wages, efficiency); <b>soft HRM</b> treats them as an asset to engage (competitive pay, satisfaction, development). <b>Best fit</b> says practices must suit each firm’s context and stage; <b>best practice</b> says certain bundles of practices raise performance everywhere. A strategy cascades from business objectives to business strategy, HR strategy, HR policies and HR practices: that alignment is <b>vertical fit</b>, while practices reinforcing each other (selective hiring, extensive training and variable pay together) is <b>horizontal fit</b>. A <b>commitment</b> HR strategy uses participation, empowerment, variable pay, extensive training and two-way communication; a <b>control</b> strategy uses strict hierarchy, fixed wages, narrow jobs and one-way communication. Ulrich’s model gives HR four roles: <b>strategic partner</b>, <b>change agent</b>, <b>administrative expert</b> and <b>employee champion</b>.</p>',
      why: 'People are the one resource competitors cannot easily copy. How a firm hires, develops and treats them shapes cost, quality, innovation and reputation.',
      problem: 'Get and keep the right people, with the right capabilities and motivation, aligned to what the business is trying to do.',
      where: 'Every organisation with employees: HR departments, line managers, start-ups setting up their first policies, consultancies advising on HR strategy.',
      happens: 'Business objectives → HR strategy → policies → practices across plan, acquire, develop, motivate, retain → employee performance → firm performance.',
      model: '<b>A football club:</b> scouting and signing players (acquisition), the youth academy and coaching (development), contracts, bonuses and praise (motivation), keeping stars from leaving (retention), and a squad plan for next season (planning). A club chasing quick wins with cheap short contracts is “hard”; one building a loyal academy squad is “soft”. Its tactics must suit the league it plays in (best fit) and its training, pay and selection must pull in the same direction (horizontal fit).',
      outcomes: ['Define HRM and human capital.', 'Explain KSAOs.', 'List the five HRM objectives.', 'Contrast hard/soft and best-fit/best-practice.', 'Explain vertical and horizontal fit.', 'Distinguish commitment and control strategies and Ulrich’s roles.']
    },
    B: {
      title: 'Two factories, two strategies',
      story: 'Two garment factories competed for the same export orders. The first ran a control strategy: narrowly defined jobs, a fixed daily wage, strict supervisors and almost no training. It was cheap while orders were simple, but turnover was high and every new design meant weeks of errors. The second adopted a commitment strategy: team leaders were chosen carefully, operators were trained on several machines, a quality bonus was shared by each line and supervisors held short daily meetings to hear ideas. Of the five practices it checked against, three were commitment practices and two remained control practices (a fixed base wage and some narrow jobs), giving a commitment index of 0.6. Its labour cost per hour was higher, but defects and turnover fell, and buyers moved complex orders to it. Its HR manager described the job as being a strategic partner to the owners and an employee champion on the floor at the same time.',
      life: [['⚽', 'Football club', 'Five objectives.'], ['🏗️', 'Building plan → bricks', 'Vertical fit.'], ['🧩', 'Puzzle pieces', 'Horizontal fit.'], ['🌱', 'Gardener vs cost cutter', 'Soft vs hard.'], ['🎒', 'Toolkit', 'KSAOs.']],
      tech: [['HRIS (Workday, SAP SuccessFactors)', 'HR records', ''], ['People analytics', 'Evidence for decisions', ''], ['Employee surveys', 'Engagement', ''], ['Competency frameworks', 'KSAOs', '']],
      map: [['Squad plan', 'HR planning', ''], ['Scouting', 'Recruitment', ''], ['Academy', 'Development', ''], ['Bonuses', 'Motivation', ''], ['Keeping stars', 'Retention', '']],
      reality: 'Most firms mix hard and soft practices, using commitment practices for core staff and control practices for peripheral or contract work.'
    },
    C: {
      intro: 'Alignment flows down; practices must also fit across.',
      math: `<div class="formula">business objectives → business strategy → HR strategy → HR policies → HR practices (vertical fit)</div>
        <div class="formula">commitment index = commitment practices adopted / all listed practices adopted (0 = pure control, 1 = pure commitment)</div>
        <div class="formula">human capital = Knowledge + Skills + Abilities + Other characteristics</div>`,
      diagram: {
        w: 1100, h: 220, title: 'The five objectives of HRM', desc: 'A cycle around human capital.',
        nodes: [['p', 10, 80, 190, 60, 'Planning', 'right people, time, cost', 'blue'], ['a', 230, 80, 190, 60, 'Acquisition', 'attract, hire, place', 'purple'], ['d', 450, 80, 190, 60, 'Development', 'train, educate', 'amber'], ['m', 670, 80, 190, 60, 'Motivation', 'pay, recognition', 'green'], ['r', 890, 80, 200, 60, 'Retention', 'career, culture', 'red']],
        edges: [['p', 'a', ''], ['a', 'd', ''], ['d', 'm', ''], ['m', 'r', ''], ['r', 'p', 'feedback']]
      },
      legend: [['blue', 'Plan'], ['amber', 'Grow'], ['red', 'Keep']]
    },
    D: {
      intro: 'Explore human capital as KSAOs, walk the five objectives, cascade a business strategy down to HR practices, compare hard and soft HRM, toggle practices to compute a commitment index, and place HR’s roles on Ulrich’s grid. The sliders choose how many commitment and control practices a firm adopts.',
      whatif: 'With all seven commitment practices and no control practices, what is the index?',
      reality: 'Research on high-performance work systems finds bundles of commitment practices matter more than any single one.'
    },
    E: [
      ['Human capital', 'KSAOs.', 'What people bring.', 'knowledge, skills', 'People', 'Capability', 'Objectives.'],
      ['Five objectives', 'Plan, acquire, develop, motivate, retain.', 'Purpose.', 'cycle', 'Strategy', 'Practices', 'Approaches.'],
      ['Approaches', 'Hard vs soft; fit vs practice.', 'Philosophy.', 'cost vs asset', 'Context', 'Stance', 'Fit.'],
      ['Vertical & horizontal fit', 'Strategy cascade; bundles.', 'Alignment.', 'objective → practice', 'Strategy', 'Aligned HR', 'Strategy type.'],
      ['Commitment vs control', 'Two HR strategies.', 'Practices.', 'index 0.6', 'Practices', 'Index', 'Roles.'],
      ['HR roles', 'Ulrich model.', 'Who HR is.', 'partner, champion', 'Focus', 'Role', 'Done.']
    ],
    F: [
      { term: 'Human resource management', alias: ['hrm', 'human resource management', 'hr', 'personnel management', 'people management'], def: 'A strategic, integrated approach to the employment, development and well-being of people in organisations.', purpose: 'Raise people’s contribution to goals responsibly.', how: 'Plan, acquire, develop, motivate, retain.', example: 'An HR strategy for a new factory.', related: 'Human capital', deep: '<p>Evolved from personnel administration and welfare work to a strategic function.</p>' },
      { term: 'Human capital and KSAOs', alias: ['human capital', 'ksao', 'ksaos', 'knowledge skills abilities', 'competencies'], def: 'The knowledge, skills, abilities and other characteristics embodied in people.', purpose: 'Describe what people bring.', how: 'Specify KSAOs per job.', example: 'Negotiation skill; integrity.', related: 'Job specification', deep: '<p>Human capital grows through education, training and experience and walks out of the door when people leave.</p>' },
      { term: 'Hard and soft HRM', alias: ['hard hrm', 'soft hrm', 'hard vs soft'], def: 'Hard: people as a cost to control. Soft: people as an asset to engage and develop.', purpose: 'Name the philosophy.', how: 'Compare pay, control, development.', example: 'Minimum wages vs competitive pay.', related: 'Commitment vs control', deep: '<p>Associated with the Michigan (hard) and Harvard (soft) models.</p>' },
      { term: 'Best fit vs best practice', alias: ['best fit', 'best practice', 'contingency', 'universal'], def: 'Best fit: practices must suit the context. Best practice: some practices work everywhere.', purpose: 'Choose how to design HR.', how: 'Analyse context vs adopt proven bundles.', example: 'A start-up vs a mature bank.', related: 'Vertical fit', deep: '<p>In practice firms adapt best practices to fit.</p>' },
      { term: 'Vertical and horizontal fit', alias: ['vertical fit', 'horizontal fit', 'strategic fit', 'vertical integration', 'horizontal integration', 'strategic hrm', 'shrm'], def: 'Vertical: HR practices aligned with business strategy. Horizontal: HR practices consistent with each other.', purpose: 'Coherent, strategic HR.', how: 'Cascade objectives; bundle practices.', example: 'Innovation strategy → hire for creativity, reward ideas.', related: 'HR strategy', deep: '<p>Strategic HRM is HRM designed for fit.</p>' },
      { term: 'Commitment vs control strategy', alias: ['commitment strategy', 'control strategy', 'high commitment', 'high performance work system', 'hpws'], def: 'Commitment: participation, empowerment, training, variable pay. Control: hierarchy, fixed wages, narrow jobs.', purpose: 'Choose how to manage behaviour.', how: 'Adopt bundles of practices.', example: 'Self-managed teams vs strict supervision.', related: 'Soft HRM', deep: '<p>Commitment strategies suit complex, quality-driven work.</p>' },
      { term: 'Ulrich HR roles', alias: ['ulrich', 'strategic partner', 'change agent', 'administrative expert', 'employee champion', 'hr business partner'], def: 'Four roles by focus (strategic vs operational) and target (processes vs people).', purpose: 'Describe what HR contributes.', how: '2 × 2 grid.', example: 'An HR business partner in a leadership team.', related: 'HR function', deep: '<p>Later reformulated as employee advocate, human capital developer, functional expert, strategic partner and leader.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, c = H.commitment(['Participation in decisions', 'Variable pay', 'Extensive training', 'Fixed wage only', 'Narrowly defined jobs']), all = H.commitment(H.PRACTICES.filter(p => p[1] > 0).map(p => p[0])), none = H.commitment(H.PRACTICES.filter(p => p[1] < 0).map(p => p[0]));
      return {
        intro: 'Classify a firm’s practices and compute its commitment index.',
        steps: [
          ['Practices adopted', '<div class="calc">participation, variable pay, extensive training, fixed wage only, narrowly defined jobs</div>'],
          ['Classify', `<div class="calc">commitment ${c.commit} · control ${c.control}</div>`],
          ['Index', `<div class="calc">${c.commit} / ${c.commit + c.control} = ${c.index}</div>`],
          ['Pure commitment', `<div class="calc">${all.commit} / ${all.commit} = ${all.index}</div>`],
          ['Pure control', `<div class="calc">0 / ${none.control} = ${none.index}</div>`]
        ],
        result: `<p>The firm leans towards commitment (index ${c.index}) but its fixed wage and narrow jobs pull against its training and participation: a horizontal-fit problem.</p>`,
        interpret: 'Mixed bundles send mixed messages: training people for broad roles then confining them to narrow jobs wastes the training.',
        tryit: ['Index for 2 commitment and 6 control practices?', '<div class="calc">2/8 = <span class="hl">0.25</span></div>'],
        verify: { c: [c.commit, c.control, c.index], all: all.index, none: none.index }
      };
    },
    H: {
      tables: [
        { title: 'Hard vs soft HRM', head: ['Aspect', 'Hard', 'Soft'], rows: [['View of people', 'Cost', 'Asset'], ['Pay', 'Minimum wages', 'Competitive pay'], ['Focus', 'Task, efficiency', 'Engagement, satisfaction'], ['Goal', 'Organisational goals', 'Employee and organisational development']] },
        { title: 'Commitment vs control practices', head: ['Commitment', 'Control'], rows: [['Participation in decisions', 'Strict chain of command'], ['Variable pay', 'Fixed wage'], ['Extensive training', 'Limited training'], ['Two-way communication', 'One-way communication'], ['Job enrichment', 'Narrowly defined jobs'], ['Joint goal setting', 'Top-level goal setting']] },
        { title: 'Ulrich’s roles', head: ['Role', 'Focus', 'Target'], rows: VCS.hrm.ULRICH }
      ],
      choose: { options: ['Hard HRM', 'Soft HRM', 'Best fit'], questions: [['Cut labour cost to the legal minimum and monitor output closely', [3, 0, 0], [1, 0, 0], 'Cost control.'], ['Invest in training and engagement to build loyalty', [0, 3, 0], [0, 1, 0], 'Asset view.'], ['Design HR differently for a start-up than for a mature utility', [0, 0, 3], [0, 0, 1], 'Context.']] }
    },
    I: {
      adv: [['Competitive advantage', 'Hard-to-copy capability.'], ['Alignment', 'People pull toward goals.'], ['Engagement', 'Soft practices raise commitment.'], ['Fairness', 'Policies ensure consistent treatment.']],
      dis: [['Cost', 'Commitment practices are expensive.'], ['Hard to measure', 'People outcomes lag.'], ['Rhetoric vs reality', 'Policies not practised.']],
      lim: [['Context dependent', 'No single best way.'], ['Line managers', 'HR depends on them.'], ['Labour markets', 'External constraints.']],
      apps: [['HR strategy', ''], ['Policy design', ''], ['HR department structure', ''], ['Business partnering', '']]
    },
    J: {
      defs: [['HRM', `A ${kw('strategic, integrated')} approach to managing people.`], ['Human capital', `The ${kw('KSAOs')} of the workforce.`], ['Vertical fit', `Alignment of HR practices with ${kw('business strategy')}.`]],
      two: [['List the five objectives of HRM.', '<p>Planning, acquisition, development, motivation, retention.</p>'], ['What does KSAO stand for?', '<p>Knowledge, skills, abilities, other characteristics.</p>'], ['Distinguish best fit and best practice.', '<p>Contextual vs universal.</p>']],
      five: [['Compare hard and soft HRM with examples.', '<p>Cost vs asset; pay, control, development.</p>'], ['Explain vertical and horizontal fit.', '<p>Strategy cascade; mutually reinforcing practices.</p>']],
      ten: [['Discuss the purpose, objectives and approaches of HRM and how HR strategy creates competitive advantage.', '<p>Full answer.</p>']],
      numerical: [['Commitment index for 3 commitment and 2 control practices?', '<div class="calc"><span class="hl">0.6</span></div>'], ['Index for all commitment practices?', '<div class="calc"><span class="hl">1</span></div>'], ['Number of HRM objectives?', '<div class="calc"><span class="hl">5</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions and human capital: 3.</li><li>Objectives and scope: 3.</li><li>Approaches, fit and roles: 4.</li></ul>',
      keywords: ['HRM', 'human capital', 'KSAO', 'planning', 'acquisition', 'development', 'motivation', 'retention', 'hard HRM', 'soft HRM', 'best fit', 'best practice', 'vertical fit', 'horizontal fit', 'strategic HRM', 'commitment strategy', 'control strategy', 'Ulrich', 'strategic partner', 'employee champion']
    },
    K: [
      { t: 'num', q: 'A firm adopts 3 commitment and 2 control practices. Commitment index?', a: 0.6, tol: 0.001, why: '3/5.' },
      { t: 'mcq', q: 'Which is NOT one of the five objectives of HRM?', o: ['Taxation', 'Acquisition', 'Development', 'Retention'], a: 0, why: 'Plan, acquire, develop, motivate, retain.', no: [null, 'It is.', 'It is.', 'It is.'] },
      { t: 'tf', q: 'True or false: soft HRM treats employees as an asset to be developed.', a: true, why: 'Engagement, development.' },
      { t: 'tf', q: 'True or false: best-practice HRM says each firm must design unique practices for its context.', a: false, why: 'That is best fit.' },
      { t: 'fill', q: 'Alignment of HR practices with business strategy is called ____ fit.', a: ['vertical'], why: 'Vertical fit.' },
      { t: 'match', q: 'Match KSAO to its question.', o: [['Knowledge', 'What do you know?'], ['Skills', 'What can you do?'], ['Abilities', 'How would you do it?'], ['Other characteristics', 'What do you possess?']], why: 'KSAOs.' },
      { t: 'mcq', q: 'Which practice belongs to a control HR strategy?', o: ['Narrowly defined jobs', 'Job enrichment', 'Variable pay', 'Two-way communication'], a: 0, why: 'Control.', no: [null, 'Commitment.', 'Commitment.', 'Commitment.'] },
      { t: 'scn', q: 'A firm trains staff in many skills but keeps them in narrow, fixed-wage jobs. What is lacking?', o: ['Horizontal fit between practices', 'Vertical fit with strategy', 'Any HR strategy', 'Recruitment'], a: 0, why: 'Practices conflict.', no: [null, 'Possibly, but the conflict is between practices.', 'It has one.', 'No.'] },
      { t: 'mcq', q: 'In Ulrich’s model, a role focused on day-to-day people issues is…', o: ['Employee champion', 'Strategic partner', 'Change agent', 'Administrative expert'], a: 0, why: 'Operational × people.', no: [null, 'Strategic × processes.', 'Strategic × people.', 'Operational × processes.'] },
      { t: 'order', q: 'Order the strategy cascade from top to bottom.', o: ['Business objectives', 'Business strategy', 'HR strategy', 'HR policies', 'HR practices'], why: 'Vertical fit.' }
    ],
    L: { scenario: 'Explain what HRM is and how it can create competitive advantage.', model: '<p>“HRM is a <b>strategic, integrated</b> approach to the employment, development and well-being of people. Its raw material is <b>human capital</b>, the <b>KSAOs</b> of the workforce. Its purpose is to raise people’s productive contribution responsibly through five objectives: <b>planning, acquisition, development, motivation and retention</b>. Approaches range from <b>hard</b> (people as a cost) to <b>soft</b> (people as an asset), and from <b>best fit</b> (context-specific) to <b>best practice</b> (universal bundles). Advantage comes from <b>vertical fit</b>, practices aligned with the business strategy, and <b>horizontal fit</b>, practices reinforcing each other. A <b>commitment</b> strategy (participation, training, variable pay) suits complex work; a firm with 3 commitment and 2 control practices has an index of 0.6 and mixed signals. HR plays Ulrich’s roles of strategic partner, change agent, administrative expert and employee champion.”</p>', checklist: ['Definition', 'KSAOs', 'Five objectives', 'Hard/soft', 'Fit/practice', 'Vertical + horizontal fit', 'Commitment vs control', 'Ulrich roles'] },
    M: {
      myths: [['HR is just administration.', 'It is strategic.', ''], ['Soft HRM means being soft on performance.', 'It invests in people to raise performance.', ''], ['One best HR system fits all.', 'Context matters.', ''], ['HR owns all people management.', 'Line managers deliver most of it.', ''], ['Single practices transform results.', 'Bundles do.', '']],
      sheet: { def: 'Strategic management of people.', flow: 'objectives → strategy → HR strategy → policies → practices', points: ['Human capital = KSAOs.', 'Plan, acquire, develop, motivate, retain.', 'Hard vs soft.', 'Best fit vs best practice.', 'Vertical + horizontal fit.', 'Commitment vs control.'], keywords: ['HRM', 'KSAO', 'fit', 'commitment'], formula: 'index = commitment / adopted' }
    }
  });
})();
