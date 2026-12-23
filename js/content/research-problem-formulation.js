/* VisualCS content — formulating a research problem: why a problem is needed, setting the stage and stating the problem with its motivation, the characteristics of a good problem, where problems come from, writing a problem statement that answers what, why and how, hypotheses and research questions, choosing with SWOT and scope, and the elevator pitch (sections A–M). Simulation: js/viz/research-problem-formulation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const TRAITS = [['Interesting', 'Keeps you motivated; leads to new knowledge, understanding or tools'], ['Relevant', 'Significant in today’s context; ideally a felt need'], ['Clear', 'Unambiguous, with defined boundaries and assumptions'], ['Focused', 'Depth over breadth'], ['Researchable', 'Can be tackled with a scientific method'], ['R & D balance', 'At BSc level research can be small and development large'], ['Manageable', 'Feasible with your skills, time, resources and tools'], ['Risk vs gain', 'Low risk, low gain vs high risk, high gain; free of unknown hazards'], ['Ethical', 'No harm to people, data or society']];
  const W = [1, 1.5, 1, 1, 1.5, 0.5, 1.5, 1, 1];
  /** Weighted score (ratings 1–5) of a candidate problem; an unethical (ethical < 3) or unresearchable (< 2) problem is rejected outright. */
  function score(r, w = W) { const tot = r.reduce((a, v, k) => a + v * w[k], 0), max = 5 * w.reduce((a, b) => a + b, 0); const reject = r[8] < 3 ? 'unethical' : r[4] < 2 ? 'not researchable' : null; return { tot, pct: tot / max, reject }; }
  const CANDIDATES = [['Scrape private social-media messages to predict elections', [5, 4, 4, 3, 4, 3, 3, 3, 1]], ['Auto-scale PaaS resources by predicting workload', [4, 5, 4, 4, 5, 3, 4, 3, 5]], ['Build a general AI that understands all languages', [5, 4, 1, 1, 1, 1, 1, 1, 4]], ['A Sinhala spell-checker using existing word lists', [3, 3, 5, 4, 3, 2, 5, 4, 5]]];
  /** Does a problem statement say what, why and how? */
  const CUES = { what: /\b(how to|develop|design|build|propose|schedule|describe|find out|ascertain|compare|detect|predict)\b/, why: /\b(to reduce|to improve|to meet|in order to|so that|while (maximi[sz]ing|minimi[sz]ing|predicting)|without being|cost|qos|sla|satisfaction|accuracy|because)\b/, how: /\b(using|by (using|applying|combining)|based on|through|with a|via|predicting|p2p|peer-assisted)\b/ };
  const check = s => { const t = s.toLowerCase(); return { what: CUES.what.test(t), why: CUES.why.test(t), how: CUES.how.test(t) }; };
  const STATEMENTS = ['How to auto-scale computing resources in a PaaS cloud environment based on current workload and resource usage, while predicting the workload to reduce cost and to meet desired QoS and SLA goals.', 'How to develop a peer-assisted software patch distribution system to share patches in P2P style without being exposed to potential attackers.', 'How to describe the types of incentives provided by IT companies to their employees.', 'Machine learning for healthcare.'];
  /** Elevator pitch length at a speaking rate (words per minute). */
  const pitch = (words, wpm = 150) => words / wpm * 60;
  const SOURCES = [['Given by a supervisor', 'with papers to read'], ['Generic area from a supervisor', 'find a gap in the literature'], ['Your own initial idea', 'check the literature for a gap'], ['Felt need or experience', 'a real problem you face'], ['Stated future work', 'in recent publications'], ['Benchmarks and competitions', 'beat the state of the art']];
  const HYP = [['Whether something is occurring', 'Observational'], ['Whether it can be altered predictably', 'Interventional'], ['Whether a model predicts new events accurately', 'Predictive'], ['Propose a new technology and explore its limits', 'Constructive'], ['Prove a theorem implying new solutions', 'Constructive']];
  VCS.resprob = { TRAITS, W, score, CANDIDATES, CUES, check, STATEMENTS, pitch, SOURCES, HYP };

  VCS.defineTopic('research-problem-formulation', {
    tagline: 'A research problem is a <b>clear statement of the challenge</b> you will address: set the stage, state <b>what</b>, <b>why</b> and <b>how</b> in one paragraph, test it against the traits of a good problem, and be able to <b>pitch</b> it in a minute.',
    A: {
      what: 'A research problem is a clear statement of the challenge you are trying to address — better if it addresses a felt need, although research can also be done for the joy of it. If you clearly understand the problem, half of it is solved. You need one because it justifies your research contribution (the world has one less problem when you finish) and gives focus, direction and goals to the work. Formulation proceeds in steps. First, set the stage: describe the background clearly, both for yourself and for readers and evaluators who may come from other research backgrounds. Second, state the general problem (what) and why it should be solved (motivation) — the two are often written together. A good problem is interesting (it keeps you motivated throughout, leads to new knowledge, understanding or tools, and others value it); relevant (significant in today’s context); clear and unambiguous (well-defined boundaries and assumptions); focused (depth rather than breadth); researchable (it can be tackled with a scientific method); balanced between research and development (at BSc level the research part can be small and the development large); manageable, feasible and practical (it fits your skills, time, resources and tools); sensible on risk (low risk, low gain versus high risk, high gain; free of unknown hazards); and ethical. Problems come from several places: a supervisor may hand you a problem and papers to read; or give a generic area, leaving you to find a gap in the literature that becomes the problem; or you may have your own idea, a felt need or experience; recent papers state future work; and benchmarks invite you to beat the state of the art. The problem statement answers three questions in a suitable order — what are you planning to do, why is it important, and how will you do it — in a single paragraph that you refine as you understand the problem better. “How to auto-scale computing resources in a PaaS cloud environment based on current workload and resource usage, while predicting the workload to reduce cost and to meet desired QoS and SLA goals” answers all three; “how to describe the types of incentives IT companies give employees” says what but neither why nor how, and “machine learning for healthcare” is a topic, not a problem. From synthesis, the problem may be sharpened into a hypothesis or research question. A hypothesis about the physical world asks whether something is occurring, whether it can be altered in a predictable way, or whether a model predicts new events accurately; a constructive hypothesis proposes new technology and explores its limits and feasibility, or proposes theorems that imply new solutions to long-standing problems. Observable phenomena are then identified that should appear if the hypothesis is correct, and the evidence (aggregated literature, meta-analysis, proof, modelling, simulation or experiments) is planned. Choose your problem carefully: a personal SWOT analysis (strengths, weaknesses, opportunities, threats), a clear scope, a timeline, resources and resource persons, and a methodology you can master. Finally, pitch it. An elevator pitch is a short speech — around 30 to 60 seconds, about 75 to 150 words at a normal speaking rate — that makes the listener want to hear more and secures a longer conversation. Practising one forces a clear problem that a listener with basic background can understand, and the same skill pitches your next business idea.',
      why: 'Proposals and projects are approved or rejected on the clarity and value of the problem; a vague problem leads to a vague project.',
      problem: 'Turn an interest or a gap into a clear, feasible, valuable research problem.',
      where: 'Final-year projects, research proposals, theses, grant applications, start-up pitches.',
      happens: 'Background → general problem and motivation → check traits → problem statement (what, why, how) → hypothesis or questions → SWOT and scope → pitch.',
      model: '<b>A GPS destination:</b> “somewhere nice” gets you nowhere; a full address (what), a reason for the trip (why) and a chosen route (how) gets you there — and you can tell a friend in one sentence.',
      outcomes: ['Explain why a research problem is needed.', 'List the characteristics of a good problem.', 'Write a problem statement answering what, why and how.', 'Form hypotheses or research questions.', 'Select a problem with SWOT and scope, and pitch it.']
    },
    B: {
      title: 'Choosing among four ideas',
      story: 'A student shortlists four ideas and rates each from 1 to 5 on the nine traits, weighting relevance, researchability and manageability most. Predicting elections from scraped private messages is interesting but scores 1 on ethics — rejected. A general AI for all languages is unclear, unfocused and unmanageable — rejected as not researchable. A spell-checker is safe but low-gain. Auto-scaling PaaS resources by predicting workload scores highest (85%); its statement answers what, why and how. She practises a 120-word pitch: about 48 seconds at 150 words per minute.',
      life: [['🧭', 'A GPS address', 'Clear destination.'], ['🛗', 'Elevator pitch', '30–60 seconds.'], ['🩺', 'A doctor’s diagnosis', 'Define before treating.'], ['🎯', 'Aiming small', 'Focused.'], ['⚠️', 'Risk vs reward', 'Risk vs gain.']],
      tech: [['Problem statement', 'What, why, how', ''], ['Weighted scoring', 'Compare ideas', ''], ['SWOT', 'Personal fit', ''], ['Hypothesis', 'Testable claim', '']],
      map: [['Address', 'What', ''], ['Reason for trip', 'Why', ''], ['Route', 'How', ''], ['One-line directions', 'Pitch', '']],
      reality: 'Research councils and accelerators both ask for the same thing up front: a crisp problem, why it matters, and how you will tackle it.'
    },
    C: {
      intro: 'A good statement answers three questions; a good problem passes nine checks.',
      math: `<div class="formula">score = Σ wₖ·rₖ / (5·Σ wₖ) &nbsp;(reject if ethical &lt; 3 or researchable &lt; 2)</div>
        <div class="formula">pitch time = words / wpm × 60 s &nbsp;(150 wpm → 75–150 words ≈ 30–60 s)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Formulating a problem', desc: 'Background, problem and motivation, statement, hypothesis, SWOT and scope, pitch.',
        nodes: [['b', 10, 70, 170, 60, 'Background', 'set the stage', 'slate'], ['p', 220, 70, 190, 60, 'Problem + motivation', 'what + why', 'blue'], ['t', 450, 10, 180, 56, 'Good-problem traits', 'nine checks', 'amber'], ['s', 450, 134, 180, 56, 'Statement', 'what, why, how', 'purple'], ['h', 680, 70, 180, 60, 'Hypothesis', 'or questions', 'green'], ['e', 910, 70, 170, 60, 'Pitch', '30–60 s', 'red']],
        edges: [['b', 'p', ''], ['p', 't', ''], ['p', 's', ''], ['t', 'h', ''], ['s', 'h', ''], ['h', 'e', '']]
      },
      legend: [['blue', 'Problem'], ['amber', 'Checks'], ['purple', 'Statement'], ['green', 'Hypothesis'], ['red', 'Pitch']]
    },
    D: {
      intro: 'Score four candidate problems against the traits, check statements for what, why and how, sort hypotheses, and time an elevator pitch.',
      whatif: 'Lengthen the pitch: when does it stop fitting in a lift ride?',
      reality: 'The statement checker looks for wording cues; a human reader still judges clarity.'
    },
    E: [
      ['Why a problem', 'Justifies contribution; gives focus.', 'Direction.', 'Felt need', 'Interest', 'Problem', 'Stage.'],
      ['Set the stage', 'Background, then problem and motivation.', 'Shared context.', 'Readers', 'Context', 'What + why', 'Traits.'],
      ['Good problem', 'Interesting, relevant, clear, focused, researchable, manageable, ethical.', 'Feasible value.', 'Risk vs gain', 'Candidates', 'Choice', 'Statement.'],
      ['Problem statement', 'What, why, how — one paragraph.', 'Precision.', 'Refine', 'Idea', 'Paragraph', 'Hypothesis.'],
      ['Hypothesis', 'Observational, predictive or constructive.', 'Testable.', 'Evidence', 'Statement', 'Claim', 'Scope.'],
      ['Select and pitch', 'SWOT, scope, timeline; elevator pitch.', 'Commit.', '30–60 s', 'Claim', 'Pitch', 'Done.']
    ],
    F: [
      { term: 'Research problem', alias: ['research problem', 'problem formulation', 'formulating a research problem'], def: 'A clear statement of the challenge the research addresses.', purpose: 'Justify contribution; give focus.', how: 'Background, problem, motivation.', example: 'Auto-scaling PaaS.', related: 'Problem statement', deep: '<p>Half the problem solved.</p>' },
      { term: 'Problem statement', alias: ['problem statement', 'what why how'], def: 'One paragraph answering what, why and how.', purpose: 'Precise scope.', how: 'Write, then refine.', example: '“How to … while … to reduce cost.”', related: 'Research objectives', deep: '<p>A topic is not a problem.</p>' },
      { term: 'Motivation', alias: ['motivation', 'felt need', 'significance'], def: 'Why the problem should be solved.', purpose: 'Convince readers.', how: 'Impact, cost, need.', example: 'Reduce cloud cost.', related: 'Background', deep: '<p>Often written with the problem.</p>' },
      { term: 'Characteristics of a good problem', alias: ['good problem', 'researchable', 'manageable', 'feasible', 'risk vs gain'], def: 'Interesting, relevant, clear, focused, researchable, R&D-balanced, manageable, sensible on risk, ethical.', purpose: 'Avoid bad projects.', how: 'Rate candidates.', example: 'General AI fails.', related: 'SWOT', deep: '<p>Ethics is a hard gate.</p>' },
      { term: 'Hypothesis', alias: ['hypothesis', 'research question', 'constructive hypothesis'], def: 'A testable claim derived from the problem.', purpose: 'Define the evidence.', how: 'Occurs? Alterable? Predictable? Constructive?', example: 'Prediction reduces cost by 20%.', related: 'Methodology', deep: '<p>Identify observable phenomena.</p>' },
      { term: 'Scope', alias: ['scope', 'swot', 'boundaries'], def: 'What is in and out of the research.', purpose: 'Keep it manageable.', how: 'SWOT, timeline, resources, method.', example: 'Sinhala only.', related: 'Proposal', deep: '<p>Fits your strengths.</p>' },
      { term: 'Elevator pitch', alias: ['elevator pitch', 'pitch'], def: 'A 30–60-second summary that makes listeners want more.', purpose: 'Communicate the problem.', how: '75–150 words.', example: '120 words ≈ 48 s.', related: 'Problem statement', deep: '<p>Also for business ideas.</p>' }
    ],
    G: function () {
      const P = VCS.resprob, sc = P.CANDIDATES.map(c => P.score(c[1])), ch = P.STATEMENTS.map(P.check), best = sc.reduce((b, s, k) => !s.reject && (b < 0 || s.tot > sc[b].tot) ? k : b, -1);
      return {
        intro: 'Score candidates, check statements, time a pitch.',
        steps: [
          ['Weighted scores', `<div class="calc">${P.CANDIDATES.map((c, k) => `${c[0].slice(0, 36)}… → ${(sc[k].pct * 100).toFixed(0)}%${sc[k].reject ? ` (rejected: ${sc[k].reject})` : ''}`).join('\n')}</div>`],
          ['Best feasible', `<div class="calc">${P.CANDIDATES[best][0]}</div>`],
          ['What / why / how', `<div class="calc">${ch.map((c, k) => `S${k + 1}: ${['what', 'why', 'how'].filter(x => c[x]).join(', ') || 'none'}`).join(' · ')}</div>`],
          ['Pitch', `<div class="calc">120 words at 150 wpm = ${P.pitch(120)} s</div>`]
        ],
        result: `<p>The auto-scaling problem wins at ${(sc[1].pct * 100).toFixed(0)}%; two ideas fail hard gates.</p>`,
        interpret: 'Weights reflect what examiners value most; gates stop attractive but unacceptable ideas.',
        tryit: ['How many words fit a 45-second pitch at 140 wpm?', `<div class="calc">45/60 × 140 = <span class="hl">105 words</span></div>`],
        verify: { sc, ch, best, p: P.pitch(120) }
      };
    },
    H: {
      tables: [
        { title: 'Characteristics of a good problem', head: ['Trait', 'Meaning'], rows: VCS.resprob.TRAITS },
        { title: 'Kinds of hypothesis', head: ['Asks', 'Kind'], rows: VCS.resprob.HYP }
      ],
      choose: { options: ['Narrow the scope', 'Find a gap in the literature', 'Drop the idea'], questions: [['Your idea is “build a general AI”', [3, 1, 1], [1, 0, 0], 'Focus.'], ['Supervisor gives a broad area', [1, 3, 0], [0, 1, 0], 'Gap.'], ['The idea needs private data without consent', [0, 0, 3], [0, 0, 1], 'Unethical.']] }
    },
    I: {
      adv: [['Focus', 'Clear goals.'], ['Approval', 'Convinces evaluators.'], ['Feasibility', 'Traits catch bad ideas.'], ['Communication', 'Pitch-ready.']],
      dis: [['Takes iteration', 'Refine repeatedly.'], ['Narrowing feels limiting', 'Depth over breadth.'], ['Early commitment', 'Hard to change once approved.']],
      lim: [['Ratings are subjective', 'Ask others.'], ['Problems evolve', 'Revise the statement.'], ['Unknown unknowns', 'Risk remains.']],
      apps: [['Final-year projects', ''], ['Proposals', ''], ['Grants', ''], ['Start-up pitches', '']]
    },
    J: {
      defs: [['Research problem', `A ${kw('clear statement of the challenge')} the research addresses.`], ['Problem statement', `A paragraph answering ${kw('what, why and how')}.`], ['Elevator pitch', `A ${kw('30–60-second')} summary that wins a longer conversation.`]],
      two: [['Two reasons a research problem is needed?', '<p>Justifies the contribution; gives focus and direction.</p>'], ['Three questions a statement answers?', `<p>${kw('What, why, how')}.</p>`], ['Name four traits of a good problem.', '<p>Interesting, relevant, clear, researchable (also focused, manageable, ethical…).</p>']],
      five: [['Explain the characteristics of a good research problem.', '<p>Nine traits with examples.</p>'], ['Critique the statement “machine learning for healthcare”.', '<p>A topic: no what, why or how; unfocused.</p>']],
      ten: [['Formulate a research problem for a project of your choice, justify it against the traits and write its statement.', '<p>Background, problem, motivation, traits, statement, hypothesis, SWOT, scope.</p>']],
      numerical: [['130-word pitch at 156 wpm?', '<div class="calc"><span class="hl">50 s</span></div>'], ['Ratings 4,4,4 with weights 1,2,1: score %?', '<div class="calc">16/20 = <span class="hl">80%</span></div>']],
      marks: '<ul class="mb-0"><li>Need and steps: 3.</li><li>Traits: 4.</li><li>Statement and pitch: 3.</li></ul>',
      keywords: ['research problem', 'background', 'motivation', 'felt need', 'interesting', 'relevant', 'clear', 'focused', 'researchable', 'manageable', 'ethical', 'problem statement', 'what why how', 'hypothesis', 'SWOT', 'scope', 'elevator pitch']
    },
    K: [
      { t: 'mcq', q: 'A problem statement should answer…', o: ['What, why and how', 'Who, when and where', 'Only what', 'Cost and price'], a: 0, why: 'Three questions.', no: [null, 'No.', 'Incomplete.', 'No.'] },
      { t: 'tf', q: 'True or false: “Machine learning for healthcare” is a good problem statement.', a: false, why: 'A topic, not a problem.' },
      { t: 'mcq', q: 'Which characteristic means “can be accomplished using a scientific method”?', o: ['Researchable', 'Interesting', 'Relevant', 'Focused'], a: 0, why: 'Definition.', no: [null, 'Motivation.', 'Significance.', 'Depth.'] },
      { t: 'num', q: 'A 90-word pitch at 150 words per minute lasts how many seconds?', a: 36, tol: 0.5, why: '90/150 × 60.' },
      { t: 'order', q: 'Order problem formulation.', o: ['Set the stage with background', 'State the problem and motivation', 'Check against good-problem traits', 'Write the problem statement', 'Pitch it'], why: 'Steps.' },
      { t: 'match', q: 'Match the hypothesis to its kind.', o: [['Is congestion occurring at peak hours?', 'Observational'], ['Can caching cut latency predictably?', 'Interventional'], ['A new protocol and its limits', 'Constructive']], why: 'Hypothesis kinds.' },
      { t: 'fill', q: 'At BSc level the research part can be small and the ____ part large.', a: ['development'], why: 'R & D balance.' },
      { t: 'scn', q: 'Your idea needs scraping private messages without consent. Which trait fails?', o: ['Ethical', 'Interesting', 'Relevant', 'Clear'], a: 0, why: 'Hard gate.', no: [null, 'May pass.', 'May pass.', 'May pass.'] },
      { t: 'mcq', q: 'An elevator pitch mainly aims to…', o: ['Make the listener want a longer conversation', 'Present all results', 'List references', 'Replace the proposal'], a: 0, why: 'Hook.', no: [null, 'Too long.', 'No.', 'No.'] },
      { t: 'scn', q: 'A supervisor gives you a generic area. What next?', o: ['Survey the literature to find a gap', 'Start coding immediately', 'Choose a random dataset', 'Write the conclusion'], a: 0, why: 'Gap → problem.', no: [null, 'No problem yet.', 'No.', 'No.'] }
    ],
    L: { scenario: 'Explain how to formulate a good research problem and write its statement.', model: '<p>“A <b>research problem</b> is a clear statement of the challenge, ideally a <b>felt need</b>; it justifies the contribution and gives focus. First <b>set the stage</b> with background, then state the problem and its <b>motivation</b>. A good problem is <b>interesting</b>, <b>relevant</b>, <b>clear</b>, <b>focused</b>, <b>researchable</b>, balanced between research and development, <b>manageable</b>, sensible on <b>risk vs gain</b> and <b>ethical</b>. Problems come from supervisors, gaps in the literature, own ideas, stated future work and benchmarks. The <b>problem statement</b> answers <b>what, why and how</b> in one paragraph, refined over time, and may be sharpened into a <b>hypothesis</b>. A personal <b>SWOT</b>, scope, timeline and resources confirm feasibility, and a 30–60-second <b>elevator pitch</b> tests clarity.”</p>', checklist: ['Definition', 'Why needed', 'Background', 'Motivation', 'Traits', 'Sources', 'What/why/how', 'Refine', 'Hypothesis', 'SWOT', 'Scope', 'Pitch'] },
    M: {
      myths: [['A topic is a problem.', 'State what, why, how.', ''], ['Bigger problems are better.', 'Focused and manageable.', ''], ['The first statement is final.', 'Refine it.', ''], ['Ethics can be sorted later.', 'It is a gate.', ''], ['Pitches are only for start-ups.', 'They test clarity.', '']],
      sheet: { def: 'A clear statement of the challenge the research addresses.', flow: 'background → problem + motivation → traits → statement (what, why, how) → hypothesis → SWOT/scope → pitch', points: ['Felt need.', 'Nine traits.', 'What, why, how.', 'Hypothesis kinds.', 'Pitch 30–60 s.'], keywords: ['problem statement', 'researchable', 'scope', 'pitch'], formula: 'pitch s = words / wpm × 60' }
    }
  });
})();
