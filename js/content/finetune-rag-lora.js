/* VisualCS content — adapting a language model: prompting and few-shot examples, retrieval-augmented generation, full fine-tuning, and parameter-efficient LoRA / QLoRA, with parameter and memory counts, a low-rank update learned by gradient descent, a prompt-vs-fine-tune break-even, and a decision guide (sections A–M). Simulation: js/viz/finetune-rag-lora.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('finetune-rag-lora', {
    tagline: '<b>Prompt</b> for instructions, <b>retrieve</b> for knowledge, <b>fine-tune</b> for behaviour. Fully fine-tuning a 6.7-billion-parameter model with Adam needs about <b>108 GB</b> just for weights, gradients and optimiser state. <b>LoRA</b> freezes those weights and trains two thin matrices B·A per layer: rank 8 on two attention matrices is <b>4.2 M parameters (0.06 %)</b> and about 13.5 GB; 4-bit QLoRA needs about 3.4 GB. On a toy 8×8 update of true rank 2, a rank-1 adapter leaves 16 % of the error, while rank 2 learns it exactly with half the parameters.',
    A: {
      what: '<p>There are four main ways to make a pretrained language model do your task.</p><ul><li><b>Prompting:</b> instructions plus a few worked examples (few-shot) in the context window. No training, but examples cost tokens on every call.</li><li><b>Retrieval-augmented generation (RAG):</b> fetch relevant documents at query time and put them in the prompt. Knowledge stays fresh and citable without retraining.</li><li><b>Full fine-tuning:</b> keep training all weights on task examples. This is powerful, but needs memory for weights, gradients and optimiser state (about 16 bytes per parameter with Adam in mixed precision), and a full copy of the model per task.</li><li><b>Parameter-efficient fine-tuning (PEFT)</b>, especially <b>LoRA</b>: freeze W₀ and learn a low-rank update ΔW = B·A, with B (d×r) and A (r×d), r ≪ d. Trainable parameters per matrix fall from d² to 2dr. B starts at zero, so training starts from the original model. After training, the update can be <b>merged</b> into the weights (W = W₀ + (α/r)·B·A), so inference has no extra latency. <b>QLoRA</b> also stores the frozen weights in 4 bits.</li></ul><p>Rule of thumb: <b>fine-tuning changes how the model behaves</b> (format, style, task skill), <b>RAG changes what it knows</b> at answer time, and <b>prompting</b> is the cheapest first step. They combine well.</p>',
      why: 'Choosing wrongly is expensive. Fine-tuning to add facts goes stale and can hallucinate, and stuffing long prompts costs money on every call. LoRA made fine-tuning affordable on a single GPU.',
      problem: 'Adapt a general language model to a specific task or domain at acceptable cost, freshness and quality.',
      where: 'Customer-support assistants (RAG over help articles), structured-output extractors (fine-tuned), domain tone and style adapters (LoRA), many per-customer adapters served on one base model.',
      happens: 'Start with prompting and evaluation → add RAG if knowledge is missing or changing → fine-tune (LoRA) if behaviour or format is still wrong → merge or hot-swap adapters at serving time → keep evaluating on a fixed test set.',
      model: '<b>A new employee:</b> prompting is a sticky note with instructions on their desk, re-read every task. RAG is handing them the right manual pages for each question. Fine-tuning is training them until the habit sticks. LoRA is a short add-on workshop rather than re-educating them from scratch.',
      outcomes: ['Compare prompting, RAG, full fine-tuning and LoRA.', 'Count LoRA trainable parameters (2dr per matrix).', 'Estimate fine-tuning memory for full, LoRA and QLoRA.', 'Explain why a low-rank update suffices and how merging works.', 'Compute a prompt-versus-fine-tune break-even.', 'Choose an approach for a scenario.']
    },
    B: {
      title: 'The support bot that knew last year’s prices',
      story: 'A team fine-tuned a model on a year of support tickets, and it learned the friendly tone perfectly. Then prices changed and it confidently quoted the old ones, because facts baked into weights do not update. They switched facts to retrieval over the current help centre and kept a small LoRA adapter for tone and the required reply format. Answers became current and citable, and the adapter was only a few megabytes per product line.',
      life: [['📝', 'Sticky note of instructions', 'Prompting.'], ['📖', 'Handing over the manual page', 'RAG.'], ['🎓', 'Months of retraining', 'Full fine-tuning.'], ['🧩', 'Short add-on workshop', 'LoRA.'], ['🗜️', 'Pocket-size textbook', '4-bit QLoRA.']],
      tech: [['PEFT / LoRA libraries', 'Adapters on attention and MLP layers', ''], ['QLoRA (4-bit NF4)', 'Fine-tune on one GPU', ''], ['Vector databases', 'Retrieval for RAG', ''], ['Multi-adapter serving', 'Many LoRAs on one base model', '']],
      map: [['Sticky note', 'System prompt / few-shot', ''], ['Manual page', 'Retrieved chunk', ''], ['Habit', 'Weights', ''], ['Add-on workshop', 'Low-rank adapter', '']],
      reality: 'Most production systems combine all three: a good prompt, retrieval for facts and, sometimes, a small adapter for format and style.'
    },
    C: {
      intro: 'LoRA: freeze W₀, learn a thin update.',
      math: `<div class="formula">h = W₀x + (α/r)·B·A·x · B ∈ ℝ^{d×r} (zero-initialised), A ∈ ℝ^{r×d} · trainable per matrix = 2dr instead of d²</div>
        <div class="formula">memory ≈ full: 16 B/param · LoRA: 2 B/param (frozen bf16) + 16 B × LoRA params · QLoRA: 0.5 B/param + 16 B × LoRA params</div>
        <div class="formula">prompt-vs-fine-tune break-even calls = fine-tune cost ÷ (k examples × e tokens saved per call)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Ways to adapt a model', desc: 'Prompt, retrieve, or change weights.',
        nodes: [['q', 10, 80, 160, 60, 'Query', 'user task', 'slate'], ['p', 220, 10, 200, 60, 'Prompting', 'instructions + examples', 'amber'], ['r', 220, 150, 200, 60, 'RAG', 'retrieved documents', 'blue'], ['m', 480, 80, 220, 60, 'Base model W₀', 'frozen', 'slate'], ['l', 760, 10, 200, 60, 'LoRA B·A', 'rank r adapter', 'green'], ['o', 760, 150, 200, 60, 'Answer', 'format, facts, style', 'purple']],
        edges: [['q', 'p', ''], ['q', 'r', ''], ['p', 'm', 'context'], ['r', 'm', 'context'], ['l', 'm', 'ΔW'], ['m', 'o', '']]
      },
      legend: [['amber', 'In context'], ['blue', 'Retrieval'], ['green', 'Weights update'], ['purple', 'Output']]
    },
    D: {
      intro: 'Count the parameters of a 6.7 B model and how many LoRA trains at each rank. Compare GPU memory for full fine-tuning, LoRA and QLoRA. Then train LoRA adapters of rank 1, 2 and 4 on a toy 8×8 weight update of true rank 2, watch the loss curves, and see the singular values that explain why rank 2 suffices. Finally, find where prompting with examples costs more than fine-tuning once, and walk through a decision guide. The sliders set the LoRA rank and the number of few-shot examples.',
      whatif: 'Set rank 1: why does the loss stop at about 0.23 instead of reaching zero? What would a rank-8 adapter add?',
      reality: 'Real updates are not exactly low rank, but most of their energy sits in a few directions, so ranks of 8–64 usually work well.'
    },
    E: [
      ['Options', 'Prompt, RAG, fine-tune, LoRA.', 'Pick a lever.', 'facts → RAG, behaviour → tune', 'Task', 'Approach', 'Count.'],
      ['Parameters', 'd² vs 2dr per matrix.', 'Cost of training.', 'r = 8, q & v: 4.19 M (0.062 %)', 'd, r, L', 'Trainable', 'Memory.'],
      ['Memory', 'Bytes per parameter.', 'Fit on GPU.', '108 GB → 13.5 GB → 3.4 GB', 'Params', 'GB', 'Train.'],
      ['Low-rank update', 'Train B·A by gradient descent.', 'Why it works.', 'σ = 3.32, 1.18, 0, 0', 'ΔW', 'Loss by rank', 'Merge.'],
      ['Break-even', 'Prompt tokens vs one-off tuning.', 'Cost.', '1 000 tokens/call → 50 000 calls', 'k, e, F', 'Calls', 'Decide.'],
      ['Decide', 'Match need to method.', 'Architecture.', 'fresh facts → RAG', 'Scenario', 'Choice', 'Serve.']
    ],
    F: [
      { term: 'Few-shot prompting', alias: ['prompting', 'few-shot', 'in-context learning', 'prompt engineering', 'system prompt'], def: 'Instructions and examples in the context window.', purpose: 'Adapt with no training.', how: 'Write prompt; evaluate.', example: '5 examples × 200 tokens.', related: 'Fine-tuning', deep: '<p>Costs tokens on every call and is limited by context length.</p>' },
      { term: 'RAG', alias: ['rag', 'retrieval augmented generation', 'retrieval', 'grounding'], def: 'Retrieve documents and include them in the prompt.', purpose: 'Fresh, citable knowledge.', how: 'Embed, search, insert.', example: 'Current price list.', related: 'Few-shot prompting', deep: '<p>See the RAG topic for chunking, embeddings and reranking.</p>' },
      { term: 'Full fine-tuning', alias: ['fine-tuning', 'full fine-tuning', 'sft', 'supervised fine-tuning', 'instruction tuning'], def: 'Update all weights on task data.', purpose: 'Maximum adaptation.', how: 'Gradient descent, Adam.', example: '108 GB for 6.7 B.', related: 'LoRA', deep: '<p>Risk of catastrophic forgetting; one full model copy per task.</p>' },
      { term: 'LoRA', alias: ['lora', 'low-rank adaptation', 'adapter', 'peft', 'parameter-efficient fine-tuning'], def: 'Learn ΔW = B·A of rank r; freeze W₀.', purpose: 'Cheap fine-tuning.', how: '2dr parameters per matrix.', example: '4.19 M trainable.', related: 'QLoRA', deep: '<p>Scaling α/r keeps the effective learning rate stable across ranks.</p>' },
      { term: 'QLoRA', alias: ['qlora', '4-bit', 'quantisation', 'quantization', 'nf4'], def: 'LoRA over a 4-bit quantised frozen base.', purpose: 'Fit on one GPU.', how: 'Dequantise on the fly.', example: '3.4 GB weights.', related: 'LoRA', deep: '<p>Adds paged optimisers and double quantisation to save more memory.</p>' },
      { term: 'Rank', alias: ['rank', 'low rank', 'singular values', 'svd'], def: 'Number of independent directions in a matrix.', purpose: 'Size of the adapter.', how: 'Choose r; check singular values.', example: 'ΔW rank 2.', related: 'LoRA', deep: '<p>The rank-r truncated SVD is the best rank-r approximation (Eckart–Young).</p>' },
      { term: 'Adapter merging', alias: ['merge', 'merging', 'hot swap', 'multi-adapter'], def: 'Fold B·A into W₀ after training.', purpose: 'No inference overhead.', how: 'W = W₀ + (α/r)BA.', example: 'One file per task.', related: 'LoRA', deep: '<p>Unmerged adapters can be swapped per request on a shared base.</p>' }
    ],
    G: function () {
      const A = VCS.adapt, c = A.CFG, p = A.params(), l8 = A.loraParams(c, 8, 2), m = A.memory(c, 8, 2), toys = [1, 2, 4].map(r => A.toy(r)), sv = A.singular(toys[1].dW, 4), be = A.breakEven(5, 200, 50e6);
      return {
        intro: 'A transformer with d = 4 096, 32 layers, MLP size 11 008 and a 32 000-token vocabulary. LoRA rank 8 on the query and value matrices.',
        steps: [
          ['Total parameters', `<div class="calc">per layer: 4d² + 3·d·11 008 = ${p.perLayer.toLocaleString('en')}; × 32 + 2 × 32 000 × 4 096 = <span class="hl">${(p.total / 1e9).toFixed(2)} B</span></div>`],
          ['LoRA trainable', `<div class="calc">32 layers × 2 matrices × 2 × 4 096 × 8 = <span class="hl">${l8.toLocaleString('en')}</span> = ${(l8 / p.total * 100).toFixed(3)} %</div>`],
          ['Memory', `<div class="calc">full: ${(p.total / 1e9).toFixed(2)} B × 16 B = ${(m.full / 1e9).toFixed(1)} GB · LoRA: × 2 B + LoRA × 16 B = ${(m.lora / 1e9).toFixed(2)} GB · QLoRA: × 0.5 B = <span class="hl">${(m.qlora / 1e9).toFixed(2)} GB</span> (plus activations)</div>`],
          ['Toy update, true rank 2', `<div class="calc">singular values of ΔW: ${sv.map(x => x.toFixed(2)).join(', ')}<br>${toys.map(t => `rank ${t.r} (${t.trainable} params vs ${t.full}): final MSE ${t.final.toFixed(4)}`).join(' · ')}</div>`],
          ['Rank 1 residual', `<div class="calc">${toys[0].final.toFixed(3)} / ${toys[0].total.toFixed(3)} = <span class="hl">${(toys[0].final / toys[0].total * 100).toFixed(0)} %</span> of the signal left unexplained</div>`],
          ['Break-even', `<div class="calc">5 examples × 200 tokens = ${be.perCall} tokens per call; fine-tune ≈ 50 M token-equivalents → <span class="hl">${be.calls.toLocaleString('en')} calls</span></div>`]
        ],
        result: `<p>LoRA trains 0.06 % of the parameters and cuts memory about 8× (30× with 4-bit weights); rank must cover the update’s important directions.</p>`,
        interpret: 'Below about 50 000 calls the prompt is cheaper; above it, if quality is equal, fine-tuning pays off. RAG is chosen for knowledge, not cost.',
        tryit: ['d = 1 024, r = 4, one matrix per layer, 24 layers. LoRA parameters?', '<div class="calc">24 × 2 × 1 024 × 4 = <span class="hl">196 608</span></div>'],
        verify: { total: p.total, l8, mem: [m.full, m.lora, m.qlora], sv: sv.map(x => +x.toFixed(3)), fin: toys.map(t => +t.final.toFixed(4)), tot: +toys[0].total.toFixed(4), be: be.calls, tp: toys.map(t => t.trainable) }
      };
    },
    H: {
      tables: [
        { title: 'Prompting vs RAG vs fine-tuning', head: ['Need', 'Prompting', 'RAG', 'Fine-tuning / LoRA'], rows: [['Fresh or private facts', 'Paste in (limited)', '✔ best', '✘ goes stale'], ['Output format / style', 'Often enough', '—', '✔ best'], ['Citations', '—', '✔', '✘'], ['Upfront cost', 'None', 'Index build', 'Training'], ['Per-call cost', 'Long prompts', 'Retrieved tokens', 'Short prompts']] },
        { title: 'Memory for a 6.7 B model (weights + optimiser)', head: ['Method', 'Trainable', 'GB'], rows: [['Full fine-tune', '6.74 B', '≈ 108'], ['LoRA r = 8 (q, v)', '4.19 M', '≈ 13.5'], ['QLoRA r = 8', '4.19 M', '≈ 3.4']] },
        { title: 'Toy LoRA on a rank-2 update', head: ['Rank', 'Params', 'Final MSE'], rows: [['1', '16', '0.231'], ['2', '32', '≈ 0'], ['4', '64', '≈ 0'], ['full', '64', '≈ 0']] }
      ],
      choose: { options: ['Prompting', 'RAG', 'LoRA fine-tune', 'Full fine-tune'], questions: [['Answer from a help centre that changes weekly, with citations', [1, 3, 0, 0], [0, 1, 0, 0], 'Fresh facts.'], ['Always output a strict JSON schema in a house style', [1, 0, 3, 1], [0, 0, 1, 0], 'Behaviour.'], ['Quick prototype, 50 requests a day', [3, 1, 0, 0], [1, 0, 0, 0], 'Cheapest.'], ['Train a new domain language model with a big budget and lots of data', [0, 0, 1, 3], [0, 0, 0, 1], 'Full.']] }
    },
    I: {
      adv: [['LoRA: tiny trainable set', '0.06 %.'], ['Single-GPU training', 'QLoRA.'], ['Swappable adapters', 'Many tasks, one base.'], ['RAG: fresh, citable facts', 'No retraining.']],
      dis: [['Fine-tuning needs labelled data', 'Hundreds to thousands of examples.'], ['Facts in weights go stale', 'Use RAG.'], ['Prompting cost per call', 'Long contexts.']],
      lim: [['Rank too small', 'Underfits.'], ['Catastrophic forgetting', 'Full fine-tunes.'], ['Retrieval quality limits RAG', 'Garbage in.']],
      apps: [['Support assistants', ''], ['Structured extraction', ''], ['Domain tone', ''], ['Per-customer adapters', '']]
    },
    J: {
      defs: [['LoRA', `Learns a ${kw('low-rank update')} B·A while ${kw('freezing')} the original weights.`], ['RAG', `Adds ${kw('retrieved documents')} to the prompt at query time.`], ['QLoRA', `LoRA on a ${kw('4-bit')} quantised base model.`]],
      two: [['When prefer RAG to fine-tuning?', '<p>Changing or private facts, citations.</p>'], ['Why does LoRA save memory?', '<p>No gradients or optimiser state for frozen weights.</p>'], ['Why is B initialised to zero?', '<p>Training starts from the original model.</p>']],
      five: [['Count LoRA parameters for a model.', '<p>L × matrices × 2dr.</p>'], ['Compare prompting, RAG and fine-tuning.', '<p>Table.</p>']],
      ten: [['Explain how to adapt an LLM: prompting, RAG, full fine-tuning and LoRA/QLoRA, with parameter and memory calculations and a decision guide.', '<p>Full answer.</p>']],
      numerical: [['d = 4 096, r = 8: LoRA params for one matrix?', '<div class="calc"><span class="hl">65 536</span></div>'], ['1 B params × 16 bytes?', '<div class="calc"><span class="hl">16 GB</span></div>'], ['Fine-tune = 10 M tokens; prompt saves 500 tokens/call. Break-even calls?', '<div class="calc"><span class="hl">20 000</span></div>']],
      marks: '<ul class="mb-0"><li>Options: 3.</li><li>LoRA maths: 4.</li><li>Decision: 3.</li></ul>',
      keywords: ['prompting', 'few-shot', 'RAG', 'fine-tuning', 'SFT', 'LoRA', 'rank', 'adapter', 'QLoRA', '4-bit', 'merge', 'PEFT', 'catastrophic forgetting', 'break-even', 'evaluation']
    },
    K: [
      { t: 'mcq', q: 'A bot must answer from prices that change every week. Best approach?', o: ['RAG over the current price list', 'Fine-tune weekly on prices', 'Larger model', 'Higher temperature'], a: 0, why: 'Fresh facts.', no: [null, 'Costly and stale.', 'Still stale.', 'No.'] },
      { t: 'num', q: 'LoRA rank 4 on one 1 000 × 1 000 matrix. Trainable parameters?', a: 8000, tol: 0.001, why: '2 × 1 000 × 4.' },
      { t: 'tf', q: 'True or false: after training, a LoRA update can be merged into the weights, adding no inference latency.', a: true, why: 'W₀ + BA.' },
      { t: 'tf', q: 'True or false: LoRA updates every weight of the base model.', a: false, why: 'Base frozen.' },
      { t: 'fill', q: 'LoRA on a 4-bit quantised base model is called ____.', a: ['qlora'], why: 'QLoRA.' },
      { t: 'num', q: 'Full fine-tuning at 16 bytes per parameter for a 2-billion-parameter model: GB?', a: 32, tol: 0.001, why: '2 × 16.' },
      { t: 'mcq', q: 'Why is LoRA’s B matrix initialised to zero?', o: ['So BA = 0 and training starts from the original model', 'To save memory', 'To make A orthogonal', 'Required by Adam'], a: 0, why: 'No initial change.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'match', q: 'Match the need.', o: [['Fresh facts', 'RAG'], ['Strict output format', 'Fine-tune / LoRA'], ['Zero setup', 'Prompting'], ['One GPU, big model', 'QLoRA']], why: 'Decision guide.' },
      { t: 'scn', q: 'A rank-1 adapter’s loss plateaus well above zero while rank 2 reaches zero. What does this suggest?', o: ['The needed update has about two important directions', 'Learning rate too high', 'The data is wrong', 'LoRA cannot learn'], a: 0, why: 'Rank.', no: [null, 'Would diverge.', 'No.', 'Rank 2 works.'] },
      { t: 'order', q: 'Order a sensible adaptation path.', o: ['Write a prompt and an evaluation set', 'Add retrieval if knowledge is missing', 'Fine-tune with LoRA if behaviour is still wrong', 'Merge or deploy the adapter', 'Keep evaluating on the fixed test set'], why: 'Cheap first.' }
    ],
    L: { scenario: 'Explain how you would choose between prompting, RAG and fine-tuning, and how LoRA works.', model: '<p>“Prompting adapts with no training but pays for examples on every call; RAG retrieves current documents into the prompt, so it is the way to add fresh, citable knowledge; fine-tuning changes behaviour such as format and style. Full fine-tuning a 6.7 B model with Adam needs about 108 GB for weights, gradients and optimiser state. LoRA freezes W₀ and learns ΔW = B·A with rank r, so each d×d matrix trains 2dr parameters — rank 8 on query and value matrices is 4.2 M parameters, 0.06 %, about 13.5 GB, or 3.4 GB with a 4-bit base (QLoRA). B starts at zero and the update can be merged afterwards. On a toy rank-2 update, a rank-1 adapter leaves 16 % error and rank 2 fits it exactly. With 1 000 prompt tokens per call, fine-tuning pays off after roughly 50 000 calls.”</p>', checklist: ['Four options', 'When each fits', '2dr count', 'Memory', 'Rank intuition', 'Break-even'] },
    M: {
      myths: [['Fine-tuning is the way to teach new facts.', 'Use RAG for facts.', ''], ['LoRA is always worse than full fine-tuning.', 'Often comparable.', ''], ['Bigger rank is always better.', 'Diminishing returns, overfitting.', ''], ['RAG removes hallucinations.', 'Reduces, not removes.', ''], ['Prompting is free.', 'Tokens per call add up.', '']],
      sheet: { def: 'Prompt for instructions, RAG for knowledge, fine-tune for behaviour.', flow: 'prompt → evaluate → RAG → LoRA → merge → evaluate', points: ['LoRA: 2dr per matrix.', 'B = 0 at start.', 'Full ≈ 16 B/param.', 'QLoRA: 4-bit base.', 'Merge: W₀ + (α/r)BA.', 'Break-even = F / tokens saved.'], keywords: ['LoRA', 'RAG', 'QLoRA', 'rank', 'few-shot'] }
    }
  });
})();
