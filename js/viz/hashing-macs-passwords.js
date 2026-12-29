/* VisualCS simulation — hashing, MACs and passwords: SHA-256 avalanche as a 16 × 16 bit grid, a birthday collision search on a truncated hash against the probability curve, HMAC's inner and outer passes, a rejected role change, salted password hashes for two users, and cracking times on a log scale (slider: kept hash bits), from VCS.sec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('hashing-macs-passwords', function (kit) {
    const Q = VCS.sec, plot = VCS.plot, u = Q.utf8;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Hashes, MACs and password storage');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    let BITS = 16;
    function build() {
      const f = [], d1 = Q.sha256(u('transfer 100')), d2 = Q.sha256(u('transfer 900'));
      f.push({ s: 0, kind: 'aval', d1, d2, t: `SHA-256 of “transfer 100” vs “transfer 900”: ${Q.bitsDiff(d1, d2)} of 256 bits differ`, x: 'A good hash makes each output bit flip with probability ½ for any input change.' });
      const b = Q.birthday(BITS), N = 2 ** BITS;
      [0.25, 0.5, 0.75, 1].forEach(q => { const k = Math.max(1, Math.round(b.tries * q)); f.push({ s: 1, kind: 'bday', b, k, N, t: q < 1 ? `${k} messages hashed, keeping ${BITS} bits (${N.toLocaleString('en-US')} values): no repeat yet · P(collision by now) ≈ ${(Q.pColl(k, N) * 100).toFixed(0)} %` : `collision! msg-${b.j} and msg-${b.i} share prefix ${b.v.toString(16)} after ${b.tries} tries (≈ ${Math.round(1.18 * Math.sqrt(N))} expected for 50 %)`, x: 'Collisions appear after about √N tries, not N.' }); });
      const k = u('server-key'), t1 = Q.hex(Q.hmac(Q.sha256, k, u('user=42&role=viewer'))), t2 = Q.hex(Q.hmac(Q.sha256, k, u('user=42&role=admin')));
      f.push({ s: 2, kind: 'hmac', t1, t: `HMAC-SHA-256(server-key, “user=42&role=viewer”) = ${t1.slice(0, 32)}…`, x: 'Inner hash with K ⊕ ipad, outer hash with K ⊕ opad.' });
      f.push({ s: 3, kind: 'tamper', t1, t2, t: 'attacker changes role=viewer to role=admin but cannot compute the new tag → server recomputes and rejects', x: 'Without the key, the attacker can only guess a 256-bit tag.' });
      const pA = Q.hex(Q.pbkdf2(u('correct horse'), u('salt-A1'), 1000, 16)), pB = Q.hex(Q.pbkdf2(u('correct horse'), u('salt-B7'), 1000, 16)), plain = Q.hex(Q.sha256(u('correct horse')));
      f.push({ s: 4, kind: 'salt', pA, pB, plain, t: 'two users, same password: unsalted hashes are identical; salted PBKDF2 hashes differ', x: 'A precomputed table would have to be rebuilt for every salt.' });
      f.push({ s: 5, kind: 'crack', t: '8 lowercase letters (26⁸ ≈ 2.1 × 10¹¹): 21 s at 10¹⁰ guesses/s vs 242 days at 10⁴ guesses/s; 12 random letters and digits: far beyond either', x: 'Guess rates are illustrative; cost parameters and password length dominate.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'aval') {
        [[fr.d1, '“transfer 100”', 60], [fr.d2, '“transfer 900”', 380]].forEach(([d, t, x0]) => { plot.label(ctx, t, x0, 40, { size: 14, weight: 800, color: th.text }); for (let k = 0; k < 256; k++) { const bit = d[k >> 3] >> (7 - (k & 7)) & 1, diff = ((fr.d1[k >> 3] ^ fr.d2[k >> 3]) >> (7 - (k & 7))) & 1; ctx.fillStyle = bit ? VCS.rgba(diff ? RED : BLUE, 0.75) : VCS.rgba(diff ? RED : BLUE, 0.1); ctx.fillRect(x0 + (k % 16) * 18, 55 + Math.floor(k / 16) * 18, 16, 16); } });
        plot.label(ctx, `${Q.bitsDiff(fr.d1, fr.d2)} / 256`, 720, 180, { size: 30, weight: 800, color: RED }); plot.label(ctx, 'bits differ (red)', 720, 215, { size: 14, color: th.muted }); plot.label(ctx, 'ideal ≈ 128', 720, 245, { size: 14, color: th.muted });
        head.innerHTML = '<span class="ht-pill">AVALANCHE</span>';
      } else if (fr.kind === 'bday') {
        const X0 = 80, Y0 = 380, W = 840, H = 300, kmax = Math.max(fr.b.tries, Math.round(2.5 * Math.sqrt(fr.N))), pts = [];
        for (let k = 0; k <= kmax; k += Math.max(1, Math.round(kmax / 200))) pts.push([X0 + k / kmax * W, Y0 - Q.pColl(k, fr.N) * H]);
        plot.line(ctx, [[X0, Y0], [X0 + W, Y0]], th.muted, 1.5); plot.line(ctx, [[X0, Y0], [X0, Y0 - H]], th.muted, 1.5); plot.line(ctx, pts, PURPLE, 2.5);
        plot.line(ctx, [[X0, Y0 - H / 2], [X0 + W, Y0 - H / 2]], VCS.rgba(th.muted, 0.5), 1, [4, 4]); plot.label(ctx, '50 %', X0 - 8, Y0 - H / 2 + 4, { size: 11, align: 'right', color: th.muted }); plot.label(ctx, '100 %', X0 - 8, Y0 - H + 4, { size: 11, align: 'right', color: th.muted });
        const x = X0 + fr.k / kmax * W; plot.line(ctx, [[x, Y0], [x, Y0 - H]], fr.k === fr.b.tries ? RED : AMBER, 2.5); plot.label(ctx, `${fr.k} tries`, x + 6, Y0 - H - 6, { size: 13, weight: 800, color: fr.k === fr.b.tries ? RED : AMBER });
        plot.label(ctx, 'messages hashed →', X0 + W, Y0 + 24, { size: 12, align: 'right', color: th.muted }); plot.label(ctx, 'P(at least one collision)', X0, Y0 - H - 24, { size: 12, color: th.muted });
        head.innerHTML = `<span class="ht-pill">BIRTHDAY</span><span class="ht-pill ${fr.k === fr.b.tries ? 'r' : 'b'}">${fr.k === fr.b.tries ? 'collision' : fr.k + ' tries'}</span>`;
      } else if (fr.kind === 'hmac' || fr.kind === 'tamper') {
        const box = (x, y, w, t, s, c) => { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, 70); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 70); plot.label(ctx, t, x + w / 2, y + 30, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, x + w / 2, y + 54, { size: 12, mono: true, align: 'center', color: th.muted }); };
        if (fr.kind === 'hmac') {
          box(40, 60, 260, 'K ⊕ ipad ‖ message', '0x36 repeated, then data', BLUE); box(370, 60, 200, 'inner SHA-256', '32 bytes', BLUE); box(40, 200, 260, 'K ⊕ opad ‖ inner', '0x5c repeated', PURPLE); box(370, 200, 200, 'outer SHA-256', 'tag', PURPLE);
          plot.arrow(ctx, 300, 95, 370, 95, th.muted, { w: 2 }); plot.arrow(ctx, 470, 130, 170, 200, th.muted, { w: 2, bend: 0.2 }); plot.arrow(ctx, 300, 235, 370, 235, th.muted, { w: 2 });
          plot.label(ctx, fr.t1.slice(0, 32), 620, 230, { size: 14, mono: true, color: GREEN, weight: 800 }); plot.label(ctx, fr.t1.slice(32), 620, 254, { size: 14, mono: true, color: GREEN, weight: 800 });
        } else {
          plot.label(ctx, 'request sent:   user=42&role=viewer', 60, 80, { size: 16, mono: true, color: th.text }); plot.label(ctx, 'tag: ' + fr.t1.slice(0, 40) + '…', 60, 110, { size: 14, mono: true, color: GREEN });
          plot.label(ctx, 'attacker sends: user=42&role=admin', 60, 180, { size: 16, mono: true, color: RED, weight: 800 }); plot.label(ctx, 'tag: ' + fr.t1.slice(0, 40) + '… (copied)', 60, 210, { size: 14, mono: true, color: th.muted });
          plot.label(ctx, 'server recomputes: ' + fr.t2.slice(0, 40) + '…', 60, 270, { size: 14, mono: true, color: PURPLE }); plot.label(ctx, '✘ tags differ → 401, request rejected', 60, 330, { size: 20, weight: 800, color: RED });
        }
        head.innerHTML = `<span class="ht-pill">HMAC</span>` + (fr.kind === 'tamper' ? '<span class="ht-pill r">forgery rejected</span>' : '');
      } else if (fr.kind === 'salt') {
        [['user 17', 'salt-A1', fr.pA], ['user 58', 'salt-B7', fr.pB]].forEach(([n, s, h], k) => { const y = 70 + k * 120; plot.label(ctx, `${n} · password “correct horse” · ${s}`, 60, y, { size: 15, weight: 800, color: th.text }); plot.label(ctx, 'unsalted SHA-256: ' + fr.plain.slice(0, 32) + '…', 60, y + 30, { size: 13, mono: true, color: RED }); plot.label(ctx, 'salted PBKDF2:    ' + h, 60, y + 58, { size: 13, mono: true, color: GREEN }); });
        plot.label(ctx, 'red: identical for both users · green: different', 60, 340, { size: 14, color: th.muted });
        head.innerHTML = '<span class="ht-pill">SALT</span>';
      } else {
        const rows = [['8 lowercase, fast hash (10¹⁰/s)', 26 ** 8 / 1e10, RED], ['8 lowercase, slow KDF (10⁴/s)', 26 ** 8 / 1e4, AMBER], ['12 letters + digits, fast hash', 62 ** 12 / 1e10, BLUE], ['12 letters + digits, slow KDF', 62 ** 12 / 1e4, GREEN]];
        const fmt = s => s < 120 ? s.toFixed(0) + ' s' : s < 86400 * 2 ? (s / 3600).toFixed(1) + ' h' : s < 86400 * 730 ? (s / 86400).toFixed(0) + ' days' : ((y, e) => e < 6 ? '≈ ' + Math.round(y).toLocaleString('en-US') + ' years' : e < 9 ? '≈ ' + (y / 1e6).toFixed(0) + ' million years' : '≈ ' + (y / 1e9).toFixed(0) + ' billion years')(s / 31557600, Math.floor(Math.log10(s / 31557600)));
        rows.forEach(([t, s, c], k) => { const y = 60 + k * 85, w = Math.log10(s + 1) / 18 * 560; plot.label(ctx, t, 60, y + 24, { size: 13, weight: 800, color: th.text }); ctx.fillStyle = VCS.rgba(c, 0.5); ctx.fillRect(330, y, w, 40); plot.label(ctx, fmt(s), 340 + w, y + 26, { size: 14, weight: 800, color: c }); });
        plot.label(ctx, 'worst-case exhaustive search, log scale', 330, 410, { size: 12, color: th.muted });
        head.innerHTML = '<span class="ht-pill">CRACK TIME</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'hash bits kept for the collision search', 8, 18, 1, BITS, v => { BITS = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
