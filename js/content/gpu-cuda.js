/* VisualCS content — GPU programming with CUDA: CPU vs GPU design, peak GFLOPS, host and device, kernels launched with <<<blocks, threads>>>, grids, blocks and thread indices, the device memory model (cudaMalloc, cudaMemcpy, cudaFree), warps, branch divergence, memory coalescing, and when offloading pays (arithmetic intensity) (sections A–M). Simulation: js/viz/gpu-cuda.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  /** 1-D launch: blocks = ⌈N/B⌉; global index i = blockIdx.x·B + threadIdx.x; threads with i ≥ N must be masked by if (i < N). */
  function launch(N, B) { const blocks = Math.ceil(N / B), threads = blocks * B, map = []; for (let b = 0; b < blocks; b++) for (let t = 0; t < B; t++) map.push({ b, t, i: b * B + t, active: b * B + t < N }); return { blocks, threads, idle: threads - N, map }; }
  /** 2-D grid (gx × gy blocks of bx × by threads): global (x, y) and row-major linear index. */
  function grid2d(gx, gy, bx, by) { const W = gx * bx, out = []; for (let byi = 0; byi < gy; byi++) for (let bxi = 0; bxi < gx; bxi++) for (let ty = 0; ty < by; ty++) for (let tx = 0; tx < bx; tx++) { const x = bxi * bx + tx, y = byi * by + ty; out.push({ bxi, byi, tx, ty, x, y, lin: y * W + x }); } return { total: out.length, width: W, height: gy * by, out }; }
  const PREDICATES = { 'tid % 2 == 0': t => t % 2 === 0, 'tid < 40': t => t < 40, '(tid / 32) % 2 == 0': t => Math.floor(t / 32) % 2 === 0 };
  /** Branch divergence over nThreads in warps of 32: a warp executes every path any of its lanes takes. */
  function divergence(pred, nThreads, costA, costB, warp = 32) {
    const f = PREDICATES[pred], warps = []; let time = 0;
    for (let w = 0; w < nThreads / warp; w++) { let a = 0, b = 0; for (let l = 0; l < warp; l++) f(w * warp + l) ? a++ : b++; const t = (a ? costA : 0) + (b ? costB : 0); warps.push({ w, a, b, t, divergent: a > 0 && b > 0 }); time += t; }
    const useful = warps.reduce((s, x) => s + x.a * costA + x.b * costB, 0);
    return { warps, time, efficiency: useful / (time * warp) };
  }
  /** Memory coalescing: lane l reads element base + l·stride (elemBytes each); count 128-byte segments touched by one warp. */
  function coalesce(stride, offsetElems = 0, elemBytes = 4, warp = 32, seg = 128) { const segs = new Set(), addrs = []; for (let l = 0; l < warp; l++) { const a = (offsetElems + l * stride) * elemBytes; addrs.push(a); segs.add(Math.floor(a / seg)); } return { segments: segs.size, bytesMoved: segs.size * seg, bytesUsed: warp * elemBytes, efficiency: warp * elemBytes / (segs.size * seg), addrs }; }
  const gflops = (cores, flopsPerCycle, ghz) => cores * flopsPerCycle * ghz;
  /** Offload model: CPU time vs transfer + GPU time, for a kernel of `flops` that moves `bytes` over PCIe. */
  function offload(flops, bytes, o = {}) { const cpu = o.cpu || 40e9, gpu = o.gpu || 515e9, bw = o.bw || 8e9, lat = o.lat || 20e-6; const tc = flops / cpu, tg = lat + bytes / bw + flops / gpu; return { tc, tg, speedup: tc / tg, wins: tg < tc }; }
  const matmul = n => offload(2 * n ** 3, 3 * n * n * 4), vecadd = n => offload(n, 3 * n * 4);
  /** Smallest square matrix size where offloading matrix multiply wins. */
  function breakEven() { for (let n = 1; n < 5000; n++) if (matmul(n).wins) return n; return null; }
  VCS.cuda = { launch, grid2d, PREDICATES, divergence, coalesce, gflops, offload, matmul, vecadd, breakEven };

  VCS.defineTopic('gpu-cuda', {
    tagline: 'A GPU runs thousands of simple threads in lock-step groups of 32. <b>CUDA</b> launches a kernel over a <b>grid</b> of <b>blocks</b> of threads. Each thread computes its own index, and performance depends on keeping warps on the same branch, reading <b>coalesced</b> memory and doing enough arithmetic to pay for the copy.',
    A: {
      what: '<p>A <b>GPU</b> is a many-core processor on a PCI Express card. It was built to accelerate graphics, and it now leads in floating-point throughput because it spends more of its transistors on arithmetic and fewer on caches and control. Using it for general computation is called <b>GPGPU</b>. Peak throughput is cores × FLOPs per cycle × clock: 4 CPU cores × 4 × 2.5 GHz = 40 GFLOPS, against 448 GPU cores × 1 × 1.15 GHz ≈ 515 GFLOPS.</p><p><b>CUDA</b> is NVIDIA’s C/C++ extension, compiled with nvcc (OpenCL is the vendor-neutral alternative). The <b>host</b> (CPU) runs ordinary serial code. The <b>device</b> (GPU) runs <b>kernels</b>, which are functions marked <code>__global__</code> and launched as <code>kernel&lt;&lt;&lt;blocks, threads&gt;&gt;&gt;(args)</code>. Every thread runs the same kernel (SPMD) on its own data, using <code>blockIdx</code>, <code>blockDim</code> and <code>threadIdx</code> to find which element is its own. A <b>grid</b> is made of <b>blocks</b>, and the threads in a block share fast memory and can synchronise. Host and device have separate memories, so data is moved with <code>cudaMalloc</code>, <code>cudaMemcpy</code> and <code>cudaFree</code>. Hardware schedules threads in <b>warps</b> of 32 that execute in lock-step. Branches that split a warp are <b>divergent</b> and run serially, and loads are fastest when a warp’s addresses fall in one memory segment (<b>coalesced</b>).</p>',
      why: 'GPUs power deep learning, scientific simulation, video and finance. Knowing the thread hierarchy and the warp rules is what separates a 200× speedup from a slowdown.',
      problem: 'Map a data-parallel computation onto thousands of GPU threads, move data efficiently, and avoid the patterns that waste the hardware.',
      where: 'Neural network training and inference, molecular dynamics, CFD, medical imaging, computer vision, computational finance, databases and analytics.',
      happens: 'Allocate device memory → copy inputs host → device → launch kernel<<<blocks, threads>>> → each thread computes its index and element → copy results back → free.',
      model: '<b>A stadium card stunt:</b> thousands of spectators (threads) each hold up one card. Seat numbers (block and thread indices) tell each person which pixel is theirs. A row of 32 (a warp) flips together; if half the row must wait while the other half flips, the stunt takes twice as long (divergence).',
      outcomes: ['Compare CPU and GPU design and compute peak GFLOPS.', 'Launch kernels and compute global thread indices.', 'Size grids and mask surplus threads.', 'Use the host–device memory API.', 'Explain warp divergence and memory coalescing.', 'Decide when offloading pays.']
    },
    B: {
      title: 'The GPU that made vector addition slower',
      story: 'An engineer ports a loop c[i] = a[i] + b[i] over 100 million floats to CUDA and finds it is slower than the CPU. The kernel itself runs in microseconds, but copying 1.2 GB across PCIe at 8 GB/s takes 0.15 s, while the CPU did the adds in a few milliseconds. Vector addition does one FLOP for every 12 bytes moved. Matrix multiplication does 2n³ FLOPs on 3n² values, so it gains more as n grows: past about 90 rows the GPU wins, and at n = 2000 the model gives about an 11× speedup. Two more lessons follow. A kernel with if (threadIdx.x % 2 == 0) runs both branches in every warp and is half as efficient. A transpose that reads with stride N touches 32 memory segments per warp instead of one. Reordering the loops to give coalesced, warp-uniform access doubles the speed again.',
      life: [['🏟️', 'Stadium card stunt', 'One card per spectator.'], ['🚌', 'Coach trips', 'Fill the bus: coalescing.'], ['🎼', 'Orchestra section', 'Plays in lock-step.'], ['📦', 'Shipping by sea', 'Cheap per unit, slow to load.'], ['🧑‍🏫', 'One teacher, 32 pupils', 'Same instruction.']],
      tech: [['CUDA', 'NVIDIA, nvcc', ''], ['OpenCL', 'Vendor-neutral', ''], ['cuBLAS, cuDNN', 'Tuned libraries', ''], ['Nsight', 'Profiling', '']],
      map: [['Spectators', 'Threads', ''], ['Row', 'Warp (32)', ''], ['Section', 'Block', ''], ['Stadium', 'Grid', ''], ['Seat number', 'blockIdx·blockDim + threadIdx', '']],
      reality: 'Newer GPUs reduce some costs: unified memory hides copies, independent thread scheduling softens divergence, and larger caches forgive some uncoalesced access. The rules still decide peak performance.'
    },
    C: {
      intro: 'Each thread finds its element from its block and thread index.',
      math: `<div class="formula">i = blockIdx.x · blockDim.x + threadIdx.x &nbsp;·&nbsp; blocks = ⌈N / B⌉ &nbsp;·&nbsp; if (i &lt; N) c[i] = a[i] + b[i]</div>
        <div class="formula">2-D: x = blockIdx.x·blockDim.x + threadIdx.x, y = blockIdx.y·blockDim.y + threadIdx.y, linear = y·width + x</div>
        <div class="formula">GFLOPS = cores × FLOPs/cycle × GHz &nbsp;·&nbsp; GPU time = latency + bytes/bandwidth + FLOPs/GPU rate</div>`,
      diagram: {
        w: 1100, h: 210, title: 'Host and device', desc: 'Data crosses PCIe both ways; the kernel runs across a grid of blocks.',
        nodes: [['h', 10, 75, 160, 60, 'Host (CPU)', 'serial code', 'blue'], ['ma', 220, 10, 190, 50, 'cudaMalloc', 'device buffers', 'slate'], ['cp', 220, 80, 190, 50, 'cudaMemcpy H→D', 'PCIe', 'amber'], ['k', 470, 75, 200, 60, 'kernel<<<G, B>>>', 'SPMD threads', 'green'], ['g', 720, 10, 170, 56, 'Grid → blocks', '→ warps of 32', 'purple'], ['cb', 720, 140, 170, 56, 'cudaMemcpy D→H', 'results', 'amber'], ['f', 940, 75, 150, 60, 'cudaFree', 'release', 'slate']],
        edges: [['h', 'ma', ''], ['ma', 'cp', ''], ['cp', 'k', ''], ['k', 'g', ''], ['k', 'cb', ''], ['cb', 'f', '']]
      },
      legend: [['amber', 'PCIe transfer'], ['green', 'Kernel'], ['purple', 'Thread hierarchy']]
    },
    D: {
      intro: 'Compare peak GFLOPS, then map an N-element array onto blocks of B threads (sliders), explore a 3 × 2 grid of 4 × 3 blocks, watch warps diverge and loads coalesce, and find where offloading matrix multiply starts to pay.',
      whatif: 'Make N one more than a multiple of B: how many threads sit idle, and why is the if (i < N) test essential?',
      reality: 'Real kernels tune block size (often 128–256) for occupancy, and use shared memory tiles to reuse data.'
    },
    E: [
      ['CPU vs GPU', 'Few big cores vs many simple cores.', 'Throughput.', '40 vs 515 GFLOPS', 'Specs', 'Peak rate', 'Kernels.'],
      ['Kernels & indices', '__global__, <<<blocks, threads>>>.', 'One element per thread.', 'i = bx·B + tx', 'N, B', 'Mapping', 'Grids.'],
      ['Grids & blocks', '2-D grids of 2-D blocks.', 'Images, matrices.', '3×2 blocks of 4×3', 'Grid dims', 'Coordinates', 'Memory.'],
      ['Memory model', 'cudaMalloc, cudaMemcpy, cudaFree.', 'Separate memories.', 'Vector add', 'Host arrays', 'Device results', 'Warps.'],
      ['Warps', 'Divergence and coalescing.', 'Hidden 2–32× costs.', 'tid % 2; stride 32', 'Access pattern', 'Efficiency', 'Offload?'],
      ['When to offload', 'FLOPs per byte moved.', 'Break-even.', 'Matmul vs vector add', 'n', 'Speedup', 'Done.']
    ],
    F: [
      { term: 'GPU', alias: ['gpu', 'gpgpu', 'graphics processing unit', 'many-core', 'cuda core', 'cuda cores'], def: 'A many-core processor that devotes most transistors to arithmetic, used for massively data-parallel work.', purpose: 'High throughput per watt and per dollar.', how: 'Thousands of simple cores in SIMD-like groups.', example: '448 cores × 1.15 GHz ≈ 515 GFLOPS.', related: 'Flynn: SIMD', deep: '<p>GPUs hide memory latency by switching between many warps instead of relying on big caches.</p>' },
      { term: 'Kernel', alias: ['kernel', '__global__', 'kernel launch', '<<<', 'spmd'], def: 'A function marked __global__ that runs on the device, once per thread, launched as kernel<<<blocks, threads>>>(args).', purpose: 'The unit of GPU work.', how: 'Host launches; every thread runs the same code on its own index.', example: 'add<<<N, 1>>>(a, b, c).', related: 'Thread index', deep: '<p>The host runs single program, single data; the device runs single program, multiple data.</p>' },
      { term: 'Grid, block, thread', alias: ['grid', 'block', 'blocks', 'thread block', 'blockidx', 'blockdim', 'threadidx', 'griddim', 'thread index'], def: 'A grid is all threads of one kernel launch, divided into blocks; each block holds threads that share memory and can synchronise.', purpose: 'Scale to any GPU size.', how: 'Indices blockIdx, blockDim, threadIdx in x, y, z.', example: 'Grid 3 × 2 of blocks 4 × 3 = 72 threads.', related: 'Warp', deep: '<p>Global index i = blockIdx.x·blockDim.x + threadIdx.x. Use ⌈N/B⌉ blocks and guard with if (i &lt; N).</p>' },
      { term: 'Device memory', alias: ['device memory', 'cudamalloc', 'cudamemcpy', 'cudafree', 'host memory', 'pcie', 'host', 'device'], def: 'GPU DRAM, separate from host memory; data is allocated and copied with cudaMalloc, cudaMemcpy and cudaFree.', purpose: 'Get data to the cores.', how: 'Allocate, copy H→D, launch, copy D→H, free.', example: 'cudaMemcpy(dev_a, a, N*sizeof(int), cudaMemcpyHostToDevice).', related: 'Offload cost', deep: '<p>PCIe bandwidth (≈8–32 GB/s) is far below device memory bandwidth (hundreds of GB/s), so minimise transfers.</p>' },
      { term: 'Warp', alias: ['warp', 'warps', 'simt', 'lock-step', 'lockstep'], def: 'A group of 32 threads that the hardware executes together, one instruction at a time.', purpose: 'The real unit of execution.', how: 'Blocks are split into consecutive groups of 32 threads.', example: 'A 256-thread block = 8 warps.', related: 'Divergence', deep: '<p>Choose block sizes that are multiples of 32 so no warp is partly empty.</p>' },
      { term: 'Branch divergence', alias: ['divergence', 'branch divergence', 'warp divergence', 'divergent'], def: 'When threads of one warp take different branches, the warp runs each path in turn with the other lanes masked off.', purpose: 'Explains slow branchy kernels.', how: 'Make branch conditions uniform within a warp.', example: 'tid % 2 == 0 halves efficiency; (tid/32) % 2 does not.', related: 'Warp', deep: '<p>Time per warp = sum of the costs of every path any lane takes.</p>' },
      { term: 'Memory coalescing', alias: ['coalescing', 'coalesced', 'memory coalescing', 'stride', 'uncoalesced'], def: 'When a warp’s 32 loads fall in the same aligned segment, they are served by one memory transaction.', purpose: 'Use memory bandwidth fully.', how: 'Consecutive threads read consecutive addresses.', example: 'Stride 1 → 1 segment; stride 32 → 32 segments.', related: 'Row-major layout', deep: '<p>Matrices are row-major: let threadIdx.x index the column so neighbouring threads read neighbouring words.</p>' }
    ],
    G: function () {
      const M = VCS.cuda, L = M.launch(1000, 256), L10 = M.launch(10, 1), G2 = M.grid2d(3, 2, 4, 3), th = G2.out.find(o => o.bxi === 2 && o.byi === 1 && o.tx === 1 && o.ty === 2);
      const D = Object.keys(M.PREDICATES).map(p => [p, M.divergence(p, 64, 10, 10)]), Co = [[1, 0], [2, 0], [32, 0], [1, 1]].map(([s, o]) => [s, o, M.coalesce(s, o)]);
      const cpu = M.gflops(4, 4, 2.5), gpu = M.gflops(448, 1, 1.15), be = M.breakEven(), mm = M.matmul(2000), va = M.vecadd(1e8);
      return {
        intro: 'Peak rates, index mapping, divergence, coalescing and the offload model.',
        steps: [
          ['Peak GFLOPS', `<div class="calc">CPU 4 × 4 × 2.5 = ${cpu} · GPU 448 × 1 × 1.15 = ${gpu.toFixed(1)} · ratio ${(gpu / cpu).toFixed(1)}×</div>`],
          ['1-D launch, N = 1000, B = 256', `<div class="calc">blocks ⌈1000/256⌉ = ${L.blocks} · threads ${L.threads} · idle ${L.idle} (masked by if (i &lt; N))</div>`],
          ['Vector add add<<<10, 1>>>', `<div class="calc">${L10.blocks} blocks of 1 thread; c[i] = i + 1 → ${Array.from({ length: 10 }, (_, i) => i + 1).join(', ')}</div>`],
          ['2-D grid 3 × 2 of 4 × 3 blocks', `<div class="calc">${G2.total} threads, ${G2.width} × ${G2.height} · block (2, 1), thread (1, 2) → x = 2·4 + 1 = ${th.x}, y = 1·3 + 2 = ${th.y}, linear ${th.lin}</div>`],
          ['Divergence (64 threads, both paths cost 10)', `<div class="calc">${D.map(([p, r]) => `${p}: time ${r.time}, efficiency ${(r.efficiency * 100).toFixed(0)}%`).join(' · ')}</div>`],
          ['Coalescing (32 lanes × 4 bytes)', `<div class="calc">${Co.map(([s, o, r]) => `stride ${s}${o ? ', offset 1' : ''}: ${r.segments} segment${r.segments > 1 ? 's' : ''} (${(r.efficiency * 100).toFixed(1)}%)`).join(' · ')}</div>`],
          ['Offload', `<div class="calc">matmul break-even n = ${be} · n = 2000: CPU ${mm.tc.toFixed(3)} s, GPU ${mm.tg.toFixed(3)} s, speedup ${mm.speedup.toFixed(1)}× · vector add 10⁸: CPU ${(va.tc * 1e3).toFixed(1)} ms vs GPU ${(va.tg * 1e3).toFixed(1)} ms</div>`]
        ],
        result: `<p>Matrix multiply pays for its copies from about n = ${be}. Vector addition never does, because it moves 12 bytes for every FLOP.</p>`,
        interpret: 'Offload work with many FLOPs per byte moved, keep warps on one branch and make neighbouring threads read neighbouring addresses.',
        tryit: ['N = 5000, B = 128: blocks and idle threads?', '<div class="calc">⌈5000/128⌉ = 40 blocks, 5120 − 5000 = <span class="hl">120</span> idle</div>'],
        verify: { blocks: L.blocks, idle: L.idle, total: G2.total, th: [th.x, th.y, th.lin], D: D.map(([p, r]) => [p, r.time, r.efficiency]), Co: Co.map(([s, o, r]) => [s, o, r.segments]), cpu, gpu, be, mmS: mm.speedup, vaWins: va.wins }
      };
    },
    H: {
      tables: [
        { title: 'CPU vs GPU', head: ['', 'CPU', 'GPU'], rows: [['Cores', 'Few, complex (out-of-order, big caches)', 'Thousands, simple'], ['Goal', 'Low latency per thread', 'High throughput overall'], ['Parallelism', 'MIMD, a few threads', 'SIMT, warps of 32'], ['Memory', 'Large caches', 'High-bandwidth DRAM, small caches'], ['Best at', 'Branchy, serial code', 'Regular, data-parallel arithmetic']] },
        { title: 'CUDA memory spaces', head: ['Space', 'Scope', 'Speed'], rows: [['Registers', 'One thread', 'Fastest'], ['Shared memory', 'One block', 'On-chip, very fast'], ['Global memory', 'All threads + host copies', 'Slow, needs coalescing'], ['Constant / texture', 'All threads, read-only', 'Cached'], ['Host memory', 'CPU', 'Across PCIe']] },
        { title: 'Performance pitfalls', head: ['Pitfall', 'Cause', 'Fix'], rows: [['Transfer-bound', 'Few FLOPs per byte', 'Keep data on the GPU; batch work'], ['Divergence', 'Lanes take different branches', 'Warp-uniform conditions'], ['Uncoalesced loads', 'Strided or misaligned access', 'Consecutive threads → consecutive addresses'], ['Low occupancy', 'Too few threads or warps', 'More blocks, multiples of 32']] }
      ],
      choose: { options: ['Run it on the GPU', 'Keep it on the CPU', 'Restructure, then GPU'], questions: [['Dense 4096 × 4096 matrix multiply', [3, 0, 1], [1, 0, 0], 'Huge arithmetic intensity.'], ['One pass over a 1 GB array adding two numbers', [0, 3, 1], [0, 1, 0], 'Transfer-bound.'], ['Image filter where each thread branches on its pixel colour and reads a column', [1, 1, 3], [0, 0, 1], 'Fix divergence and coalescing first.']] }
    },
    I: {
      adv: [['Massive throughput', 'Hundreds of GFLOPS to TFLOPS.'], ['Energy efficient', 'More FLOPs per watt.'], ['Scales automatically', 'Same grid on bigger GPUs.'], ['Rich libraries', 'cuBLAS, cuDNN, Thrust.']],
      dis: [['Transfer cost', 'PCIe is slow.'], ['Divergence and coalescing', 'Hidden slowdowns.'], ['Vendor lock-in', 'CUDA is NVIDIA-only.']],
      lim: [['Data-parallel only', 'Serial code gains nothing.'], ['Limited memory', 'Device DRAM is smaller.'], ['Hard to debug', 'Thousands of threads.']],
      apps: [['Deep learning', ''], ['Scientific simulation', ''], ['Image and video processing', ''], ['Finance and analytics', '']]
    },
    J: {
      defs: [['Kernel', `${kw('__global__')} function run by every thread of a grid.`], ['Warp', `${kw('32 threads')} executing in lock-step.`], ['Coalescing', `A warp’s loads served by ${kw('one transaction')}.`]],
      two: [['Host vs device?', '<p>CPU with its memory vs GPU with its own DRAM.</p>'], ['Global thread index?', `<p>${kw('blockIdx.x · blockDim.x + threadIdx.x')}.</p>`], ['Why if (i < N)?', '<p>⌈N/B⌉·B may exceed N; surplus threads must do nothing.</p>']],
      five: [['Write a CUDA vector-add program including memory management.', '<p>cudaMalloc, cudaMemcpy H→D, add<<<…>>>, cudaMemcpy D→H, cudaFree.</p>'], ['Explain warp divergence with an example.', '<p>tid % 2 splits every warp; both paths serialise.</p>']],
      ten: [['Explain the CUDA programming model and the factors that decide whether a GPU speeds up a computation.', '<p>Hierarchy, memory model, warps, coalescing, arithmetic intensity.</p>']],
      numerical: [['Peak of 448 cores × 1 FLOP × 1.15 GHz?', '<div class="calc"><span class="hl">515.2</span> GFLOPS</div>'], ['Block (2,1), thread (1,2) with 4 × 3 blocks: global (x, y)?', '<div class="calc">(<span class="hl">9, 5</span>)</div>'], ['Warp reads with stride 2 (4-byte floats): segments?', '<div class="calc"><span class="hl">2</span></div>']],
      marks: '<ul class="mb-0"><li>Architecture: 2.</li><li>Programming model and code: 4.</li><li>Performance factors: 4.</li></ul>',
      keywords: ['GPU', 'GPGPU', 'CUDA', 'OpenCL', 'nvcc', 'host', 'device', 'kernel', '__global__', 'grid', 'block', 'thread', 'blockIdx', 'blockDim', 'threadIdx', 'cudaMalloc', 'cudaMemcpy', 'cudaFree', 'warp', 'divergence', 'coalescing', 'shared memory', 'PCIe', 'arithmetic intensity', 'GFLOPS']
    },
    K: [
      { t: 'num', q: 'N = 1000 elements, 256 threads per block. How many blocks?', a: 4, tol: 0, why: '⌈1000/256⌉.' },
      { t: 'num', q: 'Same launch: how many threads must be masked off by if (i < N)?', a: 24, tol: 0, why: '1024 − 1000.' },
      { t: 'mcq', q: 'The global index of a thread in a 1-D grid is…', o: ['blockIdx.x * blockDim.x + threadIdx.x', 'threadIdx.x * gridDim.x', 'blockIdx.x + threadIdx.x', 'blockDim.x * threadIdx.x'], a: 0, why: 'Offset of the block plus position inside it.', no: [null, 'No.', 'Missing the block size.', 'No.'] },
      { t: 'mcq', q: 'Which branch condition causes NO divergence?', o: ['(threadIdx.x / 32) % 2 == 0', 'threadIdx.x % 2 == 0', 'threadIdx.x < 40', 'threadIdx.x == 5'], a: 0, why: 'Uniform within each warp.', no: [null, 'Splits every warp.', 'Splits warp 1.', 'Splits warp 0.'] },
      { t: 'tf', q: 'True or false: the host can dereference a pointer returned by cudaMalloc.', a: false, why: 'It points to device memory.' },
      { t: 'num', q: 'A warp reads 4-byte floats with stride 32. How many 128-byte segments?', a: 32, tol: 0, why: 'Each lane in its own segment.' },
      { t: 'match', q: 'Match the CUDA call to its job.', o: [['cudaMalloc', 'Allocate device memory'], ['cudaMemcpy', 'Copy between host and device'], ['kernel<<<G, B>>>', 'Launch threads'], ['cudaFree', 'Release device memory']], why: 'Memory API.' },
      { t: 'fill', q: 'A group of 32 threads executing in lock-step is a ____.', a: ['warp'], why: 'SIMT unit.' },
      { t: 'scn', q: 'A CUDA vector add over 10⁸ floats is slower than the CPU. Most likely reason?', o: ['PCIe transfer dominates: 1 FLOP per 12 bytes', 'Too many blocks', 'Divergence', 'The GPU has fewer cores'], a: 0, why: 'Low arithmetic intensity.', no: [null, 'Not the issue.', 'No branches.', 'It has more.'] },
      { t: 'order', q: 'Order a CUDA program.', o: ['cudaMalloc device buffers', 'cudaMemcpy host → device', 'Launch the kernel', 'cudaMemcpy device → host', 'cudaFree'], why: 'Allocate, copy, compute, copy back, free.' },
      { t: 'num', q: 'Grid of 3 × 2 blocks, each 4 × 3 threads: total threads?', a: 72, tol: 0, why: '6 × 12.' }
    ],
    L: { scenario: 'Explain how a CUDA program maps work to the GPU and what limits its speed.', model: '<p>“The <b>host</b> CPU allocates device memory with <b>cudaMalloc</b>, copies inputs over PCIe with <b>cudaMemcpy</b>, and launches a <b>kernel</b> with &lt;&lt;&lt;blocks, threads&gt;&gt;&gt;. Every thread runs the same code and computes its element as <b>blockIdx.x·blockDim.x + threadIdx.x</b>; with ⌈N/B⌉ blocks some threads fall past the end, so the kernel tests i &lt; N. Threads run in <b>warps</b> of 32 in lock-step: a branch that splits a warp makes it run both paths (<b>divergence</b>), and loads are fastest when neighbouring threads read neighbouring addresses (<b>coalescing</b>). The GPU only wins if the kernel does enough arithmetic per byte copied: matrix multiply does, vector addition does not.”</p>', checklist: ['Host/device', 'Memory API', 'Kernel launch', 'Index formula', 'Masking', 'Warps, divergence, coalescing', 'Arithmetic intensity'] },
    M: {
      myths: [['Any loop runs faster on a GPU.', 'Only if FLOPs per byte are high.', ''], ['Threads in a warp run independently.', 'Lock-step; divergence serialises.', ''], ['Block size does not matter.', 'Use multiples of 32.', ''], ['Host and device share memory.', 'Separate unless unified memory.', ''], ['More threads than elements is an error.', 'Fine if masked.', '']],
      sheet: { def: 'SPMD kernels over grids of blocks of threads on a separate device.', flow: 'malloc → copy in → kernel<<<G,B>>> → copy out → free', points: ['i = bx·B + tx.', 'blocks = ⌈N/B⌉, mask i < N.', 'Warps of 32.', 'Avoid divergence.', 'Coalesce loads.', 'Offload only intensive work.'], keywords: ['kernel', 'warp', 'divergence', 'coalescing'], formula: 'i = blockIdx.x·blockDim.x + threadIdx.x' }
    }
  });
})();
