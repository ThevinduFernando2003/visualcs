/* VisualCS content — scaling machine learning to big data: data, model, pipeline and tensor parallelism; histogram-based split finding for gradient-boosted trees, histogram subtraction, gradient-based one-side sampling (GOSS), exclusive feature bundling; mini-batch SGD; parameter servers vs ring all-reduce and their communication cost (sections A–M). Simulation: js/viz/scaling-ml-big-data.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('scaling-ml-big-data', {
    tagline: 'Training on billions of rows needs two kinds of tricks: <b>do less work</b> per pass (histograms instead of sorting, sampling the rows that matter) and <b>split the work</b> over many machines (data, model, pipeline or tensor parallelism) without drowning in gradient traffic.',
    A: {
      what: '<p>Training cost grows with rows × features × passes. Gradient-boosted trees spend most of their time finding the best <b>split</b> for each node: the exact method sorts each feature and tests all n − 1 thresholds. <b>Histogram-based</b> split finding (LightGBM, XGBoost hist) first buckets each feature into B bins (often 255), accumulates the gradient sum G and count or hessian sum H per bin in one pass, and then tests only B − 1 bin boundaries using the gain ½[G<sub>L</sub>²/(H<sub>L</sub> + λ) + G<sub>R</sub>²/(H<sub>R</sub> + λ) − G²/(H + λ)]. <b>Histogram subtraction</b> halves the work again: build the histogram for the smaller child only and get the sibling as parent minus child. <b>GOSS</b> (gradient-based one-side sampling) keeps the top a·n rows with the largest |gradient|, since they are poorly fitted and informative, samples b·n of the rest at random, and weights those by (1 − a)/b so the gradient sums stay unbiased. <b>EFB</b> (exclusive feature bundling) merges sparse features that are rarely non-zero together into one, cutting the number of histograms.</p><p>Neural networks train with <b>mini-batch SGD</b>, which already reads data in chunks. To use many machines: <b>data parallelism</b> gives every worker a full model copy and a different slice of the data; after each step the gradients are averaged. <b>Model parallelism</b> splits the layers across devices when the model does not fit; <b>pipeline parallelism</b> streams micro-batches through those stages to reduce idle “bubbles”; <b>tensor parallelism</b> splits a single large matrix multiply across devices. Averaging gradients is communication. A <b>parameter server</b> receives every worker’s gradient and sends back the new weights, so its link carries 2pM bytes per step for p workers and a model of M bytes: a bottleneck. <b>Ring all-reduce</b> passes chunks around a ring so each worker sends only 2(p − 1)/p · M, nearly constant as p grows. Epoch time ≈ compute/p + steps × all-reduce time, so speed-up flattens once communication dominates. Spark MLlib, LightGBM, Horovod and PyTorch DDP use these ideas.</p>',
      why: 'Without these ideas, training on all the data is either impossible or takes days. With them, gradient boosting handles billions of rows and deep models train on thousands of GPUs.',
      problem: 'Train accurate models on data and models too large for one machine within reasonable time.',
      where: 'LightGBM / XGBoost on click logs, Spark MLlib, distributed deep learning (PyTorch DDP, Horovod, DeepSpeed, Megatron), recommender training.',
      happens: 'Reduce work per pass (bins, GOSS, EFB, mini-batches) → split work (data, model, pipeline, tensor) → synchronise (parameter server or all-reduce) → watch communication vs compute.',
      model: '<b>Counting votes:</b> instead of sorting every ballot by age to find the best age cut-off, a clerk drops each ballot into one of a few age boxes and counts per box, then checks only the box edges (histograms). Many clerks count different ballot piles (data parallelism) and pass running totals around a circle rather than all phoning one head office (ring all-reduce vs parameter server).',
      outcomes: ['Find a split from gradient histograms.', 'Explain histogram subtraction, GOSS and EFB.', 'Contrast data, model, pipeline and tensor parallelism.', 'Compare parameter server and ring all-reduce traffic.', 'Estimate data-parallel epoch time.', 'Explain why speed-up flattens.']
    },
    B: {
      title: 'Eight GPUs and the slow network',
      story: 'A team trained a 100-million-parameter model (400 MB of float32 gradients) that took 1000 seconds per epoch on one GPU. On eight GPUs with data parallelism the compute dropped to 125 seconds, but they first used a parameter server: every step all eight workers sent 400 MB to it and pulled 400 MB back, 6.4 GB through one link per step, and the epoch got slower than on one GPU. Switching to ring all-reduce, each GPU sent only 2 × 7/8 × 400 MB = 700 MB per step, about 0.07 s on a 10 GB/s link. With 100 steps per epoch the epoch took 125 + 7 = 132 seconds, a 7.6× speed-up. Their boosted-tree baseline on the same 2 billion rows used histogram bins and GOSS, so each tree looked at 255 bin edges per feature instead of 2 billion thresholds, and at a fraction of the rows.',
      life: [['🗳️', 'Ballot boxes by age', 'Histograms.'], ['📞', 'Everyone calls head office', 'Parameter server.'], ['🔄', 'Pass totals round a circle', 'Ring all-reduce.'], ['🏭', 'Assembly line', 'Pipeline parallelism.'], ['🎯', 'Mark the worst answers', 'GOSS.']],
      tech: [['LightGBM / XGBoost', 'Histogram GBDT', ''], ['Spark MLlib', 'Distributed ML', ''], ['PyTorch DDP, Horovod', 'All-reduce', ''], ['DeepSpeed, Megatron', 'Model/tensor parallel', '']],
      map: [['Age box', 'Histogram bin', ''], ['Box total', 'G, H per bin', ''], ['Clerk', 'Worker', ''], ['Circle', 'Ring', ''], ['Head office', 'Parameter server', '']],
      reality: 'Real systems overlap communication with backward computation and compress gradients (fp16, top-k), which pushes the point where scaling flattens further out.'
    },
    C: {
      intro: 'Squared loss from a constant prediction p₀ gives g = p₀ − y and h = 1 for each row.',
      math: `<div class="formula">gain = ½ [ G<sub>L</sub>²/(H<sub>L</sub>+λ) + G<sub>R</sub>²/(H<sub>R</sub>+λ) − (G<sub>L</sub>+G<sub>R</sub>)²/(H+λ) ]</div>
        <div class="formula">GOSS weight for sampled small-gradient rows = (1 − a)/b &nbsp;·&nbsp; sibling histogram = parent − child</div>
        <div class="formula">parameter server link: 2pM per step &nbsp;·&nbsp; ring all-reduce per worker: 2(p − 1)/p · M &nbsp;·&nbsp; epoch ≈ T/p + steps · 2(p−1)M/(pB)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'Data-parallel training with all-reduce', desc: 'Each worker computes gradients on its shard; all-reduce averages them.',
        nodes: [['d', 10, 80, 170, 60, 'Data shards', '1/p each', 'blue'], ['w', 220, 80, 200, 60, 'Workers', 'full model copy', 'purple'], ['g', 460, 80, 180, 60, 'Gradients', 'local', 'amber'], ['r', 680, 80, 200, 60, 'Ring all-reduce', '2(p−1)/p · M', 'green'], ['u', 920, 80, 170, 60, 'Update', 'same weights', 'red']],
        edges: [['d', 'w', ''], ['w', 'g', ''], ['g', 'r', ''], ['r', 'u', ''], ['u', 'w', 'next step']]
      },
      legend: [['purple', 'Replicated model'], ['green', 'Communication'], ['amber', 'Compute']]
    },
    D: {
      intro: 'Bin ten points into a gradient histogram, scan the bin edges for the best split, subtract histograms, sample with GOSS, then compare the four kinds of parallelism and the traffic of a parameter server and ring all-reduce. The sliders set the number of bins and workers.',
      whatif: 'With 64 workers, how much does each worker send per step in ring all-reduce for M = 400 MB?',
      reality: 'Large language models combine all three: data parallel across nodes, tensor parallel within a node, pipeline parallel across layers.'
    },
    E: [
      ['Histograms', 'Bin features; sum gradients.', 'Fewer thresholds.', '4 bins → 3 tests', 'Values, gradients', 'G, H per bin', 'Split.'],
      ['Best split', 'Scan bin edges by gain.', 'Tree growth.', 'gain 20.17', 'G, H', 'Threshold', 'Subtract.'],
      ['Subtraction, GOSS, EFB', 'Do less per node.', 'Speed.', 'weight (1−a)/b', 'Rows, features', 'Smaller work', 'Parallel.'],
      ['Parallelism types', 'Data, model, pipeline, tensor.', 'Split work.', 'Which to use', 'Model, data', 'Plan', 'Sync.'],
      ['PS vs all-reduce', 'Gradient traffic.', 'Communication.', '6.4 GB vs 0.7 GB', 'p, M', 'Bytes', 'Time.'],
      ['Speed-up', 'Compute vs communication.', 'Limits.', '132 s on 8', 'T, p, B', 'Epoch time', 'Done.']
    ],
    F: [
      { term: 'Histogram-based split finding', alias: ['histogram split', 'histogram', 'binning', 'bins', 'hist', 'split finding'], def: 'Bucket each feature into B bins, accumulate gradient statistics per bin, test only bin boundaries.', purpose: 'Avoid sorting and testing n − 1 thresholds.', how: 'One pass to fill G, H; scan B − 1 edges.', example: '255 bins per feature.', related: 'Gradient boosting', deep: '<p>Cost per node drops from O(n log n) per feature to O(n + B).</p>' },
      { term: 'Histogram subtraction', alias: ['histogram subtraction', 'sibling histogram'], def: 'Compute the smaller child’s histogram and derive the sibling as parent minus child.', purpose: 'Halve histogram building.', how: 'Element-wise subtraction.', example: 'H_right = H_parent − H_left.', related: 'Histogram split', deep: '<p>Exact because sums are additive.</p>' },
      { term: 'GOSS', alias: ['goss', 'gradient-based one-side sampling', 'one-side sampling'], def: 'Keep the top a·n rows by |gradient|, sample b·n of the rest, weight sampled rows by (1 − a)/b.', purpose: 'Train on fewer rows with little accuracy loss.', how: 'Sort by |g|, sample, reweight.', example: 'a = b = 0.2: use 40 % of rows.', related: 'LightGBM', deep: '<p>Large gradients mean poorly fitted rows that matter most for the gain.</p>' },
      { term: 'Exclusive feature bundling', alias: ['efb', 'exclusive feature bundling', 'feature bundling'], def: 'Merge sparse features that are rarely non-zero together into one feature with offset bins.', purpose: 'Fewer histograms.', how: 'Graph colouring on feature conflicts.', example: 'One-hot columns bundled.', related: 'GOSS', deep: '<p>A small conflict rate is tolerated for big savings.</p>' },
      { term: 'Data parallelism', alias: ['data parallelism', 'data parallel', 'ddp', 'mini-batch sgd', 'synchronous sgd'], def: 'Each worker holds the whole model and trains on its own data shard; gradients are averaged every step.', purpose: 'Scale with data.', how: 'All-reduce gradients.', example: '8 GPUs, each 1/8 of the batch.', related: 'All-reduce', deep: '<p>Effective batch size grows with p, so learning rates are often scaled.</p>' },
      { term: 'Model, pipeline and tensor parallelism', alias: ['model parallelism', 'pipeline parallelism', 'tensor parallelism', 'micro-batch', 'bubble'], def: 'Split the model itself: by layers (model), by stages with micro-batches (pipeline), or within one matrix multiply (tensor).', purpose: 'Fit models too big for one device.', how: 'Pass activations between devices.', example: 'A 4-stage pipeline.', related: 'Data parallelism', deep: '<p>Pipelines have idle bubbles at the start and end of each batch.</p>' },
      { term: 'Parameter server vs all-reduce', alias: ['parameter server', 'all-reduce', 'allreduce', 'ring all-reduce', 'ring allreduce'], def: 'A central server that gathers gradients and serves weights, vs a collective where workers exchange chunks in a ring.', purpose: 'Synchronise model copies.', how: 'PS: 2pM through one link. Ring: 2(p−1)/p · M per worker.', example: '8 workers, 400 MB: 6.4 GB vs 0.7 GB.', related: 'Data parallelism', deep: '<p>Ring all-reduce is a reduce-scatter followed by an all-gather.</p>' }
    ],
    G: function () {
      const B = VCS.bda, h = B.histSplit(B.XS, B.YS, 4), sub = B.subtract(h.H, [3, 2, 0, 0]), g = B.goss([0.1, -2, 0.3, 1.5, -0.05, 0.8, -0.2, 2.2, 0.01, -0.6], 0.2, 0.2), tr = B.traffic(8, 4e8), t8 = B.dataParallel(1000, 8, 4e8, 1e10, 100);
      return {
        intro: 'Ten rows x = 1.2 … 9.9 with targets 1 1 1 2 2 5 5 6 6 7; squared loss from the mean; 4 bins; λ = 1.',
        steps: [
          ['Gradients', `<div class="calc">p₀ = ${h.base}; g = p₀ − y</div>`],
          ['Histogram (4 bins)', `<div class="calc">G = [${h.G.join(', ')}], H = [${h.H.join(', ')}]</div>`],
          ['Scan 3 edges', `<div class="calc">best after bin ${h.best.after + 1}: x &lt; ${h.best.threshold}, gain ${h.best.gain} (${h.best.left} | ${h.best.right})</div>`],
          ['Subtraction', `<div class="calc">right child H = [${h.H.join(', ')}] − [3, 2, 0, 0] = [${sub.join(', ')}]</div>`],
          ['GOSS a = b = 0.2', `<div class="calc">keep rows ${g.top.join(', ')}; sample ${g.sampled.join(', ')} with weight ${g.weight}; ${g.used} of 10 rows</div>`],
          ['8 workers, M = 400 MB', `<div class="calc">PS link ${tr.server / 1e9} GB/step · ring ${tr.ringPerWorker / 1e9} GB/worker · epoch ${t8} s vs 1000 s</div>`]
        ],
        result: `<p>Split at x &lt; ${h.best.threshold} with gain ${h.best.gain} after testing 3 edges instead of 9; data-parallel epoch ${t8} s on 8 workers.</p>`,
        interpret: 'Histograms and sampling reduce work per machine; all-reduce keeps communication from swamping the speed-up.',
        tryit: ['Ring all-reduce bytes per worker for p = 64, M = 400 MB?', '<div class="calc">2 × 63/64 × 400 = <span class="hl">787.5 MB</span></div>'],
        verify: { base: h.base, G: h.G, H: h.H, best: [h.best.after, h.best.threshold, h.best.gain], sub, goss: [g.top, g.sampled, g.weight], ps: tr.server, ring: tr.ringPerWorker, t8 }
      };
    },
    H: {
      tables: [
        { title: 'Kinds of parallelism', head: ['Kind', 'What is split', 'Communication'], rows: VCS.bda.PARALLELISM },
        { title: 'Doing less work in boosted trees', head: ['Trick', 'Saves', 'How'], rows: [['Histograms', 'Sorting, thresholds', 'B bins, B − 1 tests'], ['Subtraction', 'Half the histograms', 'parent − child'], ['GOSS', 'Rows', 'Top |g| + weighted sample'], ['EFB', 'Features', 'Bundle exclusive sparse features']] }
      ],
      choose: { options: ['Data parallel', 'Model / pipeline', 'Tensor parallel'], questions: [['Model fits one GPU; dataset is huge', [3, 0, 0], [1, 0, 0], 'Replicate model.'], ['Model’s layers do not fit one GPU', [0, 3, 1], [0, 1, 0], 'Split layers.'], ['A single attention layer’s matrices are too large', [0, 1, 3], [0, 0, 1], 'Split the multiply.']] }
    },
    I: {
      adv: [['Histograms', 'Linear-time split finding.'], ['GOSS/EFB', 'Fewer rows and features.'], ['Data parallel', 'Near-linear for compute-heavy models.'], ['Ring all-reduce', 'Bandwidth-optimal.']],
      dis: [['Communication overhead', 'Flattens speed-up.'], ['Large batches', 'Can hurt generalisation.'], ['Pipeline bubbles', 'Idle devices.']],
      lim: [['Binning approximates', 'Thresholds coarser.'], ['Stragglers', 'Synchronous steps wait for the slowest.'], ['Memory', 'Optimizer states per replica.']],
      apps: [['Click-through prediction', ''], ['Recommenders', ''], ['Large language models', ''], ['Fraud models', '']]
    },
    J: {
      defs: [['GOSS', `Keep ${kw('large-gradient')} rows, sample the rest with weight (1 − a)/b.`], ['Data parallelism', `Replicate the ${kw('model')}, split the data.`], ['Ring all-reduce', `Each worker sends ${kw('2(p − 1)/p · M')}.`]],
      two: [['Why are histograms faster than exact splits?', '<p>No sorting; B − 1 tests instead of n − 1.</p>'], ['What is histogram subtraction?', '<p>Sibling = parent − child.</p>'], ['Why is a parameter server a bottleneck?', '<p>Its link carries 2pM per step.</p>']],
      five: [['Find the best split of the given 4-bin gradient histogram.', '<p>After bin 2, gain 20.17.</p>'], ['Compare parameter server and ring all-reduce for 8 workers and 400 MB.', '<p>6.4 GB vs 0.7 GB per worker.</p>']],
      ten: [['Explain how gradient boosting and neural network training are scaled to big data, with calculations.', '<p>Full answer.</p>']],
      numerical: [['GOSS weight for a = 0.2, b = 0.2?', '<div class="calc"><span class="hl">4</span></div>'], ['PS traffic for p = 8, M = 0.4 GB?', '<div class="calc"><span class="hl">6.4 GB</span></div>'], ['Thresholds tested with 4 bins?', '<div class="calc"><span class="hl">3</span></div>']],
      marks: '<ul class="mb-0"><li>Histogram split: 3.</li><li>GOSS/EFB/subtraction: 3.</li><li>Parallelism and communication: 4.</li></ul>',
      keywords: ['histogram', 'bins', 'gradient', 'hessian', 'gain', 'histogram subtraction', 'GOSS', 'EFB', 'LightGBM', 'mini-batch SGD', 'data parallelism', 'model parallelism', 'pipeline parallelism', 'tensor parallelism', 'parameter server', 'all-reduce', 'ring all-reduce', 'straggler', 'speed-up']
    },
    K: [
      { t: 'num', q: 'GOSS with a = 0.1 and b = 0.1: weight on sampled small-gradient rows?', a: 9, tol: 0, why: '(1 − 0.1)/0.1.' },
      { t: 'num', q: 'Parameter server traffic per step for p = 8 workers and M = 400 MB (in MB)?', a: 6400, tol: 0, why: '2 × 8 × 400.' },
      { t: 'num', q: 'Ring all-reduce bytes sent per worker for p = 4, M = 400 MB (in MB)?', a: 600, tol: 0, why: '2 × 3/4 × 400.' },
      { t: 'mcq', q: 'Histogram subtraction computes…', o: ['A sibling’s histogram as parent minus the other child', 'The gradient difference between trees', 'The difference between bins', 'Residuals'], a: 0, why: 'Additivity.', no: [null, 'No.', 'No.', 'No.'] },
      { t: 'tf', q: 'True or false: GOSS keeps the rows with the largest absolute gradients.', a: true, why: 'They are poorly fitted.' },
      { t: 'tf', q: 'True or false: in data parallelism each worker holds only part of the model.', a: false, why: 'That is model parallelism.' },
      { t: 'fill', q: 'Splitting a model into stages and streaming micro-batches through them is ____ parallelism.', a: ['pipeline'], why: 'Pipeline.' },
      { t: 'match', q: 'Match the parallelism to what is split.', o: [['Data', 'The training examples'], ['Model', 'The layers'], ['Pipeline', 'Stages with micro-batches'], ['Tensor', 'One matrix multiply']], why: 'Definitions.' },
      { t: 'scn', q: 'Adding workers from 8 to 64 barely speeds training; GPUs wait on the network. Best first step?', o: ['Switch from a parameter server to ring all-reduce and overlap communication', 'Use smaller bins', 'Turn off GOSS', 'Use a row store'], a: 0, why: 'Communication-bound.', no: [null, 'Unrelated.', 'Unrelated.', 'No.'] },
      { t: 'order', q: 'Order histogram-based split finding.', o: ['Bin each feature', 'Accumulate G and H per bin', 'Scan bin edges computing gain', 'Split at the best edge'], why: 'Bin → sum → scan → split.' }
    ],
    L: { scenario: 'Explain how a boosted-tree library and a neural network trainer scale to billions of rows.', model: '<p>“Boosted trees find splits with <b>histograms</b>: each feature is binned, gradient sums G and counts H are accumulated per bin, and only bin edges are tested with gain ½[G<sub>L</sub>²/(H<sub>L</sub>+λ) + G<sub>R</sub>²/(H<sub>R</sub>+λ) − G²/(H+λ)]; in the example four bins give G = [7.8, 3.2, −2.8, −8.2] and the best split x &lt; 5.55 with gain 20.17. <b>Histogram subtraction</b> gets a sibling as parent − child; <b>GOSS</b> keeps the top a·n gradients and weights a b·n sample by (1 − a)/b; <b>EFB</b> bundles sparse features. Neural nets use mini-batch SGD with <b>data parallelism</b> (model replicated, gradients averaged), or <b>model, pipeline or tensor</b> parallelism when the model is too big. A <b>parameter server</b> carries 2pM per step; <b>ring all-reduce</b> only 2(p − 1)/p · M per worker, so 8 workers on a 1000 s epoch take about 132 s.”</p>', checklist: ['Histogram gain', 'Worked split', 'Subtraction', 'GOSS weight', 'EFB', 'Four parallelisms', 'PS vs ring', 'Epoch time'] },
    M: {
      myths: [['More workers always means faster.', 'Communication flattens it.', ''], ['Histograms lose much accuracy.', 'Usually negligible.', ''], ['GOSS samples uniformly.', 'It keeps large gradients.', ''], ['Data parallel splits the model.', 'It replicates it.', ''], ['A parameter server scales freely.', 'Its link is a bottleneck.', '']],
      sheet: { def: 'Do less work per pass; split the rest.', flow: 'bin → sum → scan; shard → compute → all-reduce', points: ['B − 1 split tests.', 'Sibling = parent − child.', 'GOSS weight (1 − a)/b.', 'EFB bundles sparse features.', 'PS 2pM; ring 2(p−1)M/p.', 'Epoch ≈ T/p + comm.'], keywords: ['histogram', 'GOSS', 'data parallel', 'all-reduce'], formula: 'gain = ½[G_L²/(H_L+λ) + G_R²/(H_R+λ) − G²/(H+λ)]' }
    }
  });
})();
