/* VisualCS content — workplace health, safety and well-being: meaning, aims, coverage and benefits, shared responsibility, organisational, individual and engineering approaches, hazards vs risks and the likelihood × severity risk matrix, the hierarchy of controls, injury frequency and severity rates, audits, inspections, occupational health, stress and welfare (sections A–M). Simulation: js/viz/workplace-health-safety.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('workplace-health-safety', {
    tagline: 'A <b>hazard</b> is anything that can cause harm; a <b>risk</b> is the chance that it actually will, and how badly. Health and safety management finds hazards, scores risks as <b>likelihood × severity</b>, controls the worst first by the hierarchy of controls, and tracks results with injury <b>frequency and severity rates</b>.',
    A: {
      what: '<p>Workplace <b>health, safety and well-being</b> (occupational health, safety and welfare) covers the measures that keep the work environment free of hazards and people well physically, mentally and emotionally. <b>Health</b> is physical, mental and emotional fitness; <b>safety</b> is a hazard-free, conducive environment; <b>well-being</b> is welfare, happiness and quality of life. Hazards include chemical, biological (infectious disease), physical (accidents, noise, machinery), ergonomic and psychosocial ones (stress, bullying, violence, poor work–life balance). The aim is to protect employees and anyone affected by what the company does: their families, contractors, customers and the public. The benefits are a healthier, more loyal workforce, fewer disputes and insurance claims, better efficiency and reputation, and protection from unpredictable costs. It is a legal and moral duty and a <b>shared responsibility</b>: managers set strategy, run programmes, train, inspect and investigate accidents; individuals follow procedures, use protective equipment and look out for others.</p><p>Three approaches work together. The <b>organisational</b> approach sets policy, rules, a safety-first culture, committees, audits, records and penalties; the <b>individual</b> approach builds safety motivation through training, communication and rewarding safe behaviour; the <b>engineering</b> approach designs safe workplaces, equipment, clothing and ergonomics. A <b>risk assessment</b> identifies hazards, decides who might be harmed, evaluates the risk, records findings (required where there are five or more employees) and sets controls. Risk is commonly scored as <b>likelihood × severity</b> on 1–5 scales, giving 1–25, with bands such as low (under 8), medium (8–14) and high (15 and over). Controls follow the <b>hierarchy of controls</b>: eliminate the hazard, substitute something safer, engineering controls (guards, ventilation), administrative controls (procedures, training, rotas) and, last, personal protective equipment. Performance is tracked by the <b>lost-time injury frequency rate</b> (injuries × 1 000 000 / hours worked) and a <b>severity rate</b> (days lost × 1 000 000 / hours worked). Other duties include <b>safety audits</b> (a comprehensive review of the whole system), <b>safety inspections</b> (checks of specific areas and equipment), occupational health programmes, stress management and welfare services.</p>',
      why: 'Accidents and ill health hurt people first, then families, colleagues and the business. Most are preventable by finding hazards early and controlling them in the right order.',
      problem: 'Prevent harm to people at and around work, prioritising effort where risk is greatest.',
      where: 'Factories, warehouses, construction, hospitals, offices (ergonomics and stress), laboratories, transport.',
      happens: 'Identify hazards → who is at risk → score likelihood × severity → control by the hierarchy → record → monitor rates, audits and inspections → review.',
      model: '<b>A kitchen:</b> a sharp knife is a hazard; the risk depends on how often it is used carelessly (likelihood) and how bad a cut could be (severity). You could remove the job (buy pre-cut vegetables: elimination), use a safer tool (substitution), fit a guard (engineering), train the cooks and set a knife routine (administrative), and as a last line wear cut-resistant gloves (PPE).',
      outcomes: ['Define health, safety and well-being.', 'Distinguish hazard and risk.', 'Score risks with a likelihood × severity matrix.', 'Apply the hierarchy of controls.', 'Compute frequency and severity rates.', 'Explain audits, inspections and well-being programmes.']
    },
    B: {
      title: 'A warehouse risk assessment',
      story: 'A distribution centre with 250 workers ran a risk assessment. Forklift loading near pedestrians scored likelihood 3 × severity 5 = 15 (high); an unguarded press 2 × 5 = 10; a wet canteen floor 4 × 2 = 8; chemical storage 2 × 4 = 8; and screen posture in the office 4 × 1 = 4. The forklift risk came first: the team separated pedestrian and forklift routes with barriers (engineering), introduced a banksman rule (administrative) and kept high-visibility vests as the last line (PPE). The press got a fixed guard; the canteen got a non-slip floor and a spill routine. Over the previous year the site had recorded 6 lost-time injuries and 90 days lost. With 250 people working 45 hours for 48 weeks (540 000 hours), its lost-time injury frequency rate was 11.11 per million hours and its severity rate 166.67 days per million hours, an average of 15 days per injury. The next year’s target was to halve the frequency rate.',
      life: [['🔪', 'Kitchen knife', 'Hazard vs risk.'], ['🚦', 'Traffic light', 'Risk bands.'], ['🧤', 'Gloves last', 'Hierarchy of controls.'], ['🩺', 'Annual check-up', 'Occupational health.'], ['📋', 'Fire drill checklist', 'Inspection.']],
      tech: [['Incident reporting apps', 'Near misses', ''], ['ISO 45001', 'OHS management standard', ''], ['Wearable sensors', 'Fatigue, gas', ''], ['Ergonomic assessment tools', 'Workstations', '']],
      map: [['Knife', 'Hazard', ''], ['Chance of a cut × how bad', 'Risk', ''], ['Pre-cut vegetables', 'Elimination', ''], ['Guard', 'Engineering control', ''], ['Gloves', 'PPE', '']],
      reality: 'Rates per 200 000 hours (100 workers for a year) are also common, especially in the US; always state the base when comparing.'
    },
    C: {
      intro: 'Score risks; rate outcomes.',
      math: `<div class="formula">risk score = likelihood (1–5) × severity (1–5) → low &lt; 8 · medium 8–14 · high ≥ 15</div>
        <div class="formula">LTIFR = lost-time injuries × 1 000 000 / hours worked &nbsp;·&nbsp; severity rate = days lost × 1 000 000 / hours worked</div>
        <div class="formula">hours worked = employees × hours per week × weeks</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Risk assessment process', desc: 'From hazard to review.',
        nodes: [['h', 10, 80, 180, 60, 'Identify hazards', 'walk, ask, records', 'blue'], ['w', 220, 80, 180, 60, 'Who is at risk', 'staff, public', 'purple'], ['e', 430, 80, 200, 60, 'Evaluate', 'likelihood × severity', 'amber'], ['c', 660, 80, 200, 60, 'Control', 'hierarchy of controls', 'green'], ['r', 890, 80, 200, 60, 'Record & review', 'monitor, audit', 'red']],
        edges: [['h', 'w', ''], ['w', 'e', ''], ['e', 'c', ''], ['c', 'r', ''], ['r', 'h', 'repeat']]
      },
      legend: [['amber', 'Score'], ['green', 'Act'], ['red', 'Check']]
    },
    D: {
      intro: 'See the hazard types and the three approaches, plot five hazards on a likelihood × severity matrix, apply the hierarchy of controls to the worst, and compute frequency and severity rates. The sliders set the number of lost-time injuries and the number of employees.',
      whatif: 'With the same 6 injuries but 500 employees, what is the LTIFR?',
      reality: 'Near-miss reporting finds hazards before anyone is hurt; a healthy safety culture reports many near misses.'
    },
    E: [
      ['HS&W meaning', 'Health, safety, well-being.', 'Scope.', 'who is covered', 'Workplace', 'Duty', 'Approaches.'],
      ['Approaches', 'Organisational, individual, engineering.', 'How.', 'culture, training, design', 'Hazards', 'Programme', 'Assess.'],
      ['Risk matrix', 'Likelihood × severity.', 'Prioritise.', 'forklift 15', 'Hazards', 'Scores', 'Control.'],
      ['Hierarchy of controls', 'Eliminate → PPE.', 'Act.', 'barriers before vests', 'Top risk', 'Controls', 'Measure.'],
      ['Injury rates', 'LTIFR and severity.', 'Outcomes.', '11.11; 166.67', 'Injuries, hours', 'Rates', 'Other duties.'],
      ['Audits & well-being', 'Audits, inspections, health, stress.', 'Sustain.', 'ISO 45001', 'System', 'Improvement', 'Done.']
    ],
    F: [
      { term: 'Health, safety and well-being', alias: ['health and safety', 'occupational health and safety', 'ohs', 'osh', 'well-being', 'wellbeing', 'welfare'], def: 'Measures keeping the workplace hazard-free and people physically, mentally and emotionally well.', purpose: 'Protect people.', how: 'Policy, assessment, controls, programmes.', example: 'A safety-first culture.', related: 'Risk assessment', deep: '<p>Covers employees, contractors, customers and the public.</p>' },
      { term: 'Hazard vs risk', alias: ['hazard', 'risk', 'psychosocial hazard', 'ergonomic hazard'], def: 'A hazard can cause harm; risk is the chance and severity of harm actually occurring.', purpose: 'Separate source from exposure.', how: 'List hazards; evaluate risk.', example: 'A wet floor (hazard); slip chance × injury (risk).', related: 'Risk matrix', deep: '<p>Psychosocial hazards include stress, bullying and long hours.</p>' },
      { term: 'Risk matrix', alias: ['risk matrix', 'likelihood', 'severity', 'risk score', 'risk assessment'], def: 'Scoring risk as likelihood × severity, each 1–5, banded low/medium/high.', purpose: 'Prioritise controls.', how: 'Multiply and band.', example: '3 × 5 = 15 (high).', related: 'Hierarchy of controls', deep: '<p>Record assessments where there are five or more employees.</p>' },
      { term: 'Hierarchy of controls', alias: ['hierarchy of controls', 'elimination', 'substitution', 'engineering controls', 'administrative controls', 'ppe', 'personal protective equipment'], def: 'Control order: eliminate, substitute, engineer, administer, then PPE.', purpose: 'Use the most effective controls first.', how: 'Work down the list.', example: 'Barriers before hi-vis vests.', related: 'Risk matrix', deep: '<p>PPE is last because it relies on people using it correctly every time.</p>' },
      { term: 'Injury frequency and severity rates', alias: ['ltifr', 'lost time injury frequency rate', 'frequency rate', 'severity rate', 'incident rate'], def: 'Injuries or days lost per million hours worked.', purpose: 'Compare safety performance.', how: '× 1 000 000 / hours.', example: '6 injuries in 540 000 h → 11.11.', related: 'Audits', deep: '<p>Some use 200 000 hours as the base.</p>' },
      { term: 'Approaches to OHS', alias: ['organisational approach', 'individual approach', 'engineering approach', 'safety culture', 'ergonomics'], def: 'Organisational (policy, culture), individual (training, motivation) and engineering (design) approaches.', purpose: 'Cover systems, people and things.', how: 'Combine all three.', example: 'Policy + training + guards.', related: 'Hierarchy of controls', deep: '<p>Ergonomics fits the work to the worker.</p>' },
      { term: 'Audits and inspections', alias: ['safety audit', 'safety inspection', 'occupational health programme', 'stress management', 'welfare services'], def: 'Audit: a full review of the safety system. Inspection: a check of specific areas and equipment.', purpose: 'Verify and improve.', how: 'Scheduled checks, external auditors.', example: 'Monthly floor inspection; annual audit.', related: 'Well-being', deep: '<p>Occupational health programmes add screening, counselling and wellness support.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, rs = H.HAZARDS.map(h => [h[0], H.risk(h[1], h[2])]), hr = H.hours(250, 45, 48), ir = H.injuryRates(6, 90, hr);
      return {
        intro: 'Five hazards (likelihood, severity) and a year with 6 lost-time injuries and 90 days lost; 250 employees × 45 h × 48 weeks.',
        steps: [
          ['Risk scores', `<div class="calc">${rs.map(([n, r]) => `${n} ${r.score} (${r.band})`).join('<br>')}</div>`],
          ['Priority', `<div class="calc">${rs.slice().sort((a, b) => b[1].score - a[1].score).map(r => r[0]).join(' → ')}</div>`],
          ['Hours worked', `<div class="calc">250 × 45 × 48 = ${hr}</div>`],
          ['LTIFR', `<div class="calc">6 × 1 000 000 / ${hr} = ${ir.ltifr}</div>`],
          ['Severity rate', `<div class="calc">90 × 1 000 000 / ${hr} = ${ir.severity}; ${ir.avgDays} days per injury</div>`]
        ],
        result: `<p>Forklift loading is the top risk (15, high). The site’s LTIFR is ${ir.ltifr} and severity rate ${ir.severity} per million hours.</p>`,
        interpret: 'The matrix tells you where to act first; the rates tell you whether acting worked.',
        tryit: ['LTIFR for 6 injuries in 1 080 000 hours?', '<div class="calc">6 × 10⁶ / 1 080 000 = <span class="hl">5.56</span></div>'],
        verify: { scores: rs.map(r => r[1].score), bands: rs.map(r => r[1].band), hours: hr, ltifr: ir.ltifr, sev: ir.severity, avg: ir.avgDays }
      };
    },
    H: {
      tables: [
        { title: 'Hierarchy of controls', head: ['Level', 'Example (forklift risk)'], rows: [['Eliminate', 'Automate loading, remove pedestrians'], ['Substitute', 'Smaller, slower vehicles'], ['Engineering', 'Barriers separating routes'], ['Administrative', 'Banksman rule, training, rotas'], ['PPE', 'High-visibility vests, safety shoes']] },
        { title: 'Three approaches', head: ['Approach', 'Examples'], rows: [['Organisational', 'Policy, safety culture, committees, audits, records, penalties'], ['Individual', 'Training, communication, rewarding safe behaviour'], ['Engineering', 'Safe design of workplaces, tools, clothing; ergonomics']] },
        { title: 'Audit vs inspection', head: ['Aspect', 'Audit', 'Inspection'], rows: [['Scope', 'Whole safety system', 'Specific area or equipment'], ['Frequency', 'Periodic (e.g. yearly)', 'Frequent (e.g. weekly)'], ['By', 'Advisers, external agencies', 'Supervisors, safety reps']] }
      ],
      choose: { options: ['Engineering control', 'Administrative control', 'PPE'], questions: [['Fit a fixed guard to a press', [3, 0, 0], [1, 0, 0], 'Physical barrier.'], ['Introduce a permit-to-work procedure', [0, 3, 0], [0, 1, 0], 'Procedure.'], ['Issue ear defenders', [0, 0, 3], [0, 0, 1], 'Last line.']] }
    },
    I: {
      adv: [['Fewer injuries', 'People protected.'], ['Lower costs', 'Claims, downtime.'], ['Morale and loyalty', 'Trust in management.'], ['Compliance', 'Legal duty met.']],
      dis: [['Upfront cost', 'Guards, training.'], ['Paperwork', 'Records, audits.'], ['Complacency', 'Low rates can hide risks.']],
      lim: [['Subjective scores', 'Matrix judgements vary.'], ['Under-reporting', 'Rates look better than reality.'], ['Psychosocial risks', 'Harder to measure.']],
      apps: [['Manufacturing', ''], ['Construction', ''], ['Healthcare', ''], ['Offices (ergonomics, stress)', '']]
    },
    J: {
      defs: [['Hazard', `Anything that ${kw('can cause harm')}.`], ['Risk', `${kw('Likelihood × severity')} of harm.`], ['LTIFR', `Lost-time injuries × ${kw('1 000 000 / hours')}.`]],
      two: [['Distinguish hazard and risk.', '<p>Source vs chance and severity.</p>'], ['List the hierarchy of controls.', '<p>Eliminate, substitute, engineer, administer, PPE.</p>'], ['Distinguish an audit and an inspection.', '<p>Whole system vs specific area.</p>']],
      five: [['Score and rank the five hazards.', '<p>Forklift 15, press 10, floor 8, chemicals 8, posture 4.</p>'], ['Compute LTIFR and severity rate.', '<p>11.11; 166.67.</p>']],
      ten: [['Explain how to manage workplace health and safety, including risk assessment, controls and performance measures.', '<p>Full answer.</p>']],
      numerical: [['3 × 5?', '<div class="calc"><span class="hl">15 (high)</span></div>'], ['250 × 45 × 48?', '<div class="calc"><span class="hl">540 000 h</span></div>'], ['6 × 10⁶ / 540 000?', '<div class="calc"><span class="hl">11.11</span></div>']],
      marks: '<ul class="mb-0"><li>Concepts and approaches: 3.</li><li>Risk assessment and controls: 4.</li><li>Rates and audits: 3.</li></ul>',
      keywords: ['health', 'safety', 'well-being', 'hazard', 'risk', 'risk assessment', 'likelihood', 'severity', 'risk matrix', 'hierarchy of controls', 'elimination', 'substitution', 'engineering controls', 'administrative controls', 'PPE', 'LTIFR', 'severity rate', 'safety audit', 'safety inspection', 'ergonomics', 'stress management']
    },
    K: [
      { t: 'num', q: 'Likelihood 3, severity 5. Risk score?', a: 15, tol: 0, why: '3 × 5.' },
      { t: 'num', q: '6 lost-time injuries in 540 000 hours. LTIFR per million hours (2 decimals)?', a: 11.11, tol: 0.01, why: '6 × 10⁶ / 540 000.' },
      { t: 'mcq', q: 'Which is the most effective control?', o: ['Elimination', 'PPE', 'Training', 'Warning signs'], a: 0, why: 'Top of the hierarchy.', no: [null, 'Last resort.', 'Administrative.', 'Administrative.'] },
      { t: 'tf', q: 'True or false: a hazard is the likelihood that harm will occur.', a: false, why: 'That is risk.' },
      { t: 'tf', q: 'True or false: risk assessments must be recorded where there are five or more employees.', a: true, why: 'Recording duty.' },
      { t: 'fill', q: 'Fixed guards and ventilation are ____ controls.', a: ['engineering'], why: 'Engineering.' },
      { t: 'match', q: 'Match the approach to an example.', o: [['Organisational', 'Safety committee and policy'], ['Individual', 'Rewarding safe behaviour'], ['Engineering', 'Ergonomic workstation design'], ['PPE', 'Safety goggles']], why: 'Approaches.' },
      { t: 'scn', q: 'Forklifts and pedestrians share an aisle (risk 15). First action?', o: ['Separate routes with physical barriers', 'Hand out hi-vis vests only', 'Put up a poster', 'Do nothing until an accident'], a: 0, why: 'Engineering before PPE.', no: [null, 'PPE is last.', 'Weak.', 'No.'] },
      { t: 'mcq', q: 'A comprehensive review of the entire safety management system is a…', o: ['Safety audit', 'Safety inspection', 'Risk score', 'Near miss'], a: 0, why: 'Audit.', no: [null, 'Specific area.', 'No.', 'An event.'] },
      { t: 'order', q: 'Order the hierarchy of controls from most to least effective.', o: ['Eliminate', 'Substitute', 'Engineering controls', 'Administrative controls', 'PPE'], why: 'Hierarchy.' }
    ],
    L: { scenario: 'Explain how a site should manage health and safety.', model: '<p>“Health, safety and well-being protect people physically, mentally and emotionally; it is a legal and moral duty shared by managers and individuals, using <b>organisational</b> (policy, culture), <b>individual</b> (training, motivation) and <b>engineering</b> (design, ergonomics) approaches. A <b>risk assessment</b> identifies <b>hazards</b>, who is at risk, and scores <b>risk = likelihood × severity</b>: forklift loading 3 × 5 = 15 (high), the press 10, the floor and chemicals 8, posture 4. Controls follow the <b>hierarchy</b>: eliminate, substitute, engineering (barriers), administrative (banksman, training) and PPE last. Results are tracked by <b>LTIFR</b> = 6 × 10⁶ / 540 000 = 11.11 and a <b>severity rate</b> of 166.67, with <b>audits</b>, <b>inspections</b>, occupational health and stress programmes sustaining improvement.”</p>', checklist: ['Definitions', 'Shared duty', 'Three approaches', 'Hazard vs risk', 'Matrix scores', 'Hierarchy', 'Rates', 'Audits'] },
    M: {
      myths: [['PPE is the main control.', 'It is the last resort.', ''], ['Safety is only for factories.', 'Offices have ergonomic and stress risks.', ''], ['Low injury rates mean no risk.', 'Near misses and under-reporting.', ''], ['Safety is the safety officer’s job.', 'Shared responsibility.', ''], ['Hazard and risk mean the same.', 'Source vs chance.', '']],
      sheet: { def: 'Keep people safe and well at work.', flow: 'identify → who → score → control → record → review', points: ['Hazard vs risk.', 'Risk = L × S.', 'Eliminate → PPE.', 'LTIFR = inj × 10⁶ / h.', 'Severity = days × 10⁶ / h.', 'Audit vs inspection.'], keywords: ['hazard', 'risk', 'hierarchy', 'LTIFR'], formula: 'risk = L × S' }
    }
  });
})();
