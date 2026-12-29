/* VisualCS simulation — public-key cryptography: toy RSA key generation, encryption and decryption of a chosen message, textbook-RSA malleability, signing and a failed verification, Diffie–Hellman between two parties, and a man-in-the-middle relaying two different secrets (slider: message m), from VCS.sec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('public-key-cryptography', function (kit) {
    const Q = VCS.sec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Public-key cryptography');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const K = Q.RSA;
    let M = 920;
    function build() {
      const f = [], c = Q.rsaEnc(M), two = Q.rsaEnc(2), c2 = c * two % K.n, s = Q.sign(1234), D = Q.dh(467, 153, 197);
      f.push({ s: 0, kind: 'keys', t: `p = 47, q = 59 → n = ${K.n}, φ = ${K.phi}; e = 17 → d = 17⁻¹ mod ${K.phi} = ${K.d}`, x: 'Public key (n, e) can be published; d stays private.' });
      f.push({ s: 1, kind: 'flow', a: `m = ${M}`, op: `m¹⁷ mod ${K.n}`, b: `c = ${c}`, who: ['sender', 'Bob’s public key'], c: BLUE, t: `encrypt: ${M}¹⁷ mod ${K.n} = ${c}`, x: 'Anyone can encrypt to Bob with Bob’s public key.' });
      f.push({ s: 1, kind: 'flow', a: `c = ${c}`, op: `c¹⁵⁷ mod ${K.n}`, b: `m = ${Q.rsaDec(c)}`, who: ['Bob', 'Bob’s private key'], c: GREEN, t: `decrypt: ${c}¹⁵⁷ mod ${K.n} = ${Q.rsaDec(c)}`, x: 'Only the private exponent undoes the public one.' });
      f.push({ s: 2, kind: 'flow', a: `c = ${c}`, op: `× 2¹⁷ (= ${two})`, b: `c′ = ${c2}`, who: ['attacker', 'no key needed'], c: RED, extra: `Bob decrypts c′ → ${Q.rsaDec(c2)} = 2 · ${M} mod ${K.n}`, t: `malleability: ${c} · ${two} mod ${K.n} = ${c2}, which decrypts to ${Q.rsaDec(c2)}`, x: 'Textbook RSA lets an attacker transform plaintexts blindly; OAEP padding prevents it.' });
      f.push({ s: 3, kind: 'flow', a: 'h = 1234', op: `h¹⁵⁷ mod ${K.n}`, b: `s = ${s}`, who: ['signer', 'private key'], c: PURPLE, extra: `anyone checks s¹⁷ mod ${K.n} = ${Q.pw(s, 17, K.n)} = h ✔`, t: `sign: 1234¹⁵⁷ mod ${K.n} = ${s}; verify: ${s}¹⁷ mod ${K.n} = 1234`, x: 'Signatures run RSA “backwards”: private to create, public to check.' });
      f.push({ s: 3, kind: 'flow', a: 'h′ = 1235 (changed message)', op: `s¹⁷ mod ${K.n}`, b: `${Q.pw(s, 17, K.n)} ≠ 1235`, who: ['verifier', 'public key'], c: RED, extra: 'signature invalid → reject', t: 'a one-unit change to the hashed message makes verification fail', x: 'Real schemes sign a cryptographic hash with PSS padding.' });
      [0, 1, 2].forEach(k => f.push({ s: 4, kind: 'dh', D, k, t: ['public: p = 467, g = 2; Alice picks a = 153, Bob picks b = 197 (secret)', `Alice sends A = 2¹⁵³ mod 467 = ${D.A}; Bob sends B = 2¹⁹⁷ mod 467 = ${D.B}`, `Alice: Bᵃ = ${D.kA}; Bob: Aᵇ = ${D.kB} → same key ${D.kA}; the eavesdropper sees only 467, 2, ${D.A}, ${D.B}`][k], x: 'Recovering a from A is the discrete-log problem.' }));
      f.push({ s: 5, kind: 'mitm', D, t: `Mallory swaps in its own values: Alice shares ${Q.pw(D.A, 59, 467)} with Mallory, Bob shares ${Q.pw(D.B, 101, 467)} with Mallory`, x: 'Signing the DH values (with certificates) stops this.', end: true });
      return f;
    }
    function box(ctx, th, x, y, w, h, t1, t2, c) { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 2 : h / 2 + 6), { size: 17, weight: 800, align: 'center', color: th.text }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 22, { size: 13, align: 'center', color: th.muted }); }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'keys') {
        [['p = 47', 'secret prime', AMBER], ['q = 59', 'secret prime', AMBER], [`n = ${K.n}`, 'public modulus', BLUE], [`φ = ${K.phi}`, 'secret', AMBER], ['e = 17', 'public exponent', BLUE], [`d = ${K.d}`, 'private exponent', RED]].forEach(([a, b, c], k) => box(ctx, th, 60 + (k % 3) * 300, 60 + Math.floor(k / 3) * 150, 260, 100, a, b, c));
        plot.label(ctx, `check: 17 · ${K.d} = ${17 * K.d} = ${K.phi} + 1 ≡ 1 (mod φ)`, 60, 380, { size: 15, mono: true, color: GREEN, weight: 800 });
        head.innerHTML = '<span class="ht-pill">RSA KEYS</span><span class="ht-pill b">public (n, e)</span><span class="ht-pill r">private d</span>';
      } else if (fr.kind === 'flow') {
        box(ctx, th, 50, 150, 240, 90, fr.a, fr.who[0], BLUE); box(ctx, th, 380, 150, 240, 90, fr.op, fr.who[1], fr.c); box(ctx, th, 710, 150, 240, 90, fr.b, '', fr.c);
        plot.arrow(ctx, 290, 195, 380, 195, th.muted, { w: 2.5 }); plot.arrow(ctx, 620, 195, 710, 195, th.muted, { w: 2.5 });
        if (fr.extra) plot.label(ctx, fr.extra, 500, 320, { size: 16, weight: 800, align: 'center', color: fr.c });
        head.innerHTML = `<span class="ht-pill">${['', 'RSA', 'MALLEABILITY', 'SIGNATURE'][fr.s]}</span>` + (fr.c === RED ? '<span class="ht-pill r">problem</span>' : '');
      } else if (fr.kind === 'dh') {
        const D = fr.D; box(ctx, th, 40, 60, 260, 90, 'Alice', 'secret a = 153', BLUE); box(ctx, th, 700, 60, 260, 90, 'Bob', 'secret b = 197', GREEN); box(ctx, th, 370, 60, 260, 90, 'public', 'p = 467, g = 2', '#64748b');
        if (fr.k >= 1) { plot.arrow(ctx, 300, 200, 700, 200, BLUE, { w: 2.5, label: `A = ${D.A}` }); plot.arrow(ctx, 700, 250, 300, 250, GREEN, { w: 2.5, label: `B = ${D.B}` }); }
        if (fr.k >= 2) { box(ctx, th, 40, 300, 260, 80, `K = ${D.B}¹⁵³ = ${D.kA}`, 'mod 467', PURPLE); box(ctx, th, 700, 300, 260, 80, `K = ${D.A}¹⁹⁷ = ${D.kB}`, 'mod 467', PURPLE); plot.label(ctx, 'eavesdropper sees 467, 2, ' + D.A + ', ' + D.B, 500, 345, { size: 13, align: 'center', color: th.muted }); }
        head.innerHTML = `<span class="ht-pill">DIFFIE–HELLMAN</span>` + (fr.k >= 2 ? `<span class="ht-pill g">shared ${D.kA}</span>` : '');
      } else {
        const D = fr.D, kA = Q.pw(D.A, 59, 467), kB = Q.pw(D.B, 101, 467);
        box(ctx, th, 30, 80, 230, 90, 'Alice', `key ${kA}`, BLUE); box(ctx, th, 385, 80, 230, 90, 'Mallory', 'secrets 59 and 101', RED); box(ctx, th, 740, 80, 230, 90, 'Bob', `key ${kB}`, GREEN);
        plot.arrow(ctx, 260, 110, 385, 110, BLUE, { w: 2, label: `A = ${D.A}` }); plot.arrow(ctx, 385, 145, 260, 145, RED, { w: 2, label: `2^59 = ${Q.pw(2, 59, 467)}` });
        plot.arrow(ctx, 740, 110, 615, 110, GREEN, { w: 2, label: `B = ${D.B}` }); plot.arrow(ctx, 615, 145, 740, 145, RED, { w: 2, label: `2^101 = ${Q.pw(2, 101, 467)}` });
        plot.label(ctx, `Alice ↔ Mallory: ${kA}   ·   Mallory ↔ Bob: ${kB}`, 500, 260, { size: 17, weight: 800, align: 'center', color: RED });
        plot.label(ctx, 'Mallory decrypts, reads and re-encrypts everything; neither side notices', 500, 300, { size: 14, align: 'center', color: th.muted });
        plot.label(ctx, 'fix: sign the DH values with a key bound to an identity (certificate)', 500, 340, { size: 14, weight: 800, align: 'center', color: GREEN });
        head.innerHTML = '<span class="ht-pill">MAN-IN-THE-MIDDLE</span><span class="ht-pill r">unauthenticated DH</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'message m (< n = 2773)', 2, 2772, 1, M, v => { M = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
