/* VisualCS content — stress and stress management: what stress is, stressors and types (acute, episodic, chronic; eustress vs distress), the body's response (sympathetic fight-or-flight, the HPA axis and cortisol), Selye's general adaptation syndrome, Lazarus' appraisal and challenge vs threat mindsets, life-event scoring (Holmes–Rahe), the Yerkes–Dodson curve, coping styles, and activities, skills, techniques (muscle relaxation, breathing patterns) and tips (sections A–M). Simulation: js/viz/stress-management.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Holmes–Rahe Social Readjustment Rating Scale (1967): a selection of life events and life-change units. */
  const SRRS = [['Death of a spouse', 100], ['Divorce', 73], ['Death of a close family member', 63], ['Personal injury or illness', 53], ['Marriage', 50], ['Dismissal from work', 47], ['Change in health of a family member', 44], ['Change in financial state', 38], ['Death of a close friend', 37], ['Change to a different line of work', 36], ['Outstanding personal achievement', 28], ['Beginning or ending school', 26], ['Change in living conditions', 25], ['Trouble with boss', 23], ['Change in residence', 20], ['Change in sleeping habits', 16], ['Change in eating habits', 15], ['Vacation', 13], ['Minor violation of the law', 11]];
  const STUDENT = ['Personal injury or illness', 'Change in financial state', 'Outstanding personal achievement', 'Beginning or ending school', 'Change in living conditions', 'Change in residence', 'Change in sleeping habits', 'Change in eating habits', 'Vacation'];
  /** Total life-change units for a list of events and the classic risk band of stress-related illness. */
  function lcu(events) { const total = events.reduce((a, e) => a + (SRRS.find(s => s[0] === e) || [0, 0])[1], 0); return { total, band: total >= 300 ? 'high' : total >= 150 ? 'moderate' : 'low', risk: total >= 300 ? 80 : total >= 150 ? 50 : 30 }; }
  /** Selye’s general adaptation syndrome: resistance relative to normal over time (illustrative). */
  const GAS = [['Alarm', 'Shock then counter-shock: adrenaline, fight-or-flight; resistance briefly drops'], ['Resistance', 'Body adapts; cortisol keeps resistance above normal while resources are used'], ['Exhaustion', 'Resources depleted; resistance collapses → illness, burnout']];
  function gasLevel(t) { if (t < 1) return 1 - 0.4 * Math.sin(Math.PI * t); if (t < 6) return 1 + 0.5 * (1 - Math.exp(-(t - 1) * 1.5)); return Math.max(0.2, 1.5 - (t - 6) * 0.45); }
  const phaseAt = t => (t < 1 ? 0 : t < 6 ? 1 : 2);
  /** Yerkes–Dodson inverted U (illustrative): optimum arousal is lower for harder tasks. */
  const OPT = { simple: 0.7, complex: 0.4 };
  const performance = (a, task = 'simple') => Math.exp(-((a - OPT[task]) ** 2) / (2 * 0.2 ** 2));
  /** Lazarus appraisal: demands vs resources (0–10) → challenge, threat or no stress. */
  function appraise(demand, resources) { if (demand < 3) return 'Irrelevant / benign — little stress'; return resources >= demand ? 'Challenge — demands met by resources (eustress)' : 'Threat — demands exceed resources (distress)'; }
  /* Breathing patterns [name, phases (seconds)]. */
  const BREATHING = [['4-7-8 (relaxing breath)', [['inhale', 4], ['hold', 7], ['exhale', 8]]], ['Box breathing', [['inhale', 4], ['hold', 4], ['exhale', 4], ['hold', 4]]], ['Equal breathing', [['inhale', 4], ['exhale', 4]]]];
  const perMinute = phases => 60 / phases.reduce((a, p) => a + p[1], 0);
  const COPING = [['Make a revision timetable', 'Problem-focused'], ['Talk to a friend about how you feel', 'Emotion-focused'], ['Ask the teacher to explain the topic', 'Problem-focused'], ['Go for a walk to calm down', 'Emotion-focused'], ['Avoid thinking about the exam entirely', 'Avoidance (maladaptive)']];
  const TYPES = [['Acute', 'Short-term response to an immediate threat (a near-miss in traffic)'], ['Episodic acute', 'Frequent acute stress from a chaotic, over-committed life'], ['Chronic', 'Long-lasting pressure (a stressful job for years, money worries)'], ['Eustress', 'Positive, motivating stress (a challenge you can meet)'], ['Distress', 'Negative stress that overwhelms coping']];
  VCS.stressmgmt = { SRRS, STUDENT, lcu, GAS, gasLevel, phaseAt, OPT, performance, appraise, BREATHING, perMinute, COPING, TYPES };

  VCS.defineTopic('stress-management', {
    tagline: 'Stress is the body’s response to <b>demands that seem to exceed our resources</b>: adrenaline and the <b>HPA axis</b> prepare us to fight or flee, a little stress improves performance (<b>Yerkes–Dodson</b>), but chronic stress exhausts us (<b>Selye</b>) — so we manage it with sleep, exercise, breathing and a shift from threat to challenge.',
    A: {
      what: 'Stress is a natural human response when people face challenges or threats; everyone experiences it to some degree. The changes or challenges that cause it are stressors — work, exams, finances, relationships, life events, and even illness or inflammation inside the body. Stress can be acute, a short-term response to an immediate threat (a lion, or a car swerving towards you); episodic acute, frequent bursts in a chaotic, over-committed life; or chronic, long-lasting pressure such as a stressful job held for years. Not all stress is bad: eustress is positive, motivating stress from a challenge you can meet, while distress overwhelms your coping. The body responds through the autonomic nervous system, which controls heart rate, breathing and digestion. The sympathetic branch triggers fight-or-flight within seconds — adrenaline raises heart rate, blood pressure and breathing and releases energy. More slowly the hypothalamic–pituitary–adrenal (HPA) axis releases cortisol: first we feel energised, but if stress continues we feel exhausted. The parasympathetic branch restores calm (“rest and digest”). Symptoms are physical (aches and pains, chest pain or a racing heart, exhaustion or trouble sleeping, headaches, dizziness or shaking) and emotional and mental (anxiety, irritability, depression, panic attacks, sadness). Hans Selye’s general adaptation syndrome describes three stages: alarm (shock, then counter-shock as the body mobilises), resistance (the body adapts and stays on alert, using resources) and exhaustion (resources run out, resistance collapses, and illness or burnout follows). Richard Lazarus showed that stress depends on appraisal: primary appraisal asks whether the situation is irrelevant, benign or stressful, and secondary appraisal asks whether we have the resources to cope. When resources match demands we see a challenge; when demands exceed them we feel threatened. Shifting your mindset from threat to challenge is itself a stress-management tool, as is valuing social connection and support. Holmes and Rahe measured stress from life events with the Social Readjustment Rating Scale: each event carries life-change units (death of a spouse 100, divorce 73, personal injury or illness 53, marriage 50, beginning or ending school 26, change in residence 20, vacation 13), and totals over a year of 300 or more were linked with about an 80% chance of stress-related illness, 150–299 about 50%, and under 150 about 30%. The Yerkes–Dodson law says performance rises with arousal up to an optimum and then falls — an inverted U — and the optimum is lower for complex tasks than for simple ones. Stress management means the tools, strategies and techniques that reduce stress and its negative effects on mental and physical well-being. Activities: sleep (insufficient sleep increases HPA activation; quality and duration matter; block blue light), diet (severe calorie restriction increases HPA activation; cut down sugar, eat healthy carbohydrates, quality protein and good fats; reduce caffeine) and exercise (one of the most effective tools; prefer low-intensity walking, swimming or yoga when stress is high, since intense exercise raises cortisol demand). Skills: meditation, which triggers the relaxation response and lowers cortisol; being kind to others, which promotes positive emotions and social connection and shifts focus away from stressors; and shifting your mindset. Techniques that use the body–mind connection: progressive muscle relaxation (tense a muscle group while breathing in, release while breathing out, one group at a time); breathing exercises that activate the parasympathetic system — diaphragmatic or belly breathing, 4-7-8 breathing (inhale 4 s, hold 7 s, exhale 8 s), equal breathing, alternate-nostril breathing and box breathing (4-4-4-4); and cold-water immersion. Exercises include mindfulness meditation, visualisation, yoga and tai chi, laughter and a gratitude list, plus setting boundaries. Coping can be problem-focused (changing the situation: planning, seeking information) or emotion-focused (managing feelings: talking, relaxing); avoidance gives short relief but usually makes stress worse.',
      why: 'Engineering study and work involve deadlines, exams and responsibility; unmanaged chronic stress harms health and performance, and exam questions ask for definitions, the body’s response, Selye’s stages and practical management techniques.',
      problem: 'Recognise stress early and keep arousal in the range that helps rather than harms.',
      where: 'Exam preparation, project deadlines, workplace well-being programmes, healthcare, sport.',
      happens: 'Stressor → appraisal (challenge or threat) → fight-or-flight and HPA/cortisol → alarm, resistance, exhaustion → management restores balance.',
      model: '<b>A guitar string:</b> too slack and it makes no sound (boredom), tuned right and it plays beautifully (optimal stress), too tight and it snaps (burnout). Stress management is tuning the string.',
      outcomes: ['Define stress, stressors and types of stress.', 'Explain the body’s response and Selye’s stages.', 'Apply appraisal, life-event scoring and the Yerkes–Dodson curve.', 'Distinguish coping styles.', 'Choose stress-management activities, skills and techniques.']
    },
    B: {
      title: 'Final year under pressure',
      story: 'A final-year student hurts her ankle playing cricket (53 life-change units), her part-time income drops (38), she wins a design award (28), she is about to finish their degree (26), moves to a cheaper boarding place (25 + 20), her sleep and eating change (16 + 15), and she squeezed in a short holiday (13). That is 234 units — moderate risk. Two weeks before exams her arousal is high and complex revision suffers. She builds a timetable (problem-focused coping), walks for 30 minutes daily, does box breathing before study sessions and reframes the exams as a challenge she has prepared for. Her arousal moves back toward the top of the inverted U.',
      life: [['📚', 'Exam stress', 'Acute and episodic.'], ['💼', 'Long-term job pressure', 'Chronic.'], ['🏃', 'Walking or yoga', 'Low-intensity exercise.'], ['🌬️', 'Box breathing', 'Parasympathetic.'], ['🎯', 'Seeing exams as a challenge', 'Mindset shift.']],
      tech: [['HPA axis', 'Cortisol', ''], ['GAS', 'Alarm → resistance → exhaustion', ''], ['SRRS', 'Life-change units', ''], ['Yerkes–Dodson', 'Inverted U', ''], ['4-7-8 / box', 'Breathing', '']],
      map: [['Slack string', 'Under-arousal', ''], ['Tuned string', 'Optimal stress', ''], ['Over-tight', 'Distress', ''], ['Snapping', 'Exhaustion', '']],
      reality: 'Workplace well-being programmes, mindfulness programmes and flexible working are now common; the WHO classifies burnout as an occupational phenomenon resulting from chronic, unmanaged workplace stress.'
    },
    C: {
      intro: 'From stressor to response to management.',
      math: `<div class="formula">life-change total = Σ LCU &nbsp;→&nbsp; ≥ 300 high · 150–299 moderate · &lt; 150 low</div>
        <div class="formula">breaths per minute = 60 / cycle length &nbsp;(4-7-8 → 60/19 ≈ 3.2)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The stress process', desc: 'A stressor is appraised; if demands exceed resources, the sympathetic system and HPA axis respond; prolonged stress moves through Selye’s stages; management techniques restore balance.',
        nodes: [['s', 10, 70, 160, 60, 'Stressor', 'exam, job, event', 'slate'], ['a', 210, 70, 180, 60, 'Appraisal', 'challenge or threat?', 'blue'], ['f', 430, 10, 190, 56, 'Fight-or-flight', 'adrenaline (fast)', 'red'], ['h', 430, 134, 190, 56, 'HPA axis', 'cortisol (slower)', 'amber'], ['g', 660, 70, 190, 60, 'Selye’s GAS', 'alarm → resistance → exhaustion', 'purple'], ['m', 890, 70, 200, 60, 'Management', 'sleep, exercise, breathing', 'green']],
        edges: [['s', 'a', ''], ['a', 'f', 'threat'], ['a', 'h', ''], ['f', 'g', ''], ['h', 'g', ''], ['m', 'g', 'restore']]
      },
      legend: [['blue', 'Appraisal'], ['red', 'Fast response'], ['amber', 'Hormonal'], ['purple', 'Stages'], ['green', 'Management']]
    },
    D: {
      intro: 'Total a life-events score, follow Selye’s three stages, slide arousal along the Yerkes–Dodson curve for simple and complex tasks, sort coping strategies, and time three breathing patterns.',
      whatif: 'Push arousal to 0.9: how do simple and complex tasks suffer differently?',
      reality: 'The GAS and Yerkes–Dodson curves are illustrative shapes; SRRS values are the published 1967 weights, a population-level guide rather than a diagnosis.'
    },
    E: [
      ['What stress is', 'Response to challenges and threats.', 'Definition.', 'Stressor', 'Demand', 'Response', 'Body.'],
      ['Body response', 'Sympathetic, HPA axis, cortisol.', 'Physiology.', 'Parasympathetic', 'Stressor', 'Symptoms', 'Stages.'],
      ['Selye and Lazarus', 'GAS; appraisal; challenge vs threat.', 'Models.', 'Eustress', 'Time, appraisal', 'Stage', 'Measure.'],
      ['Measuring stress', 'Life events; Yerkes–Dodson.', 'Quantify.', 'SRRS', 'Events', 'Risk', 'Cope.'],
      ['Coping', 'Problem vs emotion focus.', 'Respond.', 'Avoidance', 'Stress', 'Strategy', 'Techniques.'],
      ['Management', 'Activities, skills, techniques, tips.', 'Reduce stress.', 'Box breathing', 'Plan', 'Balance', 'Done.']
    ],
    F: [
      { term: 'Stress', alias: ['stress', 'stressor', 'stressors', 'acute stress', 'chronic stress'], def: 'The body’s and mind’s response to challenges or threats.', purpose: 'Mobilise for action.', how: 'Stressor → appraisal → response.', example: 'Exams, deadlines.', related: 'HPA axis', deep: '<p>Acute, episodic acute, chronic.</p>' },
      { term: 'Eustress and distress', alias: ['eustress', 'distress', 'positive stress'], def: 'Positive, motivating stress vs stress that overwhelms coping.', purpose: 'Not all stress is bad.', how: 'Depends on appraisal.', example: 'A challenge you can meet.', related: 'Yerkes–Dodson', deep: '<p>Selye coined eustress.</p>' },
      { term: 'Fight-or-flight and HPA axis', alias: ['fight or flight', 'fight-or-flight', 'hpa axis', 'cortisol', 'adrenaline', 'sympathetic nervous system', 'parasympathetic'], def: 'The fast sympathetic response and the slower hormonal cortisol response.', purpose: 'Prepare the body.', how: 'Hypothalamus → pituitary → adrenal glands.', example: 'Racing heart before a presentation.', related: 'GAS', deep: '<p>Parasympathetic restores calm.</p>' },
      { term: 'General adaptation syndrome', alias: ['general adaptation syndrome', 'gas', 'selye', 'alarm stage', 'resistance stage', 'exhaustion stage', 'burnout'], def: 'Selye’s alarm, resistance and exhaustion stages.', purpose: 'Explain prolonged stress.', how: 'Resources mobilised then depleted.', example: 'Burnout after months of overwork.', related: 'Chronic stress', deep: '<p>Exhaustion → illness.</p>' },
      { term: 'Cognitive appraisal', alias: ['appraisal', 'lazarus', 'primary appraisal', 'secondary appraisal', 'challenge', 'threat'], def: 'Judging whether a situation is stressful and whether we can cope.', purpose: 'Explain individual differences.', how: 'Demands vs resources.', example: 'Same exam: challenge or threat.', related: 'Mindset', deep: '<p>Primary then secondary appraisal.</p>' },
      { term: 'Yerkes–Dodson law', alias: ['yerkes-dodson', 'yerkes–dodson', 'inverted u', 'optimal arousal'], def: 'Performance rises with arousal to an optimum, then falls.', purpose: 'Find the helpful stress level.', how: 'Optimum lower for complex tasks.', example: 'Mild nerves help a sprint, hurt a hard exam.', related: 'Eustress', deep: '<p>1908, from studies of mice.</p>' },
      { term: 'Stress-management techniques', alias: ['stress management', 'progressive muscle relaxation', 'breathing exercises', 'box breathing', '4-7-8 breathing', 'meditation', 'mindfulness', 'coping', 'problem-focused coping', 'emotion-focused coping'], def: 'Tools that reduce stress and its effects.', purpose: 'Restore balance.', how: 'Sleep, diet, exercise, meditation, breathing, relaxation.', example: 'Box breathing 4-4-4-4.', related: 'Coping', deep: '<p>Problem- vs emotion-focused coping.</p>' }
    ],
    G: function () {
      const S = VCS.stressmgmt, r = S.lcu(S.STUDENT), bp = S.BREATHING.map(([n, ph]) => S.perMinute(ph));
      return {
        intro: 'Scoring life events and comparing techniques.',
        steps: [
          ['Life-change units', `<div class="calc">${S.STUDENT.map(e => `${e} ${S.SRRS.find(s => s[0] === e)[1]}`).join(' + ')}\n= ${r.total} → ${r.band} risk (≈ ${r.risk}% chance of stress-related illness)</div>`],
          ['Appraisal', `<div class="calc">demand 8, resources 6 → ${S.appraise(8, 6)}\ndemand 6, resources 8 → ${S.appraise(6, 8)}</div>`],
          ['Yerkes–Dodson', `<div class="calc">arousal 0.7: simple ${S.performance(0.7, 'simple').toFixed(2)}, complex ${S.performance(0.7, 'complex').toFixed(2)}\narousal 0.4: simple ${S.performance(0.4, 'simple').toFixed(2)}, complex ${S.performance(0.4, 'complex').toFixed(2)}</div>`],
          ['Breathing rates', `<div class="calc">${S.BREATHING.map(([n, ph], k) => `${n}: ${ph.map(p => p[1]).join('-')} → ${bp[k].toFixed(2)} breaths/min`).join('\n')}</div>`]
        ],
        result: `<p>The student’s year scores ${r.total} life-change units (${r.band} risk); 4-7-8 breathing slows breathing to about ${bp[0].toFixed(1)} breaths a minute.</p>`,
        interpret: 'The same arousal that is ideal for a simple task is too high for a complex one.',
        tryit: ['Add “Death of a close friend” (37) and “Trouble with boss” (23): new band?', `<div class="calc">${r.total} + 60 = ${r.total + 60} → <span class="hl">${S.lcu([...S.STUDENT, 'Death of a close friend', 'Trouble with boss']).band}</span></div>`],
        verify: { total: r.total, band: r.band, bp, p7s: S.performance(0.7, 'simple'), p7c: S.performance(0.7, 'complex'), plus: S.lcu([...S.STUDENT, 'Death of a close friend', 'Trouble with boss']).total, phases: [0.5, 3, 8].map(S.phaseAt), threat: S.appraise(8, 6) }
      };
    },
    H: {
      tables: [
        { title: 'Life events (Holmes–Rahe selection)', head: ['Event', 'Life-change units'], rows: VCS.stressmgmt.SRRS.map(([e, v]) => [e, String(v)]) },
        { title: 'Types of stress', head: ['Type', 'Description'], rows: VCS.stressmgmt.TYPES }
      ],
      choose: { options: ['Problem-focused coping', 'Emotion-focused coping', 'Breathing technique'], questions: [['A deadline you can renegotiate', [3, 1, 0], [1, 0, 0], 'Change the situation.'], ['Grief after a loss you cannot change', [0, 3, 1], [0, 1, 0], 'Manage the feelings.'], ['Racing heart two minutes before a presentation', [0, 1, 3], [0, 0, 1], 'Calm the body now.']] }
    },
    I: {
      adv: [['Simple tools', 'Breathing, walking.'], ['Evidence-based', 'Exercise, meditation.'], ['Prevents illness', 'Avoids exhaustion.'], ['Performance', 'Optimal arousal.']],
      dis: [['Takes practice', 'Habits.'], ['Root causes remain', 'Some stressors need change.'], ['Individual differences', 'What works varies.']],
      lim: [['Self-report scales', 'Life events ≠ appraisal.'], ['Illustrative curves', 'Not exact.'], ['Supplement claims', 'Weak evidence.']],
      apps: [['Exam preparation', ''], ['Workplace well-being', ''], ['Healthcare', ''], ['Sport', '']]
    },
    J: {
      defs: [['Stress', `A natural response to ${kw('challenges or threats')} that produces physical and mental reactions.`], ['Eustress', `${kw('Positive, motivating')} stress.`], ['Stress management', `Tools and techniques that ${kw('reduce stress and its negative effects')}.`]],
      two: [['Selye’s three stages?', `<p>${kw('Alarm, resistance, exhaustion')}.</p>`], ['Hormone released by the HPA axis?', `<p>${kw('Cortisol')}.</p>`], ['Which nervous system calms the body?', `<p>The ${kw('parasympathetic')} nervous system.</p>`]],
      five: [['Explain what happens in the body during stress.', '<p>Sympathetic fight-or-flight, adrenaline; HPA axis, cortisol; symptoms; parasympathetic recovery.</p>'], ['Describe three stress-management techniques.', '<p>Progressive muscle relaxation, breathing (4-7-8, box), meditation; exercise; sleep.</p>']],
      ten: [['Discuss stress, its effects and how it can be managed.', '<p>Definition, types, physiology, GAS, appraisal, Yerkes–Dodson, coping styles, activities, skills, techniques, tips.</p>']],
      numerical: [['Events: injury 53, school 26, residence 20, vacation 13. Total and band?', '<div class="calc"><span class="hl">112 → low</span></div>'], ['Box breathing 4-4-4-4: breaths per minute?', '<div class="calc">60/16 = <span class="hl">3.75</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and types: 2.</li><li>Physiology and models: 4.</li><li>Management: 4.</li></ul>',
      keywords: ['stressor', 'acute', 'chronic', 'eustress', 'distress', 'fight-or-flight', 'HPA axis', 'cortisol', 'parasympathetic', 'Selye', 'alarm', 'resistance', 'exhaustion', 'appraisal', 'Yerkes–Dodson', 'SRRS', 'coping', 'muscle relaxation', 'box breathing']
    },
    K: [
      { t: 'mcq', q: 'What are Selye’s three stages of the general adaptation syndrome?', o: ['Alarm, resistance, exhaustion', 'Shock, anger, acceptance', 'Arousal, plateau, recovery', 'Threat, challenge, coping'], a: 0, why: 'GAS.', no: [null, 'Grief model.', 'No.', 'Appraisal terms.'] },
      { t: 'tf', q: 'True or false: the parasympathetic nervous system triggers the fight-or-flight response.', a: false, why: 'Sympathetic triggers; parasympathetic calms.' },
      { t: 'num', q: '4-7-8 breathing: how many breaths per minute (60 / total cycle)? One decimal.', a: 3.2, tol: 0.05, why: '60/19 = 3.16.' },
      { t: 'num', q: 'Life events: marriage 50, change in residence 20, change in sleeping habits 16. Total life-change units?', a: 86, tol: 0.01, why: 'Sum.' },
      { t: 'fill', q: 'Positive, motivating stress is called ____.', a: ['eustress'], why: 'Selye.' },
      { t: 'order', q: 'Order the stages of the stress response over a long stressful period.', o: ['Alarm', 'Resistance', 'Exhaustion'], why: 'GAS.' },
      { t: 'mcq', q: 'According to the Yerkes–Dodson law, for a complex task the best performance comes at…', o: ['A lower level of arousal than for a simple task', 'The highest arousal', 'Zero arousal', 'The same arousal as any task'], a: 0, why: 'Optimum shifts down.', no: [null, 'Performance falls.', 'Too little.', 'Depends on difficulty.'] },
      { t: 'match', q: 'Match the coping strategy.', o: [['Make a revision timetable', 'Problem-focused'], ['Talk to a friend about feelings', 'Emotion-focused'], ['Ignore the problem', 'Avoidance'], ['Box breathing', 'Relaxation technique']], why: 'Coping styles.' },
      { t: 'mcq', q: 'When stress is high, which exercise does the guidance favour?', o: ['Low-intensity walking, swimming or yoga', 'Maximal sprint training', 'No exercise', 'Heavy weightlifting every day'], a: 0, why: 'Avoid raising cortisol demand.', no: [null, 'High intensity.', 'Exercise helps.', 'High intensity.'] },
      { t: 'scn', q: 'Two students face the same exam. One sees it as a challenge, the other as a threat. Which theory explains the difference?', o: ['Lazarus’ cognitive appraisal', 'Selye’s GAS', 'Holmes–Rahe', 'Yerkes–Dodson'], a: 0, why: 'Appraisal of demands vs resources.', no: [null, 'Stages, not appraisal.', 'Life events.', 'Arousal and performance.'] }
    ],
    L: { scenario: 'Explain stress and how a student or engineer can manage it.', model: '<p>“<b>Stress</b> is a natural response to challenges or threats (<b>stressors</b>); it can be <b>acute</b>, episodic or <b>chronic</b>, and positive (<b>eustress</b>) or negative (<b>distress</b>). The <b>sympathetic</b> system triggers <b>fight-or-flight</b> with adrenaline, and the <b>HPA axis</b> releases <b>cortisol</b> — energising at first, exhausting if prolonged; the <b>parasympathetic</b> system restores calm. <b>Selye’s</b> GAS runs <b>alarm → resistance → exhaustion</b>. <b>Lazarus</b> showed stress depends on <b>appraisal</b> of demands vs resources: challenge or threat. Life events can be scored with the <b>Holmes–Rahe</b> scale, and the <b>Yerkes–Dodson</b> inverted U shows moderate arousal is best. Management combines activities (<b>sleep</b>, diet, low-intensity <b>exercise</b>), skills (<b>meditation</b>, kindness, mindset), techniques (<b>progressive muscle relaxation</b>, <b>breathing</b> such as 4-7-8 and box) and problem- or emotion-focused <b>coping</b>.”</p>', checklist: ['Definition', 'Stressors', 'Types', 'Eustress', 'Fight-or-flight', 'HPA axis', 'Cortisol', 'Parasympathetic', 'GAS', 'Appraisal', 'SRRS', 'Yerkes–Dodson', 'Coping', 'Activities', 'Techniques'] },
    M: {
      myths: [['All stress is bad.', 'Eustress helps.', ''], ['Hard exercise is always best for stress.', 'Low intensity when stressed.', ''], ['Avoiding the problem reduces stress.', 'Usually worsens it.', ''], ['Stress is only in the mind.', 'Hormones and body change.', ''], ['Everyone reacts the same.', 'Appraisal differs.', '']],
      sheet: { def: 'Response to demands that seem to exceed resources.', flow: 'stressor → appraisal → fight-or-flight + HPA → alarm → resistance → exhaustion · manage', points: ['Cortisol from the HPA axis.', 'GAS: alarm, resistance, exhaustion.', 'SRRS ≥ 300 = high risk.', 'Inverted U.', '4-7-8, box breathing.'], keywords: ['stressor', 'HPA', 'GAS', 'appraisal', 'coping'], formula: 'demands > resources → threat' }
    }
  });
})();
