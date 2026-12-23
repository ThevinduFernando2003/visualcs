/* VisualCS simulation — personality development: factors that shape personality, Eysenck's extraversion × neuroticism map with the four temperaments, Big Five scoring with reverse-keyed items, twin-study heritability bars, and Erikson's eight stages with an age slider (all from VCS.personality) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('personality-development', function (kit) {
    const P = VCS.personality, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Types, traits and stages');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#475569';
    const TC = ['#0891b2', '#16a34a', '#d97706', '#7c3aed', '#dc2626'];
    let age = 23;
    const s5 = P.bigFive(P.SAMPLE);
    function build() {
      const st = P.ERIKSON[P.eriksonAt(age)], f = [{ s: 1, ph: 'factors', t: 'Eight factors shape personality', x: 'Genes set starting points; family, socialisation, culture, experience, biology, choices and life stage all keep shaping it.' }];
      P.PEOPLE.forEach(([n, E, N], k) => f.push({ s: 2, ph: 'eys', k, t: `${n}: extraversion ${E}, neuroticism ${N} → ${P.temperament(E, N)}`, x: `${P.temperament(E, N)} = ${P.TEMPS[P.temperament(E, N)]}. Eysenck’s two dimensions recover the ancient four temperaments as quadrants.` }));
      P.TRAITS.forEach(([n], k) => f.push({ s: 3, ph: 'big5', k, t: `${n}: (${P.SAMPLE[P.ITEMS.findIndex(it => it[0] === k && !it[2])]} + (8 − ${P.SAMPLE[P.ITEMS.findIndex(it => it[0] === k && it[2])]})) / 2 = ${s5[k]}`, x: 'Each trait has a direct item and a reverse-keyed item. The reversed answer counts as 8 − x on the 1–7 scale, then the two are averaged.' }));
      f.push({ s: 1, ph: 'twin', t: 'Twin studies: h² = 2(r_MZ − r_DZ) = 0.5', x: 'Identical twins correlate about 0.5 on traits, fraternal twins about 0.25. Doubling the gap estimates heritability; most of the rest is experience unique to each person.' });
      f.push({ s: 4, ph: 'erik', t: `Age ${age}: ${st[0]} → virtue: ${st[3]}`, x: 'Erikson’s eight psychosocial crises span the whole lifespan. Successfully resolving each gives a lasting strength. Move the age slider.', end: true });
      return f;
    }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), st = P.ERIKSON[P.eriksonAt(age)];
      head.innerHTML = `<span class="ht-pill">Big Five</span><span class="ht-pill b">age ${age}</span><span class="ht-pill g">${st[3]}</span>`;
      if (fr.ph === 'factors') {
        P.FACTORS.forEach(([n, d], k) => { const a = -Math.PI / 2 + k * Math.PI / 4, x = 500 + 330 * Math.cos(a), y = 200 + 150 * Math.sin(a); plot.arrow(ctx, x + (500 - x) * 0.25, y + (200 - y) * 0.25, x + (500 - x) * 0.7, y + (200 - y) * 0.7, TC[k % 5], { w: 2 }); plot.label(ctx, n, x, y + 4, { size: 13.5, weight: 800, align: 'center', color: TC[k % 5] }); });
        plot.circle(ctx, 500, 200, 62, PURPLE, { fill: VCS.rgba(PURPLE, 0.15), lw: 2.5 }); plot.label(ctx, 'Personality', 500, 205, { size: 16, weight: 800, align: 'center', color: PURPLE });
        calc.textContent = P.FACTORS.map(f => f[0]).join(' · '); return;
      }
      if (fr.ph === 'eys') {
        const X = v => 500 + v * 300, Y = v => 200 - v * 160;
        [['Melancholic', -1, 1], ['Choleric', 1, 1], ['Phlegmatic', -1, -1], ['Sanguine', 1, -1]].forEach(([n, sx, sy]) => { ctx.save(); ctx.fillStyle = VCS.rgba(sy > 0 ? RED : GREEN, 0.07); ctx.fillRect(sx > 0 ? 500 : 200, sy > 0 ? 40 : 200, 300, 160); ctx.restore(); plot.label(ctx, n, X(sx * 0.62), Y(sy * 0.8), { size: 15, weight: 800, align: 'center', color: th.muted }); });
        plot.line(ctx, [[200, 200], [800, 200]], th.axis, 1.5); plot.line(ctx, [[500, 40], [500, 360]], th.axis, 1.5);
        plot.label(ctx, 'introvert', 205, 222, { size: 12, color: th.muted }); plot.label(ctx, 'extravert', 795, 222, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'unstable (high N)', 510, 52, { size: 12, color: th.muted }); plot.label(ctx, 'stable (low N)', 510, 356, { size: 12, color: th.muted });
        P.PEOPLE.forEach(([n, E, N], k) => { if (k > fr.k) return; const on = k === fr.k; plot.point(ctx, X(E), Y(N), 'circle', on ? RED : BLUE, on ? 9 : 6); plot.label(ctx, n, X(E) + 12, Y(N) + 5, { size: on ? 14 : 12, weight: 800, color: on ? RED : BLUE }); });
        const [n, E, N] = P.PEOPLE[fr.k]; calc.textContent = `${n}: E = ${E}, N = ${N} → ${P.temperament(E, N)} (${P.TEMPS[P.temperament(E, N)]})`; return;
      }
      if (fr.ph === 'big5') {
        P.ITEMS.forEach(([t, txt, rev], k) => { const y = 34 + k * 34, on = t === fr.k; ctx.save(); ctx.fillStyle = VCS.rgba(TC[t], on ? 0.2 : 0.04); ctx.fillRect(20, y - 20, 470, 30); ctx.restore(); plot.label(ctx, `${txt}${rev ? ' (R)' : ''}`, 30, y, { size: 12, weight: on ? 800 : 500, color: on ? TC[t] : th.text }); plot.label(ctx, rev ? `${P.SAMPLE[k]} → ${8 - P.SAMPLE[k]}` : `${P.SAMPLE[k]}`, 480, y, { size: 12, weight: 700, align: 'right' }); });
        P.TRAITS.forEach(([n], k) => { const y = 50 + k * 66, w = s5[k] / 7 * 300; ctx.save(); ctx.fillStyle = VCS.rgba(TC[k], k <= fr.k ? 0.75 : 0.12); ctx.fillRect(640, y, k <= fr.k ? w : 300, 34); ctx.restore(); plot.label(ctx, n, 630, y + 22, { size: 12.5, weight: 800, align: 'right', color: TC[k] }); if (k <= fr.k) plot.label(ctx, `${s5[k]} (${P.level(s5[k])})`, 648 + w, y + 22, { size: 12, weight: 700 }); });
        calc.textContent = `${P.TRAITS[fr.k][0]} = ${s5[fr.k]} → ${P.level(s5[fr.k])}`; return;
      }
      if (fr.ph === 'twin') {
        const fc = P.falconer(0.5, 0.25);
        [['MZ twins (100% genes)', 0.5, BLUE], ['DZ twins (≈ 50% genes)', 0.25, AMBER]].forEach(([n, r, c], k) => { const y = 70 + k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.7); ctx.fillRect(320, y, r * 600, 46); ctx.restore(); plot.label(ctx, n, 310, y + 28, { size: 13, weight: 800, align: 'right' }); plot.label(ctx, `r = ${r}`, 330 + r * 600, y + 28, { size: 13, weight: 700 }); });
        let x0 = 320; [['genes h²', fc.h2, PURPLE], ['shared env c²', fc.c2, SLATE], ['unique env e²', fc.e2, GREEN]].forEach(([n, v, c]) => { if (v > 0) { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.6); ctx.fillRect(x0, 270, v * 600, 50); ctx.restore(); plot.label(ctx, `${n} = ${v}`, x0 + v * 300, 300, { size: 13, weight: 800, align: 'center', color: '#fff' }); x0 += v * 600; } });
        plot.label(ctx, 'trait variation', 310, 300, { size: 13, weight: 800, align: 'right' });
        calc.textContent = `h² = 2(0.5 − 0.25) = ${fc.h2} · c² = 0.5 − 0.5 = ${fc.c2} · e² = 1 − 0.5 = ${fc.e2}`; return;
      }
      const X = a => 60 + Math.min(a, 85) / 85 * 880, cur = P.eriksonAt(age);
      P.ERIKSON.forEach(([c, a, b, v], k) => { const x0 = X(a), x1 = X(Math.min(b, 85)), on = k === cur, y = 120 + (k % 2) * 90; ctx.save(); ctx.fillStyle = VCS.rgba(TC[k % 5], on ? 0.8 : 0.15); ctx.fillRect(x0, y, x1 - x0 - 2, 70); ctx.restore(); if (x1 - x0 > 60 || on) { plot.label(ctx, v, (x0 + x1) / 2, y + 30, { size: 13, weight: 800, align: 'center', color: on ? '#fff' : TC[k % 5] }); plot.label(ctx, `${a}–${b > 100 ? '' : b}`, (x0 + x1) / 2, y + 52, { size: 10.5, align: 'center', color: on ? '#fff' : th.muted }); } });
      plot.line(ctx, [[X(age), 100], [X(age), 320]], RED, 2, [4, 3]); plot.label(ctx, `age ${age}`, X(age), 92, { size: 12.5, weight: 800, align: 'center', color: RED });
      plot.label(ctx, `${st[0]} → ${st[3]}`, 500, 370, { size: 16, weight: 800, align: 'center', color: RED });
      calc.textContent = `Erikson stage ${cur + 1} of 8: ${st[0]} (ages ${st[1]}–${st[2] > 100 ? 'death' : st[2]}), virtue ${st[3]}`;
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'age', 0, 85, 1, age, v => { age = v; kit.setFrames(build(), true); }, v => `${v} y`);
    return { frames: build(), render };
  });
})();
