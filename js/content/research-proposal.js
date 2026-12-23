/* VisualCS content — writing a research proposal: what a proposal is and how it differs from a thesis, its components (abstract, introduction with background, motivation, problem, objectives and suppositions, literature review, method, schedule, conclusion, bibliography), checking an abstract and objectives, significance types, and a dependency-based schedule with its critical path (sections A–M). Simulation: js/viz/research-proposal.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const SECTIONS = [['Abstract', 'Standalone ~300 words: motivation, problem, approach, expected outcomes, concluding remark'], ['Introduction', 'Background, motivation, problem statement, research objectives, preliminary suppositions and implications'], ['Literature review', 'The research gap; connect related work to your objectives'], ['Proposed method', 'How each objective will be achieved; data, tools, evaluation'], ['Schedule / timeline', 'Tasks in order with dependencies'], ['Conclusion', 'One or two paragraphs: why the problem matters and the study is unique'], ['Bibliography', 'Every source cited, in one consistent style']];
  /** Abstract check: word count and the parts it should contain. */
  const PARTS = { motivation: /\b(important|growing|critical|costly|need|demand)\b/, problem: /\b(problem|challenge|lack|difficult|no existing|limited)\b/, approach: /\b(we propose|propose|approach|method|using|we will)\b/, outcomes: /\b(expected|expect|will produce|outcome|result in|achieve)\b/ };
  function abstractCheck(text) { const t = text.toLowerCase(), words = text.trim().split(/\s+/).length, has = Object.fromEntries(Object.entries(PARTS).map(([k, re]) => [k, re.test(t)])); return { words, ok: words <= 300, has, missing: Object.keys(has).filter(k => !has[k]) }; }
  const ABSTRACT = 'Chest X-rays are the most common imaging test, and radiologists face a growing workload. There is a lack of automatic captioning systems for lung X-rays, and no existing dataset for this task in our hospitals. We propose a captioning approach using object detection to guide a transformer decoder, together with a new annotated dataset. We expect the system to produce clinically accurate draft reports and to reduce reporting time.';
  /** Objectives: 3–5, each starting “To <verb>”. */
  const VERBS = ['identify', 'design', 'develop', 'analyse', 'analyze', 'produce', 'evaluate', 'enhance', 'compare', 'investigate', 'build', 'implement'];
  function objectivesCheck(list) { const each = list.map(o => { const m = o.match(/^to\s+(\w+)/i); return !!m && VERBS.includes(m[1].toLowerCase()); }); return { n: list.length, countOk: list.length >= 3 && list.length <= 5, each, ok: list.length >= 3 && list.length <= 5 && each.every(Boolean) }; }
  const OBJECTIVES = ['To produce a new dataset for automatic X-ray image captioning', 'To design and develop a feature-extraction method for X-ray captioning', 'To design and develop an automatic captioning system for lung X-ray images', 'To enhance captioning performance using object detection'];
  const BAD_OBJ = ['Captioning', 'To learn about deep learning', 'Make the best model'];
  /** Significance of the anticipated results. */
  const SIG = [['Substantive', /\b(policy|practice|guideline|regulation|hospital|industry)\b/], ['Theoretical', /\b(understanding|theory|explain|why)\b/], ['Methodological', /\b(method|technique|way of analysing|way of analyzing|tool|metric)\b/]];
  const significance = s => { const t = s.toLowerCase(); const hit = SIG.find(([, re]) => re.test(t)); return hit ? hit[0] : 'Substantive'; };
  const IMPLICATIONS = ['Results could inform a national guideline for reporting chest X-rays in hospitals', 'Results could deepen understanding of why attention helps rare findings', 'Results could give a new metric for analysing caption quality'];
  /** Schedule: tasks with durations (weeks) and dependencies; forward/backward pass gives slack and the critical path. */
  const TASKS = [['Literature review', 4, []], ['Problem definition', 2, ['Literature review']], ['Dataset collection', 5, ['Problem definition']], ['Method design', 4, ['Problem definition']], ['Implementation', 6, ['Method design']], ['Evaluation', 3, ['Implementation', 'Dataset collection']], ['Report writing', 3, ['Evaluation']]];
  function schedule(tasks = TASKS) {
    const by = {}; tasks.forEach(([n, d, p]) => { by[n] = { n, d, p, es: 0, ef: 0 }; });
    tasks.forEach(([n]) => { const t = by[n]; t.es = Math.max(0, ...t.p.map(q => by[q].ef)); t.ef = t.es + t.d; });
    const end = Math.max(...tasks.map(([n]) => by[n].ef));
    [...tasks].reverse().forEach(([n]) => { const t = by[n], succ = tasks.filter(([, , p]) => p.includes(n)).map(([m]) => by[m]); t.lf = succ.length ? Math.min(...succ.map(s => s.ls)) : end; t.ls = t.lf - t.d; t.slack = t.ls - t.es; });
    return { tasks: tasks.map(([n]) => by[n]), end, critical: tasks.filter(([n]) => by[n].slack === 0).map(([n]) => n) };
  }
  const withImpl = w => schedule(TASKS.map(t => t[0] === 'Implementation' ? [t[0], w, t[2]] : t));
  VCS.resprop = { SECTIONS, PARTS, abstractCheck, ABSTRACT, VERBS, objectivesCheck, OBJECTIVES, BAD_OBJ, SIG, significance, IMPLICATIONS, TASKS, schedule, withImpl };

  VCS.defineTopic('research-proposal', {
    tagline: 'A research proposal is written <b>before</b> the work to say <b>what</b> you will research, <b>why</b> it matters and <b>how</b> you will do it — abstract, introduction, objectives, literature, method, a <b>schedule</b> with its critical path, conclusion and references.',
    A: {
      what: 'A research proposal is a formal document that explains what you plan to research, why it is worth researching and how you will do it. It differs from a research report or thesis: the proposal is prepared before the research begins and introduces the problem, its motivation and the plan; the thesis is written during and after the work and adds methods, results and discussion. Faculty review proposals to accept or deny the research, so a strong proposal gets approval to start. The topic must be specific with a well-defined scope — what is being investigated, who or what it involves, and in what context. A proposal has seven components. The abstract is a standalone paragraph of about 300 words giving the motivation (why the reader might want to read on), the problem, the approach, the expected outcomes and a concluding remark. The introduction is a narrative that briefly answers: what is the central research problem and the topic of study; what makes it unique (novelty); which methods will analyse it; why it is important and why anyone should care about the outcomes (motivation, the “so what?” question); what the exact objectives are; and, in some cases, its commercial value. It contains the background and motivation (context, rationale, the major issues and how the study builds on previous work), the problem statement (what, why, how), the research objectives, and preliminary suppositions and implications. Objectives summarise what the project will accomplish and give it direction: set three to five achievable objectives, usually starting “To identify…”, “To design…”, “To develop…”, “To analyse…”, “To produce…” — for example, to produce a new dataset for automatic X-ray captioning, to design and develop a feature-extraction method, to design and develop the captioning system, and to enhance its performance using object detection. Preliminary suppositions and implications argue how the research will refine, revise or extend existing knowledge and how the anticipated results could affect future research, theory, practice, interventions or policy; the significance may be substantive (a potential new policy or practice), theoretical (a new understanding) or methodological (a new way of analysing). The literature review identifies the research gap and connects related work to the objectives. The proposed method explains how each objective will be achieved. The schedule or timeline is a visual list of tasks in chronological order showing the whole project from start to finish and, importantly, which tasks depend on others; a forward pass gives each task’s earliest start and finish, a backward pass its latest start, and tasks with zero slack form the critical path that fixes the project length — delay one of them and the whole project slips. The conclusion, one or two paragraphs, reiterates why the problem is worth investigating, why the study is unique and how it will advance knowledge, without repeating earlier sentences. The bibliography lists every source in a consistent citation style.',
      why: 'No proposal, no project: final-year projects, postgraduate research and grants are all approved on the proposal, and its plan becomes the contract you are measured against.',
      problem: 'Convince reviewers that a specific, feasible, valuable piece of research should go ahead, and plan it.',
      where: 'Final-year project proposals, MSc/PhD proposals, grant and funding applications, industry R&D pitches.',
      happens: 'Abstract → introduction (background, motivation, problem, objectives, suppositions) → literature review and gap → method → schedule → conclusion → bibliography → review → approval.',
      model: '<b>An architect’s plan:</b> before any building starts, the client sees what will be built, why it is needed, how it will be built and in what order — and approves the plan, not the building.',
      outcomes: ['Define a research proposal and contrast it with a thesis.', 'List and describe its components.', 'Write an abstract and 3–5 objectives.', 'State significance as substantive, theoretical or methodological.', 'Plan a schedule and find its critical path.']
    },
    B: {
      title: 'A captioning proposal',
      story: 'A student proposes automatic captioning of lung X-rays. Her 69-word abstract covers motivation (growing radiologist workload), the problem (no captioning system or local dataset), the approach (object detection guiding a transformer) and expected outcomes (accurate draft reports). Four objectives each start “To produce / design / enhance…”. Her schedule has seven tasks: literature review (4 weeks) → problem definition (2) → method design (4) → implementation (6) → evaluation (3) → writing (3) is the critical path of 22 weeks, while dataset collection (5 weeks) has 5 weeks of slack. When implementation slips to 8 weeks, the whole project becomes 24 weeks.',
      life: [['🏗️', 'Planning permission', 'Approve the plan first.'], ['🧳', 'Trip itinerary', 'Schedule and dependencies.'], ['💼', 'A business plan', 'What, why, how.'], ['🎬', 'A film pitch', 'Abstract.'], ['🍳', 'Recipe timing', 'Critical path.']],
      tech: [['Gantt chart', 'Timeline', ''], ['Critical path method', 'Slack and project length', ''], ['Reference manager', 'Bibliography', ''], ['LaTeX templates', 'Formatting', '']],
      map: [['Drawings', 'Method', ''], ['Client brief', 'Problem and objectives', ''], ['Build order', 'Schedule', ''], ['Approval', 'Acceptance', '']],
      reality: 'Funding bodies reject many proposals on feasibility alone: unclear objectives or an unrealistic timeline sink otherwise good ideas.'
    },
    C: {
      intro: 'Seven sections; the schedule’s zero-slack chain sets the length.',
      math: `<div class="formula">ES = max(EF of predecessors) · EF = ES + d · LF = min(LS of successors) · LS = LF − d · slack = LS − ES</div>
        <div class="formula">critical path = tasks with slack 0; project length = max EF</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Components of a proposal', desc: 'Abstract, introduction, literature review, method, schedule, conclusion and bibliography.',
        nodes: [['a', 10, 70, 140, 60, 'Abstract', '~300 words', 'slate'], ['i', 180, 70, 170, 60, 'Introduction', 'problem, objectives', 'blue'], ['l', 380, 70, 160, 60, 'Literature', 'gap', 'purple'], ['m', 570, 70, 150, 60, 'Method', 'how', 'green'], ['s', 750, 70, 150, 60, 'Schedule', 'critical path', 'amber'], ['c', 930, 70, 160, 60, 'Conclusion', '+ bibliography', 'red']],
        edges: [['a', 'i', ''], ['i', 'l', ''], ['l', 'm', ''], ['m', 's', ''], ['s', 'c', '']]
      },
      legend: [['blue', 'Introduction'], ['purple', 'Literature'], ['green', 'Method'], ['amber', 'Schedule']]
    },
    D: {
      intro: 'Walk through the sections, check an abstract and objectives, classify significance, and build the schedule; change the implementation time and watch the critical path.',
      whatif: 'Shorten implementation to 2 weeks: does dataset collection become critical?',
      reality: 'Real schedules add buffers and milestones; this one is a clean dependency network.'
    },
    E: [
      ['Proposal vs thesis', 'Before vs after the research.', 'Get approval.', 'Scope', 'Idea', 'Plan', 'Sections.'],
      ['Sections', 'Abstract to bibliography.', 'Standard structure.', 'Seven parts', 'Plan', 'Outline', 'Abstract.'],
      ['Abstract', '~300 words: motivation, problem, approach, outcomes.', 'Standalone.', 'Word count', 'Draft', 'Checked', 'Objectives.'],
      ['Objectives', '3–5, “To …”.', 'Direction.', 'Achievable', 'Problem', 'List', 'Significance.'],
      ['Suppositions', 'Substantive, theoretical, methodological.', 'Impact.', 'Implications', 'Results', 'Type', 'Schedule.'],
      ['Schedule', 'Dependencies, critical path.', 'Feasibility.', 'Slack', 'Tasks', 'Timeline', 'Done.']
    ],
    F: [
      { term: 'Research proposal', alias: ['research proposal', 'proposal', 'project proposal'], def: 'A formal document of what, why and how you plan to research.', purpose: 'Gain approval.', how: 'Seven sections.', example: 'X-ray captioning.', related: 'Thesis', deep: '<p>Before the research.</p>' },
      { term: 'Abstract', alias: ['abstract'], def: 'A standalone ~300-word summary.', purpose: 'Sell the proposal.', how: 'Motivation, problem, approach, outcomes, remark.', example: '69-word draft.', related: 'Introduction', deep: '<p>Papers use 150–200 words.</p>' },
      { term: 'Research objectives', alias: ['research objectives', 'objectives', 'aims'], def: 'Three to five achievable accomplishments.', purpose: 'Direction and measurement.', how: '“To design…”, “To develop…”.', example: 'To produce a dataset.', related: 'Problem statement', deep: '<p>Each maps to the method.</p>' },
      { term: 'Preliminary suppositions', alias: ['preliminary suppositions', 'implications', 'significance'], def: 'How the research will refine, revise or extend knowledge.', purpose: 'Show impact.', how: 'Substantive, theoretical, methodological.', example: 'A new metric.', related: 'Motivation', deep: '<p>Future research, practice, policy.</p>' },
      { term: 'Schedule', alias: ['schedule', 'timeline', 'gantt'], def: 'Tasks in chronological order with dependencies.', purpose: 'Show feasibility.', how: 'Durations and predecessors.', example: '22 weeks.', related: 'Project scheduling', deep: '<p>Include milestones.</p>' },
      { term: 'Critical path', alias: ['critical path', 'slack', 'float'], def: 'The zero-slack chain that fixes project length.', purpose: 'Know what cannot slip.', how: 'Forward and backward passes.', example: 'Implementation +2 → +2 weeks.', related: 'CPM', deep: '<p>Slack = LS − ES.</p>' },
      { term: 'Novelty', alias: ['novelty', 'uniqueness', 'so what'], def: 'What makes the research new.', purpose: 'Justify the work.', how: 'Gap from literature.', example: 'No local dataset.', related: 'Literature review', deep: '<p>Answer “so what?”.</p>' }
    ],
    G: function () {
      const R = VCS.resprop, a = R.abstractCheck(R.ABSTRACT), o = R.objectivesCheck(R.OBJECTIVES), ob = R.objectivesCheck(R.BAD_OBJ), sg = R.IMPLICATIONS.map(R.significance), s = R.schedule(), s8 = R.withImpl(8), s2 = R.withImpl(2);
      return {
        intro: 'Check the abstract and objectives, then schedule.',
        steps: [
          ['Abstract', `<div class="calc">${a.words} words (≤ 300 ✓) · parts: ${Object.entries(a.has).map(([k, v]) => `${k} ${v ? '✓' : '✗'}`).join(', ')}</div>`],
          ['Objectives', `<div class="calc">${o.n} objectives, all “To <verb>” → ${o.ok ? 'OK' : 'fix'}; bad list → ${ob.each.map(x => x ? '✓' : '✗').join(' ')}</div>`],
          ['Significance', `<div class="calc">${sg.join(' · ')}</div>`],
          ['Forward/backward pass', `<div class="calc">${s.tasks.map(t => `${t.n} ${t.es}–${t.ef} (slack ${t.slack})`).join('\n')}</div>`],
          ['Critical path', `<div class="calc">${s.critical.join(' → ')} = ${s.end} weeks</div>`]
        ],
        result: `<p>${s.end} weeks; dataset collection has ${s.tasks[2].slack} weeks of slack. Implementation at 8 weeks → ${s8.end} weeks.</p>`,
        interpret: 'Only critical tasks move the end date; slack tasks can slip without harm — up to their slack.',
        tryit: ['Implementation takes only 2 weeks. New length and critical path?', `<div class="calc"><span class="hl">${s2.end} weeks</span>: ${s2.critical.join(' → ')}</div>`],
        verify: { a, o, ob, sg, s, s8, s2 }
      };
    },
    H: {
      tables: [
        { title: 'Components of a research proposal', head: ['Section', 'Contents'], rows: VCS.resprop.SECTIONS },
        { title: 'Proposal vs thesis', head: ['', 'Proposal', 'Thesis'], rows: [['When', 'Before the research', 'During and after'], ['Contains', 'Problem, motivation, plan', 'Problem, methods, results, discussion'], ['Purpose', 'Approval', 'Report findings']] }
      ],
      choose: { options: ['Introduction', 'Proposed method', 'Schedule'], questions: [['Explain why anyone should care', [3, 0, 0], [1, 0, 0], 'Motivation.'], ['Explain the data and models you will use', [0, 3, 0], [0, 1, 0], 'How.'], ['Show which tasks depend on others', [0, 1, 3], [0, 0, 1], 'Timeline.']] }
    },
    I: {
      adv: [['Approval', 'A clear case.'], ['Planning', 'Thinks the project through.'], ['Accountability', 'Objectives to measure against.'], ['Early feedback', 'Fix problems cheaply.']],
      dis: [['Time to write', 'Before any results.'], ['Uncertainty', 'Plans change.'], ['Optimism bias', 'Durations are underestimated.']],
      lim: [['Estimates', 'Durations are guesses.'], ['Rigid objectives', 'May need revision.'], ['No results yet', 'Feasibility argued, not shown.']],
      apps: [['Final-year projects', ''], ['Postgraduate research', ''], ['Grants', ''], ['Industry R&D', '']]
    },
    J: {
      defs: [['Research proposal', `A formal document of ${kw('what, why and how')} you plan to research.`], ['Critical path', `The ${kw('zero-slack')} chain of tasks that fixes the project length.`], ['Methodological significance', `A ${kw('new way of analysing')}.`]],
      two: [['Proposal vs thesis?', '<p>Before vs during/after; plan vs results.</p>'], ['How many objectives?', `<p>${kw('3 to 5')}, achievable, “To …”.</p>`], ['Parts of an abstract?', '<p>Motivation, problem, approach, expected outcomes, concluding remark.</p>']],
      five: [['Describe the introduction of a proposal.', '<p>Background, motivation, problem, objectives, suppositions; novelty and “so what?”.</p>'], ['Why include a schedule?', '<p>Shows feasibility, order and dependencies; critical path.</p>']],
      ten: [['Write an outline research proposal for a project of your choice.', '<p>All seven sections with objectives, significance and a schedule.</p>']],
      numerical: [['A(3) → B(4); A → C(2); B, C → D(1). Length and slack of C?', '<div class="calc">8 weeks; C slack <span class="hl">2</span></div>'], ['Critical task slips 2 weeks: project?', '<div class="calc"><span class="hl">+2 weeks</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and contrast: 2.</li><li>Components: 5.</li><li>Schedule: 3.</li></ul>',
      keywords: ['research proposal', 'thesis', 'scope', 'abstract', 'introduction', 'background', 'motivation', 'problem statement', 'objectives', 'suppositions', 'significance', 'literature review', 'method', 'schedule', 'critical path', 'conclusion', 'bibliography']
    },
    K: [
      { t: 'mcq', q: 'A research proposal is prepared…', o: ['Before the research begins', 'After results are published', 'Only for PhDs', 'Instead of a literature review'], a: 0, why: 'Before.', no: [null, 'Thesis.', 'No.', 'Contains one.'] },
      { t: 'num', q: 'Roughly how many words should a proposal abstract have at most?', a: 300, tol: 0, why: '~300.' },
      { t: 'tf', q: 'True or false: “To learn about deep learning” is a good research objective.', a: false, why: 'Not a research accomplishment; vague.' },
      { t: 'mcq', q: '“Results could give a new way of analysing caption quality” is which significance?', o: ['Methodological', 'Substantive', 'Theoretical', 'Commercial'], a: 0, why: 'New way of analysing.', no: [null, 'Policy.', 'Understanding.', 'No.'] },
      { t: 'num', q: 'Tasks A(3) → B(4) and A → C(2), then B and C → D(1). Project length in weeks?', a: 8, tol: 0, why: '3 + 4 + 1.' },
      { t: 'order', q: 'Order the proposal sections.', o: ['Abstract', 'Introduction', 'Literature review', 'Proposed method', 'Schedule', 'Conclusion', 'Bibliography'], why: 'Standard structure.' },
      { t: 'match', q: 'Match the content to the section.', o: [['Why anyone should care', 'Introduction'], ['The research gap', 'Literature review'], ['Task dependencies', 'Schedule'], ['Sources cited', 'Bibliography']], why: 'Sections.' },
      { t: 'fill', q: 'Tasks with zero slack form the ____ path.', a: ['critical'], why: 'CPM.' },
      { t: 'scn', q: 'Dataset collection has 5 weeks of slack and slips 3 weeks. The project…', o: ['Finishes on time', 'Slips 3 weeks', 'Slips 5 weeks', 'Cannot be scheduled'], a: 0, why: 'Within slack.', no: [null, 'Only if critical.', 'No.', 'No.'] },
      { t: 'mcq', q: 'The introduction’s “so what?” question addresses…', o: ['Motivation and significance', 'Formatting', 'Citations', 'Budget only'], a: 0, why: 'Why care.', no: [null, 'No.', 'No.', 'Partly at most.'] }
    ],
    L: { scenario: 'Describe the structure of a research proposal and how to plan its schedule.', model: '<p>“A <b>research proposal</b> explains what, why and how before the research begins, unlike a <b>thesis</b> written during and after. Its <b>abstract</b> (~300 words) gives motivation, problem, approach and expected outcomes. The <b>introduction</b> covers background, <b>motivation</b> (“so what?”), the <b>problem statement</b>, 3–5 <b>objectives</b> starting “To …”, and <b>preliminary suppositions</b> with substantive, theoretical or methodological significance. The <b>literature review</b> shows the gap; the <b>proposed method</b> says how each objective is met; the <b>schedule</b> orders tasks by dependency — a forward and backward pass gives slack, and the zero-slack <b>critical path</b> sets the length. A short <b>conclusion</b> and a consistent <b>bibliography</b> finish it.”</p>', checklist: ['Definition', 'vs thesis', 'Scope', 'Abstract', 'Introduction', 'Motivation', 'Objectives', 'Suppositions', 'Literature', 'Method', 'Schedule', 'Critical path', 'Conclusion', 'Bibliography'] },
    M: {
      myths: [['A proposal is a short email.', 'It is a formal document.', ''], ['More objectives look better.', '3–5 achievable ones.', ''], ['The schedule is decoration.', 'It shows feasibility.', ''], ['Any delay delays the project.', 'Only critical tasks.', ''], ['The conclusion repeats the abstract.', 'Reiterate significance freshly.', '']],
      sheet: { def: 'What, why and how — before the research.', flow: 'abstract → introduction → literature → method → schedule → conclusion → bibliography', points: ['~300-word abstract.', '3–5 “To …” objectives.', 'Substantive/theoretical/methodological.', 'Critical path = zero slack.', 'Consistent references.'], keywords: ['proposal', 'objectives', 'significance', 'critical path'], formula: 'slack = LS − ES' }
    }
  });
})();
