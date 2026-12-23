/* VisualCS content — foundations of ethics for engineers: values (intrinsic and extrinsic), morality, ethics and law; ethics vs morals (Omertà, the lawyer who betrays a client); the legal–ethical quadrant; Eastern vs Western ethics; personal vs professional ethics; situationalism; why engineers study ethics — sensitivity, standards, judgement and will-power; social responsibilities and the precautionary principle (sections A–M). Simulation: js/viz/ethics-foundations.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const LAYERS = [['Values', 'Stable, long-lasting beliefs about what is important to a person or group', 'Honesty, courage; wealth, fitness'], ['Morality', 'A society’s rules of conduct — what people ought and ought not to do', 'Keep your promises; respect others'], ['Ethics', 'The rational, systematic examination of morality — why something is right or wrong', 'Codes of ethics for engineers'], ['Law', 'Rules enforced by an authority; usually based on, but not identical to, morality', 'Shop and Office Employees Act']];
  /* Values: [name, intrinsic?] — intrinsic values are ends in themselves, extrinsic ones are means to ends. */
  const VALUES = [['Truthfulness', true], ['Honesty', true], ['Loyalty', true], ['Patience', true], ['Courage', true], ['Forgiveness', true], ['Wealth', false], ['Physical fitness', false], ['Teamwork', false], ['Reputation', false]];
  /* The legal–ethical quadrant: [act, legal, ethical, note]. */
  const ACTS = [['Giving a convicted murderer due process', true, true, 'The law and ethics agree.'], ['Publicly pointing out flaws in the judiciary', false, true, 'May be contempt of court, yet a duty to the public.'], ['Banning a peaceful protest against a repressive regime', true, false, 'Lawful under that regime’s rules, but wrong.'], ['Damaging public property', false, false, 'Illegal and unethical — vandalism.'], ['Reverse-engineering a rival product and crediting it', true, true, 'Common, lawful and honest when credit is given.'], ['Bribing a police officer to avoid a speeding fine', false, false, 'Corruption is both.'], ['Hiding a known defect that no regulation covers', true, false, 'Not illegal, but deceptive.'], ['Breaking a curfew to rescue a flood victim', false, true, 'A higher duty outweighs the rule.']];
  const quadrant = (legal, ethical) => (legal ? (ethical ? 'Legal & ethical' : 'Legal but unethical') : (ethical ? 'Illegal but ethical' : 'Illegal & unethical'));
  const QUADS = ['Legal & ethical', 'Legal but unethical', 'Illegal but ethical', 'Illegal & unethical'];
  const classify = () => ACTS.map(([a, l, e, n]) => ({ act: a, q: quadrant(l, e), note: n }));
  const counts = () => QUADS.map(q => [q, classify().filter(x => x.q === q).length]);
  /* Morals (personal) vs ethics (group code): cases where they disagree. [case, moral?, ethical-under-code?] */
  const CLASH = [['Mafia member keeps Omertà (code of silence)', false, true, 'Follows the group’s code, yet morally wrong.'], ['Lawyer tells the court the client is guilty', true, false, 'Moral impulse for justice, but breaks attorney–client privilege.'], ['Engineer reports a safety defect to the regulator after being overruled', true, true, 'Codes require it: public safety is paramount.'], ['Engineer accepts a kick-back to win a contract in a slump', false, false, 'Neither moral nor ethical — it is bribery.']];
  const EAST_WEST = [['Focus', 'Protocol and respect', 'Finding truth'], ['Basis', 'Religious teachings', 'Rational thought'], ['Emphasis', 'Respect towards family', 'Logic, cause and effect'], ['Roots', 'Hinduism, Buddhism, Confucianism', 'Greek, Roman, Christian'], ['Approach', 'Holistic and cultural', 'Rational and analytic'], ['Conflict', 'Good and bad exist in equilibrium', 'Good must triumph over evil']];
  const OUTCOMES = [['Sensitivity', 'Notice the ethical side of a situation'], ['Standards', 'Know the relevant codes and rules'], ['Judgement', 'Reason well about what to do'], ['Will-power', 'Actually act ethically under pressure']];
  /** Situationalism: the share of people who would do wrong grows with pressure. A simple logistic model: p = 1/(1 + e^(−k(P − P0))). */
  const situational = (P, k = 1.2, P0 = 5) => 1 / (1 + Math.exp(-k * (P - P0)));
  VCS.ethfound = { LAYERS, VALUES, ACTS, quadrant, QUADS, classify, counts, CLASH, EAST_WEST, OUTCOMES, situational };

  VCS.defineTopic('ethics-foundations', {
    tagline: '<b>Values</b> are what we care about, <b>morality</b> is a society’s rules of right and wrong, <b>ethics</b> is the reasoned study of those rules, and <b>law</b> is what an authority enforces — and the four do not always agree.',
    A: {
      what: 'Ethics is a branch of philosophy: a systematic way of understanding, analysing and distinguishing right from wrong, good from bad, as they affect the well-being of sentient beings. Pure (theoretical) ethics asks what goodness is; applied ethics — including professional and engineering ethics — applies it to real decisions. Four key words. Values are stable, long-lasting beliefs about what is important to a person or group, in which they have an emotional investment; they become the standards by which people order their lives (“what you do when no one is looking”). Intrinsic values are ends in themselves (truthfulness, honesty, loyalty, patience, courage, forgiveness — the “final destination”); extrinsic values are means to those ends (wealth, physical fitness, teamwork). Morality (from Latin moralitas, manner or character) is the set of values that govern a society’s attitude to right and wrong — respect others, keep your promises, have courage; morals are personal principles that rarely change and are shaped by culture, religion and family. Ethics (from Greek ethos, character) is the rational examination of morality: it tries to determine what our values should be and evaluates behaviour; ethics are often external rules that vary by environment and are set by organisations — a code of ethics. Society says stealing is wrong (morality); ethical theory explains why. Law is the set of rules and regulations enforced by an authority (parliament, courts, police) to regulate conduct; laws are generally based on a society’s moral principles but are not the same thing — ethical rulers may make ethical laws, unethical rulers may make laws that serve themselves, and much of ethics is not covered by law at all. So an act can be legal and ethical (due process for a convicted murderer), illegal but ethical (pointing out flaws in the judiciary, which may be contempt of court), legal but unethical (banning a peaceful protest under a repressive regime’s law) or illegal and unethical (damaging public property). Ethics and morals can also clash: the Mafia’s Omertà follows the group’s ethical code but is immoral; a lawyer who tells the court the client is guilty may act from a moral wish for justice but breaks the ethical rule of attorney–client privilege. Eastern and Western traditions differ in emphasis: Eastern ethics focuses on protocol and respect, rests on religious teachings (Hinduism, Buddhism), emphasises family and sees good and bad in equilibrium; Western ethics focuses on finding truth, rests on rational thought, logic and cause and effect, and expects good to triumph over evil. Personal ethics govern everyday life; professional ethics are the principles a person must follow in their professional dealings, usually codified as a code that everyone in the group follows. The two can clash — a police officer must enforce a law they personally disagree with; a doctor must respect a patient’s choice of treatment. Situationalism warns that under the right circumstances even outwardly ethical people are likely to do wrong — which is why rules, codes and training matter. Studying professional ethics gives engineers four balanced outcomes: ethical sensitivity, knowledge of standards, better ethical judgement and stronger ethical will-power. It matters because the public relies on engineers for safe, reliable goods, services and built environments: mistakes by unethical or incompetent engineers do not just cost money, they can cost lives. Engineers’ social responsibilities include protecting public safety and welfare, using society’s funds and resources well, refusing to work on harmful projects, speaking out or blowing the whistle on wrongdoing, educating the public, designing sustainable technology, caring about the environment, and following the precautionary principle — when an activity threatens serious harm, lack of full scientific certainty is no reason to postpone protective measures — with safety factors and redundancy in design.',
      why: 'Every later topic — theories, codes, decision-making, the profession — builds on these definitions, and exam questions ask you to distinguish values, morals, ethics and law with examples, or to decide whether an act is legal, ethical, both or neither.',
      problem: 'Tell apart what you value, what society considers right, what a profession’s code requires and what the law enforces — and act well when they disagree.',
      where: 'Engineering design reviews, product releases, procurement, consulting, research, management — anywhere an engineer’s decision affects others.',
      happens: 'Recognise the ethical side of a situation (sensitivity) → identify values, morals, codes and laws involved (standards) → reason about the options (judgement) → act, even under pressure (will-power).',
      model: '<b>A building:</b> values are the foundations, morality the walls society agrees on, ethics the architect’s reasoning about why the walls stand where they do, and law the building regulations the council enforces — which sometimes lag behind good architecture.',
      outcomes: ['Define values (intrinsic, extrinsic), morality, ethics and law.', 'Place acts in the legal–ethical quadrant.', 'Explain how ethics and morals can conflict.', 'Compare Eastern and Western ethics and personal vs professional ethics.', 'State why engineers study ethics and list their social responsibilities.']
    },
    B: {
      title: 'To ship or not to ship',
      story: 'A small engineering consultancy is struggling after a slow year. A client’s project manager hints that the contract will be theirs if a “facilitation fee” is paid — a kick-back. Paying it might save twelve jobs; refusing might bankrupt the firm. Meanwhile, the firm’s software team is told to ship a control system on Friday although quality assurance is incomplete. Neither situation is fully covered by the law: no regulation names the untested modules, and the kick-back may never be discovered. The engineers’ values (honesty, loyalty to colleagues), society’s morality (do not cheat), the profession’s ethics (public safety is paramount; do not offer or accept bribes) and the law (bribery is a crime) each pull in different directions. Studying ethics is what lets an engineer see the dilemma clearly (sensitivity), know the rules (standards), reason through it (judgement) and say no when it matters (will-power).',
      life: [['🤝', 'A promise kept', 'Morality.'], ['📜', 'A professional code', 'Ethics.'], ['⚖️', 'A traffic fine', 'Law.'], ['💎', 'Honesty', 'An intrinsic value.'], ['💰', 'Wealth', 'An extrinsic value.']],
      tech: [['Values', 'What matters', ''], ['Morality', 'Society’s rules', ''], ['Ethics', 'Reasoned study', ''], ['Law', 'Enforced rules', ''], ['Situationalism', 'Pressure corrupts', '']],
      map: [['Foundations', 'Values', ''], ['Walls', 'Morality', ''], ['Architect’s reasons', 'Ethics', ''], ['Building regulations', 'Law', '']],
      reality: 'Many engineering disasters — collapsed buildings, falsified emissions tests — involved acts that were legal or undetected at the time but plainly unethical.'
    },
    C: {
      intro: 'Four layers, from the personal to the enforced.',
      math: `<div class="formula">legal × ethical → 4 quadrants &nbsp;&nbsp; outcomes of ethics education: sensitivity · standards · judgement · will-power</div>`,
      diagram: {
        w: 1100, h: 200, title: 'From values to law', desc: 'Values shape morality; ethics examines morality and is codified for professions; law enforces part of morality — four engineering outcomes follow.',
        nodes: [['v', 10, 70, 170, 60, 'Values', 'intrinsic · extrinsic', 'green'], ['m', 230, 70, 180, 60, 'Morality', 'society’s rules', 'blue'], ['e', 460, 10, 190, 56, 'Ethics', 'reasoned examination', 'purple'], ['l', 460, 130, 190, 56, 'Law', 'enforced by authority', 'red'], ['p', 700, 70, 180, 60, 'Professional ethics', 'codes of conduct', 'amber'], ['o', 930, 70, 160, 60, 'Engineer acts', 'sensitive · judged', 'slate']],
        edges: [['v', 'm', ''], ['m', 'e', ''], ['m', 'l', ''], ['e', 'p', ''], ['l', 'p', ''], ['p', 'o', '']]
      },
      legend: [['green', 'Personal'], ['blue', 'Social'], ['purple', 'Reasoned'], ['red', 'Enforced'], ['amber', 'Professional']]
    },
    D: {
      intro: 'Sort values into intrinsic and extrinsic, drop acts into the legal–ethical quadrant, see where ethics and morals clash, and watch situational pressure raise the chance of wrongdoing.',
      whatif: 'Raise the pressure slider: at what point would half of people cut a corner?',
      reality: 'The situational curve is an illustrative logistic model, not a measured law.'
    },
    E: [
      ['Values', 'Intrinsic ends, extrinsic means.', 'What we care about.', 'Stable beliefs', 'Person', 'Priorities', 'Morality.'],
      ['Morality', 'Society’s rules of right and wrong.', 'Shared conduct.', 'Culture, religion', 'Values', 'Norms', 'Ethics.'],
      ['Ethics', 'Rational examination of morality.', 'Why it is right.', 'Codes', 'Norms', 'Reasons', 'Law.'],
      ['Law', 'Rules enforced by authority.', 'Order and sanctions.', 'Parliament, courts', 'Society', 'Legal duties', 'Quadrant.'],
      ['Quadrant', 'Legal × ethical.', 'They differ.', 'Four cases', 'Acts', 'Classification', 'Profession.'],
      ['Professional ethics', 'Personal vs professional.', 'Engineers’ duties.', 'Four outcomes', 'Codes', 'Action', 'Done.']
    ],
    F: [
      { term: 'Values', alias: ['values', 'intrinsic values', 'extrinsic values', 'personal values'], def: 'Stable beliefs about what is important.', purpose: 'Standards for choices.', how: 'Intrinsic (ends) vs extrinsic (means).', example: 'Honesty vs wealth.', related: 'Morality', deep: '<p>“What you do when no one is looking.”</p>' },
      { term: 'Morality', alias: ['morality', 'morals', 'moral'], def: 'A society’s rules of right and wrong conduct.', purpose: 'Shared expectations.', how: 'Shaped by culture, religion, family.', example: 'Keep your promises.', related: 'Ethics', deep: '<p>From Latin moralitas, manner or character.</p>' },
      { term: 'Ethics', alias: ['ethics', 'ethos', 'ethical', 'applied ethics'], def: 'Rational examination of morality.', purpose: 'Explain why acts are right or wrong.', how: 'Theories and codes.', example: 'A code of ethics.', related: 'Law', deep: '<p>From Greek ethos, character.</p>' },
      { term: 'Law', alias: ['law', 'legality', 'legal'], def: 'Rules enforced by an authority.', purpose: 'Regulate conduct.', how: 'Legislated, enforced, adjudicated.', example: 'Bribery is a crime.', related: 'Ethics vs legality', deep: '<p>Not everything unethical is illegal.</p>' },
      { term: 'Ethics vs morals', alias: ['omerta', 'ethics vs morals', 'moral conflict'], def: 'Group codes and personal morals can disagree.', purpose: 'Recognise conflicts.', how: 'Compare code with conscience.', example: 'Omertà; attorney–client privilege.', related: 'Professional ethics', deep: '<p>An ethical code need not be moral.</p>' },
      { term: 'Professional ethics', alias: ['professional ethics', 'personal ethics', 'engineering ethics'], def: 'Principles governing conduct in professional life.', purpose: 'Trust and safety.', how: 'Codified for the whole group.', example: 'A police officer enforcing a law they dislike.', related: 'Codes of ethics', deep: '<p>Four outcomes: sensitivity, standards, judgement, will-power.</p>' },
      { term: 'Situationalism', alias: ['situationalism', 'precautionary principle', 'social responsibility'], def: 'Under the right pressure even ethical people may do wrong.', purpose: 'Why rules and training matter.', how: 'Reduce pressure, add safeguards.', example: 'Ship-it-Friday deadlines.', related: 'Will-power', deep: '<p>The precautionary principle: uncertainty is no excuse to delay protection.</p>' }
    ],
    G: function () {
      const E = VCS.ethfound, c = E.counts(), half = E.situational(5);
      return {
        intro: 'Classify eight acts on the legal–ethical grid.',
        steps: [
          ['Ask two questions', '<div class="calc">Is it legal? Is it ethical?</div>'],
          ['Classify', `<div class="calc">${E.classify().map(x => `${x.act} → ${x.q}`).join('\n')}</div>`],
          ['Count', `<div class="calc">${c.map(([q, n]) => `${q}: ${n}`).join(' · ')}</div>`],
          ['Values', `<div class="calc">intrinsic: ${E.VALUES.filter(v => v[1]).map(v => v[0]).join(', ')}\nextrinsic: ${E.VALUES.filter(v => !v[1]).map(v => v[0]).join(', ')}</div>`],
          ['Pressure', `<div class="calc">situational model at P = 5: p = ${half.toFixed(2)}</div>`]
        ],
        result: '<p>Law and ethics agree in only half of the cases — the other half need ethical judgement, not just legal compliance.</p>',
        interpret: 'Legal compliance is the floor, not the ceiling, of professional conduct.',
        tryit: ['Hiding a defect no regulation covers?', '<div class="calc"><span class="hl">Legal but unethical</span></div>'],
        verify: { counts: c, intrinsic: E.VALUES.filter(v => v[1]).length, half, clash: E.CLASH.filter(c0 => c0[1] !== c0[2]).length }
      };
    },
    H: {
      tables: [
        { title: 'Values, morality, ethics and law', head: ['Term', 'Meaning', 'Example'], rows: VCS.ethfound.LAYERS },
        { title: 'Eastern vs Western ethics', head: ['Aspect', 'Eastern', 'Western'], rows: VCS.ethfound.EAST_WEST }
      ],
      choose: { options: ['Morality', 'Ethics', 'Law'], questions: [['“Keep your promises”', [3, 0, 0], [1, 0, 0], 'A social rule.'], ['The IESL Code of Ethics', [0, 3, 0], [0, 1, 0], 'A professional code.'], ['The Shop and Office Employees Act', [0, 0, 3], [0, 0, 1], 'Enforced by the state.']] }
    },
    I: {
      adv: [['Shared language', 'Clear terms.'], ['Better judgement', 'See dilemmas.'], ['Public trust', 'Safer engineering.'], ['Beyond the law', 'Higher standards.']],
      dis: [['Terms blur', 'Often used interchangeably.'], ['Cultural differences', 'East vs West.'], ['No single answer', 'Dilemmas remain.']],
      lim: [['Laws lag', 'Technology moves faster.'], ['Codes can be wrong', 'Omertà.'], ['Pressure', 'Situationalism.']],
      apps: [['Product release', ''], ['Procurement', ''], ['Consulting', ''], ['Research', '']]
    },
    J: {
      defs: [['Values', `${kw('Stable, long-lasting beliefs')} about what is important to a person or group.`], ['Ethics', `The ${kw('rational, systematic examination of morality')}.`], ['Law', `Rules ${kw('enforced by an authority')} to regulate conduct.`]],
      two: [['Intrinsic vs extrinsic values?', `<p>${kw('Ends vs means')}.</p>`], ['Ethics vs morals?', `<p>${kw('Group code vs personal principles')}.</p>`], ['Four outcomes of ethics education?', `<p>${kw('Sensitivity, standards, judgement, will-power')}.</p>`]],
      five: [['Distinguish values, morality, ethics and law with examples.', '<p>Definitions, examples and how they relate; the legal–ethical quadrant.</p>'], ['Explain with examples how ethics and morals can conflict.', '<p>Omertà; attorney–client privilege.</p>']],
      ten: [['Why should engineers study professional ethics? Discuss their social responsibilities.', '<p>Public reliance on safety; four outcomes; dilemmas (kick-backs, ship-or-not); responsibilities: safety, resources, whistleblowing, sustainability, precautionary principle.</p>']],
      numerical: [['Acts both illegal and unethical in the example set?', '<div class="calc"><span class="hl">2</span></div>'], ['Intrinsic values in the list?', '<div class="calc"><span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Definitions: 4.</li><li>Examples and quadrant: 3.</li><li>Professional relevance: 3.</li></ul>',
      keywords: ['values', 'intrinsic', 'extrinsic', 'morality', 'ethics', 'law', 'Omertà', 'professional ethics', 'situationalism', 'sensitivity', 'judgement', 'will-power', 'precautionary principle']
    },
    K: [
      { t: 'mcq', q: 'Wealth and physical fitness are examples of…', o: ['Extrinsic values', 'Intrinsic values', 'Laws', 'Morals'], a: 0, why: 'Means to other ends.', no: [null, 'Those are ends in themselves.', 'Not enforced rules.', 'Not social rules.'] },
      { t: 'tf', q: 'True or false: every unethical act is also illegal.', a: false, why: 'Hiding an unregulated defect is legal but unethical.' },
      { t: 'mcq', q: 'The Mafia’s code of silence (Omertà) is an example of…', o: ['A group ethic that is immoral', 'A law', 'An intrinsic value', 'Virtue ethics'], a: 0, why: 'Ethical by the group’s code, morally wrong.', no: [null, 'Not enforced by the state.', 'Not a value.', 'A theory.'] },
      { t: 'fill', q: 'The word ethics comes from the Greek word ____, meaning character.', a: ['ethos'], why: 'Ethos.' },
      { t: 'scn', q: 'A citizen publicly criticises flaws in the judiciary and risks contempt of court. Which quadrant?', o: ['Illegal but ethical', 'Legal and ethical', 'Legal but unethical', 'Illegal and unethical'], a: 0, why: 'A public duty that may break a rule.', no: [null, 'It may be illegal.', 'It is ethical.', 'It is ethical.'] },
      { t: 'mcq', q: 'Situationalism says…', o: ['Under the right circumstances even outwardly ethical people are likely to do wrong', 'Nobody is perfect', 'Ethics are only theoretical', 'Everyone always does wrong'], a: 0, why: 'Pressure matters.', no: [null, 'Too vague.', 'Wrong.', 'Wrong.'] },
      { t: 'order', q: 'Order the four outcomes of studying professional ethics, from noticing to acting.', o: ['Sensitivity', 'Standards', 'Judgement', 'Will-power'], why: 'See → know → decide → act.' },
      { t: 'match', q: 'Match.', o: [['Values', 'What matters'], ['Morality', 'Society’s rules'], ['Ethics', 'Reasoned examination'], ['Law', 'Enforced by authority']], why: 'The four layers.' },
      { t: 'mcq', q: 'Western ethics, compared with Eastern, emphasises…', o: ['Rational thought and finding truth', 'Protocol and family respect', 'Good and bad in equilibrium', 'Religious teachings only'], a: 0, why: 'Logic, cause and effect.', no: [null, 'Eastern.', 'Eastern.', 'Eastern basis.'] },
      { t: 'tf', q: 'True or false: personal and professional ethics can clash, as when an officer enforces a law they disagree with.', a: true, why: 'Professional duty can override personal views.' }
    ],
    L: { scenario: 'Explain the difference between values, morality, ethics and law, and why engineers study ethics.', model: '<p>“<b>Values</b> are stable beliefs about what matters — <b>intrinsic</b> ones like honesty are ends in themselves, <b>extrinsic</b> ones like wealth are means. <b>Morality</b> is a society’s rules of right and wrong; <b>ethics</b> is the rational examination of morality, codified in professions as a code of ethics; <b>law</b> is what an authority enforces. They can disagree: due process is legal and ethical, criticising the judiciary may be illegal but ethical, a repressive ban is legal but unethical, and vandalism is neither. Ethics and morals can clash too — <b>Omertà</b> obeys a group code but is immoral. Engineers study ethics because the public relies on them for safety; it builds <b>sensitivity, standards, judgement and will-power</b>, which matter because <b>situationalism</b> shows that pressure leads good people astray. Their <b>social responsibilities</b> include public safety, good use of resources, whistleblowing, sustainability and the <b>precautionary principle</b>.”</p>', checklist: ['Values (intrinsic/extrinsic)', 'Morality', 'Ethics', 'Law', 'Quadrant', 'Ethics vs morals', 'East vs West', 'Professional ethics', 'Four outcomes', 'Social responsibilities'] },
    M: {
      myths: [['Legal means ethical.', 'Law is a floor, not a ceiling.', ''], ['Ethics and morals are identical.', 'Group code vs personal principles.', ''], ['Good people never do wrong.', 'Situationalism.', ''], ['Ethics is only theory.', 'Engineers face real dilemmas.', ''], ['Wealth is an intrinsic value.', 'It is a means.', '']],
      sheet: { def: 'Values → morality → ethics → law.', flow: 'sensitivity → standards → judgement → will-power', points: ['Intrinsic vs extrinsic.', 'Legal × ethical quadrant.', 'Omertà; attorney–client privilege.', 'East vs West.', 'Precautionary principle.'], keywords: ['values', 'morality', 'ethics', 'law', 'situationalism'], formula: 'legal × ethical = 4 cases' }
    }
  });
})();
