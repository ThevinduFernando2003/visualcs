/* VisualCS simulation — CSMA/CD: carrier sense and inter-frame gap, a collision and jam on a shared cable, binary exponential back-off rounds where stations draw r until one wins (sliders: stations, seed), the growing range capped at 1023 and the 16-attempt limit, minimum frame size from cable length, and switching with VLAN tags, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('csma-cd-ethernet', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'CSMA/CD and Ethernet');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const SC = [BLUE, PURPLE, AMBER, GREEN, RED];
    let ns = 3, seed = 7;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const f = [], R = N.contend(seed, ns);
      f.push({ s: 0, kind: 'bus', phase: 0, t: 'Carrier sense: wait until the cable is idle for the inter-frame gap (9.6 µs), then send', x: 'Listen before talking.' });
      f.push({ s: 1, kind: 'bus', phase: 1, t: 'Two stations sensed idle at the same moment → signals overlap → collision detected → 32-bit jam', x: 'Both stop at once instead of wasting the whole frame.' });
      R.forEach((r, k) => f.push({ s: 2, kind: 'round', r, k, R, t: `Collision ${r.n}: k = ${r.k}, each picks r ∈ {0..${r.max}} → ${r.rs.join(', ')}${r.done ? ' → smallest is unique: that station sends first' : ' → tie at the minimum: collide again'}`, x: 'Each collision doubles the range of possible waits.' }));
      f.push({ s: 3, kind: 'range', t: 'Range 2ᵏ for n = 1…16: doubles to 1024 slots at n = 10, then stays; abort at 16 attempts', x: 'Waiting grows quickly under heavy contention.' });
      f.push({ s: 3, kind: 'minf', t: `Minimum frame: a 2500 m, 10 Mb/s network needs ≥ ${N.minFrameBits(2500, 10e6)} bits; the standard uses 512 bits (64 bytes) with margin`, x: 'A sender must still be transmitting when a far-end collision returns.' });
      f.push({ s: 4, kind: 'switch', t: 'Switched full-duplex Ethernet: one station per port, separate send/receive pairs → no collisions', x: 'CSMA/CD is disabled; the frame format remains.' });
      f.push({ s: 5, kind: 'vlan', t: '802.1Q VLANs: a 4-byte tag (VLAN ID) keeps divisions in separate broadcast domains on the same switches', x: 'Inter-VLAN traffic goes through a router or Layer-3 switch.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'bus') {
        plot.line(ctx, [[60, 200], [940, 200]], th.axis, 6);
        [150, 400, 650, 880].forEach((x, k) => { plot.line(ctx, [[x, 200], [x, 260]], th.axis, 3); box(ctx, x - 50, 260, 100, 50, SC[k], `S${k + 1}`, '', th); });
        if (fr.phase === 0) { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.4); ctx.fillRect(150, 188, 360, 24); ctx.restore(); plot.label(ctx, 'S1 frame →', 300, 175, { size: 14, weight: 800, color: BLUE }); }
        else { ctx.save(); ctx.fillStyle = VCS.rgba(BLUE, 0.4); ctx.fillRect(150, 188, 300, 24); ctx.fillStyle = VCS.rgba(PURPLE, 0.4); ctx.fillRect(330, 188, 320, 24); ctx.restore(); plot.circle(ctx, 400, 200, 40, RED, { lw: 4 }); plot.label(ctx, 'COLLISION → jam', 400, 140, { size: 18, weight: 800, align: 'center', color: RED }); }
        head.innerHTML = `<span class="ht-pill">SHARED CABLE</span><span class="ht-pill b">${fr.phase ? 'collision' : 'idle → send'}</span><span class="ht-pill g">half duplex</span>`;
      } else if (fr.kind === 'round') {
        const r = fr.r, mx = r.max + 1, w = Math.min(60, 860 / mx);
        for (let s = 0; s < Math.min(mx, 16); s++) { box(ctx, 70 + s * w, 60, w - 4, 34, SLATE, String(s), '', th, 0.06); }
        if (mx > 16) plot.label(ctx, `… up to ${r.max}`, 70 + 16 * w + 10, 82, { size: 13, color: th.muted });
        const min = Math.min(...r.rs);
        r.rs.forEach((v, k) => { const x = 70 + Math.min(v, 15) * w + w / 2 - 2, y = 130 + k * 50; plot.circle(ctx, x, y, 16, SC[k], { fill: VCS.rgba(SC[k], v === min ? 0.5 : 0.2), lw: 2 }); plot.label(ctx, `S${k + 1}`, x, y + 5, { size: 12, weight: 800, align: 'center', color: th.text }); plot.label(ctx, `r = ${v}`, 60 + 16 * w + 60, y + 5, { size: 14, weight: 800, color: v === min ? (r.done ? GREEN : RED) : th.text }); });
        plot.label(ctx, r.done ? 'unique minimum → that station transmits' : 'tie → another collision', 70, 400, { size: 17, weight: 800, color: r.done ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">BACK-OFF</span><span class="ht-pill b">n = ${r.n}</span><span class="ht-pill g">0..${r.max}</span>`;
      } else if (fr.kind === 'range') {
        const x0 = 80, y0 = 380, bw = 52;
        for (let n = 1; n <= 16; n++) { const b = N.backoffRange(n), h = Math.log2(b.max + 1) * 28; ctx.save(); ctx.fillStyle = VCS.rgba(n >= 16 ? RED : n > 10 ? AMBER : BLUE, 0.5); ctx.fillRect(x0 + (n - 1) * bw, y0 - h, bw - 6, h); ctx.restore(); plot.label(ctx, String(b.max + 1), x0 + (n - 1) * bw + (bw - 6) / 2, y0 - h - 6, { size: 10, align: 'center', color: th.text }); plot.label(ctx, String(n), x0 + (n - 1) * bw + (bw - 6) / 2, y0 + 18, { size: 11, align: 'center', color: th.muted }); }
        plot.label(ctx, 'collision n → number of slots 2^min(n,10) (log scale); n = 16 aborts', 500, 40, { size: 14, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">RANGE</span><span class="ht-pill b">cap 1024</span><span class="ht-pill g">abort 16</span>';
      } else if (fr.kind === 'minf') {
        plot.line(ctx, [[100, 120], [900, 120]], th.axis, 5); box(ctx, 50, 140, 100, 44, BLUE, 'A', '', th); box(ctx, 850, 140, 100, 44, PURPLE, 'B', '', th);
        plot.arrow(ctx, 100, 210, 880, 250, BLUE, { w: 2, label: 'A’s first bit reaches B (t = τ)' }); plot.arrow(ctx, 880, 270, 100, 310, RED, { w: 2, label: 'B’s collision returns (2τ)' });
        plot.label(ctx, `A must still be sending at 2τ → frame ≥ 2τ·R = ${N.minFrameBits(2500, 10e6)} bits for 2.5 km at 10 Mb/s`, 500, 370, { size: 15, weight: 800, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">MIN FRAME</span><span class="ht-pill b">2τR</span><span class="ht-pill g">64 bytes</span>';
      } else if (fr.kind === 'switch') {
        box(ctx, 400, 170, 200, 70, GREEN, 'Switch', 'MAC table', th, 0.2);
        [[100, 60], [100, 290], [820, 60], [820, 290]].forEach(([x, y], k) => { box(ctx, x, y, 90, 50, SC[k], `S${k + 1}`, '', th); plot.arrow(ctx, x + 90 * (x < 500) , y + 18, x < 500 ? 400 : 600, 195, SC[k], { w: 2 }); plot.arrow(ctx, x < 500 ? 400 : 600, 215, x + 90 * (x < 500), y + 34, SC[k], { w: 2, dash: [5, 4] }); });
        plot.label(ctx, 'full duplex: send and receive at once, no shared medium', 500, 400, { size: 15, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">SWITCHED</span><span class="ht-pill b">no collisions</span><span class="ht-pill g">per-port</span>';
      } else if (fr.kind === 'vlan') {
        const F = [['Dst MAC', 6, SLATE], ['Src MAC', 6, SLATE], ['802.1Q tag', 4, RED], ['Type', 2, SLATE], ['Payload', 20, BLUE], ['FCS', 4, AMBER]]; let x = 60;
        F.forEach(([l, b, c]) => { const w = b * 20; box(ctx, x, 60, w, 54, c, l, `${b === 20 ? '46–1500' : b} B`, th, 0.18); x += w; });
        plot.label(ctx, 'tag = TPID 0x8100 · priority (3 bits) · VLAN ID (12 bits)', 500, 150, { size: 14, align: 'center', color: RED });
        [['HR VLAN 10', BLUE], ['Accounts VLAN 20', PURPLE], ['Servers VLAN 30', GREEN]].forEach(([l, c], k) => box(ctx, 80 + k * 300, 220, 240, 60, c, l, 'own broadcast domain', th));
        box(ctx, 380, 330, 240, 60, AMBER, 'Layer-3 switch', 'routes between VLANs', th, 0.2);
        head.innerHTML = '<span class="ht-pill">VLAN</span><span class="ht-pill b">802.1Q</span><span class="ht-pill g">4094 IDs</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'stations contending', 2, 5, 1, ns, v => { ns = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    kit.slider(ctrl, 'random seed', 1, 30, 1, seed, v => { seed = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
