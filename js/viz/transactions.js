/* VisualCS simulation — schedule conflicts and precedence graph, recoverability, and a basic / strict 2PL lock manager */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('transactions', function (kit) {
    const X = VCS.txn;
    const top = kit.h('div', { class: 'tx-req' }); kit.stage.appendChild(top);
    const split = kit.h('div', { class: 'ca-split tx-split' }); kit.stage.appendChild(split);
    const grid = kit.h('div', {}), side = kit.h('div', {}); split.append(grid, side);
    const ed = kit.h('div', { class: 'asm-ed' }, '<label class="sim-cap" for="tx-src">Schedule (R1(A), W2(B), C1 = commit, A1 = abort; transactions 1–9)</label><textarea id="tx-src" rows="2" spellcheck="false"></textarea><div class="asm-err" role="status"></div>');
    kit.below.appendChild(ed);
    const ta = ed.querySelector('textarea'), err = ed.querySelector('.asm-err');
    let ops, note, mode = 'conflict', T;
    function load(src, n) { ops = X.parse(src).ops; note = n; ta.value = src; T = X.txns(ops); }
    load(X.presets.lost.src, X.presets.lost.note);
    const os = X.opStr;
    function build() {
      const fr = [];
      if (mode === 'conflict') {
        const P = X.precedence(ops), Rc = X.recoverability(ops);
        fr.push({ s: 0, t: `Schedule with ${T.length} transactions`, x: `${note} Two operations <b>conflict</b> when they belong to different transactions, touch the same item and at least one is a write. Each conflict adds an edge from the earlier transaction to the later one.`, k: -1, edges: [], pairs: [] });
        ops.forEach((o, k) => {
          const newP = P.pairs.filter(p => p[1] === o), upto = P.pairs.filter(p => p[1].i <= k);
          const edges = [];
          upto.forEach(([a, b]) => { if (!edges.some(e => e.from === a.t && e.to === b.t)) edges.push({ from: a.t, to: b.t, x: a.x }); });
          const ab = P.aborted.includes(o.t);
          fr.push({ s: o.op === 'C' || o.op === 'A' ? 4 : o.op === 'W' ? 1 : 0, t: `${k + 1}. ${os(o)}`, x: o.op === 'C' ? `T${o.t} commits.` : o.op === 'A' ? `T${o.t} aborts — its operations are ignored when testing serializability (committed projection).` : ab ? `${os(o)} belongs to T${o.t}, which later aborts, so it creates no edges.` : newP.length ? `${os(o)} conflicts with ${newP.map(p => os(p[0])).join(', ')} → edge${newP.length > 1 ? 's' : ''} ${[...new Set(newP.map(p => `T${p[0].t} → T${p[1].t}`))].join(', ')}.` : `${os(o)} conflicts with no earlier operation${o.op === 'R' ? ' (reads never conflict with reads)' : ''}.`,
            k, edges, pairs: newP.map(p => p[0].i) });
        });
        const edges = P.edges.map(e => ({ from: e.from, to: e.to, x: e.why.length + '' }));
        fr.push({ s: 5, t: P.serializable ? `Conflict-serializable ≡ ${P.order.map(t => 'T' + t).join(' → ')}` : `Not serializable: cycle ${P.cycle.map(t => 'T' + t).join(' → ')}`, x: `${P.serializable ? `The precedence graph has no cycle; a topological sort gives the equivalent serial order <b>${P.order.map(t => 'T' + t).join(', ')}</b>.` : 'A cycle means each transaction must come both before and after another — no serial order has the same conflicts.'} Recoverability: <b>${Rc.cls}</b>${Rc.issues.recoverable[0] ? ' — ' + Rc.issues.recoverable[0] : Rc.issues.aca[0] ? ' — ' + Rc.issues.aca[0] : Rc.issues.strict[0] ? ' — ' + Rc.issues.strict[0] : ''}.`,
          k: ops.length, edges, pairs: [], cyc: P.cycle, verdict: { ser: P.serializable, rec: Rc } });
      } else {
        const L = X.twoPL(ops, { strict: mode === 'strict' });
        L.log.forEach((e, k) => {
          const last = k === L.log.length - 1;
          const st = { start: 0, exec: e.op && e.op.op === 'W' ? 1 : 0, resume: 1, block: 2, queue: 2, deadlock: 3, abort: 3, skip: 3, commit: 4, stuck: 2, end: 5 }[e.kind];
          let edges = e.waits.flatMap(w => w.on.map(h => ({ from: w.t, to: h, x: w.op.x, wait: true })));
          let extra = '';
          if (last) { const P = X.precedence(L.out); edges = P.edges.map(z => ({ from: z.from, to: z.to, x: '' })); extra = ` Its precedence graph is ${P.serializable ? `acyclic — equivalent to serial order <b>${P.order.map(t => 'T' + t).join(' → ')}</b>` : 'cyclic'}. Recoverability: <b>${X.recoverability(L.out.map((o, i) => Object.assign({}, o, { i }))).cls}</b>.`; }
          fr.push({ s: st, t: e.kind === 'start' ? `${mode === 'strict' ? 'Strict' : 'Basic'} 2PL` : last ? 'Executed schedule' : `${e.kind === 'deadlock' ? '💥 ' : ''}${e.op ? os(e.op) : e.kind} · ${e.kind}`, x: e.msg + extra, log: e, edges, lockMode: true, kind: e.kind, end: last });
        });
      }
      return fr;
    }
    function graph(edges, cyc, wait) {
      const th = VCS.plot.theme(), n = T.length, cx = 150, cy = 118, r = n > 2 ? 78 : 70, P = {};
      T.forEach((t, k) => { const a = -Math.PI / 2 + 2 * Math.PI * k / n + (n === 2 ? Math.PI / 2 : 0); P[t] = [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
      const inCyc = (a, b) => cyc && cyc.some((t, k) => k < cyc.length - 1 && t === a && cyc[k + 1] === b);
      let s = `<svg viewBox="0 0 300 236" role="img" aria-label="${wait ? 'Wait-for graph' : 'Precedence graph'}"><defs><marker id="tx-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="context-stroke"/></marker></defs>`;
      edges.forEach(e => {
        const [x1, y1] = P[e.from] || [0, 0], [x2, y2] = P[e.to] || [0, 0], both = edges.some(f => f.from === e.to && f.to === e.from);
        const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, bend = both ? 22 : 0;
        const sx = x1 + ux * 24, sy = y1 + uy * 24, ex = x2 - ux * 26, ey = y2 - uy * 26, mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
        const col = e.wait ? '#dc2626' : inCyc(e.from, e.to) ? '#dc2626' : th.tp;
        s += `<path d="M${sx},${sy} Q${mx},${my} ${ex},${ey}" fill="none" stroke="${col}" stroke-width="2.4" ${e.wait ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#tx-ar)"/>${e.x ? `<text x="${mx - uy * 8}" y="${my + ux * 8 + 4}" text-anchor="middle" font-size="11" font-weight="700" style="fill:${col}">${e.x}</text>` : ''}`;
      });
      T.forEach(t => { const [x, y] = P[t]; s += `<circle cx="${x}" cy="${y}" r="22" fill="var(--surface-2)" stroke="${VCS.color('p')}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" style="fill:var(--text)">T${t}</text>`; });
      return s + '</svg>';
    }
    function render(i, f) {
      const cols = T.map(t => `<th>T${t}</th>`).join('');
      if (!f.lockMode) {
        top.innerHTML = `<span class="sim-cap">Schedule:</span> ${ops.map((o, k) => `<span class="tx-op ${o.op.toLowerCase()} ${k === f.k ? 'now' : ''} ${(f.pairs || []).includes(k) ? 'pair' : ''} ${k > f.k ? 'future' : ''}">${os(o)}</span>`).join('')}`;
        grid.innerHTML = `<table class="data tx-t"><thead><tr><th>#</th>${cols}</tr></thead><tbody>${ops.map((o, k) => `<tr class="${k === f.k ? 'now' : ''} ${(f.pairs || []).includes(k) ? 'pair' : ''} ${k > f.k ? 'future' : ''}"><td>${k + 1}</td>${T.map(t => `<td>${o.t === t ? `<b>${os(o)}</b>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
        side.innerHTML = `<div class="sim-cap">Precedence graph</div><div class="tx-g">${graph(f.edges, f.cyc, false)}</div>${f.verdict ? `<div class="tx-verdict ${f.verdict.ser ? 'ok' : 'bad'}">${f.verdict.ser ? '✔ conflict-serializable' : '✘ not conflict-serializable'}</div><div class="tx-verdict ${f.verdict.rec.recoverable ? 'ok' : 'bad'}">${f.verdict.rec.cls}</div>` : ''}`;
        return;
      }
      const e = f.log, waitingOps = new Set(e.waits.map(w => w.op)), out = e.out;
      const status = o => (out.includes(o) ? 'done' : waitingOps.has(o) ? 'wait' : '');
      top.innerHTML = `<span class="sim-cap">Requests:</span> ${ops.map(o => `<span class="tx-op ${o.op.toLowerCase()} ${status(o)} ${e.op === o ? 'now' : ''}">${os(o)}</span>`).join('')}`;
      grid.innerHTML = `<div class="sim-cap">Executed so far</div><table class="data tx-t"><thead><tr><th>#</th>${cols}</tr></thead><tbody>${out.map((o, k) => `<tr class="${k === out.length - 1 && e.kind !== 'block' && e.kind !== 'queue' ? 'now' : ''}"><td>${k + 1}</td>${T.map(t => `<td>${o.t === t ? `<b class="${o.op === 'A' ? 'tx-ab' : ''}">${os(o)}</b>` : ''}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${T.length + 1}" class="faint">nothing yet</td></tr>`}</tbody></table>`;
      const items = Object.entries(e.locks);
      side.innerHTML = `<div class="sim-cap">${f.end ? 'Precedence graph of the executed schedule' : 'Wait-for graph'}</div><div class="tx-g">${graph(f.edges, null, !f.end)}</div>
        <div class="sim-cap">Lock table</div><table class="data tx-t"><thead><tr><th>item</th><th>mode</th><th>held by</th><th>waiting</th></tr></thead><tbody>${items.length || e.waits.length ? [...new Set(items.map(x => x[0]).concat(e.waits.map(w => w.op.x)))].sort().map(x => { const l = e.locks[x]; const w = e.waits.filter(z => z.op.x === x); return `<tr><td><b>${x}</b></td><td>${l ? `<span class="tx-lk ${l.mode}">${l.mode}</span>` : '–'}</td><td>${l ? l.holders.map(h => 'T' + h).join(', ') : '–'}</td><td>${w.map(z => `T${z.t} (${z.op.op === 'W' ? 'X' : 'S'})`).join(', ') || '–'}</td></tr>`; }).join('') : '<tr><td colspan="4" class="faint">no locks held</td></tr>'}</tbody></table>`;
    }
    kit.caption('Schedule');
    const pb = {};
    Object.entries(X.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { load(p.src, p.note); err.textContent = ''; Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.lost.classList.add('on');
    kit.caption('Mode');
    const mb = {};
    [['conflict', 'Conflict analysis'], ['strict', 'Strict 2PL'], ['basic', 'Basic 2PL']].forEach(([m, l]) => { mb[m] = kit.button(l, () => { mode = m; Object.values(mb).forEach(b => b.classList.toggle('on', b === mb[m])); kit.setFrames(build(), false); }); });
    mb.conflict.classList.add('on');
    kit.button('⚙ Run my schedule', () => {
      const p = X.parse(ta.value);
      if (p.errs.length) { err.textContent = '⚠ ' + p.errs[0]; return; }
      if (!p.ops.length || p.ops.length > 30) { err.textContent = '⚠ give between 1 and 30 operations'; return; }
      if (X.txns(p.ops).length > 5) { err.textContent = '⚠ at most 5 transactions'; return; }
      load(ta.value, 'Your schedule.'); err.textContent = `✔ ${ops.length} operations, ${T.length} transactions`;
      Object.values(pb).forEach(b => b.classList.remove('on')); kit.setFrames(build(), false);
    }, 'btn-primary');
    return { frames: build(), render };
  });
})();
