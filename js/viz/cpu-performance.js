/* VisualCS simulation — performance lab: MIPS trap, Amdahl's law curve, benchmark means */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cpu-performance', function (kit) {
    const P = VCS.perf, PL = VCS.plot;
    const view = kit.h('div', {}); kit.stage.appendChild(view);
    const cvHost = kit.h('div', {}); kit.stage.appendChild(cvHost);
    const C = PL.canvas(cvHost, 900, 320, 'Amdahl speedup curves');
    const ctrl = kit.h('div', { class: 'sliders' }); kit.below.appendChild(ctrl);
    let mode = 'mips', f = 0.8, s = 4, ref = 'A';
    const fmtT = x => VCS.fmt(x, 3);
    function build() {
      if (mode === 'mips') {
        const a = P.mix(P.compilers.c1.classes, P.CLOCK), b = P.mix(P.compilers.c2.classes, P.CLOCK);
        return [
          { s: 0, t: 'Same program, two compilers, 4 GHz CPU', x: 'Instruction classes: A (CPI 1), B (CPI 2), C (CPI 3). Compiler 2 replaces some complex sequences with many simple A instructions.', v: 0 },
          { s: 1, t: 'Count instructions', x: `Compiler 1: ${a.ic / 1e9} × 10⁹ instructions. Compiler 2: ${b.ic / 1e9} × 10⁹.`, v: 1 },
          { s: 2, t: 'Weighted CPI', x: `Compiler 1: ${a.cycles / 1e9}e9 cycles / ${a.ic / 1e9}e9 = CPI ${fmtT(a.cpi)}. Compiler 2: ${b.cycles / 1e9}e9 / ${b.ic / 1e9}e9 = CPI ${fmtT(b.cpi)} — lower!`, v: 2 },
          { s: 3, t: 'MIPS says compiler 2 wins…', x: `MIPS = f / (CPI × 10⁶): compiler 1 = ${Math.round(a.mips)}, compiler 2 = ${Math.round(b.mips)}.`, v: 3 },
          { s: 3, t: '…but time says compiler 1 wins', x: `Time = cycles / f: compiler 1 = <b>${fmtT(a.time)} s</b>, compiler 2 = <b>${fmtT(b.time)} s</b>. Compiler 1 is ${VCS.fmt(b.time / a.time, 2)}× faster despite lower MIPS.`, v: 4 }
        ];
      }
      if (mode === 'amdahl') {
        const ss = [1, 2, 4, 8, 16, 64, 1e9];
        return ss.map((x, k) => ({ s: 4, t: x > 1e6 ? `s → ∞: limit ${VCS.fmt(1 / (1 - f), 2)}×` : `Speed up ${Math.round(f * 100)}% of the work by ${x}×`, x: x > 1e6 ? `Even an infinitely fast enhancement leaves the other ${Math.round((1 - f) * 100)}% untouched: speedup ≤ 1/(1 − f) = <b>${VCS.fmt(1 / (1 - f), 2)}×</b>.` : `Speedup = 1/((1 − ${f}) + ${f}/${x}) = <b>${VCS.fmt(P.amdahl(f, x), 2)}×</b>${k ? ` (${Math.round(P.amdahl(f, x) / (1 / (1 - f)) * 100)}% of the limit)` : ''}.`, v: x }));
      }
      const n = P.normalise(ref), ms = Object.keys(n);
      const rank = key => ms.slice().sort((a, b) => n[a][key] - n[b][key]).join(' < ');
      return [
        { s: 5, t: 'Raw times (seconds)', x: 'Machines A, B and C each run programs P1 and P2. Total time: ' + ms.map(m => `${m} = ${n[m].total}`).join(', ') + '.', v: 0 },
        { s: 5, t: `Normalise to machine ${ref}`, x: `Divide each time by ${ref}’s time for the same program (lower = faster).`, v: 1 },
        { s: 5, t: 'Arithmetic mean of ratios', x: `Ranking (fastest first): <b>${rank('am')}</b>. Change the reference and this ranking changes!`, v: 2 },
        { s: 5, t: 'Geometric mean of ratios', x: `Ranking: <b>${rank('gm')}</b>. The ratio of geometric means between two machines is the same for every reference.`, v: 3 }
      ];
    }
    function draw(i, fr) {
      cvHost.style.display = mode === 'amdahl' ? '' : 'none';
      if (mode === 'mips') {
        const a = P.mix(P.compilers.c1.classes, P.CLOCK), b = P.mix(P.compilers.c2.classes, P.CLOCK);
        const row = (lab, va, vb, show, unit, better) => show ? `<tr><td>${lab}</td><td class="num ${better === 'a' ? 'win' : ''}">${va}${unit}</td><td class="num ${better === 'b' ? 'win' : ''}">${vb}${unit}</td></tr>` : '';
        view.innerHTML = `<table class="data perf-t"><thead><tr><th></th><th>Compiler 1</th><th>Compiler 2</th></tr></thead><tbody>
          ${P.compilers.c1.classes.map((c, k) => `<tr><td>${c.k} · CPI ${c.cpi}</td><td class="num">${c.n / 1e9} × 10⁹</td><td class="num">${P.compilers.c2.classes[k].n / 1e9} × 10⁹</td></tr>`).join('')}
          ${row('Instruction count', a.ic / 1e9 + ' × 10⁹', b.ic / 1e9 + ' × 10⁹', fr.v >= 1, '', 'a')}${row('CPI', fmtT(a.cpi), fmtT(b.cpi), fr.v >= 2, '', 'b')}${row('MIPS', Math.round(a.mips), Math.round(b.mips), fr.v >= 3, '', 'b')}${row('CPU time', fmtT(a.time), fmtT(b.time), fr.v >= 4, ' s', 'a')}</tbody></table>
          ${fr.v >= 4 ? '<div class="callout warn mt-1">Higher MIPS, lower CPI — and still slower. Only <b>execution time</b> decides.</div>' : ''}`;
      } else if (mode === 'amdahl') {
        view.innerHTML = `<div class="perf-big">Speedup <b>${fr.v > 1e6 ? VCS.fmt(1 / (1 - f), 2) : VCS.fmt(P.amdahl(f, fr.v), 2)}×</b> <span class="faint">with f = ${f}, s = ${fr.v > 1e6 ? '∞' : fr.v}</span></div>`;
        const th = PL.theme(), ctx = C.ctx; C.clear();
        const ax = PL.axes(ctx, { x: 60, y: 14, w: 820, h: 270 }, [0, 6], [0, 10.5], { xlabel: 'log₂ s (speedup of the enhanced part)', ylabel: 'overall speedup', fmt: v => (+v.toFixed(1)) + '' });
        [0.5, 0.75, 0.9, 0.95].forEach((ff, k) => { const pts = []; for (let x = 0; x <= 6; x += 0.05) pts.push([ax.X(x), ax.Y(Math.min(10.5, P.amdahl(ff, 2 ** x)))]); PL.line(ctx, pts, VCS.rgba(PL.pal[k + 1], 0.5), 1.5); PL.label(ctx, 'f=' + ff, ax.X(6) - 4, ax.Y(Math.min(10.3, P.amdahl(ff, 64))) - 8, { color: PL.pal[k + 1], align: 'right' }); });
        const pts = []; for (let x = 0; x <= 6; x += 0.05) pts.push([ax.X(x), ax.Y(Math.min(10.5, P.amdahl(f, 2 ** x)))]); PL.line(ctx, pts, th.tp, 3);
        const lim = 1 / (1 - f); if (lim < 10.5) { ctx.setLineDash([6, 5]); PL.line(ctx, [[ax.X(0), ax.Y(lim)], [ax.X(6), ax.Y(lim)]], th.tp, 1.5); ctx.setLineDash([]); PL.label(ctx, `limit 1/(1−f) = ${VCS.fmt(lim, 2)}`, ax.X(0.1), ax.Y(lim) - 8, { color: th.tp }); }
        const xv = Math.min(6, Math.log2(Math.min(fr.v, 64))); PL.point(ctx, ax.X(xv), ax.Y(Math.min(10.5, fr.v > 1e6 ? lim : P.amdahl(f, fr.v))), 'circle', th.tp, 8, { stroke: '#fff', lw: 2 });
      } else {
        const n = P.normalise(ref), ms = Object.keys(n);
        view.innerHTML = `<table class="data perf-t"><thead><tr><th>Machine</th><th>P1 (s)</th><th>P2 (s)</th>${fr.v >= 1 ? `<th>P1 / ${ref}</th><th>P2 / ${ref}</th>` : ''}${fr.v >= 2 ? '<th>Arithmetic mean</th>' : ''}${fr.v >= 3 ? '<th>Geometric mean</th>' : ''}</tr></thead><tbody>${ms.map(m => `<tr class="${m === ref ? 'hl' : ''}"><td><b>${m}</b></td>${P.bench.machines[m].map(t => `<td class="num">${t}</td>`).join('')}${fr.v >= 1 ? n[m].ratios.map(r => `<td class="num">${VCS.fmt(r, 3)}</td>`).join('') : ''}${fr.v >= 2 ? `<td class="num">${VCS.fmt(n[m].am, 3)}</td>` : ''}${fr.v >= 3 ? `<td class="num">${VCS.fmt(n[m].gm, 3)}</td>` : ''}</tr>`).join('')}</tbody></table><p class="faint">Lower normalised time = faster. Reference machine highlighted.</p>`;
      }
    }
    kit.caption('Experiment');
    const mb = {};
    [['mips', '🪤 MIPS trap'], ['amdahl', '📉 Amdahl’s law'], ['bench', '📊 Benchmark means']].forEach(([id, l]) => { mb[id] = kit.button(l, () => { mode = id; Object.values(mb).forEach(b => b.classList.toggle('on', b === mb[id])); ctrl.style.display = id === 'amdahl' ? '' : 'none'; refRow.style.display = id === 'bench' ? '' : 'none'; kit.setFrames(build(), false); }); });
    mb.mips.classList.add('on');
    kit.slider(ctrl, 'f (fraction enhanced)', 0.05, 0.99, 0.01, f, v => { f = v; kit.setFrames(build(), true); });
    ctrl.style.display = 'none';
    const refRow = kit.h('div', { class: 'sim-tools-row' }); kit.below.appendChild(refRow); refRow.style.display = 'none';
    ['A', 'B', 'C'].forEach(m => { const b = VCS.h('button', { class: 'btn' + (m === ref ? ' on' : '') }, 'Reference ' + m); b.onclick = () => { ref = m; refRow.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); kit.setFrames(build(), true); }; refRow.appendChild(b); });
    return { frames: build(), render: draw };
  });
})();
