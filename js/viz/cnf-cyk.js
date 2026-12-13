/* VisualCS simulation — Chomsky normal form conversion step by step and the CYK table filled cell by cell, with the parse tree from back-pointers (all animated) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('cnf-cyk', function (kit) {
    const N = VCS.cnf, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'A grammar converted to Chomsky normal form and a CYK parse table');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    let gk = 'expr', w = N.GRAMMARS.expr.sample, G, CN, R;
    function build() {
      G = N.GRAMMARS[gk]; CN = N.toCNF(G); R = N.cyk(CN, w);
      const st = k => CN.steps[k];
      return [
        { s: 0, ph: 'step', k: 0, t: `START: ${st(0).note}`, x: 'The original grammar, plus a fresh start symbol. Rules that will change in the next steps are highlighted as we go.' },
        { s: 1, ph: 'step', k: 1, t: `DEL: ${st(1).note}`, x: 'Find every variable that can derive ε, then for each rule add copies with nullable symbols left out. ε-rules disappear (except S₀ → ε).' },
        { s: 2, ph: 'step', k: 2, t: 'UNIT: remove A → B chains', x: 'Every variable inherits the non-unit right sides of the variables it reaches through unit rules. Unit rules are then deleted.' },
        { s: 3, ph: 'step2', t: 'TERM and BIN: only A → B C and A → a remain', x: 'Terminals inside long rules get their own variables; right sides longer than two are split into chains of fresh variables.' },
        { s: 4, ph: 'cyk', t: `CYK on “${w}”: ${R.ok ? 'accepted' : 'rejected'}`, x: 'Row l holds the variables that derive each substring of length l. A cell is filled from pairs of cells below it whose lengths add up to l (every split point).' },
        { s: 5, ph: 'tree', t: R.ok ? 'Parse tree from back-pointers' : 'No parse tree — the start symbol never reaches the top cell', x: 'Starting from the start symbol in the top cell, follow the rule and split recorded for each entry down to single characters.', end: true }
      ];
    }
    function rules(ctx, rs, start, x0, y0, colorOf, t, cols = 2) {
      const lines = N.show(rs, start), per = Math.ceil(lines.length / cols), n = Math.ceil(t * lines.length);
      lines.slice(0, n).forEach((l, k) => { const A = l.split(' → ')[0]; plot.label(ctx, l.length > 52 ? l.slice(0, 51) + '…' : l, x0 + Math.floor(k / per) * 480, y0 + (k % per) * 22, { size: 13, mono: true, weight: 700, color: colorOf ? colorOf(A, l) : plot.theme().text }); });
    }
    function draw(i, fr, t) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      head.innerHTML = `<span class="ht-pill">${G.name}</span><span class="ht-pill b">${CN.rules.length} CNF rules</span><span class="ht-pill ${R.ok ? 'g' : 'r'}">“${w}” ${R.ok ? 'accepted' : 'rejected'}</span><span class="ht-pill">${R.n * (R.n + 1) / 2} cells</span>`;
      if (fr.ph === 'step') {
        const before = fr.k ? CN.steps[fr.k - 1].rules : G.rules, after = CN.steps[fr.k].rules, keys = new Set(before.map(r => r[0] + '→' + r[1].join(' ')));
        plot.label(ctx, fr.k ? 'before' : 'original grammar', 30, 24, { size: 12, weight: 800, color: th.muted });
        rules(ctx, before, fr.k ? CN.start : G.start, 30, 48, null, 1, 1);
        plot.label(ctx, 'after ' + CN.steps[fr.k].name, 520, 24, { size: 12, weight: 800, color: PURPLE });
        const lines = N.show(after, CN.start), n = Math.ceil(t * lines.length);
        lines.slice(0, n).forEach((l, k) => { const [A, rhs] = l.split(' → '), alts = rhs.split(' | '); let x = 520; plot.label(ctx, A + ' →', x, 48 + k * 22, { size: 13, mono: true, weight: 800 }); ctx.font = '800 13px ui-monospace, Consolas, monospace'; x += ctx.measureText(A + ' → ').width; alts.forEach((a, j) => { const isNew = !keys.has(A + '→' + (a === 'ε' ? '' : a)); const s2 = (j ? '| ' : '') + a + ' '; plot.label(ctx, s2, x, 48 + k * 22, { size: 13, mono: true, weight: 800, color: isNew ? GREEN : th.text }); x += ctx.measureText(s2).width; }); });
        calc.textContent = `${CN.steps[fr.k].note} · green = new alternatives`;
        return;
      }
      if (fr.ph === 'step2') { rules(ctx, CN.steps[4].rules, CN.start, 30, 30, A => (/^T(plus|times|lp|rp|[a-z])$/.test(A) ? AMBER : /_\d+$/.test(A) ? PURPLE : th.text), t); calc.textContent = `${CN.steps[3].note} · purple: new chain variables from BIN`; return; }
      if (fr.ph === 'cyk') {
        const n = R.n; if (!n) { plot.label(ctx, `empty string: ${R.ok ? 'accepted via ' + CN.start + ' → ε' : 'rejected'}`, 40, 200, { size: 16, weight: 800 }); return; }
        const cw = Math.min(180, 920 / n), x0 = 40 + (960 - cw * n) / 2 - 20, rh = Math.min(56, 320 / n), y0 = 360, total = R.fills.length, k = Math.ceil(t * total), shown = new Set(R.fills.slice(0, k).map(f => f.l + ':' + f.i)), cur = R.fills[k - 1];
        w.split('').forEach((c, j) => plot.label(ctx, c, x0 + j * cw + cw / 2, y0 + 22, { size: 16, weight: 800, mono: true, align: 'center', color: BLUE }));
        for (let l = 1; l <= n; l++) for (let j = 0; j + l <= n; j++) {
          const x = x0 + j * cw + (l - 1) * cw / 2, y = y0 - l * rh, vars = [...R.T[l][j].keys()], on = shown.has(l + ':' + j), isCur = cur && cur.l === l && cur.i === j, top = l === n;
          ctx.fillStyle = on ? VCS.rgba(isCur ? AMBER : top && R.ok ? GREEN : vars.length ? BLUE : GREY, isCur ? 0.4 : 0.15) : th.surface; ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4); ctx.strokeStyle = th.axis; ctx.strokeRect(x + 2, y + 2, cw - 4, rh - 4);
          if (on) { const txt = vars.join(',') || '∅'; plot.label(ctx, txt.length > cw / 7 ? txt.slice(0, Math.floor(cw / 7) - 1) + '…' : txt, x + cw / 2, y + rh / 2 + 4, { size: cw < 120 ? 9 : 11, mono: true, weight: 800, align: 'center', color: vars.includes(CN.start) && top ? GREEN : th.text }); }
        }
        calc.textContent = cur ? `cell (length ${cur.l}, start ${cur.i}) “${w.slice(cur.i, cur.i + cur.l)}”: ${cur.adds.join('; ') || 'nothing derives it'}` : '';
        return;
      }
      if (!R.tree) { plot.label(ctx, `${CN.start} is not in the top cell: “${w}” is not in the language.`, 40, 200, { size: 16, weight: 800, color: RED }); calc.textContent = 'try a + a * a or ( a + a ) * a'; return; }
      const cnt = (function c(nd) { return 1 + nd.kids.reduce((s, k) => s + c(k), 0); })(R.tree);
      plot.tree(ctx, R.tree, { x: 30, y: 20, w: 940, h: 350 }, { r: 17, size: 10, maxDy: 60, upto: Math.ceil(t * cnt), color: nd => (!nd.kids.length ? BLUE : /^T(plus|times|lp|rp|[a-z])$/.test(nd.label) ? AMBER : /_\d+$/.test(nd.label) ? PURPLE : GREEN) });
      calc.textContent = 'every internal node has exactly two children (A → B C) or one terminal child (A → a) — the binary shape CNF guarantees';
    }
    function render(i, fr, o) { plot.animate(C, o && o.animate, fr.ph === 'cyk' ? 1900 : 1400, tt => draw(i, fr, tt)); }
    Object.entries(N.GRAMMARS).forEach(([k, g]) => { const b = kit.h('button', { class: 'btn btn-sm', type: 'button' }, g.name); b.addEventListener('click', () => { gk = k; w = g.sample; inp.value = w; kit.setFrames(build(), true); }); ctrl.appendChild(b); });
    ctrl.appendChild(kit.h('span', { class: 'sim-cap' }, 'string'));
    const inp = kit.h('input', { type: 'text', value: w, style: 'width:9rem', 'aria-label': 'String to parse' }); ctrl.appendChild(inp);
    inp.addEventListener('change', () => { w = inp.value.replace(/\s/g, '').slice(0, 9); inp.value = w; kit.setFrames(build(), true); });
    return { frames: build(), render };
  });
})();
