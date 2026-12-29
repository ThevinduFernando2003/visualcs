/* VisualCS simulation — symmetric encryption: a padlock picture encrypted with a toy 16-bit block cipher in ECB, CBC and CTR modes, the overlay leaked by CTR nonce reuse, PKCS#7 padding, and an encrypt-then-MAC tag rejecting a flipped bit (slider: key), from VCS.sec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('symmetric-encryption', function (kit) {
    const Q = VCS.sec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Symmetric encryption modes');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const P = Q.PIC, P2 = Q.PIC2, IV = 0x3c71, NONCE = 0x2b;
    let KEY = 0x5a;
    function build() {
      const px = P.px, f = [], e = Q.ecb(px, KEY), cb = Q.cbc(px, KEY, IV), ct = Q.ctr(px, KEY, NONCE), ct2 = Q.ctr(P2.px, KEY, NONCE), x = ct.map((v, i) => v ^ ct2[i]);
      f.push({ s: 0, pics: [['plaintext', px]], t: `${px.length} pixels = ${px.length / 2} two-byte blocks; only ${new Set(px).size} distinct values`, x: 'Two pixels form one 16-bit block for the toy cipher.' });
      f.push({ s: 1, pics: [['plaintext', px], ['ECB ciphertext', e]], bad: 1, t: `ECB: ${new Set(e).size} distinct ciphertext bytes → the padlock is still visible`, x: 'Equal plaintext blocks always encrypt to equal ciphertext blocks.' });
      f.push({ s: 2, pics: [['plaintext', px], ['CBC ciphertext', cb]], t: `CBC with IV 0x${IV.toString(16)}: ${new Set(cb).size} distinct bytes → noise; decrypting gives the picture back`, x: 'Each block is mixed with the previous ciphertext before encryption.' });
      f.push({ s: 3, pics: [['plaintext', px], ['CTR ciphertext', ct]], t: `CTR with nonce 0x${NONCE.toString(16)}: keystream E(nonce ‖ i) XOR data → noise`, x: 'No padding needed; blocks can be processed in parallel.' });
      f.push({ s: 3, pics: [['CTR, picture 1', ct], ['CTR, picture 2 (same nonce)', ct2], ['c ⊕ c′ = p ⊕ p′', x]], bad: 2, t: 'Same key and nonce for a second picture: XOR of the ciphertexts shows both pictures overlaid', x: 'The keystream cancels; the attacker never needed the key.' });
      f.push({ s: 4, kind: 'pad', t: 'PKCS#7: add n bytes of value n so the length is a multiple of the block size', x: 'A message that already fills its last block gets one full extra block.' });
      const mk = Q.utf8('mac-key'), tag = Q.hex(Q.hmac(Q.sha256, mk, [NONCE].concat(ct))), bad = ct.slice(); bad[100] ^= 1; const tag2 = Q.hex(Q.hmac(Q.sha256, mk, [NONCE].concat(bad)));
      f.push({ s: 5, kind: 'mac', tag, tag2: null, t: `HMAC-SHA-256 over nonce ‖ ciphertext = ${tag.slice(0, 24)}…`, x: 'The receiver recomputes the tag with the MAC key and compares in constant time.' });
      f.push({ s: 5, kind: 'mac', tag, tag2, t: `one bit of byte 100 flipped in transit → recomputed tag ${tag2.slice(0, 24)}… ≠ sent tag → reject before decrypting`, x: 'Encrypt-then-MAC: tampering is detected, never silently decrypted.', end: true });
      return f;
    }
    function pic(ctx, th, x0, y0, title, px, s, hl) { plot.label(ctx, title, x0, y0 - 10, { size: 13, weight: 800, color: hl ? RED : th.text }); for (let i = 0; i < px.length; i++) { const v = px[i]; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x0 + (i % P.W) * s, y0 + Math.floor(i / P.W) * s, s, s); } ctx.strokeStyle = hl ? RED : th.muted; ctx.lineWidth = hl ? 3 : 1; ctx.strokeRect(x0, y0, P.W * s, P.H * s); }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.pics) {
        const n = fr.pics.length, s = n === 3 ? 12 : 16, w = P.W * s, gap = (1000 - n * w) / (n + 1);
        fr.pics.forEach(([t, px], k) => pic(ctx, th, gap + k * (w + gap), 60, t, px, s, fr.bad === k));
        head.innerHTML = `<span class="ht-pill">${['PLAINTEXT', 'ECB', 'CBC', 'CTR', 'PADDING', 'MAC'][fr.s]}</span>` + (fr.bad ? '<span class="ht-pill r">leaks</span>' : fr.s ? '<span class="ht-pill g">pattern hidden</span>' : '');
      } else if (fr.kind === 'pad') {
        [['HELLO', 8], ['SECRET', 8], ['8 BYTES!', 8]].forEach(([m, bs], r) => { const b = Q.pkcs7(Q.utf8(m), bs), y = 60 + r * 120; plot.label(ctx, `“${m}” (${m.length} bytes)`, 60, y - 10, { size: 14, weight: 800, color: th.text }); b.forEach((v, k) => { const x = 60 + k * 54, padded = k >= m.length; ctx.fillStyle = VCS.rgba(padded ? AMBER : PURPLE, padded ? 0.45 : 0.15); ctx.fillRect(x, y, 50, 44); plot.label(ctx, padded ? '0' + v.toString(16) : m[k], x + 25, y + 29, { size: 16, weight: 800, mono: true, align: 'center', color: th.text }); if (k % bs === bs - 1) plot.line(ctx, [[x + 52, y - 6], [x + 52, y + 50]], th.muted, 2); }); });
        head.innerHTML = '<span class="ht-pill">PKCS#7</span>';
      } else {
        const ok = !fr.tag2;
        plot.label(ctx, 'sent:', 60, 90, { size: 15, weight: 800, color: th.text }); plot.label(ctx, fr.tag.slice(0, 32), 180, 90, { size: 15, mono: true, color: PURPLE }); plot.label(ctx, fr.tag.slice(32), 180, 116, { size: 15, mono: true, color: PURPLE });
        plot.label(ctx, 'recomputed:', 60, 180, { size: 15, weight: 800, color: th.text }); const r = fr.tag2 || fr.tag; plot.label(ctx, r.slice(0, 32), 180, 180, { size: 15, mono: true, color: ok ? GREEN : RED }); plot.label(ctx, r.slice(32), 180, 206, { size: 15, mono: true, color: ok ? GREEN : RED });
        plot.label(ctx, ok ? '✔ tags match → decrypt and use' : '✘ tags differ → reject, do not decrypt', 60, 290, { size: 20, weight: 800, color: ok ? GREEN : RED });
        if (!ok) plot.label(ctx, `${Q.bitsDiff(Q.utf8(fr.tag), Q.utf8(fr.tag2)) ? 'a single flipped ciphertext bit changes about half the tag bits' : ''}`, 60, 330, { size: 14, color: th.muted });
        head.innerHTML = `<span class="ht-pill">ENCRYPT-THEN-MAC</span><span class="ht-pill ${ok ? 'g' : 'r'}">${ok ? 'valid' : 'tampered'}</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'toy key (0–255)', 0, 255, 1, KEY, v => { KEY = Math.round(v); kit.setFrames(build(), true); }, v => '0x' + Math.round(v).toString(16).padStart(2, '0'));
    return { frames: build(), render };
  });
})();
