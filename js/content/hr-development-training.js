/* VisualCS content — human resource development and training: HRD and strategic HRD, its aims and principles, perspectives and macro context, components (organisational learning, individual learning, blended learning, training, management development, emotional intelligence), the systems (ADDIE) approach with training needs analysis, and evaluation with Kirkpatrick's four levels, learning gain and Phillips ROI (sections A–M). Simulation: js/viz/hr-development-training.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('hr-development-training', {
    tagline: 'Human resource development grows the knowledge, skills and attitudes people need now and later. Done systematically it runs <b>analyse → design → develop → implement → evaluate</b>, and evaluation climbs <b>Kirkpatrick’s four levels</b> from “did they like it?” to “did results improve?”, ending in a return on investment.',
    A: {
      what: '<p><b>Human resource development</b> (HRD) provides learning and development opportunities to improve individual, team and organisational performance, through formal and informal routes. <b>Strategic HRD</b> takes a long-term view: making sure people with the right capabilities are available for present and future needs, building intellectual capital, a learning culture and systematic knowledge management. Its principles include leadership, alignment with business strategy, diversity, shared responsibility and equity. Different groups see HRD differently: top managers strategically, line managers operationally, employees developmentally. HRD also sits in a national context: labour markets, education systems and government policy shape the skills employers can find, and responsibility is shared between the education system, employers and employees. In practice “training” is increasingly called “learning” and trainers “facilitators”.</p><p>HRD has five components. <b>Organisational learning</b> builds know-how from experience by detecting and correcting errors, managing both <b>explicit</b> (written) and <b>tacit</b> (in people’s heads) knowledge. <b>Individual learning</b> uses self-directed learning, e-learning, coaching and mentoring. <b>Blended learning</b> combines delivery methods so they support each other. <b>Training</b> is planned instruction (presentations, discussion, case studies, role play, simulation); competency-based training is flexible, self-paced and assessed on demonstrated competence. <b>Management development</b> prepares managers on and off the job, and <b>emotional intelligence</b> (self-awareness, self-management, social awareness, relationship management) is central to it. The <b>systems approach</b>, often called <b>ADDIE</b>, runs: <b>analyse</b> needs at organisation, task and person level (a training needs analysis compares required and actual performance); <b>design</b> objectives, content and methods; <b>develop</b> materials and schedules; <b>implement</b> and monitor; <b>evaluate</b>. Kirkpatrick’s four levels are <b>reaction</b> (did they enjoy it?), <b>learning</b> (did knowledge transfer? measured by pre- and post-tests), <b>behaviour</b> (do they work differently?) and <b>results</b> (did performance improve?). Phillips adds a fifth: <b>ROI</b> = (monetary benefits − costs)/costs × 100.</p>',
      why: 'Skills date quickly. Firms that grow their own talent fill gaps faster and keep people longer, but training is expensive, so it must be aimed at real needs and its effect shown.',
      problem: 'Develop the capabilities the organisation needs, efficiently, and prove that the investment pays off.',
      where: 'Onboarding programmes, technical upskilling, leadership development, compliance training, apprenticeships, e-learning academies, mentoring schemes.',
      happens: 'Training needs analysis → objectives → design and develop → deliver → evaluate reaction, learning, behaviour, results → ROI → improve.',
      model: '<b>Learning to drive:</b> first check what the learner can already do (needs analysis), plan lessons for the gaps (design), prepare the car and route (develop), give the lessons (implement), then ask whether they liked it (reaction), test them (learning), watch how they drive alone a month later (behaviour), and count fewer accidents (results).',
      outcomes: ['Define HRD and strategic HRD.', 'Describe the five components of HRD.', 'Explain explicit vs tacit knowledge and EI.', 'Apply the ADDIE / systems approach.', 'Evaluate with Kirkpatrick’s four levels.', 'Compute learning gain and ROI.']
    },
    B: {
      title: 'Proving a customer-service training programme paid off',
      story: 'A bank’s call centre had rising complaints. A needs analysis compared required and actual performance and found agents lacked product knowledge and de-escalation skills. The HRD team designed a blended programme: e-learning modules on products, two classroom days of role play, and coaching by team leaders. Five agents in the pilot averaged 50 on a product test before and 73 after, a gain of 23 points, closing 46 % of the gap to full marks. Reaction surveys were positive; supervisors observed agents using the new de-escalation steps three months later; and complaints fell, saving an estimated 1.5 million a year in compensation and repeat calls. The programme cost 1.0 million (design 150 000, trainer fees 300 000, materials 50 000, trainee time 400 000 and venue 100 000), so ROI = (1.5 − 1.0)/1.0 × 100 = 50 % and the benefit–cost ratio 1.5.',
      life: [['🚗', 'Driving lessons', 'ADDIE.'], ['📝', 'Pre- and post-test', 'Learning gain.'], ['🍳', 'Grandma’s recipe in her head', 'Tacit knowledge.'], ['🧑‍🏫', 'Mentor', 'Individual learning.'], ['💰', 'Did it pay?', 'ROI.']],
      tech: [['Learning management systems', 'Moodle, Cornerstone', ''], ['E-learning authoring', 'Self-paced modules', ''], ['Skills platforms', 'Coursera, LinkedIn Learning', ''], ['Knowledge bases', 'Explicit knowledge', '']],
      map: [['Check skills', 'Needs analysis', ''], ['Lesson plan', 'Design', ''], ['Car and route', 'Develop', ''], ['Lessons', 'Implement', ''], ['Fewer accidents', 'Results level', '']],
      reality: 'Isolating training’s effect on results is hard; evaluators use control groups, trend lines or expert estimates and state their assumptions.'
    },
    C: {
      intro: 'Evaluation climbs from opinion to money.',
      math: `<div class="formula">learning gain = mean(post) − mean(pre) &nbsp;·&nbsp; normalised gain = (post − pre)/(max − pre)</div>
        <div class="formula">ROI % = (monetary benefits − programme costs)/programme costs × 100 &nbsp;·&nbsp; BCR = benefits / costs</div>
        <div class="formula">Kirkpatrick: reaction → learning → behaviour → results (→ ROI, Phillips)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'The systems (ADDIE) approach', desc: 'Needs to evaluation, then back.',
        nodes: [['a', 10, 80, 190, 60, 'Analyse', 'org · task · person', 'blue'], ['d', 230, 80, 190, 60, 'Design', 'objectives, methods', 'purple'], ['v', 450, 80, 190, 60, 'Develop', 'content, resources', 'amber'], ['i', 670, 80, 190, 60, 'Implement', 'deliver, monitor', 'green'], ['e', 890, 80, 200, 60, 'Evaluate', 'Kirkpatrick, ROI', 'red']],
        edges: [['a', 'd', ''], ['d', 'v', ''], ['v', 'i', ''], ['i', 'e', ''], ['e', 'a', 'improve']]
      },
      legend: [['blue', 'Needs'], ['green', 'Delivery'], ['red', 'Evidence']]
    },
    D: {
      intro: 'Walk the five components of HRD, run ADDIE on a call-centre problem, compare pre- and post-test scores, climb Kirkpatrick’s levels and compute ROI. The sliders set the annual benefit and the trainee-time cost.',
      whatif: 'At what annual benefit does ROI reach zero?',
      reality: 'Most organisations measure reaction and learning; far fewer measure behaviour and results, though those matter most.'
    },
    E: [
      ['HRD & SHRD', 'Learning for performance.', 'Purpose.', 'grow our own', 'Strategy', 'Capability', 'Components.'],
      ['Components', 'Org, individual, blended, training, management.', 'Routes.', 'tacit vs explicit', 'Needs', 'Mix', 'ADDIE.'],
      ['ADDIE', 'Analyse to evaluate.', 'System.', 'TNA', 'Gap', 'Programme', 'Learning.'],
      ['Learning gain', 'Pre vs post.', 'Level 2.', '50 → 73', 'Tests', 'Gain', 'Levels.'],
      ['Kirkpatrick', 'Four levels.', 'Evaluation.', 'reaction → results', 'Evidence', 'Verdict', 'ROI.'],
      ['ROI', 'Benefits vs costs.', 'Value.', '50 %', 'Money', 'ROI', 'Done.']
    ],
    F: [
      { term: 'Human resource development', alias: ['hrd', 'human resource development', 'learning and development', 'l&d', 'strategic hrd', 'shrd'], def: 'Providing learning and development to improve individual, team and organisational performance; strategic HRD aligns it with long-term needs.', purpose: 'Grow capability.', how: 'Formal and informal learning.', example: 'A leadership academy.', related: 'Training', deep: '<p>Training is short-term and job-focused; development is longer-term and career-focused.</p>' },
      { term: 'Organisational learning', alias: ['organisational learning', 'organizational learning', 'tacit knowledge', 'explicit knowledge', 'knowledge management', 'learning organisation'], def: 'An organisation’s acquisition of know-how from experience; managing explicit and tacit knowledge.', purpose: 'Keep and spread know-how.', how: 'Detect and correct; capture and share.', example: 'Post-incident reviews; wikis.', related: 'Knowledge management', deep: '<p>Tacit knowledge transfers best through mentoring and practice.</p>' },
      { term: 'Blended learning', alias: ['blended learning', 'e-learning', 'coaching', 'mentoring', 'self-directed learning'], def: 'A mix of delivery methods (online, classroom, coaching) designed to support each other.', purpose: 'Fit learners and content.', how: 'Combine modes.', example: 'E-learning then role play then coaching.', related: 'Training', deep: '<p>Choose modes by objective: knowledge online, skills in practice.</p>' },
      { term: 'Emotional intelligence', alias: ['emotional intelligence', 'eq', 'ei', 'management development'], def: 'Self-awareness, self-management, social awareness and relationship management.', purpose: 'Core of leadership development.', how: 'Feedback, coaching, practice.', example: 'Managing one’s reaction in a conflict.', related: 'Management development', deep: '<p>Distinguished from IQ, which predicts academic ability.</p>' },
      { term: 'ADDIE / systems approach', alias: ['addie', 'systems approach', 'training cycle', 'instructional design'], def: 'Analyse, design, develop, implement, evaluate.', purpose: 'Systematic training.', how: 'Each phase feeds the next; evaluation loops back.', example: 'Call-centre programme.', related: 'TNA', deep: '<p>Agile variants iterate small cycles quickly.</p>' },
      { term: 'Training needs analysis', alias: ['tna', 'training needs analysis', 'needs analysis', 'needs assessment'], def: 'Comparing required and actual performance at organisation, task and person level.', purpose: 'Target training where it matters.', how: 'Data, interviews, observation, appraisal results.', example: 'Agents lack product knowledge.', related: 'ADDIE', deep: '<p>Not every gap is a training gap: tools and motivation matter too (AMO).</p>' },
      { term: 'Kirkpatrick and ROI', alias: ['kirkpatrick', 'four levels', 'reaction', 'learning', 'behaviour', 'results', 'roi', 'phillips roi', 'return on investment'], def: 'Evaluation at reaction, learning, behaviour and results; Phillips adds ROI.', purpose: 'Show training’s value.', how: 'Surveys, tests, observation, metrics; (benefit − cost)/cost.', example: 'ROI 50 %.', related: 'Evaluation', deep: '<p>Higher levels are harder to measure and to attribute.</p>' }
    ],
    G: function () {
      const H = VCS.hrm, cost = H.TRAIN_COSTS.reduce((s, c) => s + c[1], 0), r = H.roi(1500000, cost), g = H.gain(H.PRE, H.POST);
      return {
        intro: 'Five agents’ product-test scores before and after, programme costs, and an estimated annual benefit of 1 500 000.',
        steps: [
          ['Pre and post means', `<div class="calc">pre [${H.PRE.join(', ')}] → ${g.pre} · post [${H.POST.join(', ')}] → ${g.post}</div>`],
          ['Learning gain', `<div class="calc">${g.post} − ${g.pre} = ${g.gain}; normalised (${g.gain})/(100 − ${g.pre}) = ${g.norm}</div>`],
          ['Total cost', `<div class="calc">${H.TRAIN_COSTS.map(c => c[1]).join(' + ')} = ${cost}</div>`],
          ['Net benefit', `<div class="calc">1 500 000 − ${cost} = ${r.net}</div>`],
          ['ROI and BCR', `<div class="calc">ROI = ${r.net} / ${cost} × 100 = ${r.roi} % · BCR = ${r.bcr}</div>`]
        ],
        result: `<p>Agents gained ${g.gain} points (${Math.round(g.norm * 100)} % of the possible gain); the programme returned ${r.roi} %.</p>`,
        interpret: 'Learning (level 2) is shown by test gains; ROI (level 5) needs the benefit estimate, so state how it was isolated from other causes.',
        tryit: ['ROI if benefits are 800 000 and costs 1 000 000?', '<div class="calc">(0.8 − 1.0)/1.0 = <span class="hl">−20 %</span></div>'],
        verify: { pre: g.pre, post: g.post, gain: g.gain, norm: g.norm, cost, roi: r.roi, bcr: r.bcr }
      };
    },
    H: {
      tables: [
        { title: 'Kirkpatrick’s four levels', head: ['Level', 'Question', 'Evidence'], rows: VCS.hrm.KIRK },
        { title: 'Components of HRD', head: ['Component', 'Examples'], rows: [['Organisational learning', 'Reviews, knowledge bases'], ['Individual learning', 'Self-study, e-learning, coaching, mentoring'], ['Blended learning', 'Online + classroom + coaching'], ['Training', 'Presentations, role play, simulation'], ['Management development', 'On/off the job, EI']] },
        { title: 'Training vs development', head: ['Aspect', 'Training', 'Development'], rows: [['Horizon', 'Short term', 'Long term'], ['Focus', 'Current job', 'Future roles'], ['Scope', 'Specific skills', 'Broad growth'], ['Initiated by', 'Organisation', 'Shared']] }
      ],
      choose: { options: ['Reaction', 'Learning', 'Behaviour'], questions: [['Smile sheets at the end of the day', [3, 0, 0], [1, 0, 0], 'Level 1.'], ['Pre- and post-training test', [0, 3, 0], [0, 1, 0], 'Level 2.'], ['Supervisor observes new practice on the job after 3 months', [0, 0, 3], [0, 0, 1], 'Level 3.']] }
    },
    I: {
      adv: [['Grow own talent', 'Fills gaps from within.'], ['Retention', 'Development keeps people.'], ['Performance', 'Skills raise output.'], ['Evidence', 'Kirkpatrick and ROI.']],
      dis: [['Cost', 'Trainee time is the biggest item.'], ['Transfer problem', 'Learning not used at work.'], ['Poaching', 'Trained staff leave.']],
      lim: [['Attribution', 'Results have many causes.'], ['Not all gaps are skills', 'AMO.'], ['Tacit knowledge', 'Hard to codify.']],
      apps: [['Onboarding', ''], ['Upskilling', ''], ['Leadership programmes', ''], ['Compliance', '']]
    },
    J: {
      defs: [['HRD', `Learning and development to improve ${kw('performance')}.`], ['Tacit knowledge', `Know-how held ${kw('in people’s heads')}.`], ['ROI', `(${kw('benefits − costs')})/costs × 100.`]],
      two: [['Name the five ADDIE phases.', '<p>Analyse, design, develop, implement, evaluate.</p>'], ['Name Kirkpatrick’s four levels.', '<p>Reaction, learning, behaviour, results.</p>'], ['Distinguish explicit and tacit knowledge.', '<p>Written vs in heads.</p>']],
      five: [['Compute the learning gain and ROI from the given data.', '<p>23 points; 50 %.</p>'], ['Explain the components of HRD.', '<p>Org, individual, blended, training, management development.</p>']],
      ten: [['Discuss the systems approach to HRD and how to evaluate training effectiveness, with a worked ROI.', '']],
      numerical: [['Mean of 45, 52, 60, 38, 55?', '<div class="calc"><span class="hl">50</span></div>'], ['(1.5 M − 1.0 M)/1.0 M?', '<div class="calc"><span class="hl">50 %</span></div>'], ['Normalised gain 23/50?', '<div class="calc"><span class="hl">0.46</span></div>']],
      marks: '<ul class="mb-0"><li>HRD concepts: 3.</li><li>ADDIE and TNA: 3.</li><li>Evaluation and ROI: 4.</li></ul>',
      keywords: ['HRD', 'strategic HRD', 'organisational learning', 'explicit knowledge', 'tacit knowledge', 'individual learning', 'coaching', 'mentoring', 'blended learning', 'training', 'competency-based training', 'management development', 'emotional intelligence', 'ADDIE', 'training needs analysis', 'Kirkpatrick', 'reaction', 'learning', 'behaviour', 'results', 'ROI']
    },
    K: [
      { t: 'num', q: 'Training costs 1 000 000 and yields benefits of 1 500 000. ROI %?', a: 50, tol: 0, why: '0.5/1.0 × 100.' },
      { t: 'num', q: 'Pre-test mean 50, post-test mean 73. Learning gain?', a: 23, tol: 0, why: '73 − 50.' },
      { t: 'mcq', q: 'Which Kirkpatrick level asks whether people work differently on the job?', o: ['Behaviour', 'Reaction', 'Learning', 'Results'], a: 0, why: 'Level 3.', no: [null, 'Level 1.', 'Level 2.', 'Level 4.'] },
      { t: 'tf', q: 'True or false: tacit knowledge is easily written down in manuals.', a: false, why: 'It lives in people’s heads.' },
      { t: 'tf', q: 'True or false: the first phase of ADDIE is analysing needs.', a: true, why: 'Analyse.' },
      { t: 'fill', q: 'Combining e-learning, classroom sessions and coaching is called ____ learning.', a: ['blended'], why: 'Blended.' },
      { t: 'match', q: 'Match the ADDIE phase to its activity.', o: [['Analyse', 'Training needs analysis'], ['Design', 'Set objectives and methods'], ['Implement', 'Deliver and monitor'], ['Evaluate', 'Kirkpatrick levels and ROI']], why: 'ADDIE.' },
      { t: 'scn', q: 'Staff pass the training test but nothing changes at work. Which level failed?', o: ['Behaviour (transfer)', 'Reaction', 'Learning', 'Design'], a: 0, why: 'Learning happened; transfer did not.', no: [null, 'Not shown.', 'They passed.', 'Possibly, but the failure shows at level 3.'] },
      { t: 'mcq', q: 'Which is NOT a key element of emotional intelligence?', o: ['Arithmetic speed', 'Self-awareness', 'Social awareness', 'Relationship management'], a: 0, why: 'That is cognitive.', no: [null, 'EI.', 'EI.', 'EI.'] },
      { t: 'order', q: 'Order Kirkpatrick’s levels from first to last.', o: ['Reaction', 'Learning', 'Behaviour', 'Results'], why: 'Levels 1–4.' }
    ],
    L: { scenario: 'Explain how you would design and evaluate a training programme.', model: '<p>“HRD provides learning to improve performance; strategic HRD aligns it with long-term needs through components such as organisational learning (explicit and tacit knowledge), individual and <b>blended learning</b>, training and management development, where <b>emotional intelligence</b> matters. Use the <b>ADDIE</b> systems approach: a <b>training needs analysis</b> at organisation, task and person level found agents lacked product knowledge and de-escalation skills; design and develop a blended programme; implement; then evaluate on <b>Kirkpatrick’s</b> four levels. Reaction surveys were positive; <b>learning</b> rose from 50 to 73 (gain 23, normalised 0.46); <b>behaviour</b> changed on the job; <b>results</b> showed fewer complaints worth 1.5 million. With costs of 1.0 million, <b>ROI</b> = (1.5 − 1.0)/1.0 = 50 % and BCR 1.5.”</p>', checklist: ['HRD/SHRD', 'Components', 'EI', 'ADDIE', 'TNA', 'Learning gain', 'Kirkpatrick', 'ROI'] },
    M: {
      myths: [['Training fixes every gap.', 'Check tools and motivation too.', ''], ['Happy trainees mean success.', 'Reaction is only level 1.', ''], ['Trainer fees are the main cost.', 'Trainee time often is.', ''], ['Development is HR’s job alone.', 'Shared with managers and employees.', ''], ['ROI can be measured precisely.', 'Benefits are estimates.', '']],
      sheet: { def: 'Learning for performance.', flow: 'analyse → design → develop → implement → evaluate', points: ['Five HRD components.', 'Explicit vs tacit.', 'EI for managers.', 'TNA: org, task, person.', 'Kirkpatrick 1–4.', 'ROI = (B − C)/C.'], keywords: ['HRD', 'ADDIE', 'Kirkpatrick', 'ROI'], formula: 'ROI = (B − C)/C × 100' }
    }
  });
})();
