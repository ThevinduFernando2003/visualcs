/* VisualCS content — requirements engineering: stakeholders, functional / non-functional / domain requirements, ambiguity checking, MoSCoW, release planning as a knapsack, traceability (sections A–M). Simulation: js/viz/requirements-engineering.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* A city bus e-ticketing system. type: F functional, N non-functional, D domain. pts = story points, val = business value (1–10). */
  const STAKE = [['Passenger', '🧍'], ['Bus conductor', '🎫'], ['Transport authority', '🏛️'], ['Payment provider', '💳'], ['Operations team', '🛠️']];
  const REQS = [
    { id: 'R1', who: 0, type: 'F', text: 'A passenger shall buy a single-journey ticket for a chosen route and pay by card or wallet.', mos: 'M', val: 10, pts: 8 },
    { id: 'R2', who: 1, type: 'F', text: 'A conductor shall validate a ticket by scanning its QR code, even with no network, and see VALID or INVALID.', mos: 'M', val: 9, pts: 5 },
    { id: 'R3', who: 0, type: 'N', text: 'The app should be fast and user-friendly.', mos: 'S', val: 6, pts: 3 },
    { id: 'R4', who: 2, type: 'D', text: 'Fares shall follow the authority’s stage-based fare table; a stage is a fixed distance band set by regulation.', mos: 'M', val: 8, pts: 5 },
    { id: 'R5', who: 3, type: 'N', text: 'Card data shall never be stored by the system; payments shall use the provider’s tokenised API (PCI DSS).', mos: 'M', val: 8, pts: 3 },
    { id: 'R6', who: 0, type: 'F', text: 'A passenger shall buy a monthly pass and see the days remaining.', mos: 'S', val: 7, pts: 5 },
    { id: 'R7', who: 4, type: 'N', text: 'The ticketing service shall be available 99.9% of each month between 05:00 and 23:00.', mos: 'S', val: 7, pts: 8 },
    { id: 'R8', who: 2, type: 'F', text: 'The authority shall see daily ridership per route on a dashboard, etc.', mos: 'C', val: 5, pts: 8 },
    { id: 'R9', who: 0, type: 'F', text: 'A passenger shall see live bus arrival times at a stop.', mos: 'C', val: 6, pts: 13 },
    { id: 'R10', who: 0, type: 'N', text: 'A ticket purchase shall complete within 3 seconds for 95% of requests at 2,000 purchases per minute.', mos: 'S', val: 6, pts: 5 },
    { id: 'R11', who: 1, type: 'D', text: 'Children under 12 travel at half fare and students with a valid ID at 25% off, as set by transport law.', mos: 'S', val: 5, pts: 3 },
    { id: 'R12', who: 0, type: 'F', text: 'A passenger may share a ticket to a friend’s phone.', mos: 'W', val: 3, pts: 5 }
  ];
  const VAGUE = ['fast', 'quick', 'quickly', 'user-friendly', 'easy', 'easily', 'efficient', 'flexible', 'etc', 'adequate', 'several', 'robust', 'intuitive', 'as appropriate', 'some', 'many', 'should'];
  const REWRITE = {
    R3: 'Home screen to purchased ticket in at most 4 taps; 90% of first-time users complete a purchase unaided in a usability test of 20 users.',
    R8: 'The authority shall see ridership per route per day, filterable by date range, exported as CSV, updated by 06:00 each day.'
  };
  /** Ambiguity check: vague words, and whether a measurable quantity (number + unit or %) is present. */
  function check(r) {
    const low = r.text.toLowerCase(), hits = VAGUE.filter(w => new RegExp(`(^|[^a-z-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z-]|$)`).test(low));
    const measurable = /\d|\b[A-Z]{3,}\b/.test(r.text);
    const testable = !hits.filter(h => h !== 'should').length && (r.type !== 'N' || measurable);
    return { hits, measurable, testable };
  }
  const TESTS = [['T1', ['R1', 'R4']], ['T2', ['R2']], ['T3', ['R1', 'R5']], ['T4', ['R6']], ['T5', ['R10']], ['T6', ['R7']], ['T7', ['R4', 'R11']], ['T8', ['R2', 'R1']]];
  function trace(reqs = REQS, tests = TESTS) {
    const cover = Object.fromEntries(reqs.map(r => [r.id, tests.filter(t => t[1].includes(r.id)).map(t => t[0])]));
    return { cover, uncovered: reqs.filter(r => !cover[r.id].length).map(r => r.id) };
  }
  /** Release planning: Musts first (must fit), then the rest. Greedy by value/points vs optimal 0/1 knapsack. */
  function plan(cap, reqs = REQS) {
    const must = reqs.filter(r => r.mos === 'M'), rest = reqs.filter(r => r.mos === 'S' || r.mos === 'C'), mp = must.reduce((s, r) => s + r.pts, 0);
    if (mp > cap) return { ok: false, mustPts: mp };
    const left = cap - mp;
    const greedy = []; let gp = 0;
    rest.slice().sort((a, b) => b.val / b.pts - a.val / a.pts || b.val - a.val).forEach(r => { if (gp + r.pts <= left) { greedy.push(r); gp += r.pts; } });
    // DP knapsack
    const n = rest.length, best = Array.from({ length: n + 1 }, () => new Array(left + 1).fill(0));
    for (let i = 1; i <= n; i++) for (let w = 0; w <= left; w++) { best[i][w] = best[i - 1][w]; const r = rest[i - 1]; if (r.pts <= w) best[i][w] = Math.max(best[i][w], best[i - 1][w - r.pts] + r.val); }
    const opt = []; for (let i = n, w = left; i > 0; i--) if (best[i][w] !== best[i - 1][w]) { opt.push(rest[i - 1]); w -= rest[i - 1].pts; }
    const sum = (xs, k) => xs.reduce((s, r) => s + r[k], 0);
    return { ok: true, must, mustPts: mp, left, greedy, opt: opt.reverse(), gVal: sum(must, 'val') + sum(greedy, 'val'), oVal: sum(must, 'val') + sum(opt, 'val'), gPts: mp + sum(greedy, 'pts'), oPts: mp + sum(opt, 'pts') };
  }
  VCS.reqe = { STAKE, REQS, VAGUE, REWRITE, check, TESTS, trace, plan };

  VCS.defineTopic('requirements-engineering', {
    tagline: 'Find out what a system must do (<b>functional</b>), how well it must do it (<b>non-functional</b>) and which rules of its world it must obey (<b>domain</b>). Then make each requirement <b>testable</b>, prioritise with <b>MoSCoW</b>, plan a release as a <b>knapsack</b> and prove coverage with a <b>traceability matrix</b>.',
    A: {
      what: 'Requirements engineering (RE) is the process of discovering, documenting, checking and managing the services a system should provide and the constraints on it. User requirements are written for customers in natural language and diagrams; system requirements are detailed and precise, for developers and contracts. Functional requirements state behaviour (“a conductor shall validate a ticket by scanning its QR code”); non-functional requirements constrain qualities of the whole system — performance, availability, security, usability, portability — and are often harder to meet because they cut across every component; domain requirements come from the application area itself (fare regulation, banking law, physics). The RE process is a spiral of elicitation (interviews, observation/ethnography, scenarios, use cases, prototypes), specification (a software requirements specification, SRS), validation (reviews, prototyping, test-case generation, checking validity, consistency, completeness, realism and verifiability) and change management. Good requirements are atomic, unambiguous, measurable and traceable.',
      why: 'Most failed or over-budget projects fail on requirements: misunderstood needs, missing qualities, or uncontrolled change. Fixing a requirements error after release can cost 100 times more than fixing it during RE.',
      problem: 'Turn vague, conflicting stakeholder wishes into a consistent, prioritised, testable set of requirements that a team can build and a customer can accept.',
      where: 'Every software project: contracts and tenders (SRS), agile product backlogs (user stories with acceptance criteria), regulated systems (medical, avionics, payments), safety cases.',
      happens: 'Identify stakeholders → elicit → classify (F/NF/domain) → make testable → prioritise (MoSCoW) → plan releases within capacity → trace requirements to design and tests → manage change.',
      model: '<b>Briefing an architect for a house:</b> “three bedrooms” is functional; “warm in winter, quiet at night” are non-functional (and need numbers to be checkable); “must follow the building code” is a domain requirement. A good architect turns “nice and spacious” into square metres.',
      outcomes: ['Identify stakeholders and their requirements.', 'Classify requirements as functional, non-functional or domain.', 'Rewrite vague requirements as measurable ones.', 'Prioritise with MoSCoW.', 'Plan a release within capacity.', 'Build a traceability matrix and find gaps.']
    },
    B: {
      title: 'A city bus e-ticket app',
      story: 'The transport authority wants passengers to buy tickets on their phones. Interviews with passengers, conductors, the authority, the payment provider and the operations team produce twelve requirements. Some are functional (buy a ticket, validate a QR code offline), some are qualities (“the app should be fast and user-friendly”, “99.9% availability”), and some come from the domain (the regulated stage-based fare table, half fares for children). “Fast and user-friendly” cannot be tested, so it is rewritten: “at most 4 taps from home screen to ticket; 90% of first-time users succeed unaided.” The team has 40 story points for the first release; all Must-haves need 21, and the remaining 19 points are filled by choosing Should/Could items with the best value — a small knapsack problem. Finally, a traceability matrix shows which requirements no test checks yet.',
      life: [['🏠', 'Briefing an architect', 'Requirements.'], ['🧾', 'A contract’s statement of work', 'SRS.'], ['🎒', 'Packing a bag with a weight limit', 'Release planning.'], ['✅', 'A checklist that every item is inspected', 'Traceability.'], ['🗣️', 'Interviewing people about their day', 'Elicitation.']],
      tech: [['SRS', 'Requirements document', ''], ['User story', 'As a…, I want…, so that…', ''], ['Acceptance criteria', 'Testable conditions', ''], ['MoSCoW', 'Must/Should/Could/Won’t', ''], ['Traceability matrix', 'Requirements × tests', '']],
      map: [['Three bedrooms', 'Functional', ''], ['Warm in winter', 'Non-functional', ''], ['Building code', 'Domain', ''], ['Weight limit', 'Capacity', '']],
      reality: 'In agile teams requirements live in a backlog as user stories with acceptance criteria and are refined continuously; in regulated or contracted work an SRS (e.g. following ISO/IEC/IEEE 29148) is still the contractual baseline. Both need the same skills: precise wording, prioritisation and traceability.'
    },
    C: {
      intro: 'A spiral of four activities.',
      math: `<div class="formula">requirement quality = atomic ∧ unambiguous ∧ measurable ∧ traceable &nbsp;&nbsp;&nbsp; release: maximise Σ value subject to Σ points ≤ capacity, Musts included</div>
        <div class="formula" style="font-size:1rem">availability 99.9% ⇒ ≤ 43.8 min downtime per 730-hour month &nbsp;&nbsp; coverage = requirements with ≥ 1 test ÷ all requirements</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The requirements engineering process', desc: 'Stakeholder needs are elicited, specified in an SRS or backlog, validated, and managed as they change; traceability links each requirement to design and tests.',
        nodes: [['s', 10, 70, 150, 60, 'Stakeholders', 'needs, rules', 'slate'], ['e', 200, 70, 170, 60, 'Elicitation', 'interviews, scenarios', 'blue'], ['p', 410, 70, 170, 60, 'Specification', 'SRS / user stories', 'purple'], ['v', 620, 70, 170, 60, 'Validation', 'reviews, prototypes', 'amber'], ['m', 830, 20, 250, 56, 'Prioritise & plan', 'MoSCoW, capacity', 'green'], ['t', 830, 120, 250, 56, 'Trace & manage change', 'matrix, baselines', 'red']],
        edges: [['s', 'e', ''], ['e', 'p', ''], ['p', 'v', ''], ['v', 'm', ''], ['v', 't', ''], ['t', 'e', 'change']]
      },
      legend: [['blue', 'Discover'], ['purple', 'Write'], ['amber', 'Check'], ['green', 'Decide']]
    },
    D: {
      intro: 'Follow the bus e-ticket requirements through RE: see who asked for what, watch them sort into functional / non-functional / domain, run the ambiguity checker (vague words and missing numbers), see the MoSCoW split, plan a release for the capacity you choose (greedy vs optimal), and read the traceability matrix for untested requirements.',
      whatif: 'Lower the capacity below the Must-haves’ total: no valid release exists — negotiate scope. Raise it: Could-haves start fitting, and greedy and optimal may disagree.',
      reality: 'Classification, ambiguity checks, plans and coverage are all computed from the requirement list.'
    },
    E: [
      ['Stakeholders', 'Everyone affected by or affecting the system.', 'Missing one = missing requirements.', 'Stakeholder analysis', 'Problem', 'Stakeholder list', 'Elicit.'],
      ['Classify', 'Functional, non-functional, domain.', 'Different checks for each.', 'Requirement types', 'Needs', 'Typed list', 'Quality.'],
      ['Make testable', 'Remove vague words; add numbers.', 'Verifiability.', 'Measurable NFRs', 'Typed list', 'Testable list', 'Prioritise.'],
      ['Prioritise', 'MoSCoW.', 'Scope control.', 'MoSCoW', 'Testable list', 'Priorities', 'Plan.'],
      ['Release plan', 'Musts + best value within capacity.', 'Deliver value early.', 'Knapsack', 'Priorities, points', 'Release scope', 'Trace.'],
      ['Trace', 'Requirements × tests matrix.', 'Prove coverage, assess change impact.', 'Traceability', 'Requirements, tests', 'Gaps', 'Validate.']
    ],
    F: [
      { term: 'Functional requirement', alias: ['functional requirement', 'functional', 'fr', 'service'], def: 'A service or behaviour the system must provide.', purpose: 'Define what to build.', how: '“The system shall …” or a user story.', example: 'Conductor validates a QR ticket offline.', related: 'Use case', deep: '<p>Should be complete (all services) and consistent (no contradictions).</p>' },
      { term: 'Non-functional requirement', alias: ['non-functional requirement', 'nfr', 'quality attribute', 'performance requirement', 'availability', 'usability', 'security requirement'], def: 'A constraint on a quality of the whole system.', purpose: 'Define how well.', how: 'Quantify with a metric.', example: '95% of purchases within 3 s at 2,000/min.', related: 'Architecture', deep: '<p>Product, organisational and external NFRs; often drive the architecture.</p>' },
      { term: 'Domain requirement', alias: ['domain requirement', 'domain', 'regulation', 'business rule'], def: 'A requirement coming from the application domain.', purpose: 'Capture rules of the world.', how: 'From laws, standards, physics, domain experts.', example: 'Regulated stage-based fares.', related: 'Compliance', deep: '<p>Often implicit for domain experts — and so easily missed by developers.</p>' },
      { term: 'Elicitation', alias: ['elicitation', 'interview', 'ethnography', 'scenario', 'prototype', 'workshop'], def: 'Discovering requirements from stakeholders.', purpose: 'Understand needs.', how: 'Interviews, observation, scenarios, prototypes.', example: 'Riding with conductors.', related: 'Stakeholder', deep: '<p>Stakeholders don’t know what they want, use their own terms and conflict.</p>' },
      { term: 'MoSCoW', alias: ['moscow', 'must have', 'should have', 'could have', 'won\'t have', 'prioritisation', 'prioritization'], def: 'Must / Should / Could / Won’t-this-time prioritisation.', purpose: 'Control scope.', how: 'Musts define the minimum viable release.', example: 'Buying a ticket is a Must.', related: 'Backlog', deep: '<p>Keep Musts ≤ ~60% of capacity to leave contingency.</p>' },
      { term: 'Traceability', alias: ['traceability', 'traceability matrix', 'rtm', 'requirements traceability'], def: 'Links from each requirement to its source, design and tests.', purpose: 'Coverage and impact analysis.', how: 'A requirements × tests matrix.', example: 'R7 has no test.', related: 'Validation', deep: '<p>Forward (to design/tests) and backward (to source) traceability.</p>' },
      { term: 'Requirements validation', alias: ['validation', 'requirements validation', 'requirements review', 'verifiability', 'consistency', 'completeness'], def: 'Checking that requirements define the system the customer really wants.', purpose: 'Catch errors early.', how: 'Reviews, prototyping, test-case generation.', example: 'Writing a test for R3 exposes that it is untestable.', related: 'Verification', deep: '<p>Checks: validity, consistency, completeness, realism, verifiability.</p>' }
    ],
    G: function () {
      const Q = VCS.reqe, P = Q.plan(40), T = Q.trace(), counts = t => Q.REQS.filter(r => r.type === t).length, bad = Q.REQS.filter(r => !Q.check(r).testable);
      return {
        intro: 'Twelve requirements for a city bus e-ticket app; release capacity 40 story points.',
        steps: [
          ['Classify', `<div class="calc">functional ${counts('F')}, non-functional ${counts('N')}, domain ${counts('D')}</div>`],
          ['Ambiguity check', `<div class="calc">${bad.map(r => `${r.id}: “${r.text}”  vague: ${Q.check(r).hits.join(', ') || '—'}${r.type === 'N' && !Q.check(r).measurable ? ' · no measurable quantity' : ''}`).join('\n')}</div>`],
          ['Rewrite', `<div class="calc">${Object.entries(Q.REWRITE).map(([k, v]) => `${k}′: ${v}`).join('\n')}</div>`],
          ['Musts', `<div class="calc">${P.must.map(r => `${r.id}(${r.pts})`).join(' + ')} = ${P.mustPts} points → ${P.left} left</div>`],
          ['Greedy by value/points', `<div class="calc">${P.greedy.map(r => `${r.id} ${r.val}/${r.pts}`).join(', ')} → value ${P.gVal}, ${P.gPts} points</div>`],
          ['Optimal knapsack', `<div class="calc">${P.opt.map(r => r.id).join(', ')} → value ${P.oVal}, ${P.oPts} points</div>`],
          ['Traceability', `<div class="calc">untested: ${T.uncovered.join(', ')}  (coverage ${Q.REQS.length - T.uncovered.length}/${Q.REQS.length})</div>`]
        ],
        result: `<p>Release 1 (optimal): Musts + ${P.opt.map(r => r.id).join(', ')} = value ${P.oVal} in ${P.oPts}/40 points. ${bad.length} requirements need rewriting before they can be tested; ${T.uncovered.length} have no test yet.</p>`,
        interpret: P.gVal === P.oVal ? 'Here the greedy value-per-point rule happens to find the optimum.' : `Greedy by value per point reaches ${P.gVal}; the exact knapsack finds ${P.oVal} — ratio rules can leave capacity unused.`,
        tryit: ['Is “The system shall be secure” testable?', '<div class="calc">No — rewrite e.g. “all traffic over TLS 1.3; passwords hashed with Argon2; passes OWASP ASVS level 2”.</div>']
      };
    },
    H: {
      tables: [
        { title: 'Requirement types', head: ['', 'Functional', 'Non-functional', 'Domain'], rows: [['States', 'What the system does', 'How well / constraints', 'Rules of the application area'], ['Example', 'Validate QR ticket', '99.9% availability', 'Regulated fare stages'], ['Scope', 'One feature', 'Whole system', 'Feature or system'], ['Check by', 'Functional test', 'Measurement / load test', 'Expert review, compliance test']] },
        { title: 'Elicitation techniques', head: ['Technique', 'Best for', 'Weakness'], rows: [['Interviews', 'Goals, pain points', 'People omit tacit knowledge'], ['Ethnography (observation)', 'How work really happens', 'Slow; misses future needs'], ['Scenarios / use cases', 'Interaction detail', 'Can miss NFRs'], ['Prototypes', 'UI and validation', 'Throw-away cost'], ['Workshops', 'Conflicts, priorities', 'Dominant voices']] }
      ],
      choose: { options: ['Functional', 'Non-functional', 'Domain'], questions: [['“Tickets shall be validated offline.”', [3, 0, 0], [1, 0, 0], 'Behaviour.'], ['“95% of purchases within 3 s.”', [0, 3, 0], [0, 1, 0], 'Quality.'], ['“Fares follow the regulated stage table.”', [1, 0, 3], [0, 0, 1], 'Domain rule.']] }
    },
    I: {
      adv: [['Fewer late surprises', 'Cheapest point to fix errors.'], ['Shared understanding', 'Customer and team agree.'], ['Testability', 'Acceptance criteria.'], ['Scope control', 'Priorities and baselines.']],
      dis: [['Time and cost', 'Up-front effort.'], ['Change', 'Needs keep moving.'], ['Natural language', 'Ambiguous.']],
      lim: [['Unknown unknowns', 'Not every need is visible.'], ['Stakeholder conflict', 'Needs negotiation.'], ['Over-specification', 'Constrains design.']],
      apps: [['Contracts and tenders', ''], ['Agile backlogs', ''], ['Safety-critical systems', ''], ['Product discovery', '']]
    },
    J: {
      defs: [['Functional requirement', `What the system ${kw('does')}.`], ['Non-functional requirement', `A ${kw('quality constraint')} on the whole system.`], ['Domain requirement', `Requirement from the ${kw('application domain')}.`]],
      two: [['Why must NFRs be measurable?', `<p>Otherwise they ${kw('cannot be tested')} or accepted.</p>`], ['What is MoSCoW?', `<p>${kw('Must, Should, Could, Won’t')} prioritisation.</p>`], ['What does a traceability matrix show?', `<p>Which ${kw('tests cover')} which requirements; gaps.</p>`]],
      five: [['For an online food-delivery app, give two functional, two non-functional and one domain requirement, written testably.', '<p>E.g. track order on a map; 99.5% availability 10:00–23:00; food hygiene rules for delivery temperature.</p>'], ['Explain four requirements validation checks.', '<p>Validity, consistency, completeness, realism, verifiability.</p>']],
      ten: [['A ministry wants a national vehicle-licence renewal system. Identify stakeholders, write functional, non-functional and domain requirements, prioritise them and describe how you would validate and trace them.', '<p>Stakeholder list, typed requirements with metrics, MoSCoW, reviews/prototypes, matrix.</p>']],
      numerical: [['Availability 99.9% over a 30-day month allows how many minutes of downtime?', '<div class="calc">0.001 × 30 × 24 × 60 = <span class="hl">43.2 min</span></div>'], ['Musts total 21 points; capacity 40. Points for Should/Could?', '<div class="calc"><span class="hl">19</span></div>']],
      marks: '<ul class="mb-0"><li>Classification with examples: 3.</li><li>Testable wording: 3.</li><li>Prioritisation: 2.</li><li>Validation/traceability: 2.</li></ul>',
      keywords: ['functional', 'non-functional', 'domain', 'stakeholder', 'elicitation', 'SRS', 'testable', 'MoSCoW', 'traceability', 'validation']
    },
    K: [
      { t: 'mcq', q: '“The system shall respond within 2 seconds for 95% of requests” is…', o: ['Functional', 'Non-functional', 'Domain', 'Not a requirement'], a: 1, why: 'Performance quality.', no: ['Not a behaviour.', null, 'Not a domain rule.', 'It is.'] },
      { t: 'tf', q: 'True or false: “The app shall be user-friendly” is a well-formed, testable requirement.', a: false, why: 'Vague; needs a metric.' },
      { t: 'mcq', q: 'A rule that interest is calculated daily as required by banking law is a…', o: ['Functional requirement', 'Domain requirement', 'Usability requirement', 'Design decision'], a: 1, why: 'From the domain.', no: ['Also behaviour, but its source is the domain.', null, 'No.', 'No.'] },
      { t: 'num', q: '99.5% availability over a 30-day month allows how many hours of downtime?', a: 3.6, tol: 0.01, why: '0.005 × 720 h.' },
      { t: 'fill', q: 'The prioritisation scheme Must / Should / Could / Won’t is called ____.', a: ['MoSCoW', 'moscow'], why: 'MoSCoW.' },
      { t: 'scn', q: 'Two stakeholders want contradictory behaviour. Which RE activity resolves it?', o: ['Coding', 'Negotiation during elicitation/analysis', 'Unit testing', 'Deployment'], a: 1, why: 'Conflicts are negotiated.', no: ['Too late.', null, 'No.', 'No.'] },
      { t: 'mcq', q: 'Observing users in their workplace to discover requirements is…', o: ['Prototyping', 'Ethnography', 'Inspection', 'Refactoring'], a: 1, why: 'Ethnography.', no: ['No.', null, 'No.', 'No.'] },
      { t: 'order', q: 'Order the RE activities.', o: ['Elicitation', 'Specification', 'Validation', 'Change management'], why: 'Spiral.' },
      { t: 'match', q: 'Match the check to its question.', o: [['Validity', 'Is it what the user needs?'], ['Consistency', 'Do requirements conflict?'], ['Completeness', 'Is everything included?'], ['Verifiability', 'Can it be tested?']], why: 'Validation checks.' },
      { t: 'num', q: 'Capacity 30 points, Musts need 34. How many valid releases exist?', a: 0, tol: 0, why: 'Musts must fit — renegotiate.' },
      { t: 'tf', q: 'True or false: a traceability matrix helps estimate the impact of a requirement change.', a: true, why: 'Shows linked design and tests.' }
    ],
    L: { scenario: 'Explain in an interview how you turn stakeholder wishes into requirements a team can build and test.', model: '<p>“I identify <b>stakeholders</b> and <b>elicit</b> with interviews, observation and prototypes. I classify into <b>functional</b>, <b>non-functional</b> and <b>domain</b> requirements and make every one <b>testable</b> — no ‘fast’ or ‘user-friendly’ without numbers. I prioritise with <b>MoSCoW</b>, plan releases within <b>capacity</b>, and keep a <b>traceability matrix</b> to tests so gaps and change impact are visible. Requirements are <b>validated</b> by reviews and prototypes.”</p>', checklist: ['Stakeholders', 'Elicitation', 'F/NF/domain', 'Testable', 'MoSCoW', 'Traceability', 'Validation'] },
    M: {
      myths: [['Requirements are written once at the start.', 'They evolve and must be managed.', ''], ['Non-functional requirements are optional extras.', 'They often decide architecture and acceptance.', ''], ['The customer knows exactly what they want.', 'Needs are discovered and negotiated.', ''], ['More detail is always better.', 'Over-specification constrains design.', ''], ['Testing starts after coding.', 'Test design starts with requirements.', '']],
      sheet: { def: 'Discover, specify, validate and manage what a system must do and how well.', flow: 'stakeholders → elicit → classify → testable → MoSCoW → plan → trace', points: ['F: behaviour; NF: qualities; domain: rules.', 'Quantify NFRs.', 'MoSCoW scope.', 'Capacity knapsack.', 'Traceability matrix.'], keywords: ['functional', 'non-functional', 'domain', 'MoSCoW', 'traceability'], formula: 'downtime = (1 − A) × period' }
    }
  });
})();
