/* VisualCS content — Cache Memory (sections A–M). Simulation: js/viz/cache-memory.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Cache simulator: set-associative, LRU/FIFO, 3C miss classification via a fully-associative LRU shadow ---- */
  const log2 = x => Math.round(Math.log2(x));
  function simulate(addrs, cfg) {
    const { blocks = 8, block = 16, ways = 1, policy = 'LRU', addrBits = 12 } = cfg;
    const sets = blocks / ways, ob = log2(block), ib = log2(sets), tb = addrBits - ob - ib;
    const S = Array.from({ length: sets }, () => Array.from({ length: ways }, () => ({ v: 0, tag: 0, t: 0, ins: 0 })));
    const shadow = []; const seen = new Set(); const out = []; let clock = 0;
    const st = { hits: 0, misses: 0, compulsory: 0, capacity: 0, conflict: 0 };
    addrs.forEach(a => {
      clock++;
      const blk = Math.floor(a / block), off = a % block, idx = blk % sets, tag = Math.floor(blk / sets);
      const set = S[idx]; let way = set.findIndex(l => l.v && l.tag === tag), hit = way >= 0, victim = null, type = null;
      // shadow fully-associative LRU of the same capacity
      const si = shadow.indexOf(blk), shadowHit = si >= 0; if (shadowHit) shadow.splice(si, 1); shadow.push(blk); if (shadow.length > blocks) shadow.shift();
      if (hit) { st.hits++; set[way].t = clock; }
      else {
        st.misses++;
        type = !seen.has(blk) ? 'compulsory' : !shadowHit ? 'capacity' : 'conflict'; st[type]++;
        way = set.findIndex(l => !l.v);
        if (way < 0) { way = set.reduce((b, l, k) => ((policy === 'FIFO' ? l.ins < set[b].ins : l.t < set[b].t) ? k : b), 0); victim = { tag: set[way].tag, blk: set[way].tag * sets + idx }; }
        set[way] = { v: 1, tag, t: clock, ins: clock };
      }
      seen.add(blk);
      out.push({ a, blk, off, idx, tag, hit, way, victim, type, sets: S.map(s => s.map(l => Object.assign({}, l))), stats: Object.assign({}, st) });
    });
    return { trace: out, sets, ob, ib, tb, stats: st, cfg: { blocks, block, ways, policy, addrBits } };
  }
  const amat = (hitTime, missRate, penalty) => hitTime + missRate * penalty;
  const range = (a, b, s) => { const r = []; for (let x = a; x < b; x += s) r.push(x); return r; };
  const presets = {
    seq: { name: 'Sequential array (spatial)', addrs: range(0, 64, 4), note: '16 consecutive 4-byte words = 4 blocks of 16 bytes.' },
    pingpong: { name: 'Ping-pong conflict', addrs: range(0, 32, 4).flatMap(x => [x, x + 128]), note: 'a[i] and b[i] are 128 bytes apart — exactly the cache size — so they map to the same set.' },
    loop: { name: 'Loop reuse (temporal)', addrs: [0, 1, 2].flatMap(() => range(0, 96, 16)), note: 'A loop touching 6 blocks, executed 3 times.' },
    thrash: { name: 'Working set too big (capacity)', addrs: [0, 1, 2].flatMap(() => range(0, 160, 16)), note: 'A loop over 10 blocks with an 8-block cache.' }
  };
  VCS.cache = { simulate, amat, presets, range };

  VCS.defineTopic('cache-memory', {
    tagline: 'Main memory is ~100× slower than the CPU. A small, fast <b>cache</b> keeps recently used blocks close — and because programs reuse data and touch neighbours, it hits 95%+ of the time.',
    A: {
      what: 'A cache is a small, fast SRAM between the processor and main memory that stores copies of recently used memory blocks. An address is split into tag, index and offset; the index selects a set, the tag identifies which block is stored there, and the offset selects the byte. Organisations range from direct-mapped (1 way) to set-associative (n ways) to fully associative; replacement (LRU, FIFO) chooses a victim on a miss.',
      why: 'Processor speed has outgrown DRAM latency (the memory wall). Caches exploit temporal and spatial locality to make memory appear almost as fast as the cache and almost as large as DRAM.',
      problem: 'Hiding slow main-memory access without making all memory expensive SRAM.',
      where: 'L1 instruction and data caches in every core, shared L2/L3 caches, disk caches, browser caches, CDNs and database buffer pools — the same principles apply.',
      happens: 'On each access the index picks a set; all tags in that set are compared in parallel. Hit → data returned in ~1–4 cycles. Miss → the whole block is fetched from the next level, a victim is evicted if the set is full, and the access completes.',
      model: '<b>Your desk vs the library:</b> books you are using stay on your desk (cache). Fetching from the library (memory) takes much longer, so you bring the whole shelf section (a block) because you will probably need the neighbouring books too.',
      outcomes: ['Split an address into tag, index and offset for a given cache.', 'Trace hits and misses for direct-mapped and set-associative caches with LRU.', 'Classify misses as compulsory, capacity or conflict (3Cs).', 'Compute hit rate and AMAT.', 'Explain write-through vs write-back and write-allocate.']
    },
    B: {
      title: 'A desk with labelled trays',
      story: 'Your desk has 8 trays. In a strict system every book can go only in the tray matching the last digit of its shelf number (direct-mapped) — two books with the same last digit keep kicking each other out even if other trays are empty. Allowing each book into either of two trays (2-way) solves most fights. Letting any book go anywhere (fully associative) solves all fights but you must search every tray.',
      life: [['🗂️', 'Tray number', 'Index (which set).'], ['🏷️', 'Label on the book', 'Tag (which block).'], ['📄', 'Page within the book', 'Offset.'], ['🔁', 'Putting away the oldest book', 'LRU replacement.'], ['🚶', 'Trip to the library', 'Miss penalty.']],
      tech: [['Block / line', 'Unit of transfer', 'e.g. 64 bytes.'], ['Set', 'Group of lines an address can use', 'Chosen by index bits.'], ['Way', 'Line within a set', 'n-way associativity.'], ['Valid bit', 'Line holds real data', 'Cleared at reset.'], ['Dirty bit', 'Line modified (write-back)', 'Written back on eviction.']],
      map: [['Two books fighting for one tray', 'Conflict miss', 'Fixed by higher associativity.'], ['Too many books for the desk', 'Capacity miss', 'Fixed by a bigger cache.'], ['First time you need a book', 'Compulsory miss', 'Reduced by bigger blocks / prefetching.']],
      reality: 'A typical L1 data cache is 32–48 KB, 8–12 way set-associative, 64-byte lines, with ~4-cycle hits; DRAM takes ~200+ cycles.'
    },
    C: {
      intro: 'A 2-way set-associative lookup: index selects the set, both tags are compared in parallel, the matching way drives the data out.',
      math: `<div class="formula">offset bits = log₂(block size) &nbsp;&nbsp; sets = blocks ÷ ways &nbsp;&nbsp; index bits = log₂(sets) &nbsp;&nbsp; tag bits = address bits − index − offset</div>
        <div class="formula" style="font-size:1.05rem">AMAT = hit time + miss rate × miss penalty &nbsp;&nbsp; multi-level: AMAT = t<sub>L1</sub> + m<sub>L1</sub>(t<sub>L2</sub> + m<sub>L2</sub> × t<sub>mem</sub>)</div>`,
      diagram: {
        w: 1100, h: 250, title: 'Set-associative cache lookup', desc: 'The address is split into tag, index and offset. The index selects a set; the tags of all ways in the set are compared with the address tag; a match with the valid bit set is a hit and the offset selects the bytes. A miss fetches the block from memory and replaces a victim chosen by LRU.',
        nodes: [['ad', 20, 90, 200, 70, 'Address', 'tag | index | offset', 'slate'], ['set', 280, 30, 200, 190, 'Set (index)', 'way 0 · way 1', 'blue'], ['cmp', 540, 60, 150, 70, 'Tag compare', '= for each way', 'amber'], ['hit', 750, 30, 150, 60, 'Hit', 'select way, offset', 'green'], ['miss', 750, 150, 150, 60, 'Miss', 'fetch block', 'red'], ['mem', 950, 150, 130, 60, 'Next level', 'L2 / DRAM', 'purple'], ['lru', 540, 170, 150, 56, 'Replacement', 'LRU victim', 'p']],
        edges: [['ad', 'set', 'index'], ['ad', 'cmp', 'tag', { via: [[120, 50], [615, 50]] }], ['set', 'cmp', 'tags'], ['cmp', 'hit', 'match'], ['cmp', 'miss', 'no match'], ['miss', 'mem', ''], ['mem', 'set', 'block', { via: [[1015, 240], [380, 240]] }], ['lru', 'set', 'victim']]
      },
      legend: [['green', '~1–4 cycles'], ['red', 'Miss penalty: tens to hundreds of cycles']]
    },
    D: {
      intro: 'Choose an access pattern and an associativity, then step through each memory access. The address bar shows the tag/index/offset split; the cache table shows valid bits, tags and LRU order; each miss is classified (compulsory / capacity / conflict).',
      whatif: 'Run “Ping-pong conflict” direct-mapped: every access misses even though the cache is mostly empty. Switch to 2-way: after the first touches, everything hits. “Working set too big” is a capacity problem: with 4 or 8 ways LRU evicts exactly the block needed next and <i>every</i> access misses, while direct-mapped happens to keep a few blocks — more ways cannot fix a working set larger than the cache.',
      reality: 'The cache here has 8 blocks of 16 bytes (128 B) and 12-bit addresses so every bit is visible; real L1 caches are ~300× bigger with the same logic.'
    },
    E: [
      ['Split the address', 'Offset = low log₂(block) bits; index = next log₂(sets) bits; tag = the rest.', 'Locates the set and identifies the block.', 'Address decoder', 'Address', 'Tag, index, offset', 'Select set.'],
      ['Select the set', 'Index chooses one set; read all its ways’ valid bits and tags.', 'Only one set needs checking.', 'SRAM arrays', 'Index', 'Candidate lines', 'Compare tags.'],
      ['Compare tags', 'Each way’s tag is compared with the address tag in parallel (valid must be 1).', 'Detects a hit.', 'Comparators', 'Tags', 'Hit/miss, matching way', 'Return or fetch.'],
      ['Hit: return data', 'Select the matching way; the offset chooses the word/byte; update LRU.', 'Fast path.', 'Data mux', 'Line, offset', 'Data to CPU', 'Next access.'],
      ['Miss: fetch the block', 'Request the whole block from the next level; stall meanwhile.', 'Spatial locality: neighbours come too.', 'Memory controller', 'Block address', 'Block', 'Place it.'],
      ['Replace and fill', 'Choose an invalid way or the LRU/FIFO victim; write back if dirty; store block and tag.', 'Make room while keeping useful data.', 'Replacement logic', 'Set state', 'Updated set', 'Complete access.']
    ],
    F: [
      { term: 'Locality', alias: ['temporal locality', 'spatial locality'], def: 'Programs reuse recently accessed data (temporal) and access nearby addresses (spatial).', purpose: 'The reason caches work.', how: 'Keep recent blocks; fetch whole blocks.', example: 'Loop variables (temporal); array traversal (spatial).', related: 'Block size', deep: '<p>Code with poor locality (random access over huge data) defeats caches.</p>' },
      { term: 'Tag, index, offset', alias: ['tag', 'index', 'offset', 'address split'], def: 'The three fields of an address as seen by a cache.', purpose: 'Locate and identify a block.', how: 'offset = log₂ B, index = log₂ sets, tag = remaining bits.', example: '12-bit address, 16-B blocks, 4 sets → tag 6, index 2, offset 4.', related: 'Set', deep: '<p>Fully associative caches have no index bits.</p>' },
      { term: 'Direct-mapped cache', alias: ['direct mapped', '1-way'], def: 'Each block can go to exactly one line.', purpose: 'Simplest and fastest.', how: 'line = block number mod number of lines.', example: 'Blocks 0 and 8 collide in an 8-line cache.', related: 'Conflict miss', deep: '<p>No replacement policy needed — the victim is forced.</p>' },
      { term: 'Set-associative cache', alias: ['n-way', 'associativity', 'fully associative'], def: 'Each block can go into any of n ways of one set.', purpose: 'Reduce conflict misses.', how: 'Compare n tags in parallel; replacement within the set.', example: '2-way: blocks 0 and 8 can coexist.', related: 'LRU', deep: '<p>Fully associative = one set containing all lines; needs a comparator per line.</p>' },
      { term: '3Cs of misses', alias: ['compulsory miss', 'capacity miss', 'conflict miss', 'cold miss'], def: 'Compulsory: first access to a block. Capacity: cache too small for the working set. Conflict: too many blocks map to one set.', purpose: 'Diagnose and fix misses.', how: 'Conflict = would hit in a fully associative cache of the same size.', example: 'Ping-pong pattern in direct-mapped = conflict misses.', related: 'Associativity', deep: '<p>Fixes: bigger blocks/prefetching (compulsory), bigger cache (capacity), more ways (conflict).</p>' },
      { term: 'Replacement policy', alias: ['lru', 'fifo', 'random replacement'], def: 'Rule for choosing which line to evict.', purpose: 'Keep blocks most likely to be reused.', how: 'LRU evicts least recently used; FIFO evicts oldest inserted; random.', example: 'LRU loop of 9 blocks in an 8-line cache misses every time.', related: 'Belady', deep: '<p>Real caches use pseudo-LRU (tree bits) because true LRU is expensive for many ways.</p>' },
      { term: 'Write policies', alias: ['write-through', 'write-back', 'write allocate', 'dirty bit'], def: 'Write-through updates memory on every store; write-back updates only on eviction (dirty bit). Write-allocate brings the block in on a write miss.', purpose: 'Trade memory traffic against simplicity/consistency.', how: 'Write buffers hide write-through latency.', example: 'L1 often write-back + write-allocate.', related: 'Coherence', deep: '<p>Multicores need coherence protocols (MESI) to keep caches consistent.</p>' },
      { term: 'AMAT', alias: ['average memory access time', 'miss penalty', 'hit time'], def: 'Average memory access time = hit time + miss rate × miss penalty.', purpose: 'Single number to compare cache designs.', how: 'Apply recursively for multi-level caches.', example: '1 + 0.05 × 100 = 6 cycles.', related: 'CPI', deep: '<p>Memory stall cycles per instruction = accesses/instr × miss rate × penalty.</p>' }
    ],
    G: function () {
      const C = VCS.cache, p = C.presets.pingpong.addrs.slice(0, 8);
      const dm = C.simulate(p, { ways: 1 }), tw = C.simulate(p, { ways: 2 });
      const h = a => '0x' + a.toString(16).padStart(3, '0');
      const split = (t, R) => `${t.tag.toString(2).padStart(R.tb, '0')} | ${R.ib ? t.idx.toString(2).padStart(R.ib, '0') : '-'} | ${t.off.toString(2).padStart(R.ob, '0')}`;
      const rows = R => R.trace.map(t => `${h(t.a)}  ${split(t, R)}  set ${t.idx} ${t.hit ? 'HIT ' : 'MISS'} ${t.type || ''}`).join('\n');
      const amatDM = C.amat(1, dm.stats.misses / p.length, 50), amat2 = C.amat(1, tw.stats.misses / p.length, 50);
      return {
        intro: 'Cache: 8 blocks × 16 bytes, 12-bit addresses. Access a[0], b[0], a[1], b[1], … where b = a + 128 bytes. Hit time 1 cycle, miss penalty 50 cycles.',
        steps: [
          ['Address split', `<div class="calc">Direct-mapped: 8 sets → offset ${dm.ob} bits, index ${dm.ib} bits, tag ${dm.tb} bits\n2-way: 4 sets → offset ${tw.ob}, index ${tw.ib}, tag ${tw.tb}</div>`],
          ['Direct-mapped trace (tag | index | offset)', `<div class="calc">${rows(dm)}\nmisses ${dm.stats.misses}/${p.length} (compulsory ${dm.stats.compulsory}, conflict ${dm.stats.conflict})</div>`],
          ['2-way set-associative, LRU', `<div class="calc">${rows(tw)}\nmisses ${tw.stats.misses}/${p.length}</div>`],
          ['AMAT', `<div class="calc">DM:    1 + ${dm.stats.misses}/${p.length} × 50 = ${VCS.fmt(amatDM, 2)} cycles\n2-way: 1 + ${tw.stats.misses}/${p.length} × 50 = ${VCS.fmt(amat2, 2)} cycles</div>`]
        ],
        result: `<p>Direct-mapped: <b>${dm.stats.misses}/${p.length}</b> misses (AMAT ${VCS.fmt(amatDM, 1)}); 2-way: <b>${tw.stats.misses}/${p.length}</b> (AMAT ${VCS.fmt(amat2, 1)}). Same capacity — associativity alone removed the conflict misses.</p>`,
        interpret: 'a[i] and b[i] share the index bits because they differ only in a tag bit. In a direct-mapped cache they evict each other every time; with 2 ways both fit in the set, so only the first touch of each block misses.',
        tryit: ['A 32 KB, 4-way cache with 64-byte blocks and 32-bit addresses: how many index and tag bits?', '<p>blocks = 32768/64 = 512; sets = 128 → index 7, offset 6, <b>tag 19</b>.</p>']
      };
    },
    H: {
      tables: [{ title: 'Cache organisations', head: ['Organisation', 'Where a block can go', 'Hardware', 'Conflict misses', 'Hit time'], rows: [['Direct-mapped', 'One line', '1 comparator', 'Most', 'Fastest'], ['n-way set-associative', 'n lines in one set', 'n comparators', 'Fewer', 'Slightly slower'], ['Fully associative', 'Any line', 'Comparator per line', 'None', 'Slowest; small caches/TLBs']] },
        { title: 'Write policies', head: ['Policy', 'On write hit', 'Memory traffic', 'Complexity'], rows: [['Write-through', 'Write cache and memory', 'High (buffered)', 'Simple, memory always current'], ['Write-back', 'Write cache, set dirty', 'Low', 'Needs dirty bits, write on eviction']] }],
      choose: { options: ['Increase associativity', 'Increase cache size', 'Increase block size'], questions: [['Do many misses hit blocks that were recently evicted by a different block with the same index?', [3, 1, 0], [0, 1, 1], 'Conflict misses.'], ['Is the working set larger than the cache?', [0, 3, 0], [1, 0, 1], 'Capacity misses.'], ['Are most misses first-time sequential accesses?', [0, 0, 3], [1, 1, 0], 'Compulsory misses benefit from bigger blocks/prefetch.']] }
    },
    I: {
      adv: [['Huge speedup', 'Most accesses take a few cycles.'], ['Transparent', 'No program changes.'], ['Exploits locality', 'Works for most code.'], ['Reduces bandwidth', 'Fewer DRAM accesses.']],
      dis: [['Unpredictable timing', 'Hits vs misses vary.'], ['Area and power', 'SRAM is expensive.'], ['Coherence complexity', 'In multicores.'], ['Side channels', 'Timing attacks.']],
      lim: [['Poor locality code', 'Random access defeats caching.'], ['Bigger blocks', 'More miss penalty and pollution.'], ['Higher associativity', 'Diminishing returns, slower hits.']],
      apps: [['CPU L1/L2/L3', 'Hardware caches.'], ['TLB', 'Caches page translations.'], ['Disk/page cache', 'OS buffer cache.'], ['Web/CDN', 'Same principles at scale.']]
    },
    J: {
      defs: [['Cache', `Small fast memory holding ${kw('copies of recently used blocks')} of main memory.`], ['Hit rate', `Fraction of accesses ${kw('found in the cache')}.`], ['AMAT', `${kw('hit time + miss rate × miss penalty')}.`]],
      two: [['Difference between temporal and spatial locality?', `<p>Temporal: ${kw('same data reused soon')}; spatial: ${kw('nearby addresses used soon')}.</p>`], ['What is a conflict miss?', '<p>A miss caused by <mark class="kw">blocks mapping to the same set</mark> while space exists elsewhere.</p>'], ['Why fetch a whole block on a miss?', '<p><mark class="kw">Spatial locality</mark>: neighbouring words are likely needed next.</p>']],
      five: [['Compare direct-mapped and set-associative caches with an example.', '<p>Section G ping-pong trace: 8/8 misses vs 4/8; comparators, hit time, conflict misses.</p>'], ['Explain the 3Cs and how to reduce each.', '<p>Compulsory (bigger blocks, prefetch), capacity (bigger cache), conflict (associativity, victim cache).</p>']],
      ten: [['Explain cache organisation and operation, including address mapping, associativity, replacement, write policies and performance, with a worked trace.', '<p>Memory hierarchy and locality → address split → direct/set/fully associative → lookup steps → replacement (LRU/FIFO) → write-through/back, allocate → 3Cs → trace (Section G) → AMAT and multi-level caches → conclusion.</p>']],
      numerical: [['L1: 1 cycle, 5% miss; L2: 10 cycles, 20% local miss; memory 100 cycles. AMAT?', `<div class="calc">1 + 0.05 × (10 + 0.2 × 100) = 1 + 0.05 × 30 = <span class="hl">${VCS.fmt(1 + 0.05 * (10 + 0.2 * 100), 2)} cycles</span></div>`], ['16 KB direct-mapped cache, 32-byte blocks, 32-bit address: tag, index, offset bits?', '<div class="calc">blocks = 512 → index 9, offset 5, tag = 32 − 9 − 5 = <span class="hl">18</span></div>']],
      marks: '<ul class="mb-0"><li>Address split: 2.</li><li>Organisation comparison: 3.</li><li>Trace with hits/misses: 3.</li><li>AMAT/3Cs: 2.</li></ul>',
      keywords: ['locality', 'block', 'tag', 'index', 'offset', 'direct-mapped', 'set-associative', 'LRU', 'compulsory', 'capacity', 'conflict', 'write-back', 'AMAT']
    },
    K: [
      { t: 'mcq', q: 'In a direct-mapped cache with 8 lines, which block maps to the same line as block 3?', o: ['Block 4', 'Block 11', 'Block 6', 'Block 24'], a: 1, why: '11 mod 8 = 3.', no: ['4 mod 8 = 4.', null, '6.', '0.'] },
      { t: 'num', q: 'Offset bits for 64-byte blocks?', a: 6, tol: 0, why: 'log₂ 64 = 6.' },
      { t: 'tf', q: 'True or false: a fully associative cache has no conflict misses.', a: true, why: 'True — any block can go anywhere.' },
      { t: 'fill', q: 'A miss on the very first access to a block is a ____ miss.', a: ['compulsory', 'cold', 'cold-start'], why: 'Compulsory (cold).' },
      { t: 'scn', q: 'Two arrays exactly cache-size apart thrash a direct-mapped cache. Cheapest hardware fix?', o: ['Bigger blocks', '2-way associativity', 'Write-through', 'Smaller cache'], a: 1, why: 'Conflict misses are fixed by associativity.', no: ['Does not stop the collision.', null, 'Unrelated.', 'Worse.'] },
      { t: 'num', q: 'AMAT with hit time 2, miss rate 0.1, penalty 40?', a: 6, tol: 0.001, why: '2 + 0.1 × 40 = 6.' },
      { t: 'mcq', q: 'Write-back caches need which extra bit per line?', o: ['Valid', 'Dirty', 'Parity', 'LRU'], a: 1, why: 'Dirty marks modified lines to write on eviction.', no: ['All caches need valid.', null, 'Optional ECC.', 'Replacement, not write policy.'] },
      { t: 'order', q: 'Order a cache access.', o: ['Split address into tag/index/offset', 'Select the set using the index', 'Compare tags of all ways', 'On miss fetch the block and choose a victim', 'Return data using the offset'], why: 'Split → set → compare → (fill) → data.' },
      { t: 'match', q: 'Match miss type to fix.', o: [['Compulsory', 'Larger blocks / prefetching'], ['Capacity', 'Larger cache'], ['Conflict', 'Higher associativity'], ['Write traffic', 'Write-back']], why: '3Cs and write policy.' },
      { t: 'mcq', q: 'LRU evicts…', o: ['The most recently used line', 'The least recently used line', 'A random line', 'The first line ever loaded'], a: 1, why: 'Least recently used.', no: ['Opposite.', null, 'Random policy.', 'FIFO.'] },
      { t: 'tf', q: 'True or false: a loop over 9 blocks always hits in an 8-block fully associative LRU cache after warm-up.', a: false, why: 'False — LRU evicts exactly the block needed next: every access misses.' }
    ],
    L: { scenario: 'A friend asks why iterating over a 2-D array by rows is faster than by columns.', model: '<p>“Memory is slow, so the CPU keeps a small cache of recently used <b>blocks</b> — say 64 bytes at a time. When you read one number, its neighbours come along for free. Arrays are stored row by row, so walking along a row uses every number in each block before moving on (<b>spatial locality</b>): one miss, then many hits. Walking down a column jumps a whole row each time, so every access lands in a different block — and if the jump is a multiple of the cache size, those blocks even fight over the same cache set and evict each other (<b>conflict misses</b>). Same work, many more trips to slow memory.”</p>', checklist: ['Cache keeps blocks', 'Spatial locality', 'Row-major layout', 'Misses vs hits', 'Conflict misses', 'Miss penalty'] },
    M: {
      myths: [['Bigger blocks always help.', 'Too big → fewer lines, more pollution, higher penalty.', ''], ['Cache size alone determines miss rate.', 'Associativity and access pattern matter.', ''], ['LRU is optimal.', 'Can thrash on cyclic patterns; Belady’s OPT is optimal.', ''], ['Write-through is slow, so never used.', 'Common with write buffers (and in L1 of some designs).', ''], ['Caches hold variables.', 'They hold blocks of addresses.', '']],
      sheet: { def: 'Small fast memory of recently used blocks; address = tag | index | offset; hit/miss determined by tag compare in the indexed set.', flow: 'address → index selects set → compare tags (valid) → hit: data | miss: fetch block, evict LRU, fill', points: ['offset = log₂B, index = log₂(sets), tag = rest.', 'Direct-mapped = 1 way; fully associative = 1 set.', '3Cs: compulsory, capacity, conflict.', 'AMAT = hit + miss rate × penalty.', 'Write-back + dirty bit vs write-through.'], keywords: ['tag', 'index', 'offset', 'associativity', 'AMAT'], formula: 'AMAT = t_hit + m × t_penalty' }
    }
  });
})();
