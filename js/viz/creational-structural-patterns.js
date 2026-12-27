/* VisualCS simulation — creational and structural patterns running: a shape factory and two themed widget families, a builder log with validation, singleton instance counts and a shallow-copy leak, an adapter converting readings, decorators wrapping a drink layer by layer, a composite folder tree summing sizes, a facade fanning out to subsystem calls and a caching proxy’s hits and misses (sliders: number of decorators, cache lifetime), from VCS.dpat */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('creational-structural-patterns', function (kit) {
    const P = VCS.dpat, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 440, 'Creational and structural patterns');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', TEAL = '#0d9488';
    const ADDS = ['milk', 'pearls', 'shot', 'jelly', 'cream'];
    let nd = 3, ttl = 10;
    function build() {
      const f = [];
      const shapes = [['circle', 1.5], ['rect', 4, 2.5], ['triangle', 3, 4, 5], ['hexagon', 1.4]].map(([k, ...a]) => [k, a, P.makeShape(k, ...a)]);
      f.push({ s: 0, kind: 'factory', shapes, t: 'factory: ' + shapes.map(([k, a, o]) => `makeShape("${k}") → ${o.constructor.name}, area ${o.area().toFixed(2)}`).join(' · '), x: 'Callers name what they want; the factory picks the class.' });
      f.push({ s: 0, kind: 'themes', t: `abstract factory: light and dark families; buildScreen(dark) consistent = ${P.consistent(P.buildScreen(P.THEMES.dark))}; mixing a dark button with a light checkbox = ${P.consistent([P.THEMES.dark.button(), P.THEMES.light.checkbox()])}`, x: 'One factory per family makes mismatched widgets impossible.' });
      const ok = new P.RequestBuilder().url('https://api.example.com/orders').query('status', 'open').header('Accept', 'json').timeout(10).build(), bad = new P.RequestBuilder().method('GET').json({ a: 1 }).build();
      f.push({ s: 1, kind: 'builder', ok, bad, t: `builder: ${ok.log.length} steps → ${ok.req.full}; invalid builder → ${bad.errs.join(', ')}`, x: 'build() validates once and returns an immutable object.' });
      const sg = P.singletonDemo(), pr = P.prototypeDemo();
      f.push({ s: 2, kind: 'single', sg, pr, t: `singleton: 5 requests → ${sg.plainCreated} objects without, ${sg.singletonCreated} with (a change by one module is seen by all); prototype: template lines after editing a clone — shallow ${pr.shallowLeak}, deep ${pr.deepLeak}`, x: 'Sharing is the point of a singleton and also its danger; shallow clones share nested data.' });
      const ad = [32, 68, 98.6, 104].map(fv => [fv, new P.CelsiusAdapter(new P.LegacySensor(fv)).celsius()]);
      f.push({ s: 3, kind: 'adapter', ad, t: 'adapter: ' + ad.map(([a, b]) => `${a} °F → ${b} °C`).join(' · '), x: 'The client only knows celsius(); the adapter translates.' });
      const dec = P.decorate(P.BASE, ADDS.slice(0, nd));
      dec.chain.forEach((c, k) => f.push({ s: 3, kind: 'decorator', dec, k, t: `decorator layer ${k}: ${c.desc} = $${c.cost.toFixed(2)}`, x: k ? 'Each wrapper calls the inner cost() and adds its own price.' : 'The base drink before any wrapper.' }));
      f[f.length - 1].t += ` · ${nd} decorator classes instead of 2^${nd} = ${2 ** nd} subclasses`;
      f.push({ s: 4, kind: 'composite', t: `composite: size(project) = ${P.size(P.TREE)} KB, ${P.count(P.TREE)} files; size(src) = ${P.size(P.TREE.kids[0])} KB`, x: 'Folders and files answer size() the same way; folders just ask their children.' });
      const fa = P.facadeDemo();
      f.push({ s: 5, kind: 'facade', fa, t: `facade: client calls watch("…") once → ${fa.calls.length} subsystem calls`, x: 'The facade hides the order and detail of the subsystem calls.' });
      const px = P.proxyDemo(undefined, ttl >= 10 ? Infinity : ttl);
      f.push({ s: 5, kind: 'proxy', px, t: `caching proxy (lifetime ${ttl >= 10 ? '∞' : ttl + ' requests'}): ${px.total} requests → ${px.real} real calls, ${px.hits} hits (hit rate ${(px.hits / px.total * 100).toFixed(0)} %)`, x: 'Same interface as the service; it decides whether the real call is needed.', end: true });
      return f;
    }
    function box(ctx, x, y, w, h, c, t1, t2) { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 2 : h / 2 + 5), { size: 14, weight: 800, align: 'center', color: c }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 16, { size: 12, align: 'center', mono: true, color: plot.theme().text }); }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'factory') {
        box(ctx, 380, 20, 240, 56, AMBER, 'makeShape(kind, …args)', 'registry → class');
        fr.shapes.forEach(([k, a, o], j) => { const x = 40 + j * 240; plot.arrow(ctx, 500, 76, x + 100, 150, th.muted, { w: 1.5 }); box(ctx, x, 150, 200, 70, BLUE, o.constructor.name, `"${k}"(${a.join(', ')})`); plot.label(ctx, `area ${o.area().toFixed(3)}`, x + 100, 250, { size: 14, align: 'center', mono: true, color: GREEN }); });
        head.innerHTML = '<span class="ht-pill">FACTORY</span><span class="ht-pill b">4 classes, 1 call</span>';
      } else if (fr.kind === 'themes') {
        ['light', 'dark'].forEach((t, j) => { const x0 = 60 + j * 470, ws = P.buildScreen(P.THEMES[t]); plot.label(ctx, `${t}Factory`, x0, 40, { size: 16, weight: 800, color: PURPLE }); ws.forEach((w, k) => { ctx.fillStyle = w.bg; ctx.fillRect(x0, 70 + k * 100, 380, 76); ctx.strokeStyle = th.axis; ctx.strokeRect(x0, 70 + k * 100, 380, 76); plot.label(ctx, `${w.kind} (${w.theme})`, x0 + 190, 114 + k * 100, { size: 16, weight: 800, align: 'center', color: w.fg }); }); });
        head.innerHTML = '<span class="ht-pill">ABSTRACT FACTORY</span><span class="ht-pill g">consistent families</span>';
      } else if (fr.kind === 'builder') {
        plot.label(ctx, 'new RequestBuilder()', 40, 40, { size: 15, weight: 800, mono: true, color: BLUE });
        fr.ok.log.forEach((s, k) => plot.label(ctx, '  .' + s, 40, 72 + k * 28, { size: 14, mono: true, color: th.text }));
        plot.label(ctx, '  .build()  ✓', 40, 72 + fr.ok.log.length * 28, { size: 14, mono: true, weight: 800, color: GREEN });
        plot.label(ctx, JSON.stringify({ method: fr.ok.req.method, url: fr.ok.req.full, timeout: fr.ok.req.timeout }), 40, 240, { size: 12, mono: true, color: GREEN });
        plot.label(ctx, 'new RequestBuilder()', 560, 40, { size: 15, weight: 800, mono: true, color: BLUE });
        fr.bad.log.forEach((s, k) => plot.label(ctx, '  .' + s, 560, 72 + k * 28, { size: 14, mono: true, color: th.text }));
        plot.label(ctx, '  .build()  ✗', 560, 72 + fr.bad.log.length * 28, { size: 14, mono: true, weight: 800, color: RED });
        fr.bad.errs.forEach((e, k) => plot.label(ctx, '• ' + e, 560, 180 + k * 26, { size: 14, weight: 700, color: RED }));
        head.innerHTML = '<span class="ht-pill">BUILDER</span><span class="ht-pill g">valid</span><span class="ht-pill r">2 errors</span>';
      } else if (fr.kind === 'single') {
        plot.label(ctx, 'new Config() ×5', 40, 36, { size: 14, weight: 800, color: RED }); plot.label(ctx, 'getConfig() ×5', 40, 196, { size: 14, weight: 800, color: GREEN });
        for (let k = 0; k < 5; k++) { box(ctx, 40 + k * 90, 50, 76, 40, th.muted, `M${k + 1}`); plot.arrow(ctx, 78 + k * 90, 90, 78 + k * 90, 120, RED, { w: 1.5 }); box(ctx, 40 + k * 90, 120, 76, 40, RED, 'Config'); box(ctx, 40 + k * 90, 210, 76, 40, th.muted, `M${k + 1}`); plot.arrow(ctx, 78 + k * 90, 250, 258, 300, GREEN, { w: 1.5 }); }
        box(ctx, 200, 300, 116, 50, GREEN, 'Config (1)', `region ${fr.sg.seen}`);
        plot.label(ctx, 'prototype clone + push a line', 560, 36, { size: 14, weight: 800, color: PURPLE });
        [['shallow { ...proto }', fr.pr.shallowLeak, RED], ['deep clone', fr.pr.deepLeak, GREEN]].forEach(([l, n, c], k) => { box(ctx, 560, 60 + k * 140, 380, 110, c, l, `template now has ${n} line${n > 1 ? 's' : ''}`); });
        head.innerHTML = '<span class="ht-pill">SINGLETON · PROTOTYPE</span>';
      } else if (fr.kind === 'adapter') {
        box(ctx, 40, 150, 200, 80, AMBER, 'LegacySensor', 'readFahrenheit()'); box(ctx, 400, 150, 200, 80, PURPLE, 'CelsiusAdapter', '(f − 32)·5/9'); box(ctx, 760, 150, 200, 80, BLUE, 'Client', 'needs celsius()');
        plot.arrow(ctx, 240, 190, 400, 190, th.muted, { w: 2 }); plot.arrow(ctx, 600, 190, 760, 190, th.muted, { w: 2 });
        fr.ad.forEach(([a, b], k) => plot.label(ctx, `${a} °F → ${b} °C`, 400 + 100, 280 + k * 26, { size: 15, align: 'center', mono: true, weight: 700, color: PURPLE }));
        head.innerHTML = '<span class="ht-pill">ADAPTER</span>';
      } else if (fr.kind === 'decorator') {
        const L = fr.dec.layers.slice(0, fr.k + 1), cx = 330, cy = 220;
        for (let k = L.length - 1; k >= 0; k--) { const r = 60 + k * 34, c = k ? [BLUE, AMBER, PURPLE, RED, TEAL][(k - 1) % 5] : GREEN; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.stroke(); plot.label(ctx, k ? L[k] : 'Green tea', cx, cy - r + 20, { size: 12, weight: 800, align: 'center', color: c }); }
        fr.dec.chain.slice(0, fr.k + 1).forEach((c, k) => plot.label(ctx, `$${c.cost.toFixed(2)}  ${k ? '+ ' + fr.dec.layers[k] : 'base'}`, 640, 80 + k * 34, { size: 16, weight: 800, mono: true, color: k === fr.k ? AMBER : th.text }));
        head.innerHTML = `<span class="ht-pill">DECORATOR</span><span class="ht-pill b">${fr.k} layer${fr.k === 1 ? '' : 's'}</span><span class="ht-pill g">$${fr.dec.chain[fr.k].cost.toFixed(2)}</span>`;
      } else if (fr.kind === 'composite') {
        plot.tree(ctx, P.TREE, { x: 30, y: 20, w: 940, h: 360 }, { kids: n => n.kids || [], text: n => n.name, color: n => n.kids ? PURPLE : BLUE, sub: n => P.size(n) + ' KB', r: 38, size: 11, maxDy: 110 });
        head.innerHTML = `<span class="ht-pill">COMPOSITE</span><span class="ht-pill g">${P.size(P.TREE)} KB</span>`;
      } else if (fr.kind === 'facade') {
        box(ctx, 40, 180, 160, 60, BLUE, 'Client', 'watch(film)'); box(ctx, 300, 170, 180, 80, AMBER, 'HomeTheatre', 'facade');
        plot.arrow(ctx, 200, 210, 300, 210, BLUE, { w: 2.5, label: '1 call' });
        fr.fa.calls.forEach((c, k) => { const y = 40 + k * 52; plot.arrow(ctx, 480, 210, 600, y + 4, th.muted, { w: 1.3 }); plot.label(ctx, `${k + 1}. ${c}`, 610, y + 9, { size: 14, mono: true, weight: 700, color: th.text }); });
        head.innerHTML = `<span class="ht-pill">FACADE</span><span class="ht-pill b">1 → ${fr.fa.calls.length}</span>`;
      } else {
        const w = 88; fr.px.log.forEach((l, k) => { const x = 40 + k * w, c = l.hit ? GREEN : RED; box(ctx, x, 100, w - 10, 60, c, l.c, l.hit ? 'hit' : 'miss'); if (!l.hit) plot.arrow(ctx, x + (w - 10) / 2, 160, x + (w - 10) / 2, 250, RED, { w: 2 }); plot.label(ctx, `#${k + 1}`, x + (w - 10) / 2, 90, { size: 11, align: 'center', color: th.muted }); });
        box(ctx, 40, 250, 870, 50, PURPLE, `slow weather service — ${fr.px.real} real calls`);
        head.innerHTML = `<span class="ht-pill">PROXY</span><span class="ht-pill g">${fr.px.hits} hits</span><span class="ht-pill r">${fr.px.real} misses</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'decorators', 1, 5, 1, nd, v => { nd = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'cache lifetime', 1, 10, 1, ttl, v => { ttl = Math.round(v); kit.setFrames(build(), true); }, v => Math.round(v) >= 10 ? '∞' : Math.round(v) + ' requests');
    return { frames: build(), render };
  });
})();
