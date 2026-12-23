/* VisualCS content — approaches in psychology: why many perspectives, the psychodynamic approach (topographic and structural models, psychosexual stages, defence mechanisms, neo-Freudians), biological, behavioural (classical conditioning with the Rescorla–Wagner model, operant reinforcement and punishment), cognitive and humanistic (Maslow, Rogers) approaches, and the debates that separate them (sections A–M). Simulation: js/viz/psychology-approaches.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Approaches [name, key figures, focus, cause of behaviour, method, criticism, nature(+1)/nurture(−1), determinism(+1)/free will(−1)]. */
  const APPROACHES = [['Psychodynamic', 'Freud, Jung, Adler, Erikson', 'Unconscious mind, childhood', 'Unconscious conflicts between id, ego and superego', 'Case studies, dream analysis, free association', 'Hard to test or falsify', 0.5, 1], ['Biological', 'Darwin, Sperry, twin researchers', 'Brain, nerves, hormones, genes', 'Physiology and inheritance', 'Brain scans, twin and adoption studies, drug trials', 'Reductionist; ignores environment', 1, 1], ['Behavioural', 'Pavlov, Watson, Skinner', 'Observable behaviour, learning', 'Conditioning by the environment', 'Laboratory experiments (often animals)', 'Ignores thoughts and feelings', -1, 1], ['Cognitive', 'Neisser, Piaget, Beck', 'Mental processes', 'How information is perceived, stored and processed', 'Experiments, computer models', 'Machine analogy; low ecological validity', 0, 0.5], ['Humanistic', 'Maslow, Rogers', 'Whole person, growth', 'Free choice towards self-actualisation', 'Qualitative methods, client-centred therapy', 'Vague concepts; culturally individualist', -0.3, -1]];
  /* Freud. */
  const TOPOGRAPHY = [['Conscious', 'Current awareness', 10], ['Preconscious', 'Available for recall', 15], ['Unconscious', 'Repressed wishes and memories', 75]];
  const STRUCTURE = [['Id', 'Pleasure principle — instant gratification, present at birth', 'unconscious'], ['Ego', 'Reality principle — mediates between id, superego and the world', 'all levels'], ['Superego', 'Morality principle — internalised parental and social standards', 'mostly unconscious']];
  const STAGES = [['Oral', 0, 1.5, 'Mouth; weaning'], ['Anal', 1.5, 3, 'Toilet training'], ['Phallic', 3, 6, 'Genitals; Oedipus complex'], ['Latency', 6, 12, 'Dormant; social skills'], ['Genital', 12, 99, 'Mature sexuality']];
  const stageAt = age => (STAGES.find(s => age >= s[1] && age < s[2]) || STAGES[4])[0];
  const DEFENCES = [['Repression', 'Pushing a painful memory out of awareness', 'Not remembering a traumatic accident'], ['Denial', 'Refusing to accept reality', 'Insisting a failing project is fine'], ['Projection', 'Attributing your own feelings to others', '“My colleague is jealous of me” when you are jealous'], ['Displacement', 'Redirecting feelings to a safer target', 'Scolded by parents, then hitting the pet'], ['Rationalisation', 'A logical-sounding excuse for an unacceptable outcome', '“I failed because the questions were off-syllabus”'], ['Regression', 'Returning to an earlier stage of behaviour', 'An adult sulking like a child'], ['Sublimation', 'Channelling impulses into acceptable activity', 'Aggression into boxing'], ['Reaction formation', 'Showing the opposite of what you feel', 'Being over-friendly to someone you dislike']];
  /** Classical conditioning: Rescorla–Wagner ΔV = k(λ − V); acquisition for nAcq trials (λ = 1) then extinction (λ = 0). */
  function rescorla(k = 0.3, nAcq = 10, nExt = 10) { const V = [0]; for (let t = 0; t < nAcq + nExt; t++) { const lam = t < nAcq ? 1 : 0, v = V[V.length - 1]; V.push(v + k * (lam - v)); } return V; }
  /** Operant conditioning: add or remove a pleasant or unpleasant stimulus. */
  function operant(add, pleasant) { return add ? (pleasant ? 'Positive reinforcement' : 'Positive punishment') : (pleasant ? 'Negative punishment' : 'Negative reinforcement'); }
  const effect = name => (name.includes('reinforcement') ? 'behaviour increases' : 'behaviour decreases');
  const OPERANT_EG = [['Bonus for finishing early', true, true], ['Seat-belt beep stops when you buckle up', false, false], ['Extra chores for lying', true, false], ['Phone taken away for missing curfew', false, true]];
  /** Maslow: the lowest level not yet satisfied is the one that motivates. */
  const MASLOW = ['Physiological', 'Safety', 'Love and belonging', 'Esteem', 'Self-actualisation'];
  const motivating = satisfied => MASLOW.find((m, k) => !satisfied[k]) || 'Self-actualisation';
  const NEO = [['Jung', 'Collective unconscious and archetypes'], ['Adler', 'Inferiority complex and striving for superiority'], ['Horney', 'Basic anxiety; challenged Freud on women'], ['Erikson', 'Eight psychosocial stages across the lifespan']];
  /** Which approach a given explanation of behaviour reflects (cue words). */
  const CUES = [['Psychodynamic', ['unconscious', 'childhood conflict', 'repressed', 'defence']], ['Biological', ['gene', 'brain', 'hormone', 'testosterone', 'serotonin', 'dopamine', 'inherited']], ['Behavioural', ['rewarded', 'reinforced', 'punished', 'conditioned', 'learned by association']], ['Cognitive', ['thinks', 'believe', 'belief', 'memory', 'schema', 'interprets', 'expects']], ['Humanistic', ['self-actualis', 'potential', 'free choice', 'self-esteem', 'growth']]];
  function approachOf(text) { const s = text.toLowerCase(); const hit = CUES.find(([, ws]) => ws.some(w => s.includes(w))); return hit ? hit[0] : 'Unclear'; }
  const EXPLAIN = ['Aggression comes from high testosterone levels', 'He was rewarded with attention every time he shouted', 'She believes every failure proves she is worthless', 'An unresolved childhood conflict surfaces as anxiety', 'He keeps studying to reach his full potential'];
  VCS.psyappr = { APPROACHES, TOPOGRAPHY, STRUCTURE, STAGES, stageAt, DEFENCES, rescorla, operant, effect, OPERANT_EG, MASLOW, motivating, NEO, CUES, approachOf, EXPLAIN };

  VCS.defineTopic('psychology-approaches', {
    tagline: 'One behaviour, five explanations: the <b>psychodynamic</b> unconscious, <b>biological</b> brains and genes, <b>behavioural</b> conditioning, <b>cognitive</b> information processing and <b>humanistic</b> growth — each a different lens, together a fuller picture.',
    A: {
      what: 'Psychologists take different approaches, or perspectives, when they try to understand behaviour. Each makes different assumptions about what causes behaviour and which methods count as evidence, and having several gives a more comprehensive, holistic understanding, encourages critical thinking, suits different practical problems and handles the complexity of real people. The psychodynamic approach was founded by Sigmund Freud (1856–1939) in the late 1800s. Behaviour results from interactions between parts of the psyche, much of it unconscious. Freud’s topographic model divides the mind into the conscious (current awareness), the preconscious (thoughts available for recall) and the unconscious (repressed wishes, feelings and memories) — often pictured as an iceberg with most of the mind below the surface. His structural model has three parts: the id, present at birth, driven by the pleasure principle and demanding instant gratification; the superego, the internalised moral standards of parents and society; and the ego, working on the reality principle to balance the id, the superego and the outside world. Personality develops through psychosexual stages — oral (0–1½), anal (1½–3), phallic (3–6, with the Oedipus complex), latency (6 to puberty) and genital (puberty onward) — and conflicts or fixation at a stage shape adult personality. To manage anxiety from these conflicts the ego uses defence mechanisms: repression, denial, projection, displacement (scolded by your parents, you hit the pet), rationalisation (“I struggled because the questions went beyond the syllabus”), regression, sublimation and reaction formation. Neo-Freudians kept the unconscious but changed the emphasis: Carl Jung’s collective unconscious and archetypes, Alfred Adler’s inferiority complex, Karen Horney’s basic anxiety, and Erik Erikson’s eight psychosocial stages. Methods are case studies, free association and dream analysis; the main criticism is that its ideas are hard to test or falsify. The biological approach explains behaviour through the nervous system, brain structures, neurotransmitters (such as serotonin and dopamine), hormones and genes, using brain scans, twin and adoption studies and drug trials; it is scientific but can be reductionist and neglect the environment. The behavioural approach (Pavlov, Watson, Skinner) studies only observable behaviour learned from the environment. In classical conditioning a neutral stimulus (a bell) repeatedly paired with an unconditioned stimulus (food) that triggers an unconditioned response (salivation) becomes a conditioned stimulus that triggers a conditioned response on its own; without the food, the response extinguishes. The Rescorla–Wagner model captures this: on each trial the association strength V moves a fraction k of the way towards its maximum λ, ΔV = k(λ − V), giving a fast-then-slow acquisition curve and a matching extinction curve when λ drops to zero. In operant conditioning (Skinner) consequences shape behaviour: reinforcement increases it and punishment decreases it; positive means adding a stimulus and negative means removing one — so a bonus is positive reinforcement, the seat-belt beep stopping is negative reinforcement, extra chores are positive punishment, and losing your phone is negative punishment. The cognitive approach treats the mind as an information processor — input, storage and retrieval, output — studying perception, attention, memory, schemas, thinking and problem-solving through experiments and computer models; Beck applied it to therapy, showing that distorted beliefs cause distress. The humanistic approach (Abraham Maslow, Carl Rogers) emphasises free will, the whole person and personal growth. Maslow’s hierarchy of needs runs from physiological, safety, love and belonging and esteem up to self-actualisation, with the lowest unmet need motivating behaviour; Rogers stressed congruence between self-image and ideal self, achieved through unconditional positive regard, the basis of client-centred therapy. The approaches differ along classic debates — nature vs nurture, determinism vs free will, reductionism vs holism — and modern psychology often combines them, as in the biopsychosocial model.',
      why: 'Every explanation of behaviour comes from one of these lenses; exam questions ask you to describe each approach, apply Freud’s models and defence mechanisms, classify conditioning examples and compare approaches.',
      problem: 'Explain the same behaviour from several scientific perspectives and know the strengths and limits of each.',
      where: 'Therapy (psychoanalysis, CBT, client-centred, behaviour therapy), education, parenting, marketing, workplace motivation.',
      happens: 'Behaviour observed → psychodynamic asks about the unconscious, biological about the brain, behavioural about rewards, cognitive about thoughts, humanistic about growth → combined explanation.',
      model: '<b>Five cameras on one football match:</b> one films the players’ faces (humanistic), one the tactics board (cognitive), one the crowd cheering good plays (behavioural), one the medical bay (biological) and one the dressing-room history (psychodynamic). Each shows something true; none shows everything.',
      outcomes: ['Explain why psychology uses multiple approaches.', 'Describe Freud’s topographic and structural models, stages and defences.', 'Model classical conditioning and classify operant examples.', 'Describe the biological, cognitive and humanistic approaches.', 'Compare approaches on the major debates.']
    },
    B: {
      title: 'Why does Kamal shout in class?',
      story: 'A psychodynamic view asks whether Kamal is displacing anger he cannot express at home. A biological view checks for hyperactivity linked to brain chemistry. A behavioural view notices that every time he shouts the teacher stops and gives him attention — positive reinforcement — so the shouting increases; ignoring it and praising quiet work should extinguish it. A cognitive view asks what Kamal believes: perhaps “the teacher only notices me when I’m loud”. A humanistic view asks whether his needs for belonging and esteem are met. Each approach suggests a different, testable intervention.',
      life: [['🔔', 'Phone notification making you reach', 'Classical conditioning.'], ['🍬', 'Rewards for homework', 'Positive reinforcement.'], ['🧠', 'Antidepressants', 'Biological.'], ['💭', 'CBT challenging negative thoughts', 'Cognitive.'], ['🌱', 'Personal-growth coaching', 'Humanistic.']],
      tech: [['Id · ego · superego', 'Freud', ''], ['ΔV = k(λ − V)', 'Rescorla–Wagner', ''], ['Reinforcement / punishment', 'Skinner', ''], ['Information processing', 'Cognitive', ''], ['Hierarchy of needs', 'Maslow', '']],
      map: [['Dressing-room camera', 'Psychodynamic', ''], ['Medical bay', 'Biological', ''], ['Crowd reactions', 'Behavioural', ''], ['Tactics board', 'Cognitive', '']],
      reality: 'Modern treatment of depression often combines approaches: medication (biological), cognitive-behavioural therapy (cognitive + behavioural) and a supportive relationship (humanistic).'
    },
    C: {
      intro: 'Five lenses on behaviour.',
      math: `<div class="formula">Rescorla–Wagner: V<sub>n+1</sub> = V<sub>n</sub> + k(λ − V<sub>n</sub>) &nbsp;→&nbsp; V<sub>n</sub> = λ(1 − (1 − k)<sup>n</sup>)</div>
        <div class="formula">operant: add/remove × pleasant/unpleasant → reinforcement (↑) or punishment (↓)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Approaches to explaining behaviour', desc: 'The same behaviour is explained by the unconscious, by biology, by conditioning, by cognition or by growth needs.',
        nodes: [['b', 450, 70, 200, 60, 'Behaviour', 'one observation', 'slate'], ['p', 10, 10, 200, 56, 'Psychodynamic', 'unconscious conflict', 'purple'], ['g', 10, 134, 200, 56, 'Biological', 'brain, genes', 'red'], ['h', 890, 10, 200, 56, 'Behavioural', 'conditioning', 'amber'], ['c', 890, 134, 200, 56, 'Cognitive', 'information processing', 'blue'], ['u', 450, 150, 200, 46, 'Humanistic', 'growth, free will', 'green']],
        edges: [['p', 'b', ''], ['g', 'b', ''], ['h', 'b', ''], ['c', 'b', ''], ['u', 'b', '']]
      },
      legend: [['purple', 'Psychodynamic'], ['red', 'Biological'], ['amber', 'Behavioural'], ['blue', 'Cognitive'], ['green', 'Humanistic']]
    },
    D: {
      intro: 'Peel Freud’s iceberg, sort defence mechanisms, train and extinguish a conditioned response, fill the operant 2×2, climb Maslow’s hierarchy and place each approach on the debates.',
      whatif: 'Raise the learning rate k: how many trials until the association reaches 90%?',
      reality: 'The iceberg percentages are a teaching metaphor, not measurements.'
    },
    E: [
      ['Why many approaches', 'Comprehensive, critical, practical.', 'Fuller picture.', 'Eclecticism', 'Behaviour', 'Lenses', 'Freud.'],
      ['Psychodynamic', 'Unconscious, id/ego/superego, stages, defences.', 'Hidden causes.', 'Neo-Freudians', 'Conflict', 'Behaviour', 'Biology.'],
      ['Biological', 'Brain, neurotransmitters, genes.', 'Physical causes.', 'Twin studies', 'Body', 'Behaviour', 'Learning.'],
      ['Behavioural', 'Classical and operant conditioning.', 'Learning.', 'Rescorla–Wagner', 'Environment', 'Habits', 'Mind.'],
      ['Cognitive', 'Information processing.', 'Thought.', 'Schemas', 'Input', 'Output', 'Person.'],
      ['Humanistic and debates', 'Maslow, Rogers; nature–nurture, free will.', 'Growth; compare.', 'Biopsychosocial', 'Needs', 'Self-actualisation', 'Done.']
    ],
    F: [
      { term: 'Psychodynamic approach', alias: ['psychodynamic', 'psychoanalysis', 'freud', 'unconscious', 'topographic model', 'iceberg'], def: 'Behaviour driven by unconscious conflicts rooted in childhood.', purpose: 'Explain hidden motives.', how: 'Conscious, preconscious, unconscious.', example: 'Dream analysis.', related: 'Defence mechanisms', deep: '<p>Hard to falsify.</p>' },
      { term: 'Id, ego and superego', alias: ['id', 'ego', 'superego', 'pleasure principle', 'reality principle', 'structural model'], def: 'Freud’s three parts of personality.', purpose: 'Explain inner conflict.', how: 'Ego balances id and superego.', example: 'Craving vs conscience.', related: 'Psychosexual stages', deep: '<p>Id present at birth; superego develops around 5.</p>' },
      { term: 'Defence mechanism', alias: ['defence mechanism', 'defense mechanism', 'repression', 'denial', 'projection', 'displacement', 'rationalisation', 'rationalization', 'sublimation', 'regression', 'reaction formation'], def: 'Unconscious strategy the ego uses to reduce anxiety.', purpose: 'Protect the self.', how: 'Distort reality.', example: 'Hitting the pet = displacement.', related: 'Ego', deep: '<p>Anna Freud catalogued them.</p>' },
      { term: 'Classical conditioning', alias: ['classical conditioning', 'pavlov', 'conditioned stimulus', 'conditioned response', 'extinction', 'rescorla-wagner'], def: 'Learning by associating a neutral stimulus with one that causes a response.', purpose: 'Explain learned reflexes.', how: 'ΔV = k(λ − V).', example: 'Bell → salivation.', related: 'Operant conditioning', deep: '<p>Extinction when the pairing stops.</p>' },
      { term: 'Operant conditioning', alias: ['operant conditioning', 'skinner', 'reinforcement', 'punishment', 'positive reinforcement', 'negative reinforcement'], def: 'Learning from consequences.', purpose: 'Shape behaviour.', how: 'Add/remove × pleasant/unpleasant.', example: 'Seat-belt beep = negative reinforcement.', related: 'Behaviour therapy', deep: '<p>Negative reinforcement still increases behaviour.</p>' },
      { term: 'Cognitive approach', alias: ['cognitive approach', 'information processing', 'schema', 'cognitive psychology'], def: 'The mind as an information processor.', purpose: 'Explain thinking and memory.', how: 'Input → processing → output.', example: 'CBT.', related: 'Memory', deep: '<p>Computer analogy.</p>' },
      { term: 'Humanistic approach', alias: ['humanistic', 'maslow', 'rogers', 'hierarchy of needs', 'self-actualisation', 'self-actualization', 'unconditional positive regard'], def: 'Focus on free will and growth.', purpose: 'Understand the whole person.', how: 'Needs hierarchy; congruence.', example: 'Client-centred therapy.', related: 'Motivation', deep: '<p>Lowest unmet need motivates.</p>' }
    ],
    G: function () {
      const P = VCS.psyappr, V = P.rescorla(0.3, 10, 10), ops = P.OPERANT_EG.map(([n, a, p]) => P.operant(a, p)), ap = P.EXPLAIN.map(P.approachOf);
      return {
        intro: 'Conditioning, consequences and classification.',
        steps: [
          ['Acquisition (k = 0.3)', `<div class="calc">V₁ = 0.3 · V₂ = ${V[2].toFixed(3)} · V₅ = ${V[5].toFixed(3)} · V₁₀ = 1 − 0.7¹⁰ = ${V[10].toFixed(4)}</div>`],
          ['Extinction', `<div class="calc">λ = 0 → V₁₅ = ${V[15].toFixed(4)} · V₂₀ = ${V[20].toFixed(4)}</div>`],
          ['Operant 2×2', `<div class="calc">${P.OPERANT_EG.map(([n], k) => `${n} → ${ops[k]} (${P.effect(ops[k])})`).join('\n')}</div>`],
          ['Which approach?', `<div class="calc">${P.EXPLAIN.map((e, k) => `${e} → ${ap[k]}`).join('\n')}</div>`],
          ['Freud and Maslow', `<div class="calc">age 4 → ${P.stageAt(4)} stage · needs met: physiological, safety → motivated by ${P.motivating([true, true, false, false, false])}</div>`]
        ],
        result: `<p>After 10 pairings the association reaches ${(V[10] * 100).toFixed(0)}% of its maximum; ten unpaired trials bring it down to ${(V[20] * 100).toFixed(0)}%.</p>`,
        interpret: 'Learning is fastest at first because the surprise (λ − V) is largest.',
        tryit: ['With k = 0.5, how strong is V after 3 trials?', `<div class="calc">1 − 0.5³ = <span class="hl">${P.rescorla(0.5, 3, 0)[3]}</span></div>`],
        verify: { V10: V[10], V20: V[20], ops, ap, stage4: P.stageAt(4), stage8: P.stageAt(8), need: P.motivating([true, true, false, false, false]) }
      };
    },
    H: {
      tables: [
        { title: 'The five approaches', head: ['Approach', 'Key figures', 'Focus', 'Cause of behaviour', 'Methods', 'Criticism'], rows: VCS.psyappr.APPROACHES.map(a => a.slice(0, 6)) },
        { title: 'Defence mechanisms', head: ['Mechanism', 'What it does', 'Example'], rows: VCS.psyappr.DEFENCES }
      ],
      choose: { options: ['Behavioural', 'Cognitive', 'Biological'], questions: [['A phobia learned after a dog bite', [3, 1, 0], [1, 0, 0], 'Conditioning.'], ['Depression maintained by “I always fail” thinking', [0, 3, 1], [0, 1, 0], 'Beliefs.'], ['Mood change after a hormone imbalance', [0, 0, 3], [0, 0, 1], 'Physiology.']] }
    },
    I: {
      adv: [['Several lenses', 'Fuller understanding.'], ['Testable branches', 'Behavioural and biological are experimental.'], ['Therapies', 'Each spawned treatments.'], ['Critical thinking', 'Compare explanations.']],
      dis: [['Unfalsifiable parts', 'Psychodynamic.'], ['Reductionism', 'Biological, behavioural.'], ['Vagueness', 'Humanistic.']],
      lim: [['Animal research', 'Generalising to humans.'], ['Culture', 'Western assumptions.'], ['Overlaps', 'Approaches blur.']],
      apps: [['CBT', ''], ['Behaviour therapy', ''], ['Psychoanalysis', ''], ['Coaching', '']]
    },
    J: {
      defs: [['Id', `The part of personality driven by the ${kw('pleasure principle')}.`], ['Negative reinforcement', `${kw('Removing an unpleasant stimulus')} to increase a behaviour.`], ['Self-actualisation', `Fulfilling one’s ${kw('full potential')}, the top of Maslow’s hierarchy.`]],
      two: [['Freud’s three levels of mind?', `<p>${kw('Conscious, preconscious, unconscious')}.</p>`], ['Who developed operant conditioning?', `<p>${kw('B. F. Skinner')}.</p>`], ['“I failed because the paper was unfair” is…', `<p>${kw('Rationalisation')}.</p>`]],
      five: [['Explain classical conditioning with an example.', '<p>Bell + food → salivation; bell alone → CR; extinction; ΔV = k(λ − V).</p>'], ['Compare the behavioural and humanistic approaches.', '<p>Determinism vs free will; observable behaviour vs whole person; experiments vs qualitative.</p>']],
      ten: [['Describe the main approaches in psychology and evaluate them.', '<p>Psychodynamic, biological, behavioural, cognitive, humanistic: focus, methods, strengths, criticisms, debates.</p>']],
      numerical: [['Rescorla–Wagner, k = 0.3: V after 10 trials?', '<div class="calc">1 − 0.7¹⁰ = <span class="hl">0.972</span></div>'], ['Then 10 extinction trials?', '<div class="calc">0.972 × 0.7¹⁰ = <span class="hl">0.027</span></div>']],
      marks: '<ul class="mb-0"><li>Each approach: 2.</li><li>Evaluation: 3.</li><li>Examples: 2.</li></ul>',
      keywords: ['psychodynamic', 'unconscious', 'id', 'ego', 'superego', 'psychosexual', 'defence mechanism', 'biological', 'neurotransmitter', 'classical conditioning', 'operant', 'reinforcement', 'cognitive', 'schema', 'humanistic', 'Maslow', 'Rogers']
    },
    K: [
      { t: 'mcq', q: 'Which part of Freud’s personality structure works on the reality principle?', o: ['Ego', 'Id', 'Superego', 'Preconscious'], a: 0, why: 'Mediator.', no: [null, 'Pleasure.', 'Morality.', 'A level of mind.'] },
      { t: 'mcq', q: '“When my parents scolded me, I hit my pet.” Which defence mechanism?', o: ['Displacement', 'Projection', 'Denial', 'Sublimation'], a: 0, why: 'Safer target.', no: [null, 'Attributing feelings.', 'Refusing reality.', 'Acceptable outlet.'] },
      { t: 'mcq', q: '“I struggled because the questions went beyond the syllabus.” Which defence?', o: ['Rationalisation', 'Repression', 'Regression', 'Reaction formation'], a: 0, why: 'Logical excuse.', no: [null, 'Forgetting.', 'Childish behaviour.', 'Opposite feeling.'] },
      { t: 'tf', q: 'True or false: negative reinforcement decreases a behaviour.', a: false, why: 'All reinforcement increases behaviour.' },
      { t: 'num', q: 'Rescorla–Wagner with k = 0.5 and λ = 1, starting at 0: V after 2 trials?', a: 0.75, tol: 0.001, why: '0.5, then 0.75.' },
      { t: 'order', q: 'Order Freud’s psychosexual stages.', o: ['Oral', 'Anal', 'Phallic', 'Latency', 'Genital'], why: 'Infancy to adulthood.' },
      { t: 'match', q: 'Match the approach with its key figure.', o: [['Behavioural', 'Skinner'], ['Humanistic', 'Maslow'], ['Psychodynamic', 'Freud'], ['Cognitive', 'Neisser']], why: 'Founders.' },
      { t: 'fill', q: 'In Maslow’s hierarchy, the top level is self-____.', a: ['actualisation', 'actualization'], why: 'Full potential.' },
      { t: 'mcq', q: 'A seat-belt alarm stops when you buckle up, so you buckle up more. This is…', o: ['Negative reinforcement', 'Positive reinforcement', 'Positive punishment', 'Negative punishment'], a: 0, why: 'Unpleasant removed → increase.', no: [null, 'Nothing added.', 'Would decrease.', 'Would decrease.'] },
      { t: 'scn', q: 'Which explanation of aggression is biological?', o: ['High testosterone levels', 'Being rewarded for fighting', 'Believing others are hostile', 'Displacing anger from parents'], a: 0, why: 'Hormones.', no: [null, 'Behavioural.', 'Cognitive.', 'Psychodynamic.'] }
    ],
    L: { scenario: 'Describe the main approaches in psychology and how each would explain a behaviour.', model: '<p>“Psychology uses several <b>approaches</b> because behaviour is complex. The <b>psychodynamic</b> approach (Freud) explains it by the <b>unconscious</b> — the conscious, preconscious and unconscious — and conflicts between the <b>id</b> (pleasure), <b>ego</b> (reality) and <b>superego</b> (morality), formed in the <b>psychosexual stages</b> and managed by <b>defence mechanisms</b> such as displacement and rationalisation. The <b>biological</b> approach looks at brain, neurotransmitters and genes. The <b>behavioural</b> approach explains learning by <b>classical conditioning</b> (ΔV = k(λ − V)) and <b>operant conditioning</b> — reinforcement increases, punishment decreases behaviour. The <b>cognitive</b> approach treats the mind as an information processor. The <b>humanistic</b> approach (<b>Maslow</b>, <b>Rogers</b>) stresses free will and self-actualisation. They differ on nature–nurture and free will, and are often combined.”</p>', checklist: ['Why multiple', 'Topographic model', 'Id/ego/superego', 'Stages', 'Defences', 'Neo-Freudians', 'Biological', 'Classical conditioning', 'Operant', 'Cognitive', 'Maslow', 'Rogers', 'Debates'] },
    M: {
      myths: [['Negative reinforcement is punishment.', 'It increases behaviour.', ''], ['Freud’s ideas are proven.', 'Mostly untestable.', ''], ['One approach is correct.', 'Each explains part.', ''], ['Behaviourists deny people think.', 'They study what is observable.', ''], ['Maslow’s levels are strict.', 'Needs overlap.', '']],
      sheet: { def: 'Five lenses on behaviour.', flow: 'psychodynamic · biological · behavioural · cognitive · humanistic', points: ['Id/ego/superego.', 'Oral–anal–phallic–latency–genital.', 'ΔV = k(λ − V).', 'Reinforce ↑, punish ↓.', 'Maslow: lowest unmet need.'], keywords: ['unconscious', 'defence', 'conditioning', 'schema', 'self-actualisation'], formula: 'ΔV = k(λ − V)' }
    }
  });
})();
