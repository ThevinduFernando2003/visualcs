/* VisualCS content — attitudes and decision making: what attitudes are (the ABC components, explicit vs implicit), how they form (social learning, cognitive dissonance, self-perception, culture), types, attitude change and persuasion (central vs peripheral routes, source, message, audience), decision types, the rational, bounded-rationality and intuitive models, and group decision making with groupthink and improvement techniques (sections A–M). Simulation: js/viz/attitudes-decision-making.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** ABC component of an attitude statement by cue words. */
  const ABC_CUES = [['Affective', ['love', 'hate', 'feel', 'enjoy', 'afraid', 'like', 'happy']], ['Behavioural', ['always', 'buy', 'avoid', 'vote', 'use', 'go to', 'never']], ['Cognitive', ['believe', 'think', 'know', 'reliable', 'cause', 'evidence', 'safer']]];
  function abc(s) { const t = s.toLowerCase(); const order = ['Cognitive', 'Behavioural', 'Affective']; for (const n of order) { const ws = ABC_CUES.find(c => c[0] === n)[1]; if (ws.some(w => t.includes(w))) return n; } return 'Cognitive'; }
  const STATEMENTS = ['I believe electric cars are better for the planet', 'I love the quiet of an electric car', 'I always charge at the office on Mondays'];
  /** Festinger: magnitude of dissonance = dissonant / (dissonant + consonant) cognitions (importance-weighted). */
  const dissonance = (d, c) => d / (d + c);
  const FESTINGER = [['Control (no lie)', -0.45], ['Paid $1 to lie', 1.35], ['Paid $20 to lie', -0.05]];
  /** Elaboration likelihood: central route only if the audience is both motivated and able to think. */
  const route = (motivated, able) => (motivated && able ? 'Central route — arguments and evidence; lasting change' : 'Peripheral route — cues such as attractiveness, celebrity, repetition; short-lived change');
  /* Rational model: weighted decision matrix for four job offers. */
  const CRITERIA = ['Salary', 'Learning', 'Location', 'Work–life balance'];
  const WEIGHTS = [0.35, 0.3, 0.15, 0.2];
  const OPTIONS = [['Large firm', [9, 6, 5, 4]], ['Start-up', [6, 9, 7, 5]], ['Government', [5, 4, 9, 9]], ['Consultancy', [8, 8, 4, 3]]];
  function weighted(w = WEIGHTS, opts = OPTIONS) { const sc = opts.map(([n, s]) => s.reduce((a, v, k) => a + v * w[k], 0)); const best = sc.indexOf(Math.max(...sc)); return { sc, best }; }
  /** Re-weight with a chosen salary weight, sharing the remainder in the original proportions. */
  function withSalary(ws) { const rest = WEIGHTS.slice(1), sum = rest.reduce((a, b) => a + b, 0); return [ws, ...rest.map(v => v / sum * (1 - ws))]; }
  /** Bounded rationality: satisficing picks the first option (in the order considered) that meets every aspiration level. */
  function satisfice(order, aspiration) { for (const k of order) { const s = OPTIONS[k][1]; if (s.every((v, j) => v >= (aspiration[j] || 0))) return k; } return -1; }
  /* Group decision: five members rank the four options (best first). Borda count gives 3, 2, 1, 0 points. */
  const RANKS = [[1, 0, 3, 2], [0, 1, 2, 3], [1, 3, 0, 2], [2, 1, 0, 3], [3, 0, 1, 2]];
  function borda(ranks = RANKS) { const pts = [0, 0, 0, 0]; ranks.forEach(r => r.forEach((opt, pos) => { pts[opt] += 3 - pos; })); return pts; }
  function plurality(ranks = RANKS) { const v = [0, 0, 0, 0]; ranks.forEach(r => { v[r[0]]++; }); return v; }
  const DECISIONS = [['Routine', 'Habitual, little thought', 'Buying the usual bread'], ['Limited', 'Some comparison of a few options', 'Choosing a restaurant'], ['Extensive', 'Much information and effort', 'Choosing a job or a house']];
  const GROUPTHINK = ['Illusion of invulnerability', 'Collective rationalisation', 'Belief in inherent morality', 'Stereotyping outsiders', 'Pressure on dissenters', 'Self-censorship', 'Illusion of unanimity', 'Self-appointed mind-guards'];
  VCS.attdec = { ABC_CUES, abc, STATEMENTS, dissonance, FESTINGER, route, CRITERIA, WEIGHTS, OPTIONS, weighted, withSalary, satisfice, RANKS, borda, plurality, DECISIONS, GROUPTHINK };

  VCS.defineTopic('attitudes-decision-making', {
    tagline: 'An attitude is a lasting evaluation with <b>affective, behavioural and cognitive</b> parts; it forms through learning and <b>dissonance</b>, changes by <b>central or peripheral</b> persuasion, and drives decisions made <b>rationally, with bounded rationality, or by intuition</b> — alone or in groups.',
    A: {
      what: 'An attitude is “a relatively enduring and general evaluation of an object, person, group, issue or concept on a dimension ranging from negative to positive” (APA). It has three components — the ABC model: affective (feelings: “I love the quiet of an electric car”), behavioural (actions or intentions: “I always charge at the office on Mondays”) and cognitive (beliefs: “I believe electric cars are better for the planet”). Attitudes can be explicit (consciously held and reported) or implicit (automatic, measured indirectly, for example by reaction times). They form in several ways. Social learning theory says attitudes are acquired by observation and socialisation — copying parents, peers and media. Cognitive dissonance theory (Festinger) says people feel discomfort when attitudes and behaviour are inconsistent, and reduce it by changing the attitude, changing the behaviour or adding justifying beliefs; the magnitude of dissonance grows with the share of dissonant cognitions, D/(D + C). In Festinger and Carlsmith’s 1959 experiment, students who were paid only $1 to tell others a boring task was fun later rated it more enjoyable (+1.35 on a −5 to +5 scale) than those paid $20 (−0.05) or controls (−0.45): $20 justified the lie, but $1 did not, so they changed their attitude. Self-perception theory (Bem) says we sometimes infer our attitudes by observing our own behaviour. Cultural and social factors — norms, values and social context — shape attitudes too. Attitudes vary in type and strength: explicit vs implicit, positive vs negative, stable vs dynamic; strong, accessible attitudes predict behaviour better than weak ones, and specific attitudes predict specific behaviours. Attitude change is the aim of persuasion. The elaboration likelihood model has two routes: the central route, used when the audience is motivated and able to think, persuades through the quality of arguments and evidence and produces lasting change; the peripheral route, used otherwise, relies on cues such as an attractive or famous source, repetition or mood, and produces weaker, shorter-lived change. Change also depends on source credibility (expertise and trustworthiness), message content (one- vs two-sided, fear appeals, framing) and audience characteristics (prior knowledge, self-esteem, age); successful campaigns such as anti-smoking and seat-belt campaigns combine them. Decision making is the cognitive process of choosing between two or more alternatives, from simple (a meal) to complex (a career or partner). Decisions can be routine (habitual), limited (some comparison) or extensive (much information and effort). The rational decision-making model assumes people define the problem, identify criteria and weight them, generate alternatives, evaluate each against the criteria and pick the option with the highest utility — for example a weighted decision matrix. The bounded rationality model (Herbert Simon) recognises cognitive limits, time pressure and imperfect information: people use heuristics (mental shortcuts such as availability, representativeness and anchoring) and satisfice — choosing the first option that is good enough on every criterion — rather than optimise. The intuitive model relies on gut feeling and subconscious pattern recognition, fast and often accurate for experts in familiar situations but prone to bias. Group decision making brings diverse perspectives, increased acceptance and shared responsibility, but is time-consuming, involves conflict and compromise, and risks groupthink (Janis): a cohesive group’s desire for harmony overrides realistic appraisal, with symptoms such as an illusion of invulnerability, pressure on dissenters, self-censorship and an illusion of unanimity. Techniques to improve group decisions include brainstorming (generate ideas without criticism), a devil’s advocate (someone deliberately argues the other side) and anonymous feedback (as in the Delphi or nominal group techniques); aggregation rules matter too — a Borda count of members’ rankings can choose differently from a simple plurality of first choices.',
      why: 'Engineers choose designs, suppliers and careers and persuade clients and teams; understanding attitudes and decision models — and their biases — improves those choices, and exam questions ask for the ABC model, dissonance, persuasion routes, decision models and groupthink.',
      problem: 'Explain how attitudes form and change, and how individuals and groups make better decisions.',
      where: 'Marketing and public-health campaigns, engineering design reviews, hiring, management, politics.',
      happens: 'Experience and learning → attitude (A, B, C) → persuasion (central or peripheral) → decision (rational, bounded, intuitive) → group process (risk of groupthink, improved by techniques).',
      model: '<b>A sat-nav:</b> the rational model computes the optimal route over every road; bounded rationality takes the first route that avoids traffic and arrives in time; intuition is the taxi driver who just knows the way.',
      outcomes: ['Define attitudes and their ABC components.', 'Explain attitude formation, including cognitive dissonance.', 'Describe persuasion routes and factors.', 'Apply the rational and satisficing decision models.', 'Evaluate group decision making and groupthink.']
    },
    B: {
      title: 'Choosing a first job',
      story: 'A graduate has four offers. Scoring each out of 10 on salary, learning, location and work–life balance and weighting them 35/30/15/20, the start-up wins with 6.85 — the rational, optimising choice. But her friend, short of time, simply took the first offer he looked at that paid at least 7 and offered at least 6 for learning — the large firm — satisficing under bounded rationality. When her team later picks a supplier, five engineers rank four options; a Borda count picks the same winner as a show of hands this time, but only because nobody played devil’s advocate — the group almost ignored the cheapest bidder’s poor safety record. Recognising groupthink, they ask for anonymous feedback before signing.',
      life: [['🚭', 'Anti-smoking ads', 'Persuasion.'], ['🍔', 'Celebrity endorsements', 'Peripheral route.'], ['🧾', 'Comparing phone plans', 'Rational model.'], ['⏱️', 'Grabbing the first decent option', 'Satisficing.'], ['🧑‍🤝‍🧑', 'Everyone agreeing in a meeting', 'Groupthink risk.']],
      tech: [['ABC model', 'Attitude components', ''], ['D/(D + C)', 'Dissonance', ''], ['ELM', 'Central vs peripheral', ''], ['Weighted matrix', 'Rational model', ''], ['Borda count', 'Group ranking', '']],
      map: [['Optimal route', 'Rational model', ''], ['First good-enough route', 'Satisficing', ''], ['Taxi driver’s instinct', 'Intuition', ''], ['Passengers arguing', 'Group decision', '']],
      reality: 'Engineering design reviews use weighted decision matrices (Pugh matrices) and red-team reviews precisely to counter bounded rationality and groupthink; the Challenger launch decision is a classic groupthink case study.'
    },
    C: {
      intro: 'From attitude to decision.',
      math: `<div class="formula">dissonance = D / (D + C) &nbsp;·&nbsp; weighted score S<sub>i</sub> = Σ<sub>j</sub> w<sub>j</sub> x<sub>ij</sub> &nbsp;·&nbsp; Borda: 3, 2, 1, 0 points per rank</div>
        <div class="formula">ELM: central route ⇔ motivated ∧ able</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Attitudes and decisions', desc: 'Attitudes have affective, behavioural and cognitive parts; they change via central or peripheral persuasion; decisions follow rational, bounded or intuitive models, alone or in groups.',
        nodes: [['a', 10, 70, 180, 60, 'Attitude', 'A · B · C', 'purple'], ['f', 230, 10, 180, 56, 'Formation', 'learning, dissonance', 'slate'], ['p', 230, 134, 180, 56, 'Persuasion', 'central / peripheral', 'amber'], ['r', 470, 10, 190, 56, 'Rational', 'weighted matrix', 'blue'], ['b', 470, 134, 190, 56, 'Bounded / intuitive', 'satisfice, heuristics', 'red'], ['g', 720, 70, 180, 60, 'Group decision', 'diversity vs groupthink', 'green'], ['t', 940, 70, 150, 60, 'Techniques', 'devil’s advocate', 'green']],
        edges: [['f', 'a', ''], ['p', 'a', 'change'], ['a', 'r', ''], ['a', 'b', ''], ['r', 'g', ''], ['b', 'g', ''], ['t', 'g', 'improve']]
      },
      legend: [['purple', 'Attitude'], ['amber', 'Persuasion'], ['blue', 'Rational'], ['red', 'Bounded'], ['green', 'Groups']]
    },
    D: {
      intro: 'Sort statements into A, B and C, replay Festinger’s $1/$20 study, route a message through the ELM, score a weighted decision matrix while you change the salary weight, compare satisficing, and count a group’s Borda vote.',
      whatif: 'Raise the salary weight to 0.6: does the rational choice change?',
      reality: 'Option scores and rankings are an invented example; the Festinger values are the published 1959 means.'
    },
    E: [
      ['Attitudes', 'Enduring evaluations; ABC.', 'What attitudes are.', 'Implicit attitudes', 'Object', 'Evaluation', 'Formation.'],
      ['Formation', 'Learning, dissonance, self-perception, culture.', 'How they form.', '$1 / $20', 'Experience', 'Attitude', 'Change.'],
      ['Change', 'ELM routes; source, message, audience.', 'Persuade.', 'Credibility', 'Message', 'New attitude', 'Decisions.'],
      ['Rational model', 'Criteria, weights, maximise.', 'Optimise.', 'Weighted matrix', 'Options', 'Best', 'Limits.'],
      ['Bounded and intuitive', 'Heuristics, satisficing, gut feeling.', 'Real decisions.', 'Simon', 'Aspirations', 'Good enough', 'Groups.'],
      ['Group decisions', 'Pros, cons, groupthink, techniques.', 'Decide together.', 'Borda count', 'Rankings', 'Choice', 'Done.']
    ],
    F: [
      { term: 'Attitude', alias: ['attitude', 'attitudes', 'abc model', 'affective', 'behavioural component', 'cognitive component'], def: 'A relatively enduring evaluation of something, from negative to positive.', purpose: 'Predict and explain behaviour.', how: 'Affective, behavioural, cognitive components.', example: '“I believe EVs are greener.”', related: 'Persuasion', deep: '<p>Explicit vs implicit.</p>' },
      { term: 'Cognitive dissonance', alias: ['cognitive dissonance', 'dissonance', 'festinger'], def: 'Discomfort from inconsistent attitudes and behaviour.', purpose: 'Explain attitude change after behaviour.', how: 'Change attitude, behaviour or add justifications.', example: '$1 liars liked the task more.', related: 'Self-perception', deep: '<p>Magnitude D/(D + C).</p>' },
      { term: 'Elaboration likelihood model', alias: ['elaboration likelihood', 'elm', 'central route', 'peripheral route', 'persuasion'], def: 'Two routes to persuasion depending on motivation and ability.', purpose: 'Design persuasive messages.', how: 'Arguments (central) or cues (peripheral).', example: 'Celebrity ads = peripheral.', related: 'Source credibility', deep: '<p>Central change lasts longer.</p>' },
      { term: 'Rational decision-making model', alias: ['rational decision making', 'rational model', 'weighted decision matrix', 'utility', 'optimise'], def: 'Systematically evaluate all alternatives and maximise utility.', purpose: 'Best possible choice.', how: 'Criteria, weights, scores.', example: 'Start-up scores 6.85.', related: 'Bounded rationality', deep: '<p>Assumes complete information.</p>' },
      { term: 'Bounded rationality', alias: ['bounded rationality', 'satisficing', 'heuristics', 'herbert simon', 'mental shortcuts'], def: 'Decisions limited by cognition, time and information.', purpose: 'Describe real choices.', how: 'Heuristics; take the first good-enough option.', example: 'Accepting the first job meeting minimums.', related: 'Intuition', deep: '<p>Simon, Nobel 1978.</p>' },
      { term: 'Intuitive decision making', alias: ['intuitive decision making', 'intuition', 'gut feeling'], def: 'Quick decisions from gut feeling and subconscious pattern recognition.', purpose: 'Speed in familiar situations.', how: 'Experience-based.', example: 'An expert spotting a design flaw.', related: 'Heuristics', deep: '<p>Prone to bias outside expertise.</p>' },
      { term: 'Groupthink', alias: ['groupthink', 'janis', 'devil’s advocate', 'devils advocate', 'brainstorming', 'delphi', 'group decision making'], def: 'Desire for harmony overrides realistic appraisal.', purpose: 'Recognise group failures.', how: 'Countered by devil’s advocate, anonymous feedback, brainstorming.', example: 'Challenger launch.', related: 'Group decisions', deep: '<p>Janis listed eight symptoms.</p>' }
    ],
    G: function () {
      const D = VCS.attdec, w = D.weighted(), sat = D.satisfice([0, 3, 1, 2], [7, 6, 0, 0]), b = D.borda(), pl = D.plurality(), w6 = D.weighted(D.withSalary(0.6));
      return {
        intro: 'Weighted, satisficing and group choices.',
        steps: [
          ['ABC', `<div class="calc">${D.STATEMENTS.map(s => `${s} → ${D.abc(s)}`).join('\n')}</div>`],
          ['Dissonance', `<div class="calc">smoker: 3 dissonant beliefs, 1 consonant → ${D.dissonance(3, 1)} · after adding 2 justifications → ${D.dissonance(3, 3)}</div>`],
          ['Weighted matrix', `<div class="calc">${D.OPTIONS.map(([n], k) => `${n}: ${w.sc[k].toFixed(2)}`).join(' · ')} → ${D.OPTIONS[w.best][0]}</div>`],
          ['Satisficing', `<div class="calc">order: Large firm, Consultancy, Start-up, Government · need salary ≥ 7, learning ≥ 6 → ${D.OPTIONS[sat][0]}</div>`],
          ['Group vote', `<div class="calc">Borda ${D.OPTIONS.map(([n], k) => `${n} ${b[k]}`).join(', ')} · first choices ${pl.join(', ')}</div>`]
        ],
        result: `<p>Optimising picks the ${D.OPTIONS[w.best][0].toLowerCase()} (${w.sc[w.best].toFixed(2)}); satisficing stops at the ${D.OPTIONS[sat][0].toLowerCase()}.</p>`,
        interpret: 'Satisficing saves effort but can miss the best option; the order options are considered matters.',
        tryit: ['With salary weight 0.6, which job wins?', `<div class="calc"><span class="hl">${D.OPTIONS[w6.best][0]}</span> (${w6.sc[w6.best].toFixed(2)})</div>`],
        verify: { abc: D.STATEMENTS.map(D.abc), sc: w.sc, best: w.best, sat, b, pl, best6: w6.best, d31: D.dissonance(3, 1), route: D.route(true, false).split(' — ')[0] }
      };
    },
    H: {
      tables: [
        { title: 'Decision-making models', head: ['Model', 'Assumption', 'Strength', 'Weakness'], rows: [['Rational', 'Full information, maximise utility', 'Thorough, defensible', 'Slow; information rarely complete'], ['Bounded rationality', 'Limited cognition, time, information', 'Realistic, efficient', 'May miss the best option'], ['Intuitive', 'Gut feeling, pattern recognition', 'Fast, good for experts', 'Biased outside expertise']] },
        { title: 'Types of decision', head: ['Type', 'Effort', 'Example'], rows: VCS.attdec.DECISIONS }
      ],
      choose: { options: ['Rational model', 'Satisficing', 'Intuition'], questions: [['Selecting a supplier for a bridge project', [3, 1, 0], [1, 0, 0], 'High stakes, time to analyse.'], ['Picking lunch with ten minutes left', [0, 3, 1], [0, 1, 0], 'Good enough.'], ['An experienced engineer sensing a weld is wrong', [0, 1, 3], [0, 0, 1], 'Expert pattern recognition.']] }
    },
    I: {
      adv: [['Predicts behaviour', 'Strong attitudes.'], ['Structured choice', 'Weighted matrices.'], ['Realistic models', 'Bounded rationality.'], ['Better groups', 'Techniques counter groupthink.']],
      dis: [['Attitude–behaviour gap', 'Weak attitudes mislead.'], ['Biases', 'Heuristics err.'], ['Groups are slow', 'Time-consuming.']],
      lim: [['Subjective weights', 'Matrix only as good as inputs.'], ['Implicit attitudes', 'Hard to measure.'], ['Culture', 'Group norms vary.']],
      apps: [['Marketing', ''], ['Public health', ''], ['Design reviews', ''], ['Management', '']]
    },
    J: {
      defs: [['Attitude', `A ${kw('relatively enduring evaluation')} of an object, person, group, issue or concept.`], ['Cognitive dissonance', `${kw('Discomfort from inconsistency')} between attitudes and behaviour.`], ['Groupthink', `When a group’s ${kw('desire for harmony overrides')} realistic appraisal.`]],
      two: [['Three components of an attitude?', `<p>${kw('Affective, behavioural, cognitive')}.</p>`], ['What is satisficing?', `<p>Choosing the ${kw('first good-enough')} option.</p>`], ['When is the central route used?', `<p>When the audience is ${kw('motivated and able')} to think.</p>`]],
      five: [['Explain cognitive dissonance with Festinger and Carlsmith’s study.', '<p>$1 vs $20 to lie; $1 group rated the task more enjoyable (+1.35) — attitude changed to reduce dissonance.</p>'], ['Compare the rational and bounded-rationality models.', '<p>Maximise with full information vs heuristics and satisficing under limits.</p>']],
      ten: [['Discuss how attitudes are formed and changed, and how decisions are made individually and in groups.', '<p>ABC, formation theories, ELM and factors, three models, group pros/cons, groupthink, techniques.</p>']],
      numerical: [['Weights 0.35/0.30/0.15/0.20, scores 6, 9, 7, 5: weighted score?', '<div class="calc">2.1 + 2.7 + 1.05 + 1.0 = <span class="hl">6.85</span></div>'], ['Dissonance with 2 dissonant and 6 consonant cognitions?', '<div class="calc">2/8 = <span class="hl">0.25</span></div>']],
      marks: '<ul class="mb-0"><li>Attitudes: 4.</li><li>Decision models: 3.</li><li>Groups: 3.</li></ul>',
      keywords: ['attitude', 'ABC model', 'explicit', 'implicit', 'social learning', 'cognitive dissonance', 'self-perception', 'persuasion', 'central route', 'peripheral route', 'source credibility', 'rational model', 'bounded rationality', 'satisficing', 'heuristics', 'intuition', 'groupthink', 'devil’s advocate']
    },
    K: [
      { t: 'mcq', q: '“I believe electric cars are better for the planet” expresses which attitude component?', o: ['Cognitive', 'Affective', 'Behavioural', 'Implicit'], a: 0, why: 'A belief.', no: [null, 'Feelings.', 'Actions.', 'Not a component.'] },
      { t: 'mcq', q: 'In Festinger and Carlsmith’s study, who rated the boring task as most enjoyable?', o: ['Those paid $1', 'Those paid $20', 'The control group', 'All the same'], a: 0, why: 'Insufficient justification.', no: [null, '$20 justified lying.', 'No lie.', 'Differed.'] },
      { t: 'tf', q: 'True or false: the peripheral route of persuasion produces more lasting attitude change than the central route.', a: false, why: 'Central change lasts.' },
      { t: 'num', q: 'Weighted score with weights 0.5 and 0.5 for scores 8 and 6?', a: 7, tol: 0.01, why: '4 + 3.' },
      { t: 'fill', q: 'Choosing the first option that is good enough rather than the best is called ____.', a: ['satisficing'], why: 'Simon.' },
      { t: 'order', q: 'Order the steps of the rational decision-making model.', o: ['Define the problem', 'Identify and weight criteria', 'Generate alternatives', 'Evaluate alternatives', 'Choose the best'], why: 'Systematic.' },
      { t: 'match', q: 'Match.', o: [['Devil’s advocate', 'Argues the other side'], ['Brainstorming', 'Ideas without criticism'], ['Anonymous feedback', 'Reduces conformity pressure'], ['Groupthink', 'Harmony over realism']], why: 'Group techniques.' },
      { t: 'num', q: 'Borda count with 3, 2, 1, 0 points: an option ranked 1st, 2nd and 4th by three members scores…', a: 5, tol: 0.01, why: '3 + 2 + 0.' },
      { t: 'mcq', q: 'Which is a disadvantage of group decision making?', o: ['Groupthink', 'Diverse perspectives', 'Increased acceptance', 'Shared responsibility'], a: 0, why: 'Listed disadvantage.', no: [null, 'Advantage.', 'Advantage.', 'Advantage.'] },
      { t: 'scn', q: 'A celebrity advertises a phone to viewers who are not very interested in phones. Which route is used?', o: ['Peripheral', 'Central', 'Rational', 'Dissonance'], a: 0, why: 'Low motivation → cues.', no: [null, 'Needs motivation.', 'Not ELM.', 'Not ELM.'] }
    ],
    L: { scenario: 'Explain how attitudes form and change, and compare ways of making decisions.', model: '<p>“An <b>attitude</b> is a relatively enduring evaluation with <b>affective</b>, <b>behavioural</b> and <b>cognitive</b> components, explicit or implicit. Attitudes form through <b>social learning</b>, <b>cognitive dissonance</b> — Festinger’s $1 participants liked the dull task more than the $20 ones — <b>self-perception</b> and culture. They change through persuasion: the <b>central route</b> (arguments, when people are motivated and able) or the <b>peripheral route</b> (cues), depending also on <b>source credibility</b>, message and audience. Decisions may be routine, limited or extensive. The <b>rational model</b> weights criteria and maximises utility; <b>bounded rationality</b> uses <b>heuristics</b> and <b>satisficing</b>; the <b>intuitive</b> model relies on gut feeling. <b>Groups</b> offer diverse views and acceptance but are slow and risk <b>groupthink</b>, countered by <b>brainstorming</b>, a <b>devil’s advocate</b> and <b>anonymous feedback</b>.”</p>', checklist: ['Definition', 'ABC', 'Explicit/implicit', 'Social learning', 'Dissonance', 'Self-perception', 'ELM routes', 'Source/message/audience', 'Decision types', 'Rational', 'Bounded rationality', 'Intuitive', 'Groupthink', 'Techniques'] },
    M: {
      myths: [['Attitudes always predict behaviour.', 'Only strong, specific ones.', ''], ['Paying more makes people believe more.', 'Small payments caused more change.', ''], ['Rational choice is always best.', 'Costly in time.', ''], ['Groups always decide better.', 'Groupthink.', ''], ['Intuition is irrational.', 'Expert intuition is pattern recognition.', '']],
      sheet: { def: 'Evaluations that guide behaviour and choices.', flow: 'attitude (A, B, C) → persuasion → decision model → group process', points: ['ABC model.', 'Dissonance D/(D + C).', 'Central vs peripheral.', 'Rational vs satisficing.', 'Groupthink → devil’s advocate.'], keywords: ['attitude', 'dissonance', 'ELM', 'bounded rationality', 'groupthink'], formula: 'S = Σ w x' }
    }
  });
})();
