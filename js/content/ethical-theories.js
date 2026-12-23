/* VisualCS content — formal ethical theories for engineers: consequentialism (egoistic and universal hedonism, utilitarianism with a stakeholder utility table), deontology (rights and their duties), virtue ethics, Kant’s categorical imperative (universalisability and persons as ends), the golden and silver rules, and the informal quick tests (moral intuition, shushers, mom, TV, market, smell, other person’s shoes) — applied to a payroll release (sections A–M). Simulation: js/viz/ethical-theories.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Release a payroll app on Friday with a rounding bug affecting n of 5 000 payslips.
     Stakeholders [name, people, utility per person under A, B, C] — A ship silently, B ship and disclose with manual corrections, C delay two weeks. */
  const TOTAL = 5000, OPTIONS = ['A: ship silently', 'B: ship and disclose', 'C: delay two weeks'];
  function table(n = 100) {
    return [['Company (manager)', 1, [5, 3, -4]], ['Developers', 8, [0, -1, 0]], ['Employees with wrong payslips', n, [-5, -1, 0]], ['Employees with correct payslips', TOTAL - n, [0.2, 0.2, 0]], ['All employees wait for features', TOTAL, [0, 0, -0.1]]];
  }
  /** Utilitarian total Σ people × utility for each option, and the egoistic view (the manager alone). */
  function utilitarian(n = 100) { const T = table(n); return [0, 1, 2].map(o => +T.reduce((s, r) => s + r[1] * r[2][o], 0).toFixed(4)); }
  const egoist = (n = 100) => table(n)[0][2];
  const argmax = a => a.indexOf(Math.max(...a));
  /** First n at which delaying (C) beats disclosing (B): 995 − 1.2 n < −504. */
  function crossover() { let n = 0; while (n <= TOTAL) { const u = utilitarian(n); if (u[2] > u[1]) return n; n++; } return null; }
  /* Kant, rights, virtue: per option. */
  const KANT = [{ maxim: 'Release known defects without telling users', universal: false, means: true, why: 'If everyone did it, no one could trust any software — the maxim defeats itself; users are used merely as a means to hit the deadline.' }, { maxim: 'Release on time but disclose defects and correct them', universal: true, means: false, why: 'Everyone can follow it and trust survives; users are treated as ends — told the truth and helped.' }, { maxim: 'Delay a release until defects are fixed', universal: true, means: false, why: 'Universalisable, and nobody is deceived; it only costs time.' }];
  const RIGHTS = [['Employees: right to accurate pay information', 'Engineer: duty to disclose known dangers', [true, false, false]], ['Client: right to timely delivery under the contract', 'Firm: duty to deliver as agreed', [false, false, true]], ['Public: right not to be deceived', 'Engineer: duty of honesty', [true, false, false]]];
  const VIRTUE = [['Dishonest', 'Expedient'], ['Honest', 'Responsible', 'Courageous'], ['Prudent', 'Careful']];
  /** Verdicts of each framework (index of best option). */
  function verdicts(n = 100) {
    const u = utilitarian(n), rv = [0, 1, 2].map(o => RIGHTS.filter(r => r[2][o]).length), kant = KANT.map(k => k.universal && !k.means);
    const minR = Math.min(...rv);
    return { utilitarian: argmax(u), egoist: argmax(egoist(n)), rights: rv.map((v, o) => v === minR ? o : -1).filter(o => o >= 0), kant: kant.map((ok, o) => ok ? o : -1).filter(o => o >= 0), virtue: [1], u, rv };
  }
  const THEORIES = [['Consequentialism (teleology)', 'Judge acts by their consequences', 'Egoistic hedonism (best for me); universal hedonism (best for others); utilitarianism (greatest happiness for the greatest number) — widely used'], ['Deontology', 'Judge acts by rights and duties', 'Which rights are abridged, which duties neglected? Every right carries a duty'], ['Virtue ethics', 'What would a virtuous person do?', 'Honesty, courage, prudence, justice'], ['Kant’s categorical imperative', 'Universal law; persons as ends', '1st: act only on maxims you could will to be universal laws; 2nd: treat people never merely as means'], ['Golden rule', 'Treat others as you wish to be treated', 'Silver rule (negative form): do not treat others as you would not wish to be treated']];
  const QUICK = [['Moral intuition', 'What is my first reaction?'], ['Shushers', 'Would I want it hushed up?'], ['Mom', 'Would I tell my mother?'], ['TV', 'Would I be happy to see it on the news?'], ['Market', 'Does it build my personal brand?'], ['Smell', 'Does the situation smell bad?'], ['Other person’s shoes', 'How would I feel in their place?']];
  /** Quick tests on option A: true = passes. */
  const QUICK_A = [false, false, false, false, false, false, false];
  VCS.eththeory = { TOTAL, OPTIONS, table, utilitarian, egoist, argmax, crossover, KANT, RIGHTS, VIRTUE, verdicts, THEORIES, QUICK, QUICK_A };

  VCS.defineTopic('ethical-theories', {
    tagline: 'Judge an act by its <b>consequences</b> (utilitarianism), by the <b>rights and duties</b> it respects (deontology), by the <b>character</b> it shows (virtue), or by whether it could be a <b>universal law</b> that treats people as ends (Kant) — and use quick tests when time is short.',
    A: {
      what: 'Formal ethical theories give engineers structured ways to reason about dilemmas. Consequentialist (teleological) theories judge an act by its outcomes. Hedonism comes in two forms: egoistic (what is best for me) and universal (what is best for others) — rarely used for ethical decisions. Utilitarianism (Bentham, Mill) chooses the act that produces the greatest happiness for the greatest number; it is widely used because it can be quantified: list every stakeholder group, estimate the number of people and the gain or loss to each, multiply and add, and pick the largest total. Its weaknesses are that consequences are uncertain, utilities are hard to measure and compare, and a large total can hide serious harm to a minority. Deontological (duty-based) theories judge acts by whether they respect rights and fulfil duties, whatever the consequences: human rights, children’s rights, animal rights; every right has a corresponding duty — ask which rights are abridged and which duties neglected. Virtue ethics (Aristotle) asks what a virtuous person — honest, courageous, prudent, just — would do in this situation, focusing on character rather than rules or outcomes. Kant’s categorical imperative has two formulations. The first: act only on maxims (rules) that you could at the same time will to be universal laws. Test a maxim by universalising it: “I may make promises intending to break them” becomes “everyone may break promises”, and then no promise would be believed — the maxim defeats itself, so the act is wrong. “I may break rules as long as nobody is hurt” universalised leads to chaos — also wrong. The second: treat yourself and others always as ends in themselves and never merely as means to an end — respect and fairness for every person. The golden rule says treat others as you would like to be treated; its negative form, the silver rule, says do not treat others in ways you would not like to be treated. A good ethical theory supports persuasive, logical arguments that others can examine. When there is no time for formal analysis, informal quick tests help: moral intuition (first reaction), the shushers test (would I want it hushed up? — “we are releasing buggy software, but don’t tell anyone”), the mom test (would I tell my mother?), the TV test (would I be happy to see it on the news?), the market test (does it build my personal brand?), the smell test (does it smell bad?) and the other person’s shoes test (reverse roles). Different theories can give different answers — egoism might favour shipping a buggy release silently, while utilitarianism, rights, Kant and virtue all favour disclosure — and where they agree, the decision is strongly defensible.',
      why: 'Theories turn gut feelings into arguments that can be defended in a review, a disciplinary hearing or a court. Exams ask you to define each theory, apply them to a case and compare their verdicts.',
      problem: 'Decide what is right when options have mixed consequences, rights conflict and people disagree.',
      where: 'Release decisions, safety trade-offs, data use, layoffs, procurement, research ethics.',
      happens: 'Quick tests flag a problem → consequences: tabulate stakeholders’ utilities → rights and duties: list what each option abridges → Kant: universalise the maxim, check people are not used merely as means → virtue: what would an honest, prudent engineer do → compare verdicts.',
      model: '<b>Four lenses on one camera:</b> a wide lens shows everyone affected (utilitarian), a macro lens shows each person’s rights (deontology), a mirror shows your character (virtue), and a stress-test shows what happens if everyone did it (Kant).',
      outcomes: ['Define consequentialism, hedonism and utilitarianism, and compute a utilitarian table.', 'Apply deontology by pairing rights with duties.', 'State and apply both formulations of Kant’s categorical imperative.', 'Describe virtue ethics and the golden and silver rules.', 'Use the informal quick tests and compare frameworks’ verdicts.']
    },
    B: {
      title: 'The Friday payroll release',
      story: 'A payroll system for a client with 5 000 employees is due on Friday. Testing finds a rounding bug that will make 100 payslips wrong. Option A ships silently; option B ships but tells the client and corrects the 100 payslips by hand; option C delays two weeks. The utilitarian table: A gives the manager +5, wrongly paid employees 100 × −5 = −500 and the other 4 900 employees +0.2 each for new features (+980), a total of +485. B gives the manager +3, the eight developers −1 each for weekend corrections (−8), the wrongly paid −1 each (−100) and the rest +980: +875. C gives the manager −4 and all 5 000 employees −0.1 each for waiting: −504. Utilitarianism picks B. An egoistic manager would pick A (+5). Rights: A abridges employees’ right to accurate pay information and the public’s right not to be deceived; C abridges only the client’s right to timely delivery; B abridges none. Kant: “release known defects without telling users” cannot be universalised — no software would be trusted — and it uses users merely as means; B and C pass. Virtue: B is honest, responsible and courageous. Every framework except egoism agrees on B. And if the bug affected 1 250 payslips or more, the utilitarian total would switch to delaying.',
      life: [['🧮', 'Cost–benefit analysis', 'Utilitarian.'], ['📜', 'A bill of rights', 'Deontology.'], ['🦸', 'Role models', 'Virtue.'], ['🌍', '“What if everyone did that?”', 'Kant.'], ['📺', '“Would you say it on TV?”', 'Quick test.']],
      tech: [['Utilitarianism', 'Σ people × utility', ''], ['Deontology', 'Rights ↔ duties', ''], ['Virtue ethics', 'Character', ''], ['Categorical imperative', 'Universal, ends', ''], ['Quick tests', 'Seven checks', '']],
      map: [['Wide lens', 'Utilitarian', ''], ['Macro lens', 'Rights', ''], ['Mirror', 'Virtue', ''], ['Stress test', 'Kant', '']],
      reality: 'Safety regulators use utilitarian cost–benefit analysis but cap it with rights-based rules — no amount of benefit justifies deliberately deceiving the public.'
    },
    C: {
      intro: 'Each theory asks a different question of the same options.',
      math: `<div class="formula">U(option) = Σ<sub>stakeholders</sub> people × utility per person &nbsp;&nbsp; choose argmax U</div>
        <div class="formula" style="font-size:1rem">Kant 1: could the maxim be a universal law? &nbsp;&nbsp; Kant 2: is anyone used merely as a means?</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Four lenses on one decision', desc: 'Options are examined by consequences, rights and duties, Kant’s imperative and virtue; agreement makes a defensible decision.',
        nodes: [['o', 10, 70, 160, 60, 'Options', 'A · B · C', 'slate'], ['u', 230, 0, 200, 46, 'Consequences', 'Σ people × utility', 'blue'], ['r', 230, 52, 200, 46, 'Rights & duties', 'abridged? neglected?', 'amber'], ['k', 230, 104, 200, 46, 'Kant', 'universal? ends?', 'purple'], ['v', 230, 156, 200, 42, 'Virtue', 'honest? prudent?', 'green'], ['c', 500, 70, 200, 60, 'Compare verdicts', 'agreement?', 'red'], ['d', 760, 70, 200, 60, 'Defensible decision', 'arguments', 'slate']],
        edges: [['o', 'u', ''], ['o', 'r', ''], ['o', 'k', ''], ['o', 'v', ''], ['u', 'c', ''], ['r', 'c', ''], ['k', 'c', ''], ['v', 'c', ''], ['c', 'd', '']]
      },
      legend: [['blue', 'Consequentialist'], ['amber', 'Deontological'], ['purple', 'Kantian'], ['green', 'Virtue'], ['red', 'Synthesis']]
    },
    D: {
      intro: 'Build the utilitarian table for three release options, compare the egoist’s choice, check rights, universalise each maxim with Kant, and run the quick tests.',
      whatif: 'Increase the number of wrong payslips: at what point does delaying beat disclosing?',
      reality: 'Utilities here are illustrative scores — the point is the method, not the numbers.'
    },
    E: [
      ['Consequentialism', 'Outcomes matter.', 'Greatest good.', 'Hedonism, utilitarianism', 'Options', 'Utility totals', 'Rights.'],
      ['Deontology', 'Rights and duties.', 'Respect persons.', 'Right ↔ duty', 'Stakeholders', 'Violations', 'Kant.'],
      ['Kant', 'Universal law; ends not means.', 'Consistency.', 'Two formulations', 'Maxims', 'Pass/fail', 'Virtue.'],
      ['Virtue ethics', 'Character.', 'Good people.', 'Virtues', 'Agent', 'Example', 'Golden rule.'],
      ['Golden and silver rules', 'Reciprocity.', 'Fair treatment.', 'Positive/negative', 'Others', 'Check', 'Quick tests.'],
      ['Quick tests', 'Intuition, shushers, mom, TV…', 'Fast screening.', 'Seven tests', 'Situation', 'Flag', 'Done.']
    ],
    F: [
      { term: 'Utilitarianism', alias: ['utilitarianism', 'utilitarian', 'consequentialism', 'teleology', 'greatest happiness', 'bentham', 'mill'], def: 'Choose the act giving the greatest happiness for the greatest number.', purpose: 'Weigh outcomes.', how: 'Σ people × utility.', example: 'B scores +875.', related: 'Hedonism', deep: '<p>Can sacrifice a minority for a large total.</p>' },
      { term: 'Hedonism', alias: ['hedonism', 'egoistic hedonism', 'universal hedonism', 'egoism'], def: 'Pleasure as the good — for me (egoistic) or for others (universal).', purpose: 'A consequentialist variant.', how: 'Count only the chosen beneficiaries.', example: 'The manager prefers A.', related: 'Utilitarianism', deep: '<p>Rarely used for ethical decisions.</p>' },
      { term: 'Deontology', alias: ['deontology', 'deontological', 'rights and duties', 'duty ethics'], def: 'Judge acts by rights and duties, regardless of outcomes.', purpose: 'Protect persons.', how: 'Every right has a duty.', example: 'Right to accurate pay ↔ duty to disclose.', related: 'Kant', deep: '<p>Conflicts arise when rights collide.</p>' },
      { term: 'Categorical imperative', alias: ['kant', 'categorical imperative', 'universal law', 'universalisability', 'ends not means'], def: 'Act only on universalisable maxims; treat people as ends.', purpose: 'Consistency and respect.', how: 'Universalise the maxim; check means/ends.', example: 'Lying promises defeat themselves.', related: 'Deontology', deep: '<p>Two formulations.</p>' },
      { term: 'Virtue ethics', alias: ['virtue ethics', 'virtue', 'aristotle', 'character'], def: 'Do what a virtuous person would do.', purpose: 'Character-based ethics.', how: 'Honesty, courage, prudence, justice.', example: 'Disclose the bug.', related: 'Golden rule', deep: '<p>Focuses on the agent, not the act.</p>' },
      { term: 'Golden rule', alias: ['golden rule', 'silver rule', 'reciprocity'], def: 'Treat others as you would like to be treated.', purpose: 'Fairness.', how: 'Reverse roles.', example: 'Would I accept a wrong payslip?', related: 'Quick tests', deep: '<p>The silver rule is the negative form.</p>' },
      { term: 'Quick ethical tests', alias: ['quick tests', 'shushers test', 'mom test', 'tv test', 'smell test', 'market test', 'moral intuition'], def: 'Informal checks for fast decisions.', purpose: 'Screen options.', how: 'Seven questions.', example: '“Don’t tell anyone” fails the shushers test.', related: 'Kallman–Grillo', deep: '<p>Useful flags, not full analysis.</p>' }
    ],
    G: function () {
      const T = VCS.eththeory, u = T.utilitarian(100), v = T.verdicts(100), x = T.crossover();
      return {
        intro: 'Four frameworks on the payroll release with 100 wrong payslips.',
        steps: [
          ['Utility table', `<div class="calc">${T.table(100).map(r => `${r[0]} (${r[1]}): ${r[2].join(' / ')}`).join('\n')}</div>`],
          ['Totals', `<div class="calc">A ${u[0]} · B ${u[1]} · C ${u[2]} → utilitarian picks ${T.OPTIONS[v.utilitarian]}\negoist (manager) picks ${T.OPTIONS[v.egoist]}</div>`],
          ['Rights abridged', `<div class="calc">A ${v.rv[0]} · B ${v.rv[1]} · C ${v.rv[2]}</div>`],
          ['Kant', `<div class="calc">${T.KANT.map((k, o) => `${'ABC'[o]}: universal ${k.universal ? '✓' : '✗'}, ends ${k.means ? '✗' : '✓'}`).join('\n')}</div>`],
          ['Sensitivity', `<div class="calc">delay beats disclosure from n = <span class="hl">${x}</span> wrong payslips</div>`]
        ],
        result: '<p>Utilitarianism, rights, Kant and virtue all favour B — a strongly defensible decision; only egoism prefers A.</p>',
        interpret: 'When frameworks agree, the decision is robust; when they differ, you must argue which consideration takes precedence.',
        tryit: ['With 2 000 wrong payslips, what does utilitarianism choose?', `<div class="calc">A ${T.utilitarian(2000)[0]} · B ${T.utilitarian(2000)[1]} · C ${T.utilitarian(2000)[2]} → <span class="hl">${T.OPTIONS[T.argmax(T.utilitarian(2000))]}</span></div>`],
        verify: { u, egoist: v.egoist, util: v.utilitarian, rv: v.rv, x, u2000: T.utilitarian(2000) }
      };
    },
    H: {
      tables: [
        { title: 'Formal ethical theories', head: ['Theory', 'Core question', 'Details'], rows: VCS.eththeory.THEORIES },
        { title: 'Informal quick tests', head: ['Test', 'Question'], rows: VCS.eththeory.QUICK }
      ],
      choose: { options: ['Utilitarianism', 'Deontology', 'Kant'], questions: [['“What gives the most benefit overall?”', [3, 0, 0], [1, 0, 0], 'Consequences.'], ['“Which rights are violated?”', [0, 3, 0], [0, 1, 0], 'Rights and duties.'], ['“What if everyone did this?”', [0, 0, 3], [0, 0, 1], 'Universalisability.']] }
    },
    I: {
      adv: [['Structured reasoning', 'Defensible arguments.'], ['Multiple views', 'Catch blind spots.'], ['Quantifiable', 'Utilitarian tables.'], ['Respect for persons', 'Rights and Kant.']],
      dis: [['Disagreement', 'Theories can conflict.'], ['Measurement', 'Utilities are subjective.'], ['Rigidity', 'Duties can clash.']],
      lim: [['Uncertain outcomes', 'Consequences unknown.'], ['Minority harm', 'Utilitarian totals hide it.'], ['Vague virtues', 'Hard to apply precisely.']],
      apps: [['Release decisions', ''], ['Safety trade-offs', ''], ['Data use', ''], ['Research ethics', '']]
    },
    J: {
      defs: [['Utilitarianism', `Choose the act producing the ${kw('greatest happiness for the greatest number')}.`], ['Categorical imperative (1st)', `Act only on maxims you could ${kw('will to be universal laws')}.`], ['Deontology', `Judging acts by the ${kw('rights and duties')} they respect.`]],
      two: [['Egoistic vs universal hedonism?', `<p>${kw('Best for me vs best for others')}.</p>`], ['Kant’s second formulation?', `<p>Treat people ${kw('as ends, never merely as means')}.</p>`], ['Silver rule?', `<p>${kw('Do not treat others as you would not want to be treated')}.</p>`]],
      five: [['Explain Kant’s categorical imperative with an example.', '<p>Universalise “I may make lying promises” → no promise believed → self-defeating; second formulation: ends not means.</p>'], ['Compare consequentialist and deontological theories.', '<p>Outcomes vs rights and duties; strengths and weaknesses.</p>']],
      ten: [['Apply four ethical theories to a release decision and recommend an action.', '<p>Utility table, rights abridged, Kant tests, virtue; compare verdicts; recommend the option most frameworks support.</p>']],
      numerical: [['Utilitarian total for B (100 wrong)?', '<div class="calc">3 − 8 − 100 + 980 = <span class="hl">875</span></div>'], ['Crossover n?', '<div class="calc">995 − 1.2n < −504 → <span class="hl">n = 1250</span></div>']],
      marks: '<ul class="mb-0"><li>Theories defined: 4.</li><li>Application: 4.</li><li>Comparison: 2.</li></ul>',
      keywords: ['consequentialism', 'hedonism', 'utilitarianism', 'deontology', 'rights', 'duties', 'virtue ethics', 'categorical imperative', 'universal law', 'ends not means', 'golden rule', 'silver rule', 'shushers test', 'TV test']
    },
    K: [
      { t: 'mcq', q: 'Which theory asks “what gives the greatest happiness for the greatest number?”', o: ['Utilitarianism', 'Deontology', 'Virtue ethics', 'Egoism'], a: 0, why: 'Consequentialist.', no: [null, 'Rights.', 'Character.', 'Only me.'] },
      { t: 'num', q: 'Utilitarian total for option A (100 wrong payslips): 5 + 0 − 500 + 980 = ?', a: 485, tol: 0.01, why: 'Σ people × utility.' },
      { t: 'tf', q: 'True or false: Kant’s first formulation asks whether a maxim could be willed as a universal law.', a: true, why: 'Universalisability.' },
      { t: 'mcq', q: 'Advising someone who cannot sing not to enter a live audition (to spare them humiliation) is best described as…', o: ['Consequentialism', 'Deontology', 'Kant’s first formulation', 'Egoism'], a: 0, why: 'Judged by its outcome.', no: [null, 'Not about rights.', 'Not universalising.', 'Not self-interest.'] },
      { t: 'fill', q: 'The negative form of the golden rule is the ____ rule.', a: ['silver'], why: 'Do not treat others as you would not wish.' },
      { t: 'scn', q: '“We are releasing buggy software — but don’t tell anyone.” Which quick test fails most obviously?', o: ['Shushers test', 'Market test', 'Golden rule', 'Utilitarian test'], a: 0, why: 'Wanting it hushed is a red flag.', no: [null, 'Possible, but less direct.', 'Not a quick test here.', 'Not a quick test.'] },
      { t: 'mcq', q: 'In deontology, every right has a corresponding…', o: ['Duty', 'Utility', 'Virtue', 'Law'], a: 0, why: 'Rights and duties pair.', no: [null, 'Consequentialist.', 'Character.', 'Not necessarily.'] },
      { t: 'order', q: 'Order the steps of a utilitarian analysis.', o: ['List stakeholders', 'Estimate people and utility per person', 'Multiply and sum per option', 'Choose the largest total'], why: 'Tabulate then choose.' },
      { t: 'match', q: 'Match.', o: [['Utilitarianism', 'Greatest good'], ['Deontology', 'Rights and duties'], ['Virtue ethics', 'Character'], ['Kant', 'Universal law']], why: 'Four theories.' },
      { t: 'num', q: 'Smallest number of wrong payslips at which delaying beats disclosing (995 − 1.2n < −504)?', a: 1250, tol: 0, why: 'n > 1249.17.' }
    ],
    L: { scenario: 'Explain the main ethical theories and apply them to a decision.', model: '<p>“<b>Consequentialism</b> judges acts by outcomes: <b>egoistic hedonism</b> asks what is best for me, <b>utilitarianism</b> what gives the greatest happiness for the greatest number — I tabulate stakeholders, people and utilities and pick the largest total. <b>Deontology</b> judges by <b>rights and duties</b>; every right has a duty. <b>Kant’s categorical imperative</b>: act only on maxims you could will as <b>universal laws</b> — lying promises defeat themselves — and treat people as <b>ends, never merely as means</b>. <b>Virtue ethics</b> asks what an honest, prudent person would do; the <b>golden rule</b> asks us to treat others as we would wish. Quick tests — intuition, shushers, mom, TV, market, smell, other person’s shoes — flag problems fast. For a payroll release with a known bug, utilitarianism (+875), rights, Kant and virtue all favour shipping with disclosure, while only egoism favours silence — so disclosure is the defensible decision.”</p>', checklist: ['Consequentialism', 'Hedonism', 'Utilitarian table', 'Deontology', 'Rights↔duties', 'Kant 1', 'Kant 2', 'Virtue', 'Golden/silver', 'Quick tests', 'Compare verdicts'] },
    M: {
      myths: [['Utilitarianism always protects everyone.', 'It can sacrifice a minority.', ''], ['Kant only cares about outcomes.', 'Kant ignores outcomes.', ''], ['Theories always agree.', 'Egoism often disagrees.', ''], ['Quick tests are full analysis.', 'They are flags.', ''], ['Rights never conflict.', 'They often do.', '']],
      sheet: { def: 'Consequences, duties, character, universal law.', flow: 'quick tests → utility table → rights → Kant → virtue → compare', points: ['U = Σ people × utility.', 'Right ↔ duty.', 'Universalise the maxim.', 'Ends not means.', 'Seven quick tests.'], keywords: ['utilitarianism', 'deontology', 'Kant', 'virtue', 'golden rule'], formula: 'argmax Σ n·u' }
    }
  });
})();
