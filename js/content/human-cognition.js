/* VisualCS content — the human as an information processor (Dix et al., Card–Moran–Newell): input channels and reaction times, the Model Human Processor cycle times, sensory, short-term and long-term memory (7 ± 2 chunks, decay and interference), Hick–Hyman choice reaction time, the power law of practice, reasoning and problem solving, and human error — slips vs mistakes (sections A–M). Simulation: js/viz/human-cognition.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /* Model Human Processor typical cycle times in ms [typical, low, high] (Card, Moran & Newell 1983). */
  const MHP = { perceptual: [100, 50, 200], cognitive: [70, 25, 170], motor: [70, 30, 100] };
  /** Simple reaction time = one perceptual + one cognitive + one motor cycle. */
  const simpleRT = (k = 0) => ['perceptual', 'cognitive', 'motor'].reduce((s, p) => s + MHP[p][k], 0);
  /* Reaction time by stimulus (Dix): visual ~200 ms, auditory ~150 ms, pain ~700 ms. */
  const STIMULUS = [['auditory', 150], ['visual', 200], ['pain', 700]];
  /* Memory stores (Dix): [store, capacity, access, decay]. */
  const STORES = [['Sensory (iconic, echoic, haptic)', 'large, raw', 'immediate', '≈ 0.5 s iconic, ≈ 2 s echoic'], ['Short-term (working) memory', '7 ± 2 chunks', '≈ 70 ms', '≈ 200 ms without rehearsal'], ['Long-term memory (episodic, semantic)', 'effectively unlimited', '≈ 0.1 s', 'slow; forgetting by decay and interference']];
  /** Chunk a digit string into groups (3-3-4 style) to fit short-term memory. */
  function chunk(s, sizes) { const out = []; let i = 0; for (const n of sizes) { if (i >= s.length) break; out.push(s.slice(i, i + n)); i += n; } if (i < s.length) out.push(s.slice(i)); return out; }
  /** Does a list of items fit in short-term memory (7 ± 2)? */
  const fitsSTM = (n, span = 7) => ({ n, span, fits: n <= span, risk: n > span - 2 && n <= span + 2 ? 'borderline' : n <= span - 2 ? 'comfortable' : 'overloaded' });
  /** Hick–Hyman law: T = a + b·log2(n + 1). Defaults a = 200 ms, b = 150 ms/bit. */
  const hick = (n, a = 200, b = 150) => a + b * Math.log2(n + 1);
  /** Power law of practice: T_n = T_1 · n^(−α). */
  const practice = (T1, n, alpha = 0.4) => T1 * Math.pow(n, -alpha);
  /** Trials needed to reach a target time. */
  const trialsTo = (T1, T, alpha = 0.4) => Math.ceil(Math.pow(T1 / T, 1 / alpha));
  /** Ebbinghaus-style forgetting: retention R = e^(−t/S), S = memory strength (grows with each review). */
  const retention = (t, S) => Math.exp(-t / S);
  /* Error classification (Norman / Reason). */
  const ERRORS = [['Typing “teh” for “the”', 'slip', 'Right intention, wrong action — fix with better interface design (spacing, autocorrect, undo).'], ['Pressing “Save” instead of “Save As” and overwriting a file', 'slip', 'Habit capture: two similar actions start the same way.'], ['Believing the floppy-disk icon uploads to the cloud', 'mistake', 'Wrong mental model — fix with better understanding (feedback, explanation).'], ['Choosing “Reply All” thinking it replies only to the sender', 'mistake', 'Wrong intention formed from a wrong model of the command.'], ['Leaving the card in the ATM after taking the cash', 'slip', 'Post-completion error: goal achieved, last step forgotten — design forcing functions.']];
  const REASONING = [['Deductive', 'From general premises to a necessary conclusion — valid even if the premises are false.', 'If it is Friday she will go to work; it is Friday; so she will go to work.'], ['Inductive', 'Generalise from cases seen to cases not seen — useful but unreliable.', 'Every elephant I have seen has a trunk, so all elephants have trunks.'], ['Abductive', 'From an effect to its most likely cause — the basis of explanation, and of wrong mental models.', 'Sam drives fast when drunk; Sam is driving fast; so Sam is drunk.']];
  VCS.human = { MHP, simpleRT, STIMULUS, STORES, chunk, fitsSTM, hick, practice, trialsTo, retention, ERRORS, REASONING };

  VCS.defineTopic('human-cognition', {
    tagline: 'Users are information processors with fixed limits: about <b>200 ms</b> to react, <b>7 ± 2 chunks</b> in working memory that fade within seconds, decision time that grows with <b>log₂(n + 1)</b> choices, skill that improves by a <b>power law</b>, and errors that are either <b>slips</b> (right plan, wrong action) or <b>mistakes</b> (wrong plan).',
    A: {
      what: 'HCI treats the user as an information-processing system with input/output channels, memory and processing. Input: vision (two stages — physical reception by the eye, then interpretation by the brain; we see size, depth, brightness and colour relative to context, and the visual system compensates for movement and fills gaps), hearing (pitch, loudness, timbre; the “cocktail party effect” filters sounds), touch (haptics — pressure, temperature, pain; fingertips are most sensitive; kinaesthesis gives body position) and movement. Time to respond = reaction time + movement time; reaction time depends on the stimulus — about 150 ms for sound, 200 ms for vision, 700 ms for pain — and on skill. Movement time to a target follows Fitts’ law (next topic). Card, Moran and Newell’s Model Human Processor puts numbers on this: a perceptual processor cycle of about 100 ms (50–200), a cognitive cycle of 70 ms (25–170) and a motor cycle of 70 ms (30–100), so a simple reaction takes about 240 ms. Memory has three stores. Sensory memory (iconic for vision, echoic for sound, haptic for touch) buffers raw input briefly and is constantly overwritten; attention, governed by arousal, selects what passes on. Short-term (working) memory is a scratch pad with rapid access (≈ 70 ms), rapid decay (≈ 200 ms without rehearsal) and limited capacity — Miller’s 7 ± 2 chunks. Chunking groups items into meaningful units (0112 345 6789 is three chunks, not ten digits); closure (completing a task) frees memory, which is why users forget a last step once the goal is reached. The recency effect favours the last items, and interference from a distracting task destroys it. Long-term memory has huge capacity, slow access (≈ 0.1 s) and slow decay; it holds episodic memory (events) and semantic memory (structured facts, concepts and skills — semantic networks, frames, scripts, production rules). Information enters by rehearsal; the total-time hypothesis says amount learned is proportional to rehearsal time, the distribution-of-practice effect says spaced learning works better, and meaningful information is remembered more easily. Forgetting happens by decay (Ebbinghaus: logarithmic loss) and interference — retroactive (new learning blocks old) and proactive inhibition (old blocks new). Recall (reproducing from memory) is harder than recognition (seeing it and knowing it) — the reason menus beat command lines for novices. Thinking: reasoning is deductive (necessary conclusions from premises — logically valid even when untrue), inductive (generalising from cases — never proven, often useful) or abductive (from effect to probable cause — how people explain, and how they form wrong mental models). Problem solving: Gestalt theory (productive restructuring and insight vs reproductive reuse), problem-space theory (states and operators searched with heuristics such as means–ends analysis) and analogy. Skill acquisition moves from general rules to specific, proceduralised knowledge (Anderson’s ACT*), and practice time falls by the power law of practice T_n = T₁·n^(−α). Choice reaction time grows logarithmically with the number of equally likely choices: Hick–Hyman law T = a + b·log₂(n + 1). Errors: slips happen when the intention is right but the action is wrong (capture errors, mode errors, post-completion errors) and are fixed by better interface design; mistakes happen when the intention itself is wrong, from an incorrect mental model, and are fixed by better understanding — feedback and explanation. Emotion matters too: positive affect makes people more creative and tolerant of minor problems (Norman: “attractive things work better”); stress narrows thinking. And every user differs — age, gender, physical and cognitive ability, culture — which leads to universal design.',
      why: 'Interface rules of thumb follow from these limits: do not make users remember things across screens (STM), prefer recognition over recall (LTM), group information into chunks, keep menus short or well organised (Hick), and design so that slips are caught and mistakes are explained. Exam questions ask to describe the memory model with numbers, classify errors, and justify design choices with cognitive psychology.',
      problem: 'Design interfaces that fit human perception, memory and thinking instead of fighting them.',
      where: 'Menu and form design, onboarding, error messages, alarm and safety-critical design, games that train skills.',
      happens: 'Stimulus enters sensory memory → attention selects it → working memory holds a few chunks → long-term memory supplies knowledge → reasoning chooses an action → the motor system executes it; errors arise at intention (mistake) or action (slip).',
      model: '<b>A small desk in a huge library:</b> sensory memory is the mail slot (everything arrives, most is thrown away), working memory is a desk with room for about seven folders that slide off if you look away, and long-term memory is the library — enormous, but you need the right index card to find anything.',
      outcomes: ['Describe human input channels and typical reaction times.', 'Describe sensory, short-term and long-term memory with capacity, access and decay.', 'Apply chunking, Hick–Hyman and the power law of practice numerically.', 'Distinguish deductive, inductive and abductive reasoning.', 'Classify errors as slips or mistakes and choose the right remedy.']
    },
    B: {
      title: 'A bank app’s one-time code',
      story: 'A bank texts a 10-digit code: 4071938265. Read as ten digits it overloads working memory (7 ± 2), and users switching from the SMS app to the bank app forget it — decay takes only seconds without rehearsal, and the app switch interferes. Shown as 407-193-8265 it becomes three chunks and errors drop. The transfer screen lists 15 familiar recipients in a flat menu: Hick–Hyman predicts 200 + 150·log₂16 = 800 ms per decision. A designer proposes 3 categories of 5, but that needs two decisions, 500 + 588 ≈ 1 090 ms — slower, because choice time grows only logarithmically; for familiar items a broad, flat menu wins, and grouping pays off only when users must search an unfamiliar list. Users who once took 20 s to complete a transfer take 20·10^(−0.4) ≈ 8 s by their tenth try (power law of practice). Two error reports arrive. One user tapped “Pay” instead of “Pay later” — the buttons were adjacent and alike: a slip, fixed by separating them and adding undo. Another believed “Save payee” would send money — a mistake from a wrong mental model, fixed by clearer labels and feedback. And many users walked away from the ATM leaving their card after taking the cash: a post-completion error, fixed by returning the card before the cash.',
      life: [['📞', 'Remembering a phone number', 'Chunking.'], ['🍽️', 'A long restaurant menu', 'Hick–Hyman.'], ['🎹', 'Practising piano', 'Power law of practice.'], ['🔑', 'Keys left in the door', 'Post-completion slip.'], ['🧭', 'Wrong turn from a wrong map', 'Mistake.']],
      tech: [['Working memory', '7 ± 2 chunks, ≈ 200 ms decay', ''], ['Long-term memory', 'Episodic + semantic', ''], ['Hick–Hyman', 'a + b·log₂(n + 1)', ''], ['Practice', 'T₁·n^(−α)', ''], ['Errors', 'Slips vs mistakes', '']],
      map: [['Mail slot', 'Sensory memory', ''], ['Desk', 'Working memory', ''], ['Library', 'Long-term memory', ''], ['Index card', 'Retrieval cue', '']],
      reality: 'Payment cards, phone numbers and IBANs are printed in groups of 3–4 digits precisely to fit working memory.'
    },
    C: {
      intro: 'Each stage has a time; each store a capacity.',
      math: `<div class="formula">simple RT ≈ τ<sub>p</sub> + τ<sub>c</sub> + τ<sub>m</sub> = 100 + 70 + 70 = 240 ms &nbsp;&nbsp; STM ≈ 7 ± 2 chunks &nbsp;&nbsp; Hick–Hyman: T = a + b·log₂(n + 1)</div>
        <div class="formula" style="font-size:1rem">power law of practice: T<sub>n</sub> = T<sub>1</sub>·n<sup>−α</sup> &nbsp;&nbsp; forgetting: R = e<sup>−t/S</sup> &nbsp;&nbsp; slip: right intention, wrong action · mistake: wrong intention</div>`,
      diagram: {
        w: 1100, h: 200, title: 'The human information-processing model', desc: 'Stimuli pass through sensory memory; attention selects items into working memory; rehearsal moves them to long-term memory, which supplies knowledge back; the cognitive processor drives the motor system.',
        nodes: [['s', 10, 70, 140, 60, 'Senses', 'eye, ear, skin', 'slate'], ['sm', 190, 70, 170, 60, 'Sensory memory', 'iconic, echoic', 'blue'], ['wm', 410, 70, 190, 60, 'Working memory', '7 ± 2 chunks', 'amber'], ['ltm', 650, 10, 190, 56, 'Long-term memory', 'episodic, semantic', 'green'], ['cp', 650, 130, 190, 56, 'Cognitive processor', 'reason, decide', 'purple'], ['m', 890, 130, 200, 56, 'Motor system', 'movement (Fitts)', 'red']],
        edges: [['s', 'sm', ''], ['sm', 'wm', 'attention'], ['wm', 'ltm', 'rehearsal'], ['ltm', 'wm', ''], ['wm', 'cp', ''], ['cp', 'm', '']]
      },
      legend: [['blue', 'Sensory'], ['amber', 'Short-term'], ['green', 'Long-term'], ['purple', 'Thinking'], ['red', 'Action']]
    },
    D: {
      intro: 'Time a reaction through the Model Human Processor, chunk a code to fit working memory, watch an unrehearsed memory decay, see Hick–Hyman decision times for flat and grouped menus, follow the power law of practice, and sort errors into slips and mistakes.',
      whatif: 'Make the code longer: it soon overloads working memory unless you chunk it. Add menu items: decision time grows only logarithmically.',
      reality: 'Cycle times are Card, Moran and Newell’s typical values; Hick–Hyman uses a = 200 ms and b = 150 ms/bit for illustration.'
    },
    E: [
      ['Input channels', 'Vision, hearing, touch, movement.', 'Know what users sense.', 'Reaction times', 'Stimulus', 'Percept', 'Memory.'],
      ['Sensory memory', 'Brief raw buffers.', 'Attention selects.', 'Iconic, echoic', 'Percept', 'Selected item', 'STM.'],
      ['Short-term memory', '7 ± 2 chunks, fast decay.', 'Limit memory load.', 'Chunking', 'Items', 'Chunks', 'LTM.'],
      ['Long-term memory', 'Episodic, semantic; decay, interference.', 'Recognition over recall.', 'Rehearsal', 'Chunks', 'Knowledge', 'Thinking.'],
      ['Thinking and skill', 'Reasoning, problem solving, practice.', 'Support learning.', 'Hick, power law', 'Knowledge', 'Decision', 'Errors.'],
      ['Errors', 'Slips and mistakes.', 'Design for error.', 'Remedy by type', 'Action', 'Outcome', 'Done.']
    ],
    F: [
      { term: 'Model Human Processor', alias: ['model human processor', 'mhp', 'card moran newell', 'perceptual processor', 'cognitive processor', 'motor processor', 'reaction time'], def: 'A model of the user as perceptual, cognitive and motor processors with cycle times.', purpose: 'Predict response times.', how: '≈ 100 + 70 + 70 ms for a simple reaction.', example: 'Simple RT ≈ 240 ms.', related: 'KLM-GOMS', deep: '<p>Visual reaction ≈ 200 ms, auditory ≈ 150 ms, pain ≈ 700 ms (Dix).</p>' },
      { term: 'Sensory memory', alias: ['sensory memory', 'iconic memory', 'echoic memory', 'haptic memory', 'attention', 'arousal'], def: 'Brief buffers of raw sensory input, constantly overwritten.', purpose: 'Hold input long enough for attention.', how: 'Attention, governed by arousal, selects items for STM.', example: 'A sparkler trail — iconic memory.', related: 'Selective attention', deep: '<p>Cocktail-party effect: attending to one voice among many.</p>' },
      { term: 'Short-term memory', alias: ['short-term memory', 'short term memory', 'stm', 'working memory', '7 ± 2', 'seven plus or minus two', 'miller', 'chunking', 'chunk', 'closure', 'recency'], def: 'Working memory with fast access (≈ 70 ms), fast decay (≈ 200 ms) and 7 ± 2 chunks.', purpose: 'Explains memory-load limits.', how: 'Chunk information; avoid carrying items across screens.', example: '407-193-8265 = 3 chunks.', related: 'Cognitive load', deep: '<p>Closure: finishing a task empties STM — hence forgotten last steps.</p>' },
      { term: 'Long-term memory', alias: ['long-term memory', 'long term memory', 'ltm', 'episodic', 'semantic memory', 'recall', 'recognition', 'decay', 'interference', 'retroactive', 'proactive', 'rehearsal'], def: 'Huge, slow-access, slow-decay store of episodic and semantic knowledge.', purpose: 'Explains learning and forgetting.', how: 'Rehearsal, spacing and meaning help; recognition beats recall.', example: 'Menus (recognition) vs commands (recall).', related: 'Mental models', deep: '<p>Forgetting by decay (Ebbinghaus) and interference (retroactive, proactive).</p>' },
      { term: 'Hick–Hyman law', alias: ['hick', 'hick-hyman', "hick's law", 'choice reaction time', 'decision time'], def: 'Decision time T = a + b·log₂(n + 1) for n equally likely choices.', purpose: 'Size and structure menus.', how: 'Grouping adds levels but each decision is faster.', example: '15 items → 800 ms; 4 options → 500 ms.', related: 'Fitts’ law', deep: '<p>Applies to choice among known, equally likely options — not to visual search of unfamiliar lists.</p>' },
      { term: 'Reasoning and skill', alias: ['deductive', 'inductive', 'abductive', 'problem solving', 'problem space', 'gestalt', 'power law of practice', 'act*', 'skill acquisition', 'mental model'], def: 'Deductive, inductive and abductive reasoning; problem solving; skill learned by practice.', purpose: 'Explains how users learn and misunderstand.', how: 'Practice time falls as T₁·n^(−α).', example: '20 s → 8 s by trial 10.', related: 'Mental models', deep: '<p>Abduction from effects to causes builds — often wrong — mental models.</p>' },
      { term: 'Slips and mistakes', alias: ['slip', 'slips', 'mistake', 'mistakes', 'human error', 'capture error', 'mode error', 'post-completion error'], def: 'Slip: right intention, wrong action. Mistake: wrong intention from a wrong model.', purpose: 'Choose the right remedy.', how: 'Slips → better interface design; mistakes → better understanding.', example: 'Card left in the ATM: post-completion slip.', related: 'Norman’s model', deep: '<p>Forcing functions prevent post-completion errors.</p>' }
    ],
    G: function () {
      const H = VCS.human, c = H.chunk('4071938265', [3, 3, 4]), hf = H.hick(15), hg = H.hick(3), hg2 = H.hick(5), p10 = H.practice(20, 10);
      return {
        intro: 'The bank app: a code, a menu, practice, and two error reports.',
        steps: [
          ['Simple reaction', `<div class="calc">τp + τc + τm = 100 + 70 + 70 = <span class="hl">${H.simpleRT()} ms</span> (range ${H.simpleRT(1)}–${H.simpleRT(2)} ms)</div>`],
          ['Chunking', `<div class="calc">4071938265 → ${c.join(' ')} → ${c.length} chunks (${H.fitsSTM(10).risk} as 10 digits, ${H.fitsSTM(c.length).risk} as chunks)</div>`],
          ['Hick–Hyman', `<div class="calc">flat 15 items: 200 + 150·log₂16 = ${hf} ms\ngrouped 3 × 5: ${hg} + ${hg2.toFixed(0)} = ${(hg + hg2).toFixed(0)} ms over two decisions</div>`],
          ['Power law of practice', `<div class="calc">T₁₀ = 20 · 10^(−0.4) = <span class="hl">${p10.toFixed(1)} s</span>; trials to reach 6 s: ${H.trialsTo(20, 6)}</div>`],
          ['Errors', '<div class="calc">“Pay” for “Pay later” → slip (separate buttons, undo)\n“Save payee sends money” → mistake (labels, feedback)</div>']
        ],
        result: '<p>Chunked codes, a flat menu of familiar payees, practice and error-specific remedies — all justified by cognitive limits.</p>',
        interpret: 'Grouping adds a second decision but each is faster; whether it wins depends on the numbers — Hick–Hyman makes the trade-off explicit.',
        tryit: ['Decision time among 7 equally likely options?', `<div class="calc">200 + 150·log₂8 = <span class="hl">${H.hick(7)} ms</span></div>`],
        verify: { rt: H.simpleRT(), rtLo: H.simpleRT(1), rtHi: H.simpleRT(2), chunks: c, hf, hg, hg2, p10, t6: H.trialsTo(20, 6), h7: H.hick(7) }
      };
    },
    H: {
      tables: [
        { title: 'Memory stores (Dix)', head: ['Store', 'Capacity', 'Access', 'Decay'], rows: VCS.human.STORES },
        { title: 'Reasoning', head: ['Type', 'Idea', 'Example'], rows: VCS.human.REASONING }
      ],
      choose: { options: ['Reduce memory load', 'Restructure choices', 'Prevent slips'], questions: [['Users forget a code between screens', [3, 0, 0], [1, 0, 0], 'Chunk it or let them copy it.'], ['Users hunt through an unfamiliar 40-item list', [0, 3, 0], [0, 1, 0], 'Group into labelled categories so search is guided.'], ['Users tap the destructive button by accident', [0, 0, 3], [0, 0, 1], 'Separate, confirm, undo.']] }
    },
    I: {
      adv: [['Quantitative', 'Predict times and loads.'], ['Explains guidelines', 'Recognition over recall, chunking.'], ['Error design', 'Remedy by error type.'], ['Universal', 'Applies to every interface.']],
      dis: [['Averages', 'Individuals differ.'], ['Lab tasks', 'Real tasks are messier.'], ['Emotion', 'Hard to quantify.']],
      lim: [['7 ± 2 is approximate', 'Modern estimates ≈ 4 chunks.'], ['Hick applies to known choices', 'Not to search.'], ['Context', 'Fatigue, stress.']],
      apps: [['Menu design', ''], ['Forms and codes', ''], ['Safety-critical systems', ''], ['Training', '']]
    },
    J: {
      defs: [['Short-term memory', `A working store with ${kw('rapid access (≈ 70 ms), rapid decay (≈ 200 ms) and 7 ± 2 chunks')}.`], ['Slip', `An error where the ${kw('intention is correct but the action is wrong')}.`], ['Hick–Hyman law', `Choice time ${kw('T = a + b·log₂(n + 1)')}.`]],
      two: [['Recall or recognition — which is easier?', `<p>${kw('Recognition')}.</p>`], ['Remedy for a mistake?', `<p>${kw('Better understanding')} — feedback, explanation.</p>`], ['Two causes of forgetting?', `<p>${kw('Decay and interference')}.</p>`]],
      five: [['Describe the three memory stores with characteristics.', '<p>Sensory (iconic/echoic/haptic, brief); STM (7 ± 2, 70 ms, 200 ms decay); LTM (episodic/semantic, 0.1 s, slow decay, decay and interference).</p>'], ['Compare deductive, inductive and abductive reasoning with examples.', '<p>Deductive: necessary; inductive: generalise; abductive: effect → cause.</p>']],
      ten: [['Evaluate a mobile banking app using knowledge of human cognition and propose improvements.', '<p>Memory load (chunking, recognition), Hick for menus, practice/learnability, slips vs mistakes with remedies, emotion and individual differences.</p>']],
      numerical: [['Hick–Hyman with a = 200, b = 150: time for 3 choices?', '<div class="calc">200 + 150·2 = <span class="hl">500 ms</span></div>'], ['T₁ = 30 s, α = 0.5: time on trial 9?', '<div class="calc">30 / 3 = <span class="hl">10 s</span></div>']],
      marks: '<ul class="mb-0"><li>Memory model: 4.</li><li>Laws: 3.</li><li>Errors and reasoning: 3.</li></ul>',
      keywords: ['sensory memory', 'short-term memory', '7 ± 2', 'chunking', 'long-term memory', 'episodic', 'semantic', 'decay', 'interference', 'recognition', 'Hick–Hyman', 'power law of practice', 'slip', 'mistake']
    },
    K: [
      { t: 'mcq', q: 'The typical capacity of short-term memory is…', o: ['7 ± 2 chunks', '2 ± 1 chunks', '20 ± 5 items', 'Unlimited'], a: 0, why: 'Miller (1956).', no: [null, 'Too small.', 'Too large.', 'That is LTM.'] },
      { t: 'tf', q: 'True or false: a slip is caused by an incorrect mental model of the system.', a: false, why: 'That is a mistake.' },
      { t: 'num', q: 'Hick–Hyman with a = 200 ms, b = 150 ms/bit: decision time for 15 equally likely items (ms)?', a: 800, tol: 0, why: '200 + 150·log₂16.' },
      { t: 'fill', q: 'Grouping 10 digits into 3–3–4 blocks is called ____.', a: ['chunking'], why: 'Chunking.' },
      { t: 'mcq', q: 'Which reaction is fastest on average?', o: ['Auditory', 'Visual', 'Pain', 'All equal'], a: 0, why: '≈ 150 vs 200 vs 700 ms.', no: [null, '≈ 200 ms.', '≈ 700 ms.', 'No.'] },
      { t: 'scn', q: 'Users leave their card in the ATM after taking cash. Best fix?', o: ['Return the card before the cash', 'Add a longer warning text', 'Train users', 'Make the cash slot bigger'], a: 0, why: 'Forcing function against post-completion errors.', no: [null, 'Weak.', 'Slips persist with training.', 'Irrelevant.'] },
      { t: 'match', q: 'Match.', o: [['Deductive', 'General premises → necessary conclusion'], ['Inductive', 'Cases seen → general rule'], ['Abductive', 'Effect → likely cause'], ['Retroactive interference', 'New learning blocks old']], why: 'Definitions.' },
      { t: 'num', q: 'Power law of practice: T₁ = 20 s, α = 0.4. Time on trial 10 (1 d.p.)?', a: 8.0, tol: 0.05, why: '20·10^(−0.4) = 7.96.' },
      { t: 'order', q: 'Order the stores information passes through.', o: ['Sensory memory', 'Short-term memory', 'Long-term memory'], why: 'Attention then rehearsal.' },
      { t: 'tf', q: 'True or false: recognition is easier than recall.', a: true, why: 'Cues help retrieval.' }
    ],
    L: { scenario: 'Explain how knowledge of human cognition shapes interface design.', model: '<p>“Users are information processors. Input arrives through vision, hearing and touch, with reaction times around <b>150–200 ms</b>; the <b>Model Human Processor</b> puts a simple reaction at about 240 ms. <b>Sensory memory</b> buffers raw input briefly, and attention selects what goes to <b>short-term memory</b>, which holds only <b>7 ± 2 chunks</b> and decays within about 200 ms without rehearsal — so I <b>chunk</b> information and never make users carry it between screens. <b>Long-term memory</b> is huge but slow, with forgetting by <b>decay and interference</b>; <b>recognition beats recall</b>, so menus suit novices. Decision time grows as <b>Hick–Hyman</b> log₂(n + 1), and speed improves by the <b>power law of practice</b>. People reason deductively, inductively and abductively, which builds sometimes-wrong mental models. Errors are <b>slips</b> — right intention, wrong action, fixed by interface design — or <b>mistakes</b> — wrong intention, fixed by better understanding.”</p>', checklist: ['Input channels', 'Reaction times', 'Sensory memory', 'STM 7 ± 2', 'Chunking', 'LTM, decay, interference', 'Recognition vs recall', 'Hick–Hyman', 'Power law', 'Slips vs mistakes'] },
    M: {
      myths: [['Users will remember what was on the last screen.', 'STM decays in seconds.', ''], ['More practice gives constant gains.', 'Gains shrink (power law).', ''], ['All errors mean users need training.', 'Slips need better design.', ''], ['Long menus are always bad.', 'Hick: time grows only logarithmically.', ''], ['Everyone perceives the same.', 'Individual differences matter.', '']],
      sheet: { def: 'The human as an information processor with limits.', flow: 'senses → sensory memory → attention → STM (7 ± 2) → LTM → reasoning → action', points: ['RT ≈ 150–200 ms.', 'STM: 70 ms, 200 ms, 7 ± 2.', 'Recognition > recall.', 'T = a + b·log₂(n + 1).', 'Slip vs mistake.'], keywords: ['STM', 'chunking', 'LTM', 'Hick–Hyman', 'slip'], formula: 'T = a + b·log₂(n+1)' }
    }
  });
})();
