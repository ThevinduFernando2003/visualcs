/* VisualCS content — human relationships and self-evaluation: why relationships matter, the cornerstones (trust, respect, honesty, communication, empathy), types of relationship, maintaining them, conflict resolution and the five conflict styles, self-evaluation (definitions, benefits, types, the Johari window, SWOT, progress against a baseline), SMART goals and the WHO core life skills (sections A–M). Simulation: js/viz/relationships-self-evaluation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Johari window from adjective choices. */
  const ADJ = ['reliable', 'creative', 'impatient', 'friendly', 'shy', 'organised', 'confident', 'helpful', 'stubborn', 'calm', 'curious', 'humorous'];
  const SELF = ['reliable', 'creative', 'shy', 'organised', 'curious'];
  const PEERS = ['reliable', 'impatient', 'organised', 'helpful', 'curious', 'humorous'];
  function johari(self = SELF, peers = PEERS, all = ADJ) { const open = all.filter(a => self.includes(a) && peers.includes(a)), blind = all.filter(a => !self.includes(a) && peers.includes(a)), hidden = all.filter(a => self.includes(a) && !peers.includes(a)), unknown = all.filter(a => !self.includes(a) && !peers.includes(a)); return { open, blind, hidden, unknown }; }
  /** Area model: s = share of you that you know, o = share that others know. Feedback raises s; disclosure raises o. */
  const panes = (s, o) => ({ open: s * o, blind: (1 - s) * o, hidden: s * (1 - o), unknown: (1 - s) * (1 - o) });
  /** SMART check of a goal statement by simple cues. */
  function smart(goal) {
    const g = goal.toLowerCase();
    return { Specific: g.split(' ').length >= 6 && !/\b(better|more|improve)\b$/.test(g), Measurable: /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|per cent|percent)\b/.test(g), Achievable: !/\b(always|never|perfect|every single)\b/.test(g), Relevant: /\b(career|study|studies|exam|job|project|team|degree|health|skill|grade|presentation|communication)\b/.test(g), 'Time-bound': /\b(by|within|before|until|weeks?|months?|days?|semester|january|february|march|april|may|june|july|august|september|october|november|december)\b/.test(g) };
  }
  const GOALS = ['Be better at communication', 'Give three five-minute presentations to my project team within the next two months', 'Never make a single mistake in any exam ever'];
  /** Thomas–Kilmann conflict styles from assertiveness and cooperativeness (0–1). */
  function conflictStyle(a, c) { if (Math.abs(a - 0.5) <= 0.15 && Math.abs(c - 0.5) <= 0.15) return 'Compromising'; if (a >= 0.5) return c >= 0.5 ? 'Collaborating' : 'Competing'; return c >= 0.5 ? 'Accommodating' : 'Avoiding'; }
  const STYLES = { Competing: 'win–lose: pursue your own goal', Collaborating: 'win–win: work together on a solution that satisfies both', Compromising: 'split the difference: each gives something', Avoiding: 'withdraw or postpone', Accommodating: 'give way to the other person' };
  const CASES = [['Insists on her design without listening', 0.9, 0.1], ['Works with the client to find a design that meets both needs', 0.85, 0.85], ['Agrees to half the requested features in half the time', 0.5, 0.5], ['Changes the subject whenever the deadline comes up', 0.15, 0.15], ['Drops his own idea to keep the peace', 0.15, 0.9]];
  /** Self-evaluation progress against a baseline: (current − baseline) / (target − baseline). */
  const progress = (baseline, current, target) => (current - baseline) / (target - baseline);
  /** Positive-to-negative interaction ratio (Gottman suggests stable relationships stay at or above about 5 : 1). */
  const ratio = (pos, neg) => pos / Math.max(neg, 1);
  const CORNERSTONES = [['Trust', 'Honesty and integrity, keeping promises, confidentiality, being dependable'], ['Respect', 'Valuing the other person’s views and boundaries'], ['Honesty', 'Being truthful in words and actions'], ['Communication', 'Active listening and clear, assertive expression'], ['Empathy', 'Understanding their perspective, validating feelings, offering support, celebrating successes']];
  const LIFESKILLS = ['Decision making', 'Problem solving', 'Creative thinking', 'Critical thinking', 'Effective communication', 'Interpersonal relationships', 'Self-awareness', 'Empathy', 'Coping with emotions', 'Coping with stress'];
  VCS.relself = { ADJ, SELF, PEERS, johari, panes, smart, GOALS, conflictStyle, STYLES, CASES, progress, ratio, CORNERSTONES, LIFESKILLS };

  VCS.defineTopic('relationships-self-evaluation', {
    tagline: 'Strong relationships rest on <b>trust, respect, honesty, communication and empathy</b> and survive conflict through listening and collaboration; <b>self-evaluation</b> — the <b>Johari window</b>, SWOT, <b>SMART goals</b> and life skills — turns reflection into growth.',
    A: {
      what: 'Humans are social: isolation is hard, and relationships boost happiness, give emotional support and social connection, and drive personal growth and knowledge. Strong relationships rest on five cornerstones: trust, respect, honesty, communication and empathy. Trust is the foundation, built through honesty and integrity (being truthful and reliable in words and actions), keeping promises, confidentiality (respecting others’ privacy and keeping their secrets) and being dependable. Empathy means understanding the other person’s perspective, validating their feelings, offering support in difficult times and celebrating their successes. Communication is an art: active listening, clear and assertive expression, and attention to non-verbal cues. People have different types of relationships — friendships built on shared interests and mutual support; romantic relationships of love, affection and commitment; family relationships with parents, siblings, children and extended family; and professional relationships with colleagues, mentors and clients based on respect, collaboration and common goals. Maintaining a relationship is a continuous process that takes time and effort: invest in the relationships that matter, be a good friend, partner, family member and colleague, and nurture connections. Gottman’s research on couples suggests stable relationships keep at least about five positive interactions for every negative one. Conflict is normal; it is resolved by active listening (understand the other person before responding), clear communication (express your needs and concerns assertively), a focus on problem solving (work together on a solution that benefits everyone) and compromise (meet each other halfway). The Thomas–Kilmann model maps conflict styles on two dimensions, assertiveness (concern for your own goals) and cooperativeness (concern for theirs): competing (assertive, uncooperative), collaborating (assertive and cooperative — win–win), compromising (moderate on both), avoiding (neither) and accommodating (cooperative, unassertive). Self-evaluation means assessing one’s own strengths, weaknesses and progress: a reflective process of critically examining your performance, behaviour, skills and accomplishments. The Riley Guide defines it as looking at progress, development and learning to determine what has improved and what still needs improvement, usually by comparing a “before” situation with the current one — so progress can be measured as (current − baseline)/(target − baseline). Its key aspects are self-awareness, assessment of progress towards goals, identifying strengths and weaknesses, goal setting and action planning. Benefits include self-awareness, personal development, self-confidence, accountability, goal setting, better decisions and communication, and career advancement; it fosters a continuous-improvement mindset. Self-evaluation can be formal (structured appraisals, rubrics) or informal (reflection, journals), quantitative (scores, metrics) or qualitative (descriptions, feedback), and goal-oriented. Tools include the Johari window (Luft and Ingham), whose four panes are the open self (known to you and others), the blind self (known to others but not you), the hidden self (known to you but not others) and the unknown self; asking for feedback shrinks the blind area and self-disclosure shrinks the hidden area, enlarging the open area. A personal SWOT analysis lists strengths, weaknesses, opportunities and threats. Goals turn evaluation into action when they are SMART: specific, measurable, achievable, relevant and time-bound — “give three five-minute presentations to my project team within two months” rather than “be better at communication”. Life-skill development builds the abilities for adaptive, positive behaviour; the WHO lists ten core life skills: decision making, problem solving, creative thinking, critical thinking, effective communication, interpersonal relationship skills, self-awareness, empathy, coping with emotions and coping with stress. Challenges and barriers include bias and blind spots, fear of criticism, low motivation and lack of time; regular reflection, honest feedback from trusted people and small, measurable goals overcome them.',
      why: 'Engineering is teamwork with clients, colleagues and families behind it, and continuous professional development depends on honest self-evaluation; exam questions and reflective assignments ask for the cornerstones, conflict resolution, self-evaluation methods and life skills.',
      problem: 'Build and keep healthy relationships, and evaluate yourself honestly enough to improve.',
      where: 'Teams and leadership, mentoring and appraisals, counselling, personal development plans, reflective assignments.',
      happens: 'Trust + respect + honesty + communication + empathy → strong relationships → conflict resolved by listening and collaboration; reflection (Johari, SWOT) → SMART goals → action → re-evaluate.',
      model: '<b>A garden:</b> relationships need regular watering (time, effort), weeding (resolving conflict) and sunlight (empathy); self-evaluation is the gardener walking round each season to see what grew and what needs work.',
      outcomes: ['Explain why relationships matter and their cornerstones.', 'Apply conflict-resolution skills and the five conflict styles.', 'Define self-evaluation and its types and benefits.', 'Use the Johari window and SWOT.', 'Write SMART goals and name the WHO life skills.']
    },
    B: {
      title: 'A reflective self-evaluation',
      story: 'An engineering student picks five adjectives that describe her: reliable, creative, shy, organised, curious. Two teammates pick reliable, impatient, organised, helpful, curious and humorous. Reliable, organised and curious are her open self; impatient, helpful and humorous are her blind self — feedback she had not heard; creative and shy are her hidden self. She decides her key weakness is presenting ideas (shyness), and writes a SMART goal: give three five-minute presentations to her project team within the next two months. Her presentation-feedback score rises from a baseline of 4/10 to 7/10 against a target of 8 — 75% of the way. When a teammate pushes his design without listening, she moves the discussion from competing to collaborating by listening first and proposing a combined design.',
      life: [['🤝', 'Keeping a promise', 'Trust.'], ['👂', 'Listening before replying', 'Active listening.'], ['🪟', 'Peer feedback', 'Johari blind area.'], ['🎯', 'Personal development plan', 'SMART goals.'], ['⚖️', 'Meeting halfway', 'Compromise.']],
      tech: [['Johari window', 'Open, blind, hidden, unknown', ''], ['SWOT', 'Personal analysis', ''], ['SMART', 'Goals', ''], ['Thomas–Kilmann', 'Conflict styles', ''], ['WHO life skills', 'Ten core skills', '']],
      map: [['Watering', 'Time and effort', ''], ['Weeding', 'Resolving conflict', ''], ['Sunlight', 'Empathy', ''], ['Seasonal walk', 'Self-evaluation', '']],
      reality: 'Professional bodies require continuing professional development records with reflective self-evaluation; many companies use 360° feedback, which is a structured way to reveal the Johari blind area.'
    },
    C: {
      intro: 'Relationships outward, evaluation inward.',
      math: `<div class="formula">Johari: open = self ∩ others · blind = others − self · hidden = self − others</div>
        <div class="formula">progress = (current − baseline) / (target − baseline) &nbsp;·&nbsp; interaction ratio = positive / negative (aim ≥ 5)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Relationships and self-evaluation', desc: 'Five cornerstones build relationships, conflict resolution maintains them; self-evaluation tools produce SMART goals and life-skill development.',
        nodes: [['c', 10, 70, 200, 60, 'Cornerstones', 'trust, respect, honesty…', 'purple'], ['r', 250, 70, 180, 60, 'Relationships', 'friends, family, work', 'blue'], ['k', 470, 10, 190, 56, 'Conflict resolution', 'listen, collaborate', 'amber'], ['e', 470, 134, 190, 56, 'Self-evaluation', 'Johari, SWOT', 'green'], ['g', 700, 134, 180, 56, 'SMART goals', 'action plan', 'green'], ['l', 920, 70, 170, 60, 'Life skills', 'WHO ten', 'slate']],
        edges: [['c', 'r', ''], ['r', 'k', ''], ['r', 'e', 'feedback'], ['e', 'g', ''], ['g', 'l', ''], ['k', 'l', '']]
      },
      legend: [['purple', 'Foundations'], ['blue', 'Relationships'], ['amber', 'Conflict'], ['green', 'Self-evaluation'], ['slate', 'Skills']]
    },
    D: {
      intro: 'Map conflict cases onto the five styles, build a Johari window from adjective choices, change how much others know about you, test goals against SMART and measure progress from a baseline.',
      whatif: 'Raise self-disclosure: how big does the open area become?',
      reality: 'The SMART checker uses simple word cues; real goals need judgement.'
    },
    E: [
      ['Why relationships', 'Happiness, support, growth.', 'Social needs.', 'Isolation', 'People', 'Connection', 'Foundations.'],
      ['Cornerstones', 'Trust, respect, honesty, communication, empathy.', 'Build strong ties.', 'Confidentiality', 'Behaviour', 'Trust', 'Conflict.'],
      ['Conflict resolution', 'Listen, communicate, solve, compromise.', 'Keep relationships.', 'Thomas–Kilmann', 'Disagreement', 'Resolution', 'Self.'],
      ['Self-evaluation', 'Strengths, weaknesses, progress.', 'Know yourself.', 'Riley Guide', 'Before', 'Now', 'Tools.'],
      ['Johari and SWOT', 'Open, blind, hidden, unknown.', 'Reveal blind spots.', 'Feedback', 'Adjectives', 'Panes', 'Goals.'],
      ['Goals and life skills', 'SMART goals; WHO ten skills.', 'Grow.', 'Action plan', 'Goal', 'Progress', 'Done.']
    ],
    F: [
      { term: 'Trust', alias: ['trust', 'building trust', 'confidentiality', 'integrity'], def: 'Confidence that someone is honest, reliable and keeps confidences.', purpose: 'Foundation of relationships.', how: 'Honesty, promises kept, confidentiality, dependability.', example: 'Keeping a friend’s secret.', related: 'Cornerstones', deep: '<p>Slow to build, quick to lose.</p>' },
      { term: 'Empathy in relationships', alias: ['empathy', 'validating feelings', 'perspective'], def: 'Understanding and sharing another’s feelings.', purpose: 'Connection and support.', how: 'Perspective, validation, support, celebration.', example: 'Celebrating a colleague’s success.', related: 'Emotional intelligence', deep: '<p>Different from sympathy.</p>' },
      { term: 'Conflict resolution', alias: ['conflict resolution', 'thomas-kilmann', 'collaborating', 'compromising', 'accommodating', 'avoiding', 'competing'], def: 'Resolving disagreements constructively.', purpose: 'Preserve relationships.', how: 'Listen, communicate, problem-solve, compromise; choose a style.', example: 'Win–win design.', related: 'Communication', deep: '<p>Styles from assertiveness × cooperativeness.</p>' },
      { term: 'Self-evaluation', alias: ['self-evaluation', 'self evaluation', 'self-assessment', 'reflection'], def: 'Assessing one’s own strengths, weaknesses and progress.', purpose: 'Personal and professional growth.', how: 'Compare before with now; formal/informal, quantitative/qualitative.', example: 'Reflective journal.', related: 'Goals', deep: '<p>Riley Guide definition.</p>' },
      { term: 'Johari window', alias: ['johari window', 'johari', 'blind self', 'hidden self', 'open self'], def: 'Four panes of self-knowledge: open, blind, hidden, unknown.', purpose: 'Reveal blind spots.', how: 'Feedback shrinks blind; disclosure shrinks hidden.', example: 'Peers see “impatient”.', related: '360° feedback', deep: '<p>Luft and Ingham, 1955.</p>' },
      { term: 'SMART goals', alias: ['smart goals', 'smart', 'goal setting', 'swot'], def: 'Specific, measurable, achievable, relevant, time-bound goals.', purpose: 'Turn evaluation into action.', how: 'Check each letter.', example: 'Three presentations in two months.', related: 'Action plan', deep: '<p>Pair with a personal SWOT.</p>' },
      { term: 'Life skills', alias: ['life skills', 'who life skills', 'core life skills'], def: 'Abilities for adaptive, positive behaviour in daily life.', purpose: 'Cope with demands.', how: 'WHO’s ten core skills.', example: 'Coping with stress.', related: 'Self-evaluation', deep: '<p>Decision making to coping with emotions.</p>' }
    ],
    G: function () {
      const R = VCS.relself, j = R.johari(), sm = R.GOALS.map(R.smart), pr = R.progress(4, 7, 8), st = R.CASES.map(([, a, c]) => R.conflictStyle(a, c)), pn = R.panes(0.6, 0.3);
      return {
        intro: 'Johari panes, SMART checks and progress.',
        steps: [
          ['Johari window', `<div class="calc">open: ${j.open.join(', ')}\nblind: ${j.blind.join(', ')}\nhidden: ${j.hidden.join(', ')}\nunknown: ${j.unknown.join(', ')}</div>`],
          ['SMART check', `<div class="calc">${R.GOALS.map((g, k) => `“${g}” → ${Object.entries(sm[k]).filter(e => e[1]).map(e => e[0][0]).join('') || '—'}`).join('\n')}</div>`],
          ['Progress', `<div class="calc">baseline 4, now 7, target 8 → (7 − 4)/(8 − 4) = ${pr}</div>`],
          ['Conflict styles', `<div class="calc">${R.CASES.map(([d], k) => `${d} → ${st[k]}`).join('\n')}</div>`],
          ['Area model', `<div class="calc">self-knowledge 0.6, others 0.3 → open ${pn.open.toFixed(2)}, blind ${pn.blind.toFixed(2)}, hidden ${pn.hidden.toFixed(2)}, unknown ${pn.unknown.toFixed(2)}</div>`]
        ],
        result: `<p>Feedback revealed ${j.blind.length} blind-area traits; the SMART goal passes all five checks; progress is ${(pr * 100).toFixed(0)}%.</p>`,
        interpret: 'Self-evaluation needs other people: the blind area can only be seen through feedback.',
        tryit: ['12 positive and 3 negative interactions this week: ratio?', `<div class="calc">12/3 = <span class="hl">${R.ratio(12, 3)} : 1</span> (below 5 : 1)</div>`],
        verify: { j, sm, pr, st, pn, r: R.ratio(12, 3) }
      };
    },
    H: {
      tables: [
        { title: 'Cornerstones of strong relationships', head: ['Cornerstone', 'In practice'], rows: VCS.relself.CORNERSTONES },
        { title: 'Conflict styles (Thomas–Kilmann)', head: ['Style', 'Meaning'], rows: Object.entries(VCS.relself.STYLES) }
      ],
      choose: { options: ['Collaborating', 'Compromising', 'Accommodating'], questions: [['An important design decision where both sides’ needs matter', [3, 1, 0], [1, 0, 0], 'Win–win.'], ['A deadline split when time is short', [1, 3, 0], [0, 1, 0], 'Each gives something.'], ['A minor issue that matters more to your colleague', [0, 1, 3], [0, 0, 1], 'Give way.']] }
    },
    I: {
      adv: [['Well-being', 'Support and happiness.'], ['Teamwork', 'Trust and collaboration.'], ['Growth', 'Feedback reveals blind spots.'], ['Direction', 'SMART goals.']],
      dis: [['Effort and time', 'Continuous.'], ['Self-bias', 'Over- or under-rating.'], ['Fear of feedback', 'Discomfort.']],
      lim: [['Cultural norms', 'Disclosure varies.'], ['Simple tools', 'Johari is coarse.'], ['Goals change', 'Re-evaluate.']],
      apps: [['Team building', ''], ['Appraisals', ''], ['Mentoring', ''], ['Reflective assignments', '']]
    },
    J: {
      defs: [['Self-evaluation', `${kw('Assessing one’s own strengths, weaknesses and progress')}.`], ['Blind self', `Traits ${kw('others see but you do not')}.`], ['SMART goal', `A goal that is ${kw('specific, measurable, achievable, relevant and time-bound')}.`]],
      two: [['Five cornerstones of relationships?', `<p>${kw('Trust, respect, honesty, communication, empathy')}.</p>`], ['What shrinks the blind area?', `<p>${kw('Feedback')} from others.</p>`], ['Assertive and cooperative conflict style?', `<p>${kw('Collaborating')}.</p>`]],
      five: [['Explain how to build trust in a relationship.', '<p>Honesty and integrity, keeping promises, confidentiality, dependability.</p>'], ['Describe the Johari window.', '<p>Open, blind, hidden, unknown; feedback and disclosure enlarge the open area.</p>']],
      ten: [['Conduct a self-evaluation: identify strengths and weaknesses, their effects and an improvement plan.', '<p>Reflection, Johari/SWOT, examples, SMART goals, life skills, progress measurement.</p>']],
      numerical: [['Baseline 2, now 5, target 8: progress?', '<div class="calc">3/6 = <span class="hl">50%</span></div>'], ['Self picks {A, B, C}, peers {B, C, D}: blind area?', '<div class="calc"><span class="hl">{D}</span></div>']],
      marks: '<ul class="mb-0"><li>Relationships: 4.</li><li>Self-evaluation tools: 3.</li><li>Goals and skills: 3.</li></ul>',
      keywords: ['trust', 'respect', 'honesty', 'communication', 'empathy', 'active listening', 'conflict resolution', 'compromise', 'Thomas–Kilmann', 'self-evaluation', 'Johari window', 'blind self', 'SWOT', 'SMART', 'life skills']
    },
    K: [
      { t: 'mcq', q: 'Which is described as the foundation of strong relationships?', o: ['Trust', 'Wealth', 'Similar hobbies', 'Physical proximity'], a: 0, why: 'Cornerstone.', no: [null, 'No.', 'Helps but not foundation.', 'No.'] },
      { t: 'mcq', q: 'In the Johari window, traits others see in you but you do not are the…', o: ['Blind self', 'Open self', 'Hidden self', 'Unknown self'], a: 0, why: 'Known to others only.', no: [null, 'Known to both.', 'Known to you only.', 'Known to neither.'] },
      { t: 'tf', q: 'True or false: “Be better at communication” is a SMART goal.', a: false, why: 'Not measurable or time-bound.' },
      { t: 'fill', q: 'In SMART goals, the T stands for time-____.', a: ['bound'], why: 'Deadline.' },
      { t: 'num', q: 'Self-evaluation: baseline score 3, current 6, target 9. Progress as a percentage?', a: 50, tol: 0.5, why: '3/6.' },
      { t: 'order', q: 'Order a self-evaluation cycle.', o: ['Reflect on strengths and weaknesses', 'Seek feedback', 'Set SMART goals', 'Act on an action plan', 'Re-evaluate progress'], why: 'Continuous improvement.' },
      { t: 'match', q: 'Match the conflict style.', o: [['Competing', 'Assertive, uncooperative'], ['Collaborating', 'Assertive, cooperative'], ['Avoiding', 'Unassertive, uncooperative'], ['Accommodating', 'Unassertive, cooperative']], why: 'Thomas–Kilmann.' },
      { t: 'mcq', q: 'Which conflict-resolution skill means understanding the other person before responding?', o: ['Active listening', 'Compromise', 'Avoidance', 'Competing'], a: 0, why: 'Listen first.', no: [null, 'Meeting halfway.', 'Withdrawal.', 'Win–lose.'] },
      { t: 'mcq', q: 'Which is one of the WHO’s ten core life skills?', o: ['Coping with stress', 'Programming', 'Driving', 'Public speaking contests'], a: 0, why: 'WHO list.', no: [null, 'Technical skill.', 'No.', 'No.'] },
      { t: 'scn', q: 'A colleague drops his idea to keep the peace although it was better. Which style did he use?', o: ['Accommodating', 'Collaborating', 'Competing', 'Compromising'], a: 0, why: 'Cooperative, unassertive.', no: [null, 'Would seek win–win.', 'Opposite.', 'Would give and take.'] }
    ],
    L: { scenario: 'Explain how to build strong relationships and how self-evaluation supports personal growth.', model: '<p>“Relationships boost happiness, support and growth. They rest on <b>trust</b> (honesty, promises, <b>confidentiality</b>, dependability), <b>respect</b>, <b>honesty</b>, <b>communication</b> and <b>empathy</b>, across friendships, family, romantic and professional relationships, and need continuous effort. Conflict is resolved by <b>active listening</b>, clear communication, problem solving and <b>compromise</b>; Thomas–Kilmann styles range from competing to <b>collaborating</b>. <b>Self-evaluation</b> assesses strengths, weaknesses and progress against a baseline, formally or informally, quantitatively or qualitatively. The <b>Johari window</b> shows open, blind, hidden and unknown selves — <b>feedback</b> reveals the blind area — and a personal <b>SWOT</b> adds opportunities and threats. Improvement follows <b>SMART</b> goals and the development of <b>life skills</b> such as communication, empathy and coping with stress.”</p>', checklist: ['Importance', 'Trust', 'Respect', 'Honesty', 'Communication', 'Empathy', 'Types', 'Conflict resolution', 'Conflict styles', 'Self-evaluation', 'Johari', 'SWOT', 'SMART', 'Life skills'] },
    M: {
      myths: [['Good relationships have no conflict.', 'They resolve it well.', ''], ['Compromise is always best.', 'Collaboration can do better.', ''], ['You know yourself best.', 'Blind spots exist.', ''], ['Any goal will do.', 'SMART goals work better.', ''], ['Self-evaluation is a one-off.', 'It is a cycle.', '']],
      sheet: { def: 'Building relationships and evaluating yourself to grow.', flow: 'cornerstones → relationships → conflict resolution · reflect → Johari/SWOT → SMART → act → re-evaluate', points: ['Trust, respect, honesty, communication, empathy.', 'Listen, communicate, solve, compromise.', 'Johari: feedback shrinks blind.', 'SMART.', 'WHO 10 life skills.'], keywords: ['trust', 'conflict', 'Johari', 'SMART', 'life skills'], formula: 'progress = (now − before)/(target − before)' }
    }
  });
})();
