/* VisualCS content — ethical decision-making: defensible vs correct decisions, three approaches (quick tests, ethical frameworks, codes), the Kallman and Grillo four-step process (facts and stakeholders, isolate the dilemma, analyse by consequences A–F, rights and duties G, Kant H–P, decide and plan), the Santa Clara five approaches, and the NSPE fire-investigation confidentiality case with an urgency sensitivity (sections A–M). Simulation: js/viz/ethical-decision-making.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Step 1: facts [fact, raises an ethical issue?]. */
  const FACTS = [['A building fire killed and injured several people', false], ['Lawyer X hired Engineer A to carry out a forensic investigation', false], ['The report found building materials that did not meet safety standards', true], ['Client Y settled privately with the building owner and the materials manufacturers', false], ['The court approved the settlement', true], ['The settlement orders Engineer A not to reveal the report', true], ['Engineer A believes the findings matter for public safety', true], ['There is no evidence of urgent or imminent danger to the public', true]];
  const STAKEHOLDERS = ['Engineer A', 'Client Y', 'Lawyer X', 'Manufacturers', 'Court', 'Public', 'Profession'];
  const DILEMMA = 'Should Engineer A disclose the forensic report despite the court-approved confidentiality settlement?';
  /** Step 3(i): harm and benefit (0–3) to each stakeholder if A discloses (do) or keeps confidential (not). Urgency u = 0…3 raises the public's stake. */
  function conseq(u = 0) {
    const harmDo = [3, 2, 2, 2, 2, 0, 0], benDo = [0, 0, 0, 0, 0, 2 + 2 * u, 1], harmNot = [0, 0, 0, 0, 0, 1 + 3 * u, 0], benNot = [1, 2, 1, 1, 2, 0, 0];
    const s = a => a.reduce((x, y) => x + y, 0);
    const H = { do: s(harmDo), not: s(harmNot) }, B = { do: s(benDo), not: s(benNot) };
    return { harmDo, benDo, harmNot, benNot, H, B, net: { do: B.do - H.do, not: B.not - H.not } };
  }
  /* Step 3(ii): rights abridged by each alternative [right, duty, do?, not?]. */
  const RIGHTS = [['Client Y: confidentiality of the settlement', 'Engineer A: act as a faithful agent (IESL 6, NSPE III.4)', true, false], ['Court: authority of its orders', 'Everyone: respect the law (IESL 1)', true, false], ['Public: information about safety risks', 'Engineer A: hold public safety paramount (IESL 1, NSPE II.1)', false, true]];
  /* Step 3(iii): Kant questions H–P with the preferred alternative. */
  const KANT = [['H/I', 'Who is treated with disrespect?', 'Disclosing breaks a promise to Client Y; keeping it leaves the public uninformed but not deceived.', 'not'], ['K/L', 'Who is treated unlike others?', 'Disclosure singles out Client Y from every other client whose work is confidential.', 'not'], ['N/O', 'What if everyone did it?', 'If every engineer broke confidential settlements, no client could hire forensic engineers; if none ever disclosed even imminent dangers, people would die. The universal rule: keep confidence unless harm is imminent.', 'not']];
  /** Step 4: tally the letters and decide; urgency 3 (imminent danger) overrides confidentiality. */
  function decide(u = 0) {
    const c = conseq(u), vote = [], add = (l, w) => vote.push([l, w]);
    add('A–C least harm', c.H.do < c.H.not ? 'do' : c.H.not < c.H.do ? 'not' : 'tie');
    add('D–F most benefit', c.B.do > c.B.not ? 'do' : c.B.not > c.B.do ? 'not' : 'tie');
    add('Net benefit', c.net.do > c.net.not ? 'do' : 'not');
    const rDo = RIGHTS.filter(r => r[2]).length, rNot = RIGHTS.filter(r => r[3]).length;
    add('G rights', u >= 3 ? 'do' : rDo < rNot ? 'do' : 'not');
    KANT.forEach(k => add(k[0], u >= 3 && k[0] === 'N/O' ? 'do' : k[3]));
    const nDo = vote.filter(v => v[1] === 'do').length, nNot = vote.filter(v => v[1] === 'not').length;
    return { vote, nDo, nNot, choice: nDo > nNot ? 'disclose' : 'keep confidential', net: c.net };
  }
  /** Smallest urgency at which the net-benefit lens favours disclosure: 2u − 8 > 6 − 3u. */
  function flip() { for (let u = 0; u <= 3; u++) { const c = conseq(u); if (c.net.do > c.net.not) return u; } return null; }
  const STEPS = [['1. Facts', 'List and number the relevant facts; mark which raise ethical issues; list the stakeholders'], ['2. Dilemma', 'State the major dilemma as “Should someone do or not do something?”'], ['3. Analyse', 'Consequences (A–F harms and benefits), rights and duties (G), Kant’s imperative (H–P)'], ['4. Decide and plan', 'Make a defensible decision citing the letters; steps to implement; effect on stakeholders; long-term changes; what should have happened at the pivot point']];
  const SANTA_CLARA = [['Utilitarian', 'Greatest good, greatest welfare'], ['Rights', 'Legitimate rights of those affected and duties of the actors'], ['Fairness or justice', 'Treat equals equally; differences only for legitimate reasons'], ['Virtue', 'Consistent with recognised virtues'], ['Common good', 'Is the good of the whole community served?']];
  const PLAN = ['Keep the report confidential as the court ordered', 'Publish general research on the material-safety issue without identifying the case', 'Notify the standards body if evidence of imminent danger appears', 'Propose that future engagement letters include a public-safety carve-out (the pivot point)'];
  VCS.kallman = { FACTS, STAKEHOLDERS, DILEMMA, conseq, RIGHTS, KANT, decide, flip, STEPS, SANTA_CLARA, PLAN };

  VCS.defineTopic('ethical-decision-making', {
    tagline: 'An ethical dilemma rarely has a <b>correct</b> answer, but it can have a <b>defensible</b> one: list the facts, isolate the dilemma, analyse it by <b>consequences, rights and Kant</b>, then decide and plan — the <b>Kallman–Grillo four-step process</b>.',
    A: {
      what: 'In an ethical dilemma both outcomes may have some good and some bad, so there may be no correct decision. What we strive for is a defensible decision: one based on sound reasoning that can be defended in any forum — a board, a court, the press. There are three approaches to ethical decision-making: quick informal tests (moral intuition, shushers, mom, TV, market, smell, other person’s shoes); fundamental analysis using ethical frameworks; and pre-canned guidance from codes of ethics and conduct. Kallman and Grillo’s four-step process (Ethical Decision Making and Information Technology) turns the frameworks into a procedure. Step 1 — list and understand the facts: list and number the relevant facts, note which raise an ethical issue, and list the stakeholders. Step 2 — isolate the major ethical dilemma: state it in the form “Should someone do or not do something?”; just state it, without judging. Step 3 — analyse the ethicality of both alternatives. (i) Consequentialism: A, if the action is done, who will be harmed? B, if it is not done, who will be harmed? C, which alternative results in least harm? D, if done, who will benefit? E, if not done, who will benefit? F, which gives the maximum benefit? (ii) Rights and duties: G, what rights may be abridged and what duties neglected — list each right with its corresponding duty. (iii) Kant’s categorical imperative: H and I, who is treated with disrespect if the action is or is not done? J, which is preferable? K and L, who is treated unlike others? M, which is preferable? N and O, are there benefits if everyone did the action, or if nobody did? P, which is preferable? Step 4 — make the decision and plan the implementation: A, make a defensible decision based on step 3, citing the letters that best support it and arguing which rights and duties take precedence where they conflict; B, list the specific steps to implement it; C, show how the major stakeholders are affected; D, propose long-term political, legal, technical, societal or organisational changes that would prevent the problem; E, say what should have been done at the pivot point to avoid the dilemma. The Santa Clara University framework asks five similar questions: the utilitarian approach (greatest good), the rights approach (rights of those affected, duties of the actors), the fairness or justice approach (are all treated equally, or differently only for legitimate reasons?), the virtue approach and the common-good approach. A classic case (NSPE Board of Ethical Review, “Confidentiality — fire investigation”): Engineer A, hired by Lawyer X for Client Y after a deadly fire, finds substandard building materials; Client Y then settles privately and the court orders the report kept confidential. Engineer A worries about the public. Conflicts between code provisions — here public safety (NSPE II.1, IESL 1) against confidentiality to clients (NSPE III.4, IESL 6, 5.7) — are common, and both values are vital to the profession. The Board noted that the confidentiality comes from a court-approved settlement and that there was no evidence of urgent or imminent harm, and concluded that Engineer A must keep the report confidential but may pursue a reasonable middle path: further research that explains the technical concerns without revealing identifiable facts of the case. Had the danger been imminent, NSPE II.1.a would require notifying the appropriate authority.',
      why: 'Engineers are key decision-makers — managers, consultants, designers — and will face dilemmas such as kick-backs, shipping untested products and confidentiality versus safety. A clear procedure produces decisions you can explain and defend. Exams and assignments ask you to apply the four steps to a case.',
      problem: 'Reach and justify a decision when obligations conflict and every option has costs.',
      where: 'Consulting confidentiality, safety reporting, conflicts of interest, release decisions, whistleblowing, procurement.',
      happens: 'Facts and stakeholders → one-sentence dilemma → harms and benefits, rights and duties, Kant tests → decision citing letters → implementation steps, stakeholder effects, long-term changes, pivot point.',
      model: '<b>A court case in your head:</b> step 1 gathers evidence, step 2 frames the charge, step 3 hears three expert witnesses (consequences, rights, Kant), step 4 delivers a reasoned judgement and recommendations.',
      outcomes: ['Distinguish defensible from correct decisions and name three approaches.', 'Apply all four Kallman–Grillo steps with the A–P questions.', 'Use the Santa Clara five approaches.', 'Resolve a confidentiality-versus-public-safety conflict with codes of ethics.', 'Propose implementation steps, long-term changes and the pivot point.']
    },
    B: {
      title: 'The fire investigation',
      story: 'Step 1: eight facts, five of which raise ethical issues — substandard materials, a court-approved settlement, a confidentiality order, the engineer’s concern for the public and the absence of imminent danger. Seven stakeholders: Engineer A, Client Y, Lawyer X, the manufacturers, the court, the public and the profession. Step 2: “Should Engineer A disclose the report despite the court-approved settlement?” Step 3: disclosing harms Engineer A (contempt of court, 3), Client Y, Lawyer X, the manufacturers and the court (2 each) — 11 in all — and benefits the public (2) and the profession (1) — 3. Keeping it confidential harms the public (1, as danger is not imminent) and benefits five stakeholders by 7. Least harm and most benefit both favour confidentiality; net benefit is −8 for disclosure and +6 for confidentiality. Rights: disclosure abridges Client Y’s confidentiality and the court’s authority; confidentiality abridges the public’s right to information. Kant: disclosure breaks a promise and singles out one client, and “break confidential settlements whenever you are worried” cannot be universalised. Step 4: keep the report confidential (all seven lenses agree), publish general research on the materials issue without identifying the case, alert the standards body if imminent danger appears, and propose public-safety carve-outs in future engagement letters — the pivot point. If the danger were imminent (urgency 3), the public’s net benefit flips the decision to notifying the authority, exactly as NSPE II.1.a requires.',
      life: [['⚖️', 'A judge’s reasoned verdict', 'Defensible.'], ['🩺', 'A medical ethics board', 'Frameworks.'], ['🏗️', 'An inquiry after a collapse', 'Pivot point.'], ['📋', 'A safety case', 'Facts first.'], ['🗞️', 'Press scrutiny', 'TV test.']],
      tech: [['Step 1', 'Facts, stakeholders', ''], ['Step 2', 'Dilemma', ''], ['Step 3', 'A–P analysis', ''], ['Step 4', 'Decide, plan', ''], ['Santa Clara', 'Five approaches', '']],
      map: [['Evidence', 'Facts', ''], ['Charge', 'Dilemma', ''], ['Witnesses', 'Three lenses', ''], ['Judgement', 'Decision', '']],
      reality: 'The NSPE Board of Ethical Review publishes hundreds of such cases; its reasoning follows the same pattern of facts, conflicting code provisions and a defensible middle path.'
    },
    C: {
      intro: 'Four steps, three lenses inside step 3.',
      math: `<div class="formula">harm(do) = 11 vs harm(not) = 1 + 3u &nbsp;&nbsp; benefit(do) = 3 + 2u vs benefit(not) = 7 &nbsp;&nbsp; u = urgency 0…3</div>
        <div class="formula" style="font-size:1rem">net(do) = 2u − 8 &nbsp;&nbsp; net(not) = 6 − 3u &nbsp;&nbsp; disclose when 5u > 14 → u = 3 (imminent)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Kallman and Grillo’s four steps', desc: 'Facts and stakeholders lead to a dilemma, analysed by consequences, rights and Kant, then a defensible decision and plan.',
        nodes: [['f', 10, 70, 170, 60, '1 Facts', 'stakeholders', 'slate'], ['d', 230, 70, 170, 60, '2 Dilemma', 'do or not do?', 'blue'], ['c', 450, 0, 200, 50, '3(i) Consequences', 'A–F', 'green'], ['r', 450, 75, 200, 50, '3(ii) Rights & duties', 'G', 'amber'], ['k', 450, 150, 200, 50, '3(iii) Kant', 'H–P', 'purple'], ['dec', 710, 70, 180, 60, '4 Decide', 'cite letters', 'red'], ['p', 940, 70, 150, 60, 'Plan', 'pivot point', 'slate']],
        edges: [['f', 'd', ''], ['d', 'c', ''], ['d', 'r', ''], ['d', 'k', ''], ['c', 'dec', ''], ['r', 'dec', ''], ['k', 'dec', ''], ['dec', 'p', '']]
      },
      legend: [['blue', 'Dilemma'], ['green', 'Consequences'], ['amber', 'Rights'], ['purple', 'Kant'], ['red', 'Decision']]
    },
    D: {
      intro: 'Work through the fire-investigation case: facts, dilemma, harm and benefit tables, rights, Kant, the vote of the lenses and the plan — then raise the urgency of the danger.',
      whatif: 'Set urgency to 3 (imminent danger): which lenses change their vote?',
      reality: 'Scores are illustrative judgements; the Board’s conclusion (keep confidential, research a middle path) is the published one.'
    },
    E: [
      ['Defensible decision', 'Sound reasoning, defendable anywhere.', 'No “correct” answer.', 'Arguments', 'Dilemma', 'Decision', 'Approaches.'],
      ['Three approaches', 'Quick tests, frameworks, codes.', 'Match to time.', 'Tools', 'Situation', 'Method', 'Step 1.'],
      ['Step 1–2', 'Facts, stakeholders, dilemma.', 'Frame it.', 'Lists', 'Case', 'Dilemma', 'Step 3.'],
      ['Step 3', 'A–F, G, H–P.', 'Analyse.', 'Three lenses', 'Alternatives', 'Votes', 'Step 4.'],
      ['Step 4', 'Decide, implement, prevent.', 'Act.', 'Pivot point', 'Votes', 'Plan', 'Santa Clara.'],
      ['Santa Clara', 'Utilitarian, rights, fairness, virtue, common good.', 'Cross-check.', 'Five questions', 'Decision', 'Confidence', 'Done.']
    ],
    F: [
      { term: 'Defensible decision', alias: ['defensible decision', 'correct decision', 'ethical dilemma'], def: 'A decision based on sound reasoning that can be defended in any forum.', purpose: 'Dilemmas have no correct answer.', how: 'Explicit analysis.', example: 'Keep confidential; research a middle path.', related: 'Kallman–Grillo', deep: '<p>The aim of sound ethical decision-making.</p>' },
      { term: 'Kallman–Grillo four steps', alias: ['kallman', 'grillo', 'four step process', 'four-step process', 'ethical analysis'], def: 'Facts → dilemma → analysis → decision and plan.', purpose: 'A repeatable procedure.', how: 'Letters A–P in step 3.', example: 'Fire investigation.', related: 'Santa Clara', deep: '<p>From Ethical Decision Making and Information Technology.</p>' },
      { term: 'Stakeholders', alias: ['stakeholders', 'stakeholder'], def: 'Everyone affected by the decision.', purpose: 'Nobody overlooked.', how: 'List in step 1.', example: 'Engineer, client, lawyer, court, public.', related: 'Consequences', deep: '<p>Include the profession and future users.</p>' },
      { term: 'Harms and benefits (A–F)', alias: ['harms', 'benefits', 'least harm', 'maximum benefit'], def: 'Who is harmed or benefits if the act is or is not done.', purpose: 'Consequentialist lens.', how: 'Compare totals.', example: 'Harm 11 vs 1.', related: 'Utilitarianism', deep: '<p>C and F choose the alternative.</p>' },
      { term: 'Rights and duties (G)', alias: ['rights abridged', 'duties neglected'], def: 'Rights abridged and duties neglected by each alternative.', purpose: 'Deontological lens.', how: 'Pair each right with a duty.', example: 'Confidentiality ↔ faithful agent.', related: 'Codes', deep: '<p>Decide which takes precedence.</p>' },
      { term: 'Kant questions (H–P)', alias: ['disrespect', 'treated unlike others', 'everyone did it'], def: 'Disrespect, unequal treatment and universalisation.', purpose: 'Kantian lens.', how: 'H–J, K–M, N–P.', example: 'Breaking settlements universally.', related: 'Categorical imperative', deep: '<p>Treat people as ends; universal rules.</p>' },
      { term: 'Pivot point', alias: ['pivot point', 'long-term changes', 'implementation'], def: 'The moment the dilemma could have been avoided.', purpose: 'Prevent recurrence.', how: 'Step 4E.', example: 'Safety carve-out in engagement letter.', related: 'Step 4', deep: '<p>Also propose political, legal, technical, societal and organisational changes.</p>' }
    ],
    G: function () {
      const K = VCS.kallman, c = K.conseq(0), d = K.decide(0), d3 = K.decide(3);
      return {
        intro: 'The four steps on the fire investigation (urgency 0).',
        steps: [
          ['Step 1', `<div class="calc">${K.FACTS.map((f, i) => `${i + 1}. ${f[0]}${f[1] ? '  ← ethical issue' : ''}`).join('\n')}\nstakeholders: ${K.STAKEHOLDERS.join(', ')}</div>`],
          ['Step 2', `<div class="calc">${K.DILEMMA}</div>`],
          ['Step 3(i)', `<div class="calc">harm: do ${c.H.do} · not ${c.H.not}\nbenefit: do ${c.B.do} · not ${c.B.not}\nnet: do ${c.net.do} · not ${c.net.not}</div>`],
          ['Step 3(ii–iii)', `<div class="calc">${d.vote.map(([l, w]) => `${l}: ${w}`).join('\n')}</div>`],
          ['Step 4', `<div class="calc">decision: <span class="hl">${d.choice}</span> (${d.nNot} lenses vs ${d.nDo})\n${K.PLAN.join('\n')}\nimminent danger (u = 3): ${d3.choice}</div>`]
        ],
        result: '<p>Keep the report confidential and pursue a non-identifying middle path — the NSPE Board’s conclusion — unless danger becomes imminent.</p>',
        interpret: 'The decision is defensible because every lens is shown, and the condition that would change it is stated.',
        tryit: ['At which urgency does net benefit favour disclosure?', `<div class="calc">2u − 8 > 6 − 3u → <span class="hl">u = ${K.flip()}</span></div>`],
        verify: { issues: K.FACTS.filter(f => f[1]).length, H: c.H, B: c.B, net: c.net, nNot: d.nNot, nDo: d.nDo, choice: d.choice, choice3: d3.choice, flip: K.flip() }
      };
    },
    H: {
      tables: [
        { title: 'Kallman and Grillo’s four steps', head: ['Step', 'What to do'], rows: VCS.kallman.STEPS },
        { title: 'Santa Clara five approaches', head: ['Approach', 'Question'], rows: VCS.kallman.SANTA_CLARA }
      ],
      choose: { options: ['Quick tests', 'Four-step analysis', 'Code of ethics'], questions: [['A two-minute call before a meeting', [3, 0, 1], [1, 0, 0], 'Fast flags.'], ['A board must approve a contested release', [0, 3, 1], [0, 1, 0], 'Full analysis.'], ['Is accepting a client’s gift allowed?', [1, 0, 3], [0, 0, 1], 'The code answers directly.']] }
    },
    I: {
      adv: [['Defensible', 'Reasoning on record.'], ['Complete', 'All stakeholders.'], ['Balanced', 'Three lenses.'], ['Preventive', 'Pivot point.']],
      dis: [['Time-consuming', 'Not for quick calls.'], ['Subjective scores', 'Harms are judgements.'], ['Can rationalise', 'If done dishonestly.']],
      lim: [['Uncertain facts', 'Garbage in.'], ['Conflicting duties', 'Need precedence.'], ['Urgency', 'Changes everything.']],
      apps: [['Consulting confidentiality', ''], ['Safety reporting', ''], ['Conflicts of interest', ''], ['Release decisions', '']]
    },
    J: {
      defs: [['Defensible decision', `A decision ${kw('based on sound reasoning that can be defended in any forum')}.`], ['Step 2', `State the dilemma as “${kw('should someone do or not do something?')}”`], ['Pivot point', `The point at which ${kw('the dilemma could have been avoided')}.`]],
      two: [['Three lenses in step 3?', `<p>${kw('Consequences, rights and duties, Kant')}.</p>`], ['Three approaches to decisions?', `<p>${kw('Quick tests, frameworks, codes')}.</p>`], ['Santa Clara approaches?', `<p>${kw('Utilitarian, rights, fairness, virtue, common good')}.</p>`]],
      five: [['Explain the Kallman–Grillo four-step process.', '<p>Facts and stakeholders; dilemma; A–F, G, H–P; decision citing letters, implementation, long-term changes, pivot point.</p>'], ['Why aim for a defensible rather than a correct decision?', '<p>Both outcomes have good and bad; defensibility rests on reasoning.</p>']],
      ten: [['Apply the four-step process to a confidentiality-versus-safety case.', '<p>Full analysis of the fire investigation with code clauses and recommendation.</p>']],
      numerical: [['Total harm if Engineer A discloses?', '<div class="calc">3 + 2 + 2 + 2 + 2 = <span class="hl">11</span></div>'], ['Urgency at which disclosure wins on net benefit?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Steps 1–2: 2.</li><li>Step 3: 5.</li><li>Step 4: 3.</li></ul>',
      keywords: ['defensible decision', 'Kallman', 'Grillo', 'facts', 'stakeholders', 'dilemma', 'least harm', 'maximum benefit', 'rights', 'duties', 'Kant', 'pivot point', 'Santa Clara', 'confidentiality', 'public safety']
    },
    K: [
      { t: 'mcq', q: 'The goal of sound ethical decision-making is a…', o: ['Defensible decision', 'Correct decision', 'Legal decision', 'Popular decision'], a: 0, why: 'Dilemmas may have no correct answer.', no: [null, 'May not exist.', 'Too narrow.', 'Irrelevant.'] },
      { t: 'order', q: 'Order Kallman and Grillo’s four steps.', o: ['List the facts and stakeholders', 'Isolate the dilemma', 'Analyse the alternatives', 'Decide and plan'], why: 'Facts → dilemma → analysis → decision.' },
      { t: 'tf', q: 'True or false: in step 2 you should also say what the right answer is.', a: false, why: 'Just state the dilemma.' },
      { t: 'mcq', q: 'Questions A–F in step 3 belong to which lens?', o: ['Consequentialism', 'Rights and duties', 'Kant', 'Virtue'], a: 0, why: 'Harms and benefits.', no: [null, 'That is G.', 'That is H–P.', 'Not in the four steps.'] },
      { t: 'num', q: 'Harm if Engineer A discloses: 3 + 2 + 2 + 2 + 2 = ?', a: 11, tol: 0, why: 'Sum.' },
      { t: 'scn', q: 'The NSPE Board’s conclusion in the fire-investigation case was…', o: ['Keep the report confidential and pursue non-identifying research', 'Publish the report immediately', 'Destroy the report', 'Report the lawyer to the police'], a: 0, why: 'No imminent danger; court-approved settlement.', no: [null, 'Breaks the order.', 'Unethical.', 'No basis.'] },
      { t: 'mcq', q: 'If the danger had been imminent, the code would require Engineer A to…', o: ['Notify the employer or client and the appropriate authority', 'Stay silent', 'Resign quietly', 'Sell the report'], a: 0, why: 'NSPE II.1.a.', no: [null, 'Public safety is paramount.', 'Not enough.', 'Unethical.'] },
      { t: 'fill', q: 'Step 4E asks what should have been done at the ____ point.', a: ['pivot'], why: 'Avoid the dilemma.' },
      { t: 'match', q: 'Match.', o: [['A–F', 'Harms and benefits'], ['G', 'Rights and duties'], ['H–P', 'Kant'], ['Step 4', 'Decision and plan']], why: 'Letters.' },
      { t: 'mcq', q: 'Which is a Santa Clara approach?', o: ['Fairness or justice', 'The TV test', 'Egoism', 'Hedonism'], a: 0, why: 'One of five.', no: [null, 'A quick test.', 'Not included.', 'Not included.'] }
    ],
    L: { scenario: 'Explain how to reach a defensible ethical decision.', model: '<p>“A dilemma may have no correct answer, so I aim for a <b>defensible decision</b>. I can use quick tests, codes, or a full framework such as <b>Kallman and Grillo’s four steps</b>. <b>Step 1</b>: list and number the facts, mark those raising ethical issues, list the <b>stakeholders</b>. <b>Step 2</b>: state the dilemma — should Engineer A disclose the report? <b>Step 3</b>: consequences — who is harmed (A, B) and who benefits (D, E) under each alternative, and which gives least harm (C) and most benefit (F); <b>rights and duties</b> (G); and <b>Kant</b> — disrespect (H–J), unequal treatment (K–M), what if everyone did it (N–P). <b>Step 4</b>: decide citing the letters, list implementation steps, show stakeholder effects, propose long-term changes and identify the <b>pivot point</b>. In the NSPE fire case every lens favours confidentiality with a non-identifying research path — unless danger becomes imminent, when public safety prevails.”</p>', checklist: ['Defensible vs correct', 'Three approaches', 'Step 1 facts', 'Stakeholders', 'Step 2 dilemma', 'A–F', 'G', 'H–P', 'Step 4 decision', 'Pivot point', 'Santa Clara'] },
    M: {
      myths: [['Every dilemma has a correct answer.', 'Aim for defensible.', ''], ['Public safety always means immediate disclosure.', 'Depends on urgency and channels.', ''], ['Step 2 includes the answer.', 'Just the dilemma.', ''], ['Confidentiality is absolute.', 'Imminent danger overrides it.', ''], ['Analysis ends with the decision.', 'Plan and pivot point too.', '']],
      sheet: { def: 'Facts → dilemma → analyse → decide.', flow: 'facts → dilemma → A–F · G · H–P → decision → plan → pivot point', points: ['Defensible, not correct.', 'Three approaches.', 'Letters A–P.', 'NSPE fire case.', 'Santa Clara five.'], keywords: ['Kallman', 'Grillo', 'defensible', 'stakeholders', 'pivot point'], formula: 'net = benefit − harm' }
    }
  });
})();
