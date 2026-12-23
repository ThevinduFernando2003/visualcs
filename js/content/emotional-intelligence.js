/* VisualCS content — emotional intelligence: definition (Salovey & Mayer, Goleman), key aspects, the ability, mixed and trait models, the brain pathway and amygdala hijack, the four-quadrant competence grid (self-awareness, self-management, social awareness, relationship management), a self-assessment profile, EI at work and in personal growth, and how to develop it (sections A–M). Simulation: js/viz/emotional-intelligence.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Four quadrants [name, competence, see/do, ability, how to improve]. */
  const QUADS = [['Self-awareness', 'Personal', 'What I see', 'Accurately perceive your own emotions as they happen and know how you tend to react', 'Keep an emotion journal; notice body signals; ask for feedback'], ['Self-management', 'Personal', 'What I do', 'Use awareness of your emotions to stay flexible and direct behaviour positively', 'Pause and breathe before responding; reframe; sleep and exercise'], ['Social awareness', 'Social', 'What I see', 'Accurately pick up emotions in others and understand what is really going on', 'Observe, ask and listen; read body language and tone; suspend judgement'], ['Relationship management', 'Social', 'What I do', 'Use awareness of your own and others’ emotions to manage interactions', 'Communicate clearly; handle conflict early; give and accept feedback']];
  /* Twelve self-assessment statements, three per quadrant, rated 1 (never) … 5 (always). */
  const ITEMS = [[0, 'I can name what I am feeling as it happens'], [0, 'I know which situations make me irritable'], [0, 'I notice how my mood affects my work'], [1, 'I stay calm under pressure'], [1, 'I think before I act when angry'], [1, 'I adapt easily when plans change'], [2, 'I notice when a colleague is upset'], [2, 'I can see a disagreement from the other side'], [2, 'I listen without interrupting'], [3, 'I resolve conflicts constructively'], [3, 'I give feedback that people accept'], [3, 'People come to me for support']];
  const SAMPLE = [4, 5, 4, 2, 3, 2, 4, 3, 4, 3, 3, 4];
  /** Quadrant totals (3–15) and percentages; weakest quadrant suggests the development focus. */
  function profile(resp = SAMPLE) {
    const tot = [0, 0, 0, 0]; ITEMS.forEach(([q], k) => { tot[q] += resp[k]; });
    const pct = tot.map(t => Math.round((t - 3) / 12 * 100)), weakest = tot.indexOf(Math.min(...tot)), strongest = tot.indexOf(Math.max(...tot));
    return { tot, pct, weakest, strongest, overall: tot.reduce((a, b) => a + b, 0) };
  }
  /** Classify an everyday behaviour into a quadrant by cue words. */
  const CUES = [[3, ['mediat', 'resolv', 'feedback', 'team', 'persuad', 'support', 'conflict']], [2, ['notices that', 'colleague', 'others', 'empath', 'their', 'customer']], [1, ['counts to', 'pause', 'breath', 'calm', 'waits', 'holds back', 'reframe']], [0, ['realises', 'recognis', 'aware', 'journal', 'notices she', 'notices he', 'own']]];
  function quadrantOf(s) { const t = s.toLowerCase(); const hit = CUES.find(([, ws]) => ws.some(w => t.includes(w))); return hit ? hit[0] : 0; }
  const BEHAVIOURS = ['She realises she gets short-tempered when tired', 'He counts to ten before replying to an angry email', 'She notices that a quiet colleague looks worried', 'He mediates a dispute between two team members'];
  const MODELS = [['Ability model', 'Mayer & Salovey (1990)', 'Four hierarchical branches: perceive, use, understand and manage emotions', 'MSCEIT performance test'], ['Mixed model', 'Goleman (1995)', 'Self-awareness, self-regulation, motivation, empathy, social skills', '360° ratings (ESCI)'], ['Trait model', 'Bar-On', 'Emotional and social traits and self-perceptions', 'EQ-i self-report']];
  /** Illustrative cooling model: arousal A(t) = A0·e^(−t/τ); the earliest moment it falls below a threshold. */
  const TAU = 4, THRESH = 3;
  const arousal = (A0, t) => A0 * Math.exp(-t / TAU);
  const coolTime = A0 => (A0 <= THRESH ? 0 : TAU * Math.log(A0 / THRESH));
  VCS.emotint = { QUADS, ITEMS, SAMPLE, profile, CUES, quadrantOf, BEHAVIOURS, MODELS, TAU, THRESH, arousal, coolTime };

  VCS.defineTopic('emotional-intelligence', {
    tagline: 'Emotional intelligence is the ability to <b>recognise, understand and manage emotions — your own and other people’s</b>: self-awareness and self-management, social awareness and relationship management.',
    A: {
      what: 'Emotional intelligence (EI) is the ability to recognise, understand and manage our own emotions and to recognise and influence the emotions of others. Peter Salovey and John Mayer introduced the term in 1990; Daniel Goleman popularised it in his 1995 book Emotional Intelligence, arguing that it matters as much as IQ for success. Aristotle captured the idea long before: anybody can become angry — that is easy; but to be angry with the right person, to the right degree, at the right time, for the right purpose and in the right way is not easy. Its key aspects are perceiving, understanding, managing and using emotions, together with empathy and social skills. Three main models exist. Mayer and Salovey’s ability model treats EI as a set of mental abilities in four hierarchical branches — perceiving emotions, using emotions to facilitate thought, understanding emotions and managing emotions — measured by performance tests like the MSCEIT. Goleman’s mixed model combines abilities with personality-like competencies: self-awareness, self-regulation, motivation, empathy and social skills. Bar-On’s trait model sees EI as emotional and social traits and self-perceptions, measured by the EQ-i self-report. The brain explains why EI is hard: signals from the senses travel to the limbic system, where the amygdala reacts emotionally, before the rational prefrontal cortex has fully processed them. In an “amygdala hijack” a strong emotion triggers an instant fight-or-flight reaction that bypasses rational thought; EI is largely the ability to keep good connections between the emotional and rational centres so that thinking can catch up. A popular framework arranges EI as a two-by-two grid. Personal competence covers self-awareness (what I see: accurately perceiving your own emotions as they happen and knowing your tendencies in different situations) and self-management or self-regulation (what I do: emotional regulation, impulse control, adaptability, stress management and self-discipline — using awareness of your emotions to stay flexible and direct your behaviour positively; as Plato said, the first and best victory is to conquer self). Social competence covers social awareness (what I see in others: empathy, perspective-taking, cultural sensitivity, social perception and active listening) and relationship management (what I do with others: using awareness of your own and others’ emotions to communicate clearly, inspire, influence and handle conflict). Self-awareness can be built by tracking emotional reactions, noticing tendencies in arousing situations, paired sharing with a peer or supervisor and owning your actions; social awareness by observing, asking and listening, maintaining eye contact, giving full attention, playing back and summarising, “trying on their shoes”, suspending judgement and reading body language and tone. Developing EI more generally means self-reflection and mindfulness, seeking and accepting feedback, improving communication and practising empathy. At work, EI supports leadership, teamwork and conflict resolution; employees with high EI tend to be more productive, adaptable and resilient, and organisations gain a positive culture and higher satisfaction. Personally it brings better communication, decision-making, mental health and stronger relationships, and helps people face challenges with resilience and authenticity. Challenges include ingrained habits, low self-awareness, cultural norms about expressing emotion and the time that change takes; unlike IQ, EI can be learned throughout life.',
      why: 'Engineers work in teams, lead projects and handle clients under pressure; EI predicts leadership and teamwork, and exam questions ask for the definition, models, components, benefits and development strategies.',
      problem: 'Use emotions intelligently instead of being controlled by them, in yourself and in others.',
      where: 'Leadership, teamwork, customer service, negotiation, counselling, everyday relationships.',
      happens: 'Trigger → emotion (limbic) → notice it (self-awareness) → pause and choose (self-management) → read others (social awareness) → respond constructively (relationship management).',
      model: '<b>A car’s dashboard and steering:</b> self-awareness reads your own dashboard lights, self-management steers and brakes, social awareness watches the other drivers, and relationship management is driving smoothly in traffic together.',
      outcomes: ['Define EI and name its originators.', 'Compare the ability, mixed and trait models.', 'Explain the amygdala hijack.', 'Describe the four quadrants with examples.', 'Plan EI development and explain its value at work.']
    },
    B: {
      title: 'The angry email',
      story: 'At 5 p.m. a client sends Kasun a rude email blaming his team for a delay. He feels his face go hot — he recognises he is angry and tired (self-awareness). Instead of firing back, he stands up, breathes and decides to reply in the morning (self-management). Re-reading the email calmly, he notices the client is under pressure from their own boss (social awareness). His reply acknowledges the frustration, explains the cause of the delay and proposes a new date, and he copies his manager (relationship management). The project is saved — the same facts, handled with emotional intelligence.',
      life: [['😤', 'Counting to ten', 'Self-management.'], ['📓', 'Mood journal', 'Self-awareness.'], ['👂', 'Active listening', 'Social awareness.'], ['🤝', 'Resolving a team dispute', 'Relationship management.'], ['🧠', 'Snapping in traffic', 'Amygdala hijack.']],
      tech: [['Ability model', 'Mayer & Salovey', ''], ['Mixed model', 'Goleman', ''], ['Trait model', 'Bar-On EQ-i', ''], ['4 quadrants', 'See / do × self / others', ''], ['Amygdala hijack', 'Limbic before cortex', '']],
      map: [['Dashboard', 'Self-awareness', ''], ['Steering, brakes', 'Self-management', ''], ['Other drivers', 'Social awareness', ''], ['Smooth traffic', 'Relationship management', '']],
      reality: 'Many organisations include EI in leadership training and 360° feedback; research finds moderate links between EI and job performance, especially in emotionally demanding roles.'
    },
    C: {
      intro: 'Personal and social competence, seeing and doing.',
      math: `<div class="formula">quadrant score = sum of its three items (3–15) → % = (score − 3)/12</div>
        <div class="formula">illustrative cooling: A(t) = A₀ e<sup>−t/τ</sup> → wait t* = τ ln(A₀/threshold) before replying</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The emotional intelligence grid', desc: 'Self-awareness and self-management form personal competence; social awareness and relationship management form social competence; awareness (seeing) comes before management (doing).',
        nodes: [['sa', 120, 10, 360, 80, 'Self-awareness', 'personal · what I see', 'blue'], ['sm', 620, 10, 360, 80, 'Self-management', 'personal · what I do', 'green'], ['so', 120, 110, 360, 80, 'Social awareness', 'social · what I see', 'amber'], ['rm', 620, 110, 360, 80, 'Relationship management', 'social · what I do', 'purple']],
        edges: [['sa', 'sm', ''], ['so', 'rm', ''], ['sa', 'so', ''], ['sm', 'rm', '']]
      },
      legend: [['blue', 'Self-awareness'], ['green', 'Self-management'], ['amber', 'Social awareness'], ['purple', 'Relationship management']]
    },
    D: {
      intro: 'Trace the brain pathway, sort behaviours into the four quadrants, score a self-assessment profile and see how long a strong emotion takes to cool.',
      whatif: 'Raise the emotion’s intensity to 10: how long should you wait before replying?',
      reality: 'The self-assessment is illustrative, not a validated EI test; the cooling curve is a teaching model, not a measured constant.'
    },
    E: [
      ['Definition', 'Recognise, understand, manage emotions.', 'What EI is.', 'Aristotle quote', '—', 'Concept', 'Models.'],
      ['Models', 'Ability, mixed, trait.', 'Theory.', 'MSCEIT', 'Definitions', 'Measures', 'Brain.'],
      ['Brain', 'Limbic vs prefrontal; hijack.', 'Why it is hard.', 'Amygdala', 'Trigger', 'Reaction', 'Self.'],
      ['Personal competence', 'Self-awareness, self-management.', 'Know and steer yourself.', 'Impulse control', 'Feelings', 'Choices', 'Social.'],
      ['Social competence', 'Social awareness, relationships.', 'Read and work with others.', 'Active listening', 'Cues', 'Interactions', 'Develop.'],
      ['Development and work', 'Reflection, feedback, empathy.', 'Grow EI.', '360° feedback', 'Profile', 'Plan', 'Done.']
    ],
    F: [
      { term: 'Emotional intelligence', alias: ['emotional intelligence', 'ei', 'eq', 'goleman', 'salovey', 'mayer'], def: 'The ability to recognise, understand and manage emotions in oneself and others.', purpose: 'Use emotions wisely.', how: 'Awareness then management.', example: 'Waiting before replying to an angry email.', related: 'IQ', deep: '<p>Salovey & Mayer 1990; Goleman 1995.</p>' },
      { term: 'Self-awareness', alias: ['self-awareness', 'self awareness'], def: 'Accurately perceiving your own emotions and tendencies.', purpose: 'Foundation of EI.', how: 'Journals, body signals, feedback.', example: 'Noticing you are irritable when tired.', related: 'Self-management', deep: '<p>Personal competence: what I see.</p>' },
      { term: 'Self-management', alias: ['self-management', 'self-regulation', 'impulse control', 'self management'], def: 'Using emotional awareness to stay flexible and direct behaviour.', purpose: 'Avoid impulsive reactions.', how: 'Pause, breathe, reframe.', example: 'Counting to ten.', related: 'Stress management', deep: '<p>Includes adaptability and self-discipline.</p>' },
      { term: 'Social awareness and empathy', alias: ['social awareness', 'empathy', 'perspective-taking', 'active listening'], def: 'Perceiving and understanding others’ emotions and needs.', purpose: 'Understand people.', how: 'Observe, listen, read body language.', example: 'Spotting a worried colleague.', related: 'Relationships', deep: '<p>Empathy = seeing from another’s point of view.</p>' },
      { term: 'Relationship management', alias: ['relationship management', 'social skills', 'conflict handling'], def: 'Using awareness of emotions to manage interactions.', purpose: 'Build and maintain relationships.', how: 'Clear communication, conflict resolution.', example: 'Mediating a dispute.', related: 'Leadership', deep: '<p>Social competence: what I do.</p>' },
      { term: 'Models of EI', alias: ['ability model', 'mixed model', 'trait model', 'bar-on', 'msceit', 'eq-i'], def: 'Ability (Mayer–Salovey), mixed (Goleman) and trait (Bar-On) models.', purpose: 'Define and measure EI.', how: 'Tests, ratings, self-reports.', example: 'MSCEIT.', related: 'Assessment', deep: '<p>Ability model: perceive, use, understand, manage.</p>' },
      { term: 'Amygdala hijack', alias: ['amygdala hijack', 'amygdala', 'limbic system', 'fight or flight'], def: 'An emotional reaction that overrides rational thought.', purpose: 'Explain impulsive outbursts.', how: 'Limbic system reacts before the prefrontal cortex.', example: 'Road rage.', related: 'Self-management', deep: '<p>Coined by Goleman.</p>' }
    ],
    G: function () {
      const E = VCS.emotint, p = E.profile(), qs = E.BEHAVIOURS.map(E.quadrantOf);
      return {
        intro: 'Scoring a profile and classifying behaviours.',
        steps: [
          ['Quadrant totals', `<div class="calc">${E.QUADS.map(([n], k) => `${n}: ${p.tot[k]}/15 (${p.pct[k]}%)`).join('\n')}</div>`],
          ['Strength and focus', `<div class="calc">strongest: ${E.QUADS[p.strongest][0]} · weakest: ${E.QUADS[p.weakest][0]} → ${E.QUADS[p.weakest][4]}</div>`],
          ['Classify behaviours', `<div class="calc">${E.BEHAVIOURS.map((b, k) => `${b} → ${E.QUADS[qs[k]][0]}`).join('\n')}</div>`],
          ['Cooling time', `<div class="calc">intensity 9 → t* = 4 ln(9/3) = ${E.coolTime(9).toFixed(2)} s · intensity 6 → ${E.coolTime(6).toFixed(2)} s</div>`]
        ],
        result: `<p>The sample profile is strongest in ${E.QUADS[p.strongest][0].toLowerCase()} (${p.pct[p.strongest]}%) and weakest in ${E.QUADS[p.weakest][0].toLowerCase()} (${p.pct[p.weakest]}%).</p>`,
        interpret: 'Awareness without management is common: knowing you are angry is not the same as handling it.',
        tryit: ['Which quadrant: “He takes a deep breath before speaking in a tense meeting”?', `<div class="calc"><span class="hl">${E.QUADS[E.quadrantOf('He takes a deep breath before speaking in a tense meeting')][0]}</span></div>`],
        verify: { tot: p.tot, pct: p.pct, weakest: p.weakest, strongest: p.strongest, qs, c9: E.coolTime(9), c2: E.coolTime(2) }
      };
    },
    H: {
      tables: [
        { title: 'The four quadrants', head: ['Quadrant', 'Competence', 'See / do', 'Ability', 'How to improve'], rows: VCS.emotint.QUADS },
        { title: 'Models of EI', head: ['Model', 'Authors', 'Content', 'Measure'], rows: VCS.emotint.MODELS }
      ],
      choose: { options: ['Self-management', 'Social awareness', 'Relationship management'], questions: [['You want to stop snapping at colleagues', [3, 0, 1], [1, 0, 0], 'Impulse control.'], ['You keep missing that clients are unhappy', [0, 3, 1], [0, 1, 0], 'Reading others.'], ['Team meetings keep ending in arguments', [1, 1, 3], [0, 0, 1], 'Handling conflict.']] }
    },
    I: {
      adv: [['Learnable', 'Unlike IQ, grows with practice.'], ['Leadership', 'Better teams.'], ['Well-being', 'Resilience and mental health.'], ['Relationships', 'Fewer conflicts.']],
      dis: [['Measurement debates', 'Self-reports inflate.'], ['Overlaps personality', 'Mixed models.'], ['Can be misused', 'Manipulation.']],
      lim: [['Culture', 'Display rules differ.'], ['Habits', 'Slow to change.'], ['Hype', 'Effects are moderate.']],
      apps: [['Leadership training', ''], ['Customer service', ''], ['Negotiation', ''], ['Counselling', '']]
    },
    J: {
      defs: [['Emotional intelligence', `The ability to ${kw('recognise, understand and manage emotions')} in oneself and others.`], ['Empathy', `The ability to ${kw('understand and share the feelings')} of others.`], ['Amygdala hijack', `An ${kw('emotional reaction that overrides rational thought')}.`]],
      two: [['Who popularised EI in 1995?', `<p>${kw('Daniel Goleman')}.</p>`], ['Name the four quadrants.', `<p>${kw('Self-awareness, self-management, social awareness, relationship management')}.</p>`], ['Which model treats EI as abilities?', `<p>The ${kw('Mayer–Salovey ability model')}.</p>`]],
      five: [['Explain self-regulation and its sub-skills.', '<p>Emotional regulation, impulse control, adaptability, stress management, self-discipline.</p>'], ['Why is EI important in the workplace?', '<p>Leadership, teamwork, conflict resolution, productivity, adaptability, positive culture.</p>']],
      ten: [['Describe emotional intelligence, its models and components, and how it can be developed.', '<p>Definition, three models, brain, four quadrants with examples, development strategies, workplace value, challenges.</p>']],
      numerical: [['Quadrant items 4, 5, 4 out of 5: score and %?', '<div class="calc">13/15 → (13 − 3)/12 = <span class="hl">83%</span></div>'], ['Cooling model τ = 4 s, A₀ = 9, threshold 3: wait?', '<div class="calc">4 ln 3 = <span class="hl">4.4 s</span></div>']],
      marks: '<ul class="mb-0"><li>Definition and models: 3.</li><li>Components: 4.</li><li>Development: 3.</li></ul>',
      keywords: ['emotional intelligence', 'Goleman', 'Salovey', 'Mayer', 'ability model', 'mixed model', 'trait model', 'amygdala', 'self-awareness', 'self-management', 'self-regulation', 'social awareness', 'empathy', 'relationship management', 'active listening']
    },
    K: [
      { t: 'mcq', q: 'Who popularised emotional intelligence in his 1995 book?', o: ['Daniel Goleman', 'Abraham Maslow', 'Sigmund Freud', 'Howard Gardner'], a: 0, why: 'Emotional Intelligence (1995).', no: [null, 'Needs.', 'Psychoanalysis.', 'Multiple intelligences.'] },
      { t: 'mcq', q: '“He counts to ten before replying to an angry email” shows…', o: ['Self-management', 'Self-awareness', 'Social awareness', 'Relationship management'], a: 0, why: 'Impulse control.', no: [null, 'Noticing, not controlling.', 'About others.', 'Interaction.'] },
      { t: 'tf', q: 'True or false: emotional intelligence, unlike IQ, can be developed through practice.', a: true, why: 'Learnable.' },
      { t: 'fill', q: 'Seeing the world from another person’s point of view is called ____.', a: ['empathy'], why: 'Social awareness.' },
      { t: 'match', q: 'Match the model with its author.', o: [['Ability model', 'Mayer & Salovey'], ['Mixed model', 'Goleman'], ['Trait model', 'Bar-On'], ['MSCEIT', 'Ability test']], why: 'Models.' },
      { t: 'order', q: 'Order the steps of handling a strong emotion well.', o: ['Notice the emotion', 'Pause before acting', 'Consider the other person’s view', 'Respond constructively'], why: 'Awareness → management → social awareness → relationship.' },
      { t: 'num', q: 'Self-assessment items for one quadrant: 3, 4, 5 (each 1–5). Percentage by (score − 3)/12?', a: 75, tol: 0.5, why: '(12 − 3)/12.' },
      { t: 'mcq', q: 'In an amygdala hijack…', o: ['The emotional brain reacts before rational thought catches up', 'The prefrontal cortex overrides emotion', 'Memory is lost', 'The person feels nothing'], a: 0, why: 'Limbic first.', no: [null, 'Opposite.', 'No.', 'No.'] },
      { t: 'mcq', q: 'Which belongs to social awareness?', o: ['Active listening', 'Impulse control', 'Self-discipline', 'Emotion journal'], a: 0, why: 'Understanding others.', no: [null, 'Self-management.', 'Self-management.', 'Self-awareness.'] },
      { t: 'scn', q: 'A project lead knows she is stressed and stays calm, but her team says she never notices when they are struggling. Which quadrant should she develop?', o: ['Social awareness', 'Self-awareness', 'Self-management', 'None'], a: 0, why: 'Reading others.', no: [null, 'Already good.', 'Already good.', 'There is a gap.'] }
    ],
    L: { scenario: 'Explain emotional intelligence and how an engineer can develop it.', model: '<p>“<b>Emotional intelligence</b> is the ability to recognise, understand and manage our own emotions and those of others (Salovey & Mayer, 1990; popularised by <b>Goleman</b>, 1995). The <b>ability model</b> has four branches (perceive, use, understand, manage), Goleman’s <b>mixed model</b> five competencies and Bar-On’s <b>trait model</b> self-perceptions. Because the <b>limbic system</b> reacts before the prefrontal cortex, strong feelings can cause an <b>amygdala hijack</b>. EI has four quadrants: <b>self-awareness</b> and <b>self-management</b> (personal competence) and <b>social awareness</b> — empathy, active listening — and <b>relationship management</b> (social competence). It is developed by reflection and mindfulness, seeking feedback, better communication and practising empathy, and at work it improves leadership, teamwork and conflict resolution.”</p>', checklist: ['Definition', 'Salovey & Mayer', 'Goleman', 'Three models', 'Amygdala hijack', 'Self-awareness', 'Self-management', 'Social awareness', 'Empathy', 'Relationship management', 'Development', 'Workplace'] },
    M: {
      myths: [['EI means being nice.', 'It means using emotions wisely.', ''], ['EI is fixed.', 'It can be learned.', ''], ['Hiding emotions is high EI.', 'Managing ≠ suppressing.', ''], ['EI replaces IQ.', 'Both matter.', ''], ['Self-report EI scores are objective.', 'They can be inflated.', '']],
      sheet: { def: 'Recognise, understand and manage emotions in self and others.', flow: 'notice → pause → read others → respond', points: ['Salovey & Mayer 1990; Goleman 1995.', 'Ability, mixed, trait models.', 'Amygdala hijack.', 'Self-awareness, self-management.', 'Social awareness, relationship management.'], keywords: ['EI', 'empathy', 'self-regulation', 'amygdala', 'quadrants'], formula: 'personal + social competence' }
    }
  });
})();
