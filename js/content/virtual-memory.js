/* VisualCS content — Virtual Memory & Page Replacement (sections A–M). Simulation: js/viz/virtual-memory.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Page replacement (FIFO, LRU, OPT, Clock) and paged address translation with a TLB ---- */
  const ALGS = { FIFO: 'FIFO', LRU: 'LRU', OPT: 'Optimal (OPT)', CLOCK: 'Clock (second chance)' };
  function replace(refs, n, alg) {
    const fr = Array(n).fill(null), loaded = Array(n).fill(0), used = Array(n).fill(0), rbit = Array(n).fill(0);
    let hand = 0, faults = 0; const steps = [];
    refs.forEach((p, t) => {
      let slot = fr.indexOf(p), hit = slot >= 0, victim = null, why = '';
      if (hit) { used[slot] = t; rbit[slot] = 1; }
      else {
        faults++;
        slot = fr.indexOf(null);
        if (slot < 0) {
          if (alg === 'FIFO') { slot = loaded.indexOf(Math.min(...loaded)); why = `page ${fr[slot]} was loaded earliest`; }
          else if (alg === 'LRU') { slot = used.indexOf(Math.min(...used)); why = `page ${fr[slot]} was used least recently (at step ${used[slot] + 1})`; }
          else if (alg === 'OPT') {
            const next = fr.map(q => { const k = refs.indexOf(q, t + 1); return k < 0 ? Infinity : k; });
            slot = next.indexOf(Math.max(...next));
            why = next[slot] === Infinity ? `page ${fr[slot]} is never used again` : `page ${fr[slot]} is next used furthest in the future (step ${next[slot] + 1})`;
          } else {
            const skipped = [];
            while (rbit[hand]) { rbit[hand] = 0; skipped.push(fr[hand]); hand = (hand + 1) % n; }
            slot = hand; hand = (hand + 1) % n;
            why = `${skipped.length ? `second chance for ${skipped.join(', ')} (reference bit cleared); ` : ''}page ${fr[slot]} has reference bit 0`;
          }
          victim = fr[slot];
        }
        fr[slot] = p; loaded[slot] = t; used[slot] = t; rbit[slot] = alg === 'CLOCK' ? 1 : 0;
        if (alg === 'CLOCK' && victim === null) hand = (slot + 1) % n;
      }
      steps.push({ t, p, hit, slot, victim, why, frames: fr.slice(), rbit: rbit.slice(), hand, faults });
    });
    return { steps, faults, hits: refs.length - faults };
  }
  const curve = (refs, alg, max) => Array.from({ length: max }, (_, k) => replace(refs, k + 1, alg).faults);
  /* Paged MMU: 16-bit logical addresses, 4 KB pages (16 pages), 8 physical frames, a small LRU TLB. */
  function mmu(addrs, cfg) {
    const { pageBits = 12, tlbSize = 2, frames = 8, tlbNs = 10, memNs = 100, faultNs = 8e6 } = cfg || {};
    const pt = Array.from({ length: 16 }, () => ({ v: 0, f: null, last: -1 }));
    (cfg && cfg.resident || [[0, 5], [1, 2], [3, 7], [4, 0], [7, 3], [9, 6]]).forEach(([p, f]) => { pt[p] = { v: 1, f, last: -1 }; });
    let tlb = []; const out = []; let t = 0;
    addrs.forEach(a => {
      t++;
      const page = a >> pageBits, off = a & ((1 << pageBits) - 1);
      const te = tlb.find(e => e.p === page), ev = { a, page, off, tlbHit: !!te, fault: false, victim: null, ns: tlbNs };
      if (te) { te.t = t; ev.frame = te.f; }
      else {
        ev.ns += memNs;                                  // page-table access in memory
        if (!pt[page].v) {
          ev.fault = true; ev.ns += faultNs;
          const used = pt.map(e => e.v && e.f);
          let f = [...Array(frames).keys()].find(x => !used.includes(x));
          if (f === undefined) { const vp = pt.reduce((b, e, k) => (e.v && (b < 0 || e.last < pt[b].last) ? k : b), -1); f = pt[vp].f; pt[vp] = { v: 0, f: null, last: -1 }; ev.victim = vp; tlb = tlb.filter(e => e.p !== vp); }
          pt[page] = { v: 1, f, last: t };
        }
        ev.frame = pt[page].f;
        tlb.push({ p: page, f: ev.frame, t });
        if (tlb.length > tlbSize) { tlb.sort((x, y) => x.t - y.t); ev.tlbEvict = tlb.shift().p; }
      }
      ev.ns += memNs;                                    // the data access itself
      pt[page].last = t;
      ev.pa = (ev.frame << pageBits) | off;
      ev.tlb = tlb.map(e => Object.assign({}, e)); ev.pt = pt.map(e => Object.assign({}, e));
      out.push(ev);
    });
    return { out, pageBits };
  }
  const eat = (h, tlb, mem) => h * (tlb + mem) + (1 - h) * (tlb + 2 * mem);
  const presets = {
    text: { name: 'Classic 20 references', refs: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1], n: 3 },
    belady: { name: 'Belady’s anomaly', refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], n: 3 },
    loop: { name: 'Loop bigger than memory', refs: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5], n: 4 },
    local: { name: 'Good locality', refs: [1, 1, 2, 1, 2, 3, 2, 3, 3, 4, 3, 4, 4, 5, 4, 5], n: 3 }
  };
  const addrs = [0x1A2C, 0x1F00, 0x3004, 0x2ABC, 0x1004, 0x2010, 0x5FFF, 0x3FF0, 0x6123, 0x2F00];
  VCS.vm = { ALGS, replace, curve, mmu, eat, presets, addrs };

  VCS.defineTopic('virtual-memory', {
    tagline: 'Every process believes it owns a huge, private memory. <b>Paging</b> maps its virtual pages onto real frames through page tables and a TLB — and when RAM is full, a <b>page-replacement</b> policy decides what to evict.',
    A: {
      what: 'Virtual memory separates the addresses a program uses (logical/virtual) from physical RAM. Memory is divided into fixed-size pages (virtual) and frames (physical); a per-process page table maps page → frame, with a valid bit. The MMU translates every access, using a TLB to cache recent translations. Pages not in RAM are loaded on demand from disk (page fault); if no frame is free, a replacement algorithm (FIFO, LRU, OPT, Clock) picks a victim.',
      why: 'It isolates processes, lets programs larger than RAM run, avoids external fragmentation, allows sharing (libraries, copy-on-write) and makes loading lazy. Its cost — translation and page faults — is kept small by the TLB and good replacement.',
      problem: 'Giving many processes large, protected address spaces with limited physical memory, while keeping most accesses as fast as plain RAM.',
      where: 'Every modern OS and CPU (x86-64 four/five-level page tables, ARM, RISC-V Sv39), memory-mapped files, swap, databases’ buffer pools (same replacement ideas), hypervisors (nested paging).',
      happens: 'CPU issues a virtual address → split into page number and offset → TLB lookup; on a hit, frame + offset = physical address → on a miss, walk the page table → if valid, fill the TLB → if invalid, page fault: the OS finds a free frame (or evicts a victim, writing it back if dirty), reads the page from disk, updates the table and restarts the instruction.',
      model: '<b>A hotel with a reception book:</b> guests (pages) know only their booking number; reception (the MMU) looks up which room (frame) they are in. A sticky note of recent lookups (TLB) saves opening the book. When the hotel is full, someone must check out (replacement).',
      outcomes: ['Split a logical address into page number and offset and translate it.', 'Explain the page table, valid bit, TLB and page fault handling.', 'Compute effective access time with a TLB and with page faults.', 'Trace FIFO, LRU, OPT and Clock replacement and count faults.', 'Explain Belady’s anomaly, thrashing and the working-set model.']
    },
    B: {
      title: 'The tiny desk and the huge archive',
      story: 'A researcher works at a desk that holds three folders; the archive holds hundreds. Every folder has a shelf number, but the researcher just asks for “folder 7” — the clerk knows where it is. When the desk is full and a new folder is needed, one must go back. Sending back whichever arrived first (FIFO) sometimes returns the folder needed next. Sending back the one untouched for longest (LRU) is usually better. The perfect choice — the one not needed for the longest time — requires knowing the future (OPT).',
      life: [['📁', 'Folder', 'Page.'], ['🗄️', 'Slot on the desk', 'Frame.'], ['📒', 'Clerk’s index', 'Page table.'], ['📝', 'Sticky note of recent look-ups', 'TLB.'], ['🚶', 'Fetching from the archive', 'Page fault (disk I/O).']],
      tech: [['Page / frame', 'Fixed-size blocks (4 KB typical)', 'Virtual / physical.'], ['Page table entry', 'Frame number + valid, dirty, reference, protection bits', 'One per page.'], ['TLB', 'Small cache of translations', '~64–2048 entries.'], ['Page fault', 'Access to a non-resident page', 'Handled by the OS.'], ['Replacement', 'Choose a victim frame', 'FIFO, LRU, OPT, Clock.']],
      map: [['Desk too small for the current project', 'Thrashing', 'More time fetching than working.'], ['Fetching only when needed', 'Demand paging', 'Lazy loading.'], ['The folders used this week', 'Working set', 'Should fit in memory.']],
      reality: 'A page fault that reads from an SSD costs ~50–100 µs; a RAM access ~100 ns. One fault per 10 000 accesses already doubles effective access time.'
    },
    C: {
      intro: 'Address translation with a TLB.',
      math: `<div class="formula">page = ⌊address / page size⌋ &nbsp;&nbsp; offset = address mod page size &nbsp;&nbsp; physical = frame × page size + offset</div>
        <div class="formula" style="font-size:1rem">EAT (TLB) = h(t<sub>TLB</sub> + t<sub>mem</sub>) + (1 − h)(t<sub>TLB</sub> + 2t<sub>mem</sub>) &nbsp;&nbsp; EAT (faults) = (1 − p)·t<sub>mem</sub> + p·t<sub>fault</sub></div>`,
      diagram: {
        w: 1100, h: 250, title: 'Paged address translation', desc: 'The CPU issues a logical address split into page number and offset. The TLB is checked first; a hit gives the frame number immediately. A miss walks the page table in memory; a valid entry gives the frame and refills the TLB; an invalid entry raises a page fault, handled by the OS which loads the page from disk, possibly evicting a victim. The frame number concatenated with the offset forms the physical address.',
        nodes: [['cpu', 20, 95, 130, 60, 'CPU', 'page | offset', 'slate'], ['tlb', 200, 95, 150, 60, 'TLB', 'recent page→frame', 'green'], ['pt', 420, 165, 160, 60, 'Page table', 'in memory', 'blue'], ['pf', 650, 165, 170, 60, 'Page fault', 'OS: load from disk', 'red'], ['disk', 900, 165, 170, 60, 'Disk / swap', 'evict victim', 'slate'], ['pa', 650, 30, 170, 60, 'Physical address', 'frame | offset', 'purple'], ['ram', 900, 30, 170, 60, 'RAM', 'data', 'amber']],
        edges: [['cpu', 'tlb', 'page'], ['tlb', 'pa', 'hit', { via: [[275, 60]] }], ['tlb', 'pt', 'miss'], ['pt', 'pa', 'valid'], ['pt', 'pf', 'invalid'], ['pf', 'disk', ''], ['disk', 'pt', 'update', { via: [[985, 240], [500, 240]] }], ['pa', 'ram', '']]
      },
      legend: [['green', 'TLB hit: no page-table access'], ['red', 'Page fault: millions of cycles']]
    },
    D: {
      intro: '<b>Page replacement</b>: each column is one reference; the cells show what is in each frame afterwards (red = fault, outlined = replaced). Choose an algorithm and the number of frames; the final step plots faults against frames for all algorithms. <b>Address translation</b>: follow 16-bit addresses through a 2-entry TLB and a 16-entry page table with 4 KB pages.',
      whatif: 'Load “Belady’s anomaly” with FIFO: 3 frames give 9 faults, but 4 frames give 10 — more memory, more faults. LRU and OPT never do this (they are stack algorithms). Load “Loop bigger than memory” with LRU and 4 frames: every reference faults, because LRU evicts exactly the page needed next.',
      reality: 'Real systems approximate LRU with reference bits (Clock and its variants) because exact LRU would need a timestamp update on every memory access.'
    },
    E: [
      ['Split the address', 'High bits = page number, low bits = offset (page size = 2^offset bits).', 'Pages are the unit of mapping.', 'MMU', 'Virtual address', 'Page, offset', 'TLB lookup.'],
      ['TLB lookup', 'Search the TLB (associative) for the page.', 'A hit avoids a memory access for translation.', 'TLB', 'Page number', 'Frame or miss', 'Page table if miss.'],
      ['Page-table walk', 'Index the page table; check the valid bit.', 'Authoritative mapping.', 'MMU (hardware walker)', 'Page number', 'Frame or fault', 'Fill TLB or fault.'],
      ['Page fault', 'Trap to the OS: find a free frame or choose a victim (write back if dirty), read the page from disk, update the table.', 'Brings the page in on demand.', 'OS', 'Faulting page', 'Resident page', 'Restart instruction.'],
      ['Choose a victim', 'FIFO (oldest), LRU (least recently used), OPT (used furthest in future), Clock (reference bits).', 'Fewer future faults.', 'Replacement policy', 'Frames, history', 'Victim', 'Load new page.'],
      ['Form the physical address', 'frame × page size + offset; access RAM.', 'The actual memory access.', 'MMU', 'Frame, offset', 'Physical address', 'Next access.']
    ],
    F: [
      { term: 'Paging', alias: ['page', 'frame', 'page size', 'logical address', 'virtual address'], def: 'Dividing virtual memory into pages and physical memory into equal-sized frames, mapped by a page table.', purpose: 'No external fragmentation; flexible placement.', how: 'Address = page | offset.', example: '16-bit address, 4 KB pages → 4-bit page, 12-bit offset.', related: 'Page table', deep: '<p>Internal fragmentation: on average half a page per process is wasted.</p>' },
      { term: 'Page table', alias: ['page table entry', 'pte', 'valid bit', 'dirty bit', 'multi-level page table', 'inverted page table'], def: 'Per-process array mapping page numbers to frame numbers plus status bits.', purpose: 'Translation and protection.', how: 'Multi-level or hashed/inverted tables for large spaces.', example: 'x86-64 uses 4 levels of 512-entry tables.', related: 'TLB', deep: '<p>A flat table for 48-bit addresses with 4 KB pages would need 2³⁶ entries — hence multi-level tables.</p>' },
      { term: 'TLB', alias: ['translation lookaside buffer', 'tlb hit', 'tlb miss', 'effective access time', 'eat'], def: 'A small associative cache of recent page→frame translations.', purpose: 'Avoid a page-table memory access on most accesses.', how: 'Hit → frame immediately; miss → walk and refill.', example: '98% hit, 20 ns TLB, 100 ns memory → EAT 122 ns.', related: 'Cache memory', deep: '<p>TLBs are flushed or tagged with address-space IDs on context switches.</p>' },
      { term: 'Page fault', alias: ['demand paging', 'pure demand paging', 'major fault', 'minor fault'], def: 'A trap raised when an accessed page is not resident.', purpose: 'Load pages lazily.', how: 'OS reads the page, updates the table, restarts the instruction.', example: 'First touch of a new heap page.', related: 'Replacement', deep: '<p>Minor faults need no disk I/O (page already in memory, e.g. shared library).</p>' },
      { term: 'FIFO and Belady’s anomaly', alias: ['fifo replacement', 'belady anomaly', 'beladys anomaly'], def: 'FIFO evicts the oldest loaded page; for some reference strings it faults more with more frames.', purpose: 'Simple baseline; shows why stack algorithms matter.', how: 'Queue of loaded pages.', example: '1,2,3,4,1,2,5,1,2,3,4,5: 9 faults with 3 frames, 10 with 4.', related: 'LRU', deep: '<p>LRU and OPT are stack algorithms: the pages in n frames are always a subset of those in n + 1, so they cannot show the anomaly.</p>' },
      { term: 'LRU and OPT', alias: ['least recently used', 'optimal replacement', 'belady optimal', 'min'], def: 'LRU evicts the page unused for the longest time; OPT evicts the page whose next use is furthest away.', purpose: 'OPT is the lower bound; LRU approximates it using the past.', how: 'LRU: timestamps or a stack; OPT: needs the future (offline).', example: 'Classic string, 3 frames: OPT 9, LRU 12, FIFO 15.', related: 'Clock', deep: '<p>OPT is used to evaluate other algorithms in simulations.</p>' },
      { term: 'Clock (second chance)', alias: ['clock algorithm', 'second chance', 'reference bit', 'nru'], def: 'Frames form a circle with a hand; a page with reference bit 1 gets a second chance (bit cleared), the first with bit 0 is evicted.', purpose: 'Cheap approximation of LRU.', how: 'Hardware sets the reference bit on access.', example: 'Enhanced clock also prefers clean pages (dirty bit).', related: 'LRU', deep: '<p>If all bits are 1 it degenerates to FIFO.</p>' },
      { term: 'Thrashing and working set', alias: ['thrashing', 'working set', 'page fault frequency', 'locality'], def: 'Thrashing: the system spends most of its time paging because processes’ working sets do not fit. Working set: pages referenced in the last Δ references.', purpose: 'Decide how many frames a process needs.', how: 'Allocate ≥ working-set size or suspend processes; control fault rate.', example: 'Too many processes → CPU utilisation collapses.', related: 'Locality', deep: '<p>Adding processes raises utilisation until thrashing sets in, then it falls sharply.</p>' }
    ],
    G: function () {
      const V = VCS.vm, refs = presets.text.refs, run = a => V.replace(refs, 3, a);
      const row = r => r.steps.map(s => (s.hit ? '·' : s.p)).join(' ');
      const b3 = V.replace(presets.belady.refs, 3, 'FIFO').faults, b4 = V.replace(presets.belady.refs, 4, 'FIFO').faults;
      const M = V.mmu([0x1A2C, 0x2ABC]).out;
      return {
        intro: 'Reference string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames. Then 16-bit addresses with 4 KB pages.',
        steps: [
          ['FIFO', `<div class="calc">faults on: ${row(run('FIFO'))}\n= <span class="hl">${run('FIFO').faults} faults</span></div>`],
          ['LRU', `<div class="calc">faults on: ${row(run('LRU'))}\n= <span class="hl">${run('LRU').faults} faults</span></div>`],
          ['OPT', `<div class="calc">faults on: ${row(run('OPT'))}\n= <span class="hl">${run('OPT').faults} faults</span> (the minimum possible)</div>`],
          ['Belady’s anomaly (FIFO)', `<div class="calc">1 2 3 4 1 2 5 1 2 3 4 5\n3 frames → ${b3} faults, 4 frames → ${b4} faults</div>`],
          ['Address translation', `<div class="calc">0x1A2C → page 0x1, offset 0xA2C → frame ${M[0].frame} → physical 0x${M[0].pa.toString(16).toUpperCase()}\n0x2ABC → page 0x2 not resident → page fault → frame ${M[1].frame} → 0x${M[1].pa.toString(16).toUpperCase()}</div>`],
          ['Effective access time', `<div class="calc">TLB 10 ns, memory 100 ns, hit ratio 0.8:\n0.8 × 110 + 0.2 × 210 = ${V.eat(0.8, 10, 100)} ns</div>`]
        ],
        result: `<p>FIFO <b>${run('FIFO').faults}</b>, LRU <b>${run('LRU').faults}</b>, OPT <b>${run('OPT').faults}</b> faults. FIFO also shows Belady’s anomaly: ${b3} faults with 3 frames but ${b4} with 4.</p>`,
        interpret: 'OPT is the benchmark nobody can implement; LRU gets close by assuming the recent past predicts the near future (locality). FIFO ignores usage, so it can evict a heavily used page just because it arrived early.',
        tryit: ['32-bit addresses, 4 KB pages, 4-byte page-table entries. How big is a single-level page table?', '<p>2³² / 2¹² = 2²⁰ entries × 4 B = <b>4 MB per process</b> — why multi-level tables are used.</p>']
      };
    },
    H: {
      tables: [{ title: 'Replacement algorithms', head: ['Algorithm', 'Evicts', 'Needs', 'Belady anomaly', 'Practical'], rows: [['FIFO', 'Oldest loaded', 'Queue', 'Yes', 'Simple, poor'], ['OPT', 'Next used furthest away', 'Future knowledge', 'No', 'Benchmark only'], ['LRU', 'Least recently used', 'Timestamp/stack per access', 'No', 'Expensive exactly'], ['Clock', 'First with reference bit 0', 'Reference bit', 'Possible', 'Used in real OSes'], ['LFU / MFU', 'Least / most frequently used', 'Counters', 'Possible', 'Rare']] },
        { title: 'Paging terms', head: ['Term', 'Meaning', 'Typical size'], rows: [['Page / frame', 'Unit of mapping', '4 KB (also 2 MB, 1 GB huge pages)'], ['TLB', 'Translation cache', '64–2048 entries'], ['Page-table levels', 'Tree of tables', '4 (x86-64), 3 (Sv39)'], ['Page fault service', 'Disk read + bookkeeping', '~0.1 ms (SSD) – 10 ms (HDD)']] }],
      choose: { options: ['LRU / Clock', 'FIFO', 'Add memory / reduce load'], questions: [['Does the workload have strong temporal locality?', [3, 0, 0], [0, 1, 1], 'Recency predicts reuse.'], ['Is simplicity more important than fault rate (tiny embedded system)?', [0, 3, 0], [1, 0, 1], 'FIFO is trivial.'], ['Is the fault rate high whatever the algorithm (thrashing)?', [0, 0, 3], [1, 1, 0], 'Working sets do not fit.']] }
    },
    I: {
      adv: [['Isolation and protection', 'Each process has its own space.'], ['Programs larger than RAM', 'Demand paging.'], ['No external fragmentation', 'Any frame fits any page.'], ['Sharing', 'Shared libraries, copy-on-write fork.']],
      dis: [['Translation overhead', 'TLB misses cost page walks.'], ['Page faults are slow', 'Disk is ~10⁵× slower than RAM.'], ['Page-table memory', 'Large address spaces.'], ['Thrashing', 'Over-commitment collapses performance.']],
      lim: [['Internal fragmentation', 'Half a page per region on average.'], ['Real-time systems', 'Faults make timing unpredictable.'], ['LRU cost', 'Only approximated.']],
      apps: [['All modern OSes', 'Process memory.'], ['mmap', 'Files as memory.'], ['Databases', 'Buffer-pool replacement.'], ['Virtual machines', 'Nested page tables.']]
    },
    J: {
      defs: [['Page fault', `Trap when ${kw('an accessed page is not in memory')}.`], ['TLB', `A ${kw('cache of recent page-to-frame translations')}.`], ['Belady’s anomaly', `${kw('More frames, more faults')} — possible with FIFO.`]],
      two: [['Why is OPT not implementable?', `<p>It needs ${kw('future references')}.</p>`], ['What causes thrashing?', `<p>${kw('Working sets exceed available frames')}, so pages are evicted and re-fetched constantly.</p>`], ['What does the dirty bit save?', `<p>Clean victims ${kw('need no write-back')} to disk.</p>`]],
      five: [['Trace FIFO, LRU and OPT for a reference string with 3 frames.', '<p>Section G: 15, 12, 9 faults.</p>'], ['Explain address translation with a TLB and compute EAT.', '<p>Split → TLB → page table → fault path → physical address; EAT = h(t + m) + (1 − h)(t + 2m).</p>']],
      ten: [['Discuss virtual memory: paging, page tables, TLB, demand paging, replacement algorithms and thrashing, with examples.', '<p>Motivation → paging and address split → page table and bits → TLB and EAT → page-fault handling → FIFO/OPT/LRU/Clock traces → Belady → working set and thrashing → conclusion.</p>']],
      numerical: [['TLB 20 ns, memory 100 ns, hit ratio 98%. EAT?', `<div class="calc">0.98 × 120 + 0.02 × 220 = <span class="hl">${VCS.fmt(VCS.vm.eat(0.98, 20, 100), 1)} ns</span></div>`], ['Memory 100 ns, fault service 8 ms. Fault rate p for EAT ≤ 110 ns?', '<div class="calc">100 + p × 8 000 000 ≤ 110 → p ≤ <span class="hl">1.25 × 10⁻⁶</span> (one fault per 800 000 accesses)</div>']],
      marks: '<ul class="mb-0"><li>Address split and translation: 2.</li><li>Correct replacement traces: 4.</li><li>Fault counts / comparison: 2.</li><li>EAT or Belady explanation: 2.</li></ul>',
      keywords: ['page', 'frame', 'page table', 'valid bit', 'TLB', 'page fault', 'demand paging', 'FIFO', 'LRU', 'OPT', 'Clock', 'Belady', 'thrashing', 'working set', 'EAT']
    },
    K: [
      { t: 'num', q: '16-bit addresses with 4 KB pages: how many offset bits?', a: 12, tol: 0, why: '4 KB = 2¹².' },
      { t: 'mcq', q: 'Which algorithm can suffer Belady’s anomaly?', o: ['OPT', 'LRU', 'FIFO', 'None'], a: 2, why: 'FIFO is not a stack algorithm.', no: ['Stack algorithm.', 'Stack algorithm.', null, 'FIFO does.'] },
      { t: 'tf', q: 'True or false: a TLB miss always means a page fault.', a: false, why: 'The page may be resident; only the translation is missing from the TLB.' },
      { t: 'fill', q: 'Excessive paging that leaves the CPU mostly idle is called ____.', a: ['thrashing'], why: 'Thrashing.' },
      { t: 'num', q: 'Page size 1 KB. Logical address 3100 → page number?', a: 3, tol: 0, why: '3100 / 1024 = 3 remainder 28.' },
      { t: 'scn', q: 'A server’s CPU utilisation drops as more processes are started and the disk is always busy. Best action?', o: ['Start more processes', 'Reduce the multiprogramming level or add RAM', 'Switch to FIFO replacement', 'Increase the time quantum'], a: 1, why: 'Thrashing: working sets do not fit.', no: ['Makes it worse.', null, 'Worse fault rate.', 'Unrelated.'] },
      { t: 'mcq', q: 'OPT replaces the page that…', o: ['Was loaded first', 'Was used least recently', 'Will not be used for the longest time', 'Is used least often'], a: 2, why: 'Furthest next use.', no: ['FIFO.', 'LRU.', null, 'LFU.'] },
      { t: 'num', q: 'TLB 10 ns, memory 100 ns, hit ratio 0.8. Effective access time (ns)?', a: 130, tol: 0.01, why: '0.8 × 110 + 0.2 × 210 = 130.' },
      { t: 'order', q: 'Order page-fault handling.', o: ['MMU finds the valid bit clear and traps', 'OS chooses a free frame or a victim', 'Victim written back if dirty', 'Page read from disk into the frame', 'Page table updated and instruction restarted'], why: 'Fault service routine.' },
      { t: 'match', q: 'Match the bit to its use.', o: [['Valid bit', 'Page is resident'], ['Dirty bit', 'Needs write-back on eviction'], ['Reference bit', 'Clock / second chance'], ['Protection bits', 'Read/write/execute permission']], why: 'PTE bits.' },
      { t: 'mcq', q: 'Classic string 7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1 with 3 frames under LRU gives how many faults?', o: ['9', '12', '15', '20'], a: 1, why: 'LRU: 12 (OPT 9, FIFO 15).', no: ['OPT.', null, 'FIFO.', 'Every reference.'] }
    ],
    L: { scenario: 'A classmate asks why their laptop with 8 GB of RAM can run programs that together use more than 8 GB, and why it gets very slow when they open too many.', model: '<p>“Each program sees its own big address space made of small <b>pages</b>. The operating system keeps only the pages actually being used in RAM and leaves the rest on the SSD; a table per program records where each page currently is. When a program touches a page that is not in RAM, the CPU raises a <b>page fault</b> and the OS fetches it — usually unnoticed. When RAM is full, the OS sends back a page that has not been used recently. That is fine while each program’s active pages fit. Open too many and they keep evicting each other’s active pages; the computer spends its time shuffling pages to and from the SSD instead of working — <b>thrashing</b> — and everything crawls.”</p>', checklist: ['Pages and page table', 'Only used pages in RAM', 'Page fault fetches from disk', 'Evict least recently used', 'Working sets must fit', 'Thrashing'] },
    M: {
      myths: [['Virtual memory means swap space.', 'It means address translation; swap is only one use.', ''], ['More RAM always fixes slowness.', 'Only if the system was paging.', ''], ['LRU is optimal.', 'OPT is; LRU approximates it.', ''], ['A TLB miss is a page fault.', 'It is just a translation-cache miss.', ''], ['More frames always mean fewer faults.', 'Not for FIFO (Belady).', '']],
      sheet: { def: 'Paging maps virtual pages to physical frames via page tables (cached by the TLB); missing pages fault in from disk and replacement picks victims.', flow: 'VA → page|offset → TLB → page table → (fault: victim, disk) → frame|offset', points: ['offset bits = log₂(page size).', 'EAT = h(t + m) + (1 − h)(t + 2m).', 'OPT ≤ LRU ≤ FIFO faults (usually).', 'FIFO: Belady’s anomaly.', 'Thrashing when working sets > frames.'], keywords: ['page table', 'TLB', 'page fault', 'LRU', 'Belady'], formula: 'PA = frame × size + offset' }
    }
  });
})();
