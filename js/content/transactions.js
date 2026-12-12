/* VisualCS content — Transactions, Serializability & 2PL (sections A–M). Simulation: js/viz/transactions.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Schedule engine: parse, conflicts, precedence graph, recoverability, 2PL lock manager with deadlock detection ---- */
  const opStr = o => (o.op === 'C' || o.op === 'A' ? `${o.op}${o.t}` : `${o.op}${o.t}(${o.x})`);
  function parse(src) {
    const ops = [], errs = [];
    String(src).split(/[\s,;]+/).filter(Boolean).forEach(tok => {
      const m = /^([rwca])(\d)(?:\(([a-z]\w*)\))?$/i.exec(tok);
      if (!m) { errs.push(`cannot read “${tok}” — use R1(A), W2(B), C1 or A1`); return; }
      const op = m[1].toUpperCase(), t = +m[2], x = m[3] ? m[3].toUpperCase() : null;
      if ((op === 'R' || op === 'W') && !x) { errs.push(`“${tok}” needs a data item, e.g. ${op}${t}(A)`); return; }
      if ((op === 'C' || op === 'A') && x) { errs.push(`“${tok}”: commit/abort take no item`); return; }
      if (ops.some(o => o.t === t && (o.op === 'C' || o.op === 'A'))) { errs.push(`T${t} has already finished before “${tok}”`); return; }
      ops.push({ op, t, x, i: ops.length });
    });
    return { ops, errs };
  }
  const txns = ops => [...new Set(ops.map(o => o.t))].sort((a, b) => a - b);
  const conflict = (a, b) => a.t !== b.t && a.x && a.x === b.x && (a.op === 'W' || b.op === 'W');
  function precedence(ops) {
    const aborted = new Set(ops.filter(o => o.op === 'A').map(o => o.t));
    const live = ops.filter(o => !aborted.has(o.t));
    const pairs = [], edges = [];
    live.forEach((b, j) => live.slice(0, j).forEach(a => {
      if (!conflict(a, b)) return;
      pairs.push([a, b]);
      let e = edges.find(e => e.from === a.t && e.to === b.t);
      if (!e) edges.push(e = { from: a.t, to: b.t, why: [] });
      e.why.push(`${opStr(a)} < ${opStr(b)}`);
    }));
    const T = txns(live), adj = Object.fromEntries(T.map(t => [t, edges.filter(e => e.from === t).map(e => e.to)]));
    // cycle detection (DFS, returns one cycle)
    let cycle = null; const state = {}, stack = [];
    const dfs = u => { state[u] = 1; stack.push(u); for (const v of adj[u]) { if (cycle) return; if (state[v] === 1) { cycle = stack.slice(stack.indexOf(v)).concat(v); return; } if (!state[v]) dfs(v); } stack.pop(); state[u] = 2; };
    T.forEach(t => { if (!state[t] && !cycle) dfs(t); });
    // topological order (Kahn, smallest id first) when acyclic
    let order = null;
    if (!cycle) {
      const indeg = Object.fromEntries(T.map(t => [t, 0])); edges.forEach(e => indeg[e.to]++);
      order = []; const q = T.filter(t => !indeg[t]);
      while (q.length) { q.sort((a, b) => a - b); const u = q.shift(); order.push(u); adj[u].forEach(v => { if (!--indeg[v]) q.push(v); }); }
    }
    return { pairs, edges, cycle, order, serializable: !cycle, txns: T, aborted: [...aborted] };
  }
  function recoverability(ops) {
    const fin = {}; ops.forEach(o => { if (o.op === 'C' || o.op === 'A') fin[o.t] = { op: o.op, i: o.i }; });
    const reads = [], issues = { recoverable: [], aca: [], strict: [] };
    const lastW = {}; // item → last write op (by a txn not yet aborted at that point)
    ops.forEach(o => {
      if (o.op === 'A') Object.keys(lastW).forEach(x => { if (lastW[x] && lastW[x].t === o.t) lastW[x] = null; });
      if (!o.x) return;
      const w = lastW[o.x];
      if (w && w.t !== o.t) {
        const wDone = fin[w.t] && fin[w.t].i < o.i;
        if (!wDone) issues.strict.push(`${opStr(o)} touches ${o.x} written by uncommitted T${w.t}`);
        if (o.op === 'R') {
          reads.push({ r: o, w });
          if (!wDone) issues.aca.push(`${opStr(o)} reads ${o.x} written by uncommitted T${w.t} (dirty read)`);
          const rc = fin[o.t], wc = fin[w.t];
          if (rc && rc.op === 'C' && (!wc || wc.op === 'A' || wc.i > rc.i)) issues.recoverable.push(`T${o.t} commits after reading from T${w.t}, which ${!wc ? 'never commits' : wc.op === 'A' ? 'aborts' : 'commits later'}`);
        }
      }
      if (o.op === 'W') lastW[o.x] = o;
    });
    const recoverable = !issues.recoverable.length, aca = recoverable && !issues.aca.length, strict = aca && !issues.strict.length;
    return { reads, issues, recoverable, aca, strict, cls: strict ? 'strict' : aca ? 'cascadeless (ACA)' : recoverable ? 'recoverable' : 'not recoverable' };
  }
  /* Two-phase locking. strict: hold every lock until commit/abort. basic: release a lock once the transaction has
     acquired all the locks it will ever need (its lock point) and will not use that item again. */
  function twoPL(ops, opt) {
    const strict = !opt || opt.strict !== false;
    const prog = {}; ops.forEach(o => (prog[o.t] = prog[o.t] || []).push(o));
    const locks = {};                       // item → { mode:'S'|'X', holders:Set }
    const waiting = [];                     // [{ t, op, on:[txns] }]
    const done = {}, pos = {}, aborted = new Set(), committed = new Set();
    txns(ops).forEach(t => { pos[t] = 0; });
    const out = [], log = [];
    const snap = (kind, t, msg, op) => log.push({ kind, t, msg, op, out: out.slice(), locks: Object.fromEntries(Object.entries(locks).filter(([, l]) => l.holders.size).map(([x, l]) => [x, { mode: l.mode, holders: [...l.holders] }])), waits: waiting.map(w => ({ t: w.t, op: w.op, on: w.on.slice() })) });
    const needs = o => (o.op === 'R' ? 'S' : o.op === 'W' ? 'X' : null);
    function blockers(o) {
      const l = locks[o.x]; if (!l || !l.holders.size) return [];
      const others = [...l.holders].filter(h => h !== o.t);
      if (!others.length) return [];
      if (needs(o) === 'S' && l.mode === 'S') return [];
      return others;
    }
    function grant(o) {
      const l = locks[o.x] || (locks[o.x] = { mode: 'S', holders: new Set() });
      const had = l.holders.has(o.t) ? l.mode : null;
      if (needs(o) === 'X') l.mode = 'X';
      else if (!l.holders.size) l.mode = 'S';
      l.holders.add(o.t);
      return had === needs(o) || had === 'X' ? null : had === 'S' ? 'upgrade S→X' : `${needs(o)}-lock`;
    }
    function release(t, items) {
      const freed = [];
      Object.entries(locks).forEach(([x, l]) => { if (l.holders.has(t) && (!items || items.includes(x))) { l.holders.delete(t); freed.push(x); } });
      return freed;
    }
    function shrink(t) {                    // basic 2PL early release
      if (strict) return [];
      const rest = prog[t].slice(pos[t]);
      const all = prog[t].filter(o => o.x), held = x => locks[x] && locks[x].holders.has(t);
      const lockPoint = all.every(o => held(o.x) && (needs(o) === 'S' || locks[o.x].mode === 'X'));
      if (!lockPoint) return [];
      const free = Object.keys(locks).filter(x => held(x) && !rest.some(o => o.x === x));
      return release(t, free);
    }
    function deadlock() {
      const adj = {}; waiting.forEach(w => { adj[w.t] = w.on; });
      for (const s of Object.keys(adj).map(Number)) {
        const path = [s], seen = new Set([s]);
        const go = u => { for (const v of adj[u] || []) { if (v === s) return true; if (!seen.has(v)) { seen.add(v); path.push(v); if (go(v)) return true; path.pop(); } } return false; };
        if (go(s)) return path;
      }
      return null;
    }
    function abort(t, why) {
      const freed = release(t); aborted.add(t);
      for (let k = waiting.length - 1; k >= 0; k--) if (waiting[k].t === t) waiting.splice(k, 1);
      out.push({ op: 'A', t, i: -1 });
      snap('abort', t, `${why} T${t} is rolled back and releases ${freed.length ? freed.join(', ') : 'nothing'}.`, { op: 'A', t });
    }
    function exec(o) {
      if (o.op === 'C' || o.op === 'A') {
        const freed = release(o.t); out.push(o); pos[o.t]++;
        (o.op === 'C' ? committed : aborted).add(o.t);
        snap(o.op === 'C' ? 'commit' : 'abort', o.t, `${opStr(o)}: T${o.t} ${o.op === 'C' ? 'commits' : 'aborts'} and releases ${freed.length ? 'its locks on ' + freed.join(', ') : 'no locks'}${strict && o.op === 'C' ? ' — strict 2PL held them until now' : ''}.`, o);
        return true;
      }
      const b = blockers(o);
      if (b.length) return b;
      const g = grant(o); out.push(o); pos[o.t]++;
      const freed = shrink(o.t);
      snap('exec', o.t, `${opStr(o)} ${g ? `acquires ${g === 'upgrade S→X' ? 'an upgrade S→X' : `a ${g}`} on ${o.x} and ` : ''}executes.${freed.length ? ` T${o.t} has passed its lock point, so basic 2PL releases ${freed.join(', ')} early (shrinking phase).` : ''}`, o);
      return true;
    }
    function tryWaiters() {
      let progress = true;
      while (progress) {
        progress = false;
        for (let k = 0; k < waiting.length; k++) {
          const w = waiting[k];
          if (aborted.has(w.t)) { waiting.splice(k, 1); progress = true; break; }
          const r = exec(w.op);
          if (r === true) { waiting.splice(k, 1); log[log.length - 1].msg = `Lock on ${w.op.x || '—'} is now free: ${log[log.length - 1].msg}`; log[log.length - 1].kind = 'resume'; drainBacklog(w.t); progress = true; break; }
          w.on = r;
        }
      }
    }
    const backlog = {};
    function drainBacklog(t) {
      while ((backlog[t] || []).length && !waiting.some(w => w.t === t) && !aborted.has(t)) {
        const o = backlog[t].shift(); const r = exec(o);
        if (r !== true) { waiting.push({ t, op: o, on: r }); snap('block', t, `${opStr(o)} must wait: ${o.x} is locked by ${r.map(x => 'T' + x).join(', ')} (${locks[o.x].mode}).`, o); checkDeadlock(); }
      }
    }
    function checkDeadlock() {
      const cyc = deadlock();
      if (!cyc) return;
      const victim = Math.max(...cyc);
      snap('deadlock', victim, `Deadlock! Wait-for cycle ${cyc.map(x => 'T' + x).join(' → ')} → T${cyc[0]}. The youngest transaction, T${victim}, is chosen as the victim.`, null);
      abort(victim, 'Deadlock victim:'); backlog[victim] = [];
      tryWaiters();
    }
    snap('start', 0, `${strict ? 'Strict' : 'Basic'} two-phase locking. Each read needs a shared (S) lock and each write an exclusive (X) lock; S is compatible only with S.`, null);
    ops.forEach(o => {
      if (aborted.has(o.t)) { snap('skip', o.t, `${opStr(o)} is dropped: T${o.t} was rolled back.`, o); return; }
      if (waiting.some(w => w.t === o.t) || (backlog[o.t] || []).length) { (backlog[o.t] = backlog[o.t] || []).push(o); snap('queue', o.t, `${opStr(o)} is queued: T${o.t} is still blocked on an earlier operation.`, o); return; }
      const r = exec(o);
      if (r !== true) { waiting.push({ t: o.t, op: o, on: r }); snap('block', o.t, `${opStr(o)} must wait: ${o.x} is ${locks[o.x].mode}-locked by ${r.map(x => 'T' + x).join(', ')}.`, o); checkDeadlock(); }
      tryWaiters();
    });
    tryWaiters();
    if (waiting.length) snap('stuck', 0, `Still waiting at the end: ${waiting.map(w => opStr(w.op)).join(', ')}.`, null);
    snap('end', 0, `Executed schedule: ${out.map(opStr).join(' ')}.`, null);
    return { log, out, aborted: [...aborted], committed: [...committed] };
  }
  const presets = {
    lost: { name: 'Lost update', src: 'R1(A) R2(A) W1(A) W2(A) C1 C2', note: 'Both transactions read A, then both write it: T1’s update is overwritten.' },
    ok: { name: 'Serializable interleaving', src: 'R1(A) W1(A) R2(A) W2(A) R1(B) W1(B) R2(B) W2(B) C1 C2', note: 'Interleaved, but every conflict goes from T1 to T2 — equivalent to running T1 then T2.' },
    dirty: { name: 'Dirty read + abort', src: 'W1(A) R2(A) W2(B) C2 A1', note: 'T2 reads A written by T1, commits, and then T1 aborts.' },
    unrep: { name: 'Unrepeatable read', src: 'R1(A) R2(A) W2(A) C2 R1(A) C1', note: 'T1 reads A twice and sees two different values.' },
    dead: { name: 'Deadlock', src: 'R1(A) R2(B) W1(B) W2(A) C1 C2', note: 'Each transaction holds the item the other one needs.' },
    three: { name: 'Three transactions', src: 'R1(X) R2(Y) W3(X) R2(X) W1(Y) C1 C2 C3', note: 'Conflicts among three transactions form a cycle.' }
  };
  VCS.txn = { parse, precedence, recoverability, twoPL, presets, opStr, txns, conflict };

  VCS.defineTopic('transactions', {
    tagline: 'A bank transfer is two writes that must happen <b>together or not at all</b>, even while a thousand other transfers run at once. Transactions give you ACID; <b>serializability</b> defines “correct” concurrency; <b>two-phase locking</b> enforces it.',
    A: {
      what: 'A transaction is a unit of work that is Atomic, Consistent, Isolated and Durable. A schedule interleaves the operations of concurrent transactions. It is conflict-serializable if its precedence graph (Ti → Tj when an operation of Ti conflicts with a later one of Tj) has no cycle. Two-phase locking (lock-growing phase, then shrinking phase) guarantees conflict-serializable schedules; strict 2PL also guarantees recoverable, cascade-free schedules, at the cost of blocking and deadlocks.',
      why: 'Without concurrency control, interleaving causes lost updates, dirty reads, unrepeatable reads and inconsistent totals. Without atomicity and durability, a crash halfway through a transfer loses money. Databases must be both concurrent (for throughput) and correct.',
      problem: 'Running many transactions at once while producing the same result as some one-at-a-time order, and surviving aborts and crashes.',
      where: 'Every relational DBMS (PostgreSQL, MySQL InnoDB, Oracle, SQL Server), banking cores, booking systems that must not double-book a slot, and distributed databases.',
      happens: 'BEGIN → reads and writes acquire S/X locks (or versions are created under MVCC) → conflicting requests wait → a wait-for cycle is a deadlock, resolved by aborting a victim → COMMIT writes the log record to disk (durability) and releases locks → on crash, the write-ahead log is used to redo committed work and undo the rest.',
      model: '<b>Library reading room rules:</b> many people may read the same book (shared lock), but to write in it you need it alone (exclusive lock). You collect all the books you need before handing any back (two phases) — and with strict rules you keep them until you leave.',
      outcomes: ['State ACID and the anomalies each isolation level prevents.', 'Find conflicting operations and draw a precedence graph.', 'Decide conflict-serializability and give an equivalent serial order.', 'Classify schedules as recoverable, cascadeless or strict.', 'Trace basic and strict 2PL, including blocking and deadlock detection.']
    },
    B: {
      title: 'Two clerks, one ledger',
      story: 'Two bank clerks each process a deposit to the same account. Both read the balance (1000), each adds their deposit (100 and 50), and each writes their result: 1100, then 1050. One deposit has vanished — a lost update. The fix: a clerk who intends to change the balance must hold the ledger exclusively until done. If clerk A holds the savings ledger and waits for the current-account ledger while clerk B holds current and waits for savings, they wait forever — a deadlock — so the manager sends one of them back to start again.',
      life: [['📒', 'Ledger page', 'Data item.'], ['👀', 'Reading the page while others also read', 'Shared (S) lock.'], ['✍️', 'Writing with the page to yourself', 'Exclusive (X) lock.'], ['🔁', 'Two clerks waiting for each other', 'Deadlock.'], ['📜', 'Carbon copy kept before writing', 'Write-ahead log.']],
      tech: [['Transaction', 'BEGIN … COMMIT/ROLLBACK', 'ACID unit.'], ['Schedule', 'Interleaved operations', 'R, W, C, A.'], ['Conflict', 'Same item, different txns, ≥ 1 write', 'Order matters.'], ['Precedence graph', 'Ti → Tj per conflict', 'Acyclic ⇔ serializable.'], ['2PL', 'Growing then shrinking', 'Guarantees serializability.']],
      map: [['Deposit overwritten', 'Lost update (W–W after R–R)', 'Prevented by X locks.'], ['Reading a draft that is torn up', 'Dirty read + cascading abort', 'Prevented by strict 2PL.'], ['Balance changes between two looks', 'Unrepeatable read', 'Prevented by holding S locks (repeatable read).']],
      reality: 'Most production databases use MVCC (snapshots) for reads plus locks for writes. Their default isolation level (often READ COMMITTED) allows some anomalies for speed; SERIALIZABLE must be requested explicitly.'
    },
    C: {
      intro: 'How a lock-based scheduler decides what runs next.',
      math: `<div class="formula">conflict(o₁, o₂) ⇔ different transactions ∧ same item ∧ at least one is a write</div>
        <div class="formula" style="font-size:1rem">S conflict-serializable ⇔ precedence graph G(S) is acyclic; serial order = topological sort of G(S)</div>
        <div class="formula" style="font-size:1rem">Lock compatibility: S–S ✔ · S–X ✘ · X–X ✘ &nbsp;&nbsp; strict ⊂ cascadeless ⊂ recoverable</div>`,
      diagram: {
        w: 1100, h: 240, title: 'Lock manager decision', desc: 'Each read or write request asks the lock manager for a shared or exclusive lock. If compatible with current holders it is granted and the operation runs; otherwise the transaction waits and an edge is added to the wait-for graph. A cycle in the wait-for graph is a deadlock, resolved by aborting a victim, which releases its locks. Commit releases all locks under strict 2PL.',
        nodes: [['req', 20, 90, 150, 64, 'Request', 'R → S, W → X', 'slate'], ['lm', 220, 90, 160, 64, 'Lock table', 'compatible?', 'blue'], ['run', 440, 20, 150, 60, 'Grant + run', 'growing phase', 'green'], ['wait', 440, 160, 150, 60, 'Wait', 'add wait-for edge', 'amber'], ['dl', 650, 160, 160, 60, 'Cycle?', 'deadlock detection', 'red'], ['ab', 870, 160, 200, 60, 'Abort victim', 'release locks, roll back', 'red'], ['c', 650, 20, 160, 60, 'Commit', 'release all (strict)', 'purple']],
        edges: [['req', 'lm', ''], ['lm', 'run', 'yes'], ['lm', 'wait', 'no'], ['wait', 'dl', ''], ['dl', 'ab', 'yes'], ['run', 'c', 'last op'], ['ab', 'lm', 'retry waiters', { via: [[970, 120], [300, 120]] }]]
      },
      legend: [['green', 'Granted immediately'], ['red', 'Deadlock handling']]
    },
    D: {
      intro: 'Type or pick a schedule like <code>R1(A) W2(A) C1 C2</code>. <b>Conflict analysis</b> steps through each operation, drawing conflict edges in the precedence graph and finally classifying the schedule. <b>Strict 2PL</b> and <b>Basic 2PL</b> feed the same requests to a lock manager: watch S/X locks, waits, deadlock victims and the schedule that actually executes.',
      whatif: 'Run “Lost update” in Conflict analysis: the graph has the cycle T1 ⇄ T2, so it is not serializable. Switch to Strict 2PL: both take S locks on A, both then need X — deadlock — T2 is aborted and T1 finishes alone. Run “Dirty read + abort” under Basic vs Strict 2PL: basic 2PL lets T2 read T1’s uncommitted write once T1 has its locks, so T2’s commit is unrecoverable; strict 2PL makes T2 wait until T1 aborts.',
      reality: 'Transactions here are not restarted after an abort, so each run is short. Real systems restart victims automatically, and many avoid deadlocks with timeouts or wait-die / wound-wait rules.'
    },
    E: [
      ['Begin and read', 'Each read requests an S lock on the item (or reads a snapshot under MVCC).', 'Readers must not see half-done writes.', 'Lock manager', 'R(x)', 'S lock, value', 'Next operation.'],
      ['Write', 'Each write requests an X lock (upgrading S if held); the old value goes to the undo log first.', 'Exclusive access prevents lost updates.', 'Lock manager, log', 'W(x)', 'X lock, log record', 'Next operation.'],
      ['Conflict → wait', 'Incompatible requests wait; the waiter gets an edge to each holder in the wait-for graph.', 'Keeps the conflict order consistent.', 'Lock manager', 'Request', 'Wait-for edge', 'Check for deadlock.'],
      ['Detect deadlock', 'Find a cycle in the wait-for graph; choose a victim (youngest / least work) and roll it back.', 'Otherwise waiting is endless.', 'Deadlock detector', 'Wait-for graph', 'Victim', 'Release its locks.'],
      ['Commit', 'Force the commit log record to disk, then release all locks (strict 2PL).', 'Durability + no dirty reads.', 'Log manager', 'COMMIT', 'Durable result', 'Waiters resume.'],
      ['Verify serializability', 'The executed schedule’s precedence graph is acyclic; its topological order is the equivalent serial order.', 'Proof that concurrency was safe.', 'Theory', 'Schedule', 'Serial order', 'Done.']
    ],
    F: [
      { term: 'ACID', alias: ['atomicity', 'consistency', 'isolation', 'durability'], def: 'Atomicity (all or nothing), Consistency (constraints preserved), Isolation (as if alone), Durability (committed results survive crashes).', purpose: 'The contract a transaction gives.', how: 'Logging (A, D), concurrency control (I), constraints (C).', example: 'Transfer: debit and credit both happen or neither.', related: 'Write-ahead log', deep: '<p>Consistency is partly the application’s responsibility: a transaction must be correct in isolation.</p>' },
      { term: 'Schedule', alias: ['history', 'serial schedule', 'interleaving'], def: 'An ordering of the operations of several transactions that keeps each transaction’s own order.', purpose: 'Object of correctness analysis.', how: 'Notation R1(A), W2(B), C1, A2.', example: 'R1(A) R2(A) W1(A) W2(A) C1 C2.', related: 'Serializability', deep: '<p>A serial schedule runs transactions one after another — always correct, never concurrent.</p>' },
      { term: 'Conflicting operations', alias: ['conflict', 'read-write conflict', 'write-write conflict'], def: 'Two operations from different transactions on the same item where at least one is a write.', purpose: 'Their order determines the result.', how: 'Swapping non-conflicting adjacent operations never changes the result.', example: 'R1(A) and W2(A) conflict; R1(A) and R2(A) do not.', related: 'Precedence graph', deep: '<p>Conflict equivalence = same conflicting pairs in the same order.</p>' },
      { term: 'Conflict serializability', alias: ['serializable', 'precedence graph', 'serialization graph', 'topological sort'], def: 'A schedule is conflict-serializable if it is conflict-equivalent to some serial schedule — iff its precedence graph is acyclic.', purpose: 'Practical correctness test.', how: 'Edge Ti → Tj for each conflict with Ti’s op first; check for cycles.', example: 'Lost-update schedule has T1 ⇄ T2: not serializable.', related: '2PL', deep: '<p>View serializability is broader (blind writes) but NP-complete to test.</p>' },
      { term: 'Recoverability', alias: ['recoverable schedule', 'cascadeless', 'aca', 'cascading abort', 'strict schedule', 'dirty read'], def: 'Recoverable: a transaction commits only after every transaction it read from has committed. Cascadeless: reads only committed data. Strict: no read or write of an item until its last writer finishes.', purpose: 'Make aborts safe.', how: 'Strict 2PL produces strict schedules.', example: 'W1(A) R2(A) C2 A1 is not recoverable.', related: 'Strict 2PL', deep: '<p>Strict ⊂ cascadeless ⊂ recoverable.</p>' },
      { term: 'Two-phase locking', alias: ['2pl', 'growing phase', 'shrinking phase', 'lock point', 'strict 2pl', 'rigorous 2pl'], def: 'A transaction acquires all its locks before releasing any. Strict 2PL holds exclusive (in practice all) locks until commit.', purpose: 'Guarantees conflict-serializability (and strictness).', how: 'Lock manager with S/X compatibility.', example: 'Serial order = order of lock points.', related: 'Deadlock', deep: '<p>2PL is sufficient, not necessary: some serializable schedules are not 2PL schedules.</p>' },
      { term: 'Deadlock', alias: ['wait-for graph', 'victim', 'wait-die', 'wound-wait', 'timeout'], def: 'A cycle of transactions each waiting for a lock held by the next.', purpose: 'The price of locking.', how: 'Detect cycles in the wait-for graph and abort a victim, or prevent with timestamps (wait-die, wound-wait) or timeouts.', example: 'R1(A) R2(B) W1(B) W2(A).', related: '2PL', deep: '<p>Ordering lock acquisition (always A before B) prevents deadlocks in application code.</p>' },
      { term: 'Isolation levels', alias: ['read uncommitted', 'read committed', 'repeatable read', 'serializable', 'phantom', 'mvcc', 'snapshot isolation'], def: 'SQL levels trading anomalies for concurrency: READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ, SERIALIZABLE.', purpose: 'Tune correctness vs throughput.', how: 'SET TRANSACTION ISOLATION LEVEL …', example: 'READ COMMITTED prevents dirty reads only.', related: 'MVCC', deep: '<p>Snapshot isolation (MVCC) prevents most anomalies but allows write skew.</p>' }
    ],
    G: function () {
      const X = VCS.txn, ops = X.parse(presets.three.src).ops, P = X.precedence(ops), Rc = X.recoverability(ops);
      const ops2 = X.parse(presets.ok.src).ops, P2 = X.precedence(ops2), L = X.twoPL(X.parse(presets.lost.src).ops, { strict: true });
      return {
        intro: `Schedule S₁ = ${presets.three.src}. Then S₂ = ${presets.ok.src}, and the lost-update schedule under strict 2PL.`,
        steps: [
          ['Conflicting pairs in S₁', `<div class="calc">${P.pairs.map(([a, b]) => `${X.opStr(a)} … ${X.opStr(b)}   ⇒ T${a.t} → T${b.t}`).join('\n')}</div>`],
          ['Precedence graph of S₁', `<div class="calc">edges: ${P.edges.map(e => `T${e.from}→T${e.to}`).join(', ')}\ncycle: ${P.cycle ? P.cycle.map(t => 'T' + t).join(' → ') : 'none'}  ⇒ ${P.serializable ? 'serializable' : '<span class="hl">NOT conflict-serializable</span>'}</div>`],
          ['S₂ — interleaved but serializable', `<div class="calc">edges: ${P2.edges.map(e => `T${e.from}→T${e.to} (${e.why.length} conflicts)`).join(', ')}\nacyclic ⇒ equivalent serial order <span class="hl">${P2.order.map(t => 'T' + t).join(' → ')}</span></div>`],
          ['Recoverability of S₁', `<div class="calc">${Rc.cls}${Rc.issues.aca.length ? '\n' + Rc.issues.aca.join('\n') : ''}</div>`],
          ['Lost update under strict 2PL', `<div class="calc">${L.log.filter(e => e.kind !== 'start' && e.kind !== 'end').map(e => e.msg.replace(/<[^>]+>/g, '')).join('\n')}\nexecuted: ${L.out.map(X.opStr).join(' ')}</div>`]
        ],
        result: `<p>S₁ contains the cycle <b>${P.cycle.map(t => 'T' + t).join(' → ')}</b>, so no serial order gives the same conflicts. S₂ is equivalent to <b>${P2.order.map(t => 'T' + t).join(' then ')}</b>. Under strict 2PL the lost-update schedule deadlocks; aborting T2 leaves the serial result “T1 alone”.</p>`,
        interpret: 'Serializability is judged only by the order of conflicting operations. 2PL never lets a cycle form: when one would, the later transaction is forced to wait, and if waiting itself becomes circular, a deadlock victim is rolled back.',
        tryit: ['Is R1(A) W1(A) R2(B) W2(B) R2(A) W1(B) C1 C2 conflict-serializable?', '<p>W1(A) before R2(A): T1 → T2. W2(B) before W1(B): T2 → T1. <b>Cycle — not serializable.</b></p>']
      };
    },
    H: {
      tables: [{ title: 'Isolation levels and anomalies', head: ['Level', 'Dirty read', 'Unrepeatable read', 'Phantom', 'Typical implementation'], rows: [['READ UNCOMMITTED', 'possible', 'possible', 'possible', 'No read locks'], ['READ COMMITTED', '✘', 'possible', 'possible', 'Short S locks / statement snapshot'], ['REPEATABLE READ', '✘', '✘', 'possible', 'S locks to commit / txn snapshot'], ['SERIALIZABLE', '✘', '✘', '✘', 'Strict 2PL + predicate/range locks, or SSI']] },
        { title: 'Locking variants', head: ['Protocol', 'Serializable', 'Cascadeless', 'Deadlocks', 'Concurrency'], rows: [['Basic 2PL', '✔', '✘', 'possible', 'Highest of the 2PLs'], ['Strict 2PL', '✔', '✔ (strict)', 'possible', 'Medium'], ['Conservative 2PL', '✔', 'depends', 'none (locks all up front)', 'Lowest'], ['Timestamp ordering', '✔', 'with extensions', 'none (aborts instead)', 'Medium']] }],
      choose: { options: ['SERIALIZABLE', 'READ COMMITTED', 'Optimistic / MVCC'], questions: [['Would an anomaly cost real money (double-booking, overdraft)?', [3, 0, 1], [0, 1, 1], 'Pay for full isolation.'], ['Is it a high-traffic read-mostly dashboard where slightly stale data is fine?', [0, 3, 1], [1, 0, 0], 'Default levels are fine.'], ['Are conflicts rare and blocking very costly?', [1, 0, 3], [0, 1, 0], 'Validate at commit instead of locking.']] }
    },
    I: {
      adv: [['Correct concurrency', 'Serializable results with parallel execution.'], ['Safe aborts', 'Strict schedules avoid cascades.'], ['Crash safety', 'WAL gives atomicity and durability.'], ['Simple programming model', 'Write code as if alone.']],
      dis: [['Blocking', 'Waiters reduce throughput.'], ['Deadlocks', 'Need detection and retries.'], ['Overhead', 'Lock table and log I/O.'], ['Hot spots', 'A popular row serialises everyone.']],
      lim: [['Phantoms', 'Row locks miss newly inserted rows; need range locks.'], ['Distributed transactions', 'Need two-phase commit.'], ['Long transactions', 'Hold locks for a long time.']],
      apps: [['Banking transfers', 'Atomic debit and credit.'], ['Slot booking', 'Prevent double-booking.'], ['Inventory', 'No overselling.'], ['Any OLTP system', 'Orders, payments, enrolments.']]
    },
    J: {
      defs: [['Conflict-serializable', `Conflict-equivalent to a ${kw('serial schedule')} — its ${kw('precedence graph is acyclic')}.`], ['Two-phase locking', `All lock ${kw('acquisitions precede')} the first ${kw('release')}.`], ['Recoverable schedule', `Each transaction ${kw('commits after')} every transaction it read from.`]],
      two: [['When do two operations conflict?', `<p>${kw('Different transactions, same item, at least one write')}.</p>`], ['What extra guarantee does strict 2PL give?', `<p>${kw('No cascading aborts')} (strict schedules) — locks held until commit.</p>`], ['Name two ways to handle deadlock.', `<p>${kw('Detection')} with a wait-for graph and victim abort; ${kw('prevention')} with wait-die / wound-wait or lock ordering.</p>`]],
      five: [['Draw the precedence graph for a schedule and decide serializability.', '<p>List conflicting pairs → edges → cycle check → topological order (Section G).</p>'], ['Explain dirty read, unrepeatable read and lost update with schedules.', '<p>W1(A) R2(A) A1; R1(A) W2(A) C2 R1(A); R1(A) R2(A) W1(A) W2(A).</p>']],
      ten: [['Discuss transaction management: ACID, schedules, serializability, recoverability, 2PL variants and deadlock handling, with traced examples.', '<p>ACID and logging → schedules and anomalies → conflicts and precedence graphs → recoverable/ACA/strict → 2PL proof sketch (lock points) → strict 2PL trace (Section G) → deadlock detection/prevention → isolation levels and MVCC.</p>']],
      numerical: [['How many serial schedules exist for 3 transactions?', '<div class="calc">3! = <span class="hl">6</span></div>'], ['T1 has 2 operations and T2 has 2. How many schedules interleave them (keeping each order)?', '<div class="calc">C(4, 2) = <span class="hl">6</span></div>']],
      marks: '<ul class="mb-0"><li>Conflicting pairs listed: 2.</li><li>Correct graph: 2.</li><li>Verdict + serial order: 2.</li><li>Recoverability class: 2.</li><li>2PL trace / deadlock: 2.</li></ul>',
      keywords: ['ACID', 'schedule', 'conflict', 'precedence graph', 'serializable', 'recoverable', 'cascadeless', 'strict', '2PL', 'shared lock', 'exclusive lock', 'deadlock', 'wait-for graph', 'isolation level']
    },
    K: [
      { t: 'mcq', q: 'Which pair of operations conflicts?', o: ['R1(A), R2(A)', 'R1(A), W2(A)', 'W1(A), W1(A)', 'R1(A), W2(B)'], a: 1, why: 'Different txns, same item, one write.', no: ['Both reads.', null, 'Same transaction.', 'Different items.'] },
      { t: 'tf', q: 'True or false: a schedule is conflict-serializable iff its precedence graph is acyclic.', a: true, why: 'The standard theorem.' },
      { t: 'fill', q: 'In 2PL, the point where a transaction holds all its locks is the lock ____.', a: ['point'], why: 'Lock point; serial order follows lock points.' },
      { t: 'mcq', q: 'R1(A) R2(A) W1(A) W2(A) C1 C2 exhibits…', o: ['Dirty read', 'Lost update', 'Phantom', 'Nothing'], a: 1, why: 'T1’s write is overwritten by T2, which read the old value.', no: ['No uncommitted read.', null, 'No predicate.', 'It has a cycle.'] },
      { t: 'num', q: 'How many edges are in the precedence graph of R1(A) W2(A) R3(A) C1 C2 C3 (count each ordered pair once)?', a: 2, tol: 0, why: 'T1→T2 (R1, W2) and T2→T3 (W2, R3).' },
      { t: 'scn', q: 'A booking system occasionally lets two users take the same slot. Each does SELECT then INSERT under READ COMMITTED. Best fix?', o: ['Add an index', 'SERIALIZABLE isolation or a UNIQUE (doctor, slot) constraint', 'READ UNCOMMITTED', 'Bigger buffer pool'], a: 1, why: 'Write skew / phantom: needs full isolation or a constraint.', no: ['Speed, not correctness.', null, 'Worse.', 'Unrelated.'] },
      { t: 'tf', q: 'True or false: basic 2PL prevents cascading aborts.', a: false, why: 'Only strict 2PL does — basic 2PL may release X locks before commit.' },
      { t: 'order', q: 'Order the events when a strict-2PL transaction updates A.', o: ['Request X lock on A', 'Wait until other holders release A', 'Write undo/redo log record', 'Write A', 'Commit and release all locks'], why: 'Lock → wait → log → write → commit.' },
      { t: 'match', q: 'Match the anomaly to the weakest level preventing it.', o: [['Dirty read', 'READ COMMITTED'], ['Unrepeatable read', 'REPEATABLE READ'], ['Phantom', 'SERIALIZABLE'], ['Lost update (locking)', 'Exclusive write locks']], why: 'SQL isolation levels.' },
      { t: 'mcq', q: 'In deadlock detection, which graph is searched for cycles?', o: ['Precedence graph', 'Wait-for graph', 'ER diagram', 'B+ tree'], a: 1, why: 'Waits-for edges between transactions.', no: ['That is for serializability.', null, 'Design.', 'Index.'] },
      { t: 'mcq', q: 'W1(A) R2(A) C2 A1 is…', o: ['Strict', 'Cascadeless', 'Recoverable', 'Not recoverable'], a: 3, why: 'T2 commits after reading from T1, which then aborts.', no: ['Dirty read.', 'Dirty read.', 'T2 committed first.', null] }
    ],
    L: { scenario: 'A teammate asks why the clinic app wraps “check slot is free” and “insert appointment” in one transaction with SERIALIZABLE isolation.', model: '<p>“Two receptionists can book the same doctor at the same time. Each checks that the 10:00 slot is free, sees nothing, and inserts an appointment — and now the doctor is double-booked. Each step looked fine on its own; the bug is in the <b>interleaving</b>. A transaction makes the check and the insert one unit, and SERIALIZABLE isolation guarantees the result is the same as if the two bookings ran one after the other — so the second one sees the first one’s row and fails. The database enforces this with locks: the second booking waits, or is rolled back and retried. A UNIQUE constraint on (doctor, slot) is a cheap extra safety net.”</p>', checklist: ['Concurrent bookings', 'Check-then-insert race', 'Transaction as a unit', 'Serializable = as if one at a time', 'Locks / waiting / retry', 'Constraint as a safety net'] },
    M: {
      myths: [['Transactions make code slow, so avoid them.', 'Every statement is already a transaction; grouping is about correctness.', ''], ['Serializable means executed serially.', 'Executed concurrently, equivalent to some serial order.', ''], ['2PL prevents deadlocks.', '2PL causes deadlocks; conservative 2PL or timestamps prevent them.', ''], ['READ COMMITTED is fully safe.', 'It allows unrepeatable reads, phantoms and lost updates under read-modify-write.', ''], ['Commit writes all data pages to disk.', 'Only the log record is forced; pages are flushed later (WAL).', '']],
      sheet: { def: 'Transactions give ACID; correct interleavings are conflict-serializable; 2PL enforces serializability and strict 2PL adds cascade-free recovery.', flow: 'request lock → grant or wait → (deadlock? abort victim) → run → commit releases locks', points: ['Conflict: diff txn, same item, ≥ 1 write.', 'Precedence graph acyclic ⇔ conflict-serializable.', 'strict ⊂ cascadeless ⊂ recoverable.', 'S compatible only with S.', 'Deadlock: cycle in wait-for graph → victim.'], keywords: ['ACID', 'precedence graph', '2PL', 'deadlock', 'isolation'], formula: 'serial order = topological sort of G(S)' }
    }
  });
})();
