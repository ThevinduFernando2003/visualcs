/* VisualCS simulation — TLS 1.3 and certificates: the handshake as a message ladder (clear vs encrypted), chain validation of a toy three-certificate chain with per-check results, four failure cases, and protected application data (slider: validation date), from VCS.sec */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('tls-certificates', function (kit) {
    const Q = VCS.sec, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'TLS 1.3 and certificates');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const BASE = Date.parse('2026-09-01'), dstr = n => new Date(BASE + n * 86400000).toISOString().slice(0, 10);
    let DAY = Math.round((Date.parse('2026-12-29') - BASE) / 86400000);
    const MSG = [['ClientHello: suites, key_share (X25519MLKEM768), SNI', 1, false], ['ServerHello: chosen suite, key_share', -1, false], ['{EncryptedExtensions}', -1, true], ['{Certificate}: shop.example chain', -1, true], ['{CertificateVerify}: signature over transcript', -1, true], ['{Finished}: MAC over transcript', -1, true], ['{Finished}', 1, true], ['[HTTP request / response as AEAD records]', 0, true]];
    function build() {
      const f = [], date = dstr(DAY);
      f.push({ s: 0, kind: 'ladder', n: 1, t: 'flight 1 (clear): the client offers algorithms and an ephemeral key share', x: 'The server name (SNI) is visible unless Encrypted Client Hello is used.' });
      f.push({ s: 1, kind: 'ladder', n: 2, t: 'ServerHello (clear) carries the server key share → both sides compute the shared secret and derive handshake keys', x: 'From here on everything is encrypted.' });
      f.push({ s: 2, kind: 'ladder', n: 6, t: 'the server’s certificate, signature and Finished travel encrypted in the same flight', x: 'TLS 1.3 needs just one round trip before the client can send data.' });
      const r = Q.validate(Q.CHAIN, 'shop.example', date);
      Q.CHAIN.forEach((c, k) => f.push({ s: 3, kind: 'chain', chain: Q.CHAIN, r, k, host: 'shop.example', date, t: `check ${c.subject} on ${date}: ` + (r.steps[k] ? ['sigOk', 'dateOk', 'nameOk', 'caOk', 'issuerOk'].map(q => `${{ sigOk: 'signature', dateOk: 'dates', nameOk: 'name', caOk: 'CA flag', issuerOk: 'issuer' }[q]} ${r.steps[k][q] ? '✔' : '✘'}`).join(', ') : 'not reached') + (k === 2 ? (r.ok ? ' · root is in the trust store → chain trusted' : ` · chain rejected: ${r.why}`) : ''), x: 'Every certificate must be signed by the next one up, and the last must be a trusted root.' }));
      const bad = Q.CHAIN.map(c => Object.assign({}, c)); bad[0].to = '2028-01-01';
      [['pay.example', '2026-12-29', Q.CHAIN, undefined, 'host pay.example'], ['shop.example', '2027-05-01', Q.CHAIN, undefined, 'date 2027-05-01'], ['shop.example', '2026-12-29', bad, undefined, 'leaf notAfter edited to 2028-01-01'], ['shop.example', '2026-12-29', Q.CHAIN, [], 'root not in trust store']].forEach(([h, d, ch, tr, lab]) => { const v = Q.validate(ch, h, d, tr); f.push({ s: 4, kind: 'chain', chain: ch, r: v, k: 2, host: h, date: d, lab, t: `${lab} → ${v.ok ? 'valid' : 'rejected: ' + v.why}`, x: 'One failed check anywhere stops the connection.' }); });
      f.push({ s: 5, kind: 'ladder', n: 8, t: 'client Finished, then application data flows under AEAD keys (e.g. TLS_AES_128_GCM_SHA256)', x: 'Ephemeral keys give forward secrecy: a later server-key leak does not expose this session.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'ladder') {
        const L = 150, R = 850; plot.label(ctx, 'client', L, 30, { size: 15, weight: 800, align: 'center', color: BLUE }); plot.label(ctx, 'server shop.example', R, 30, { size: 15, weight: 800, align: 'center', color: PURPLE });
        plot.line(ctx, [[L, 40], [L, 425]], VCS.rgba(BLUE, 0.4), 2); plot.line(ctx, [[R, 40], [R, 425]], VCS.rgba(PURPLE, 0.4), 2);
        MSG.slice(0, fr.n).forEach(([t, dir, enc], k) => { const y = 70 + k * 46, c = enc ? GREEN : AMBER; if (dir === 0) { plot.arrow(ctx, L, y, R, y, c, { w: 2.5 }); plot.arrow(ctx, R, y + 12, L, y + 12, c, { w: 2.5 }); } else plot.arrow(ctx, dir > 0 ? L : R, y, dir > 0 ? R : L, y, c, { w: 2.5 }); plot.label(ctx, (enc ? '🔒 ' : '') + t, 500, y - 7, { size: 13, weight: 700, align: 'center', color: th.text, bg: th.surface }); });
        if (fr.n >= 2) { plot.label(ctx, '← handshake', R + 8, 70 + 46 + 16, { size: 11, align: 'left', color: th.muted }); plot.label(ctx, 'keys derived', R + 20, 70 + 46 + 29, { size: 11, align: 'left', color: th.muted }); }
        head.innerHTML = `<span class="ht-pill">TLS 1.3</span><span class="ht-pill b">${fr.n < 8 ? 'handshake' : 'data'}</span>`;
      } else {
        const names = ['leaf', 'intermediate', 'root'];
        fr.chain.forEach((c, k) => { const x = 40 + k * 320, st = fr.r.steps[k], reached = !!st && k <= fr.k, good = st && st.sigOk && st.dateOk && st.nameOk && st.caOk && st.issuerOk, col = !reached ? '#94a3b8' : good ? GREEN : RED; ctx.fillStyle = VCS.rgba(col, 0.1); ctx.fillRect(x, 50, 290, 230); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.strokeRect(x, 50, 290, 230);
          plot.label(ctx, `${names[k]}: ${c.subject}`, x + 12, 76, { size: 14, weight: 800, color: th.text }); plot.label(ctx, `issuer: ${c.issuer}`, x + 12, 100, { size: 12, color: th.muted }); plot.label(ctx, `${c.from} → ${c.to}`, x + 12, 122, { size: 12, mono: true, color: th.muted }); plot.label(ctx, `CA: ${c.ca}  ·  sig ${c.sig}`, x + 12, 144, { size: 12, mono: true, color: th.muted });
          if (reached) [['signature', st.sigOk], ['dates', st.dateOk], ['name', st.nameOk], ['CA flag', st.caOk], ['issuer', st.issuerOk]].forEach(([n, ok], j) => plot.label(ctx, `${ok ? '✔' : '✘'} ${n}`, x + 12 + (j % 2) * 140, 180 + Math.floor(j / 2) * 26, { size: 13, weight: 800, color: ok ? GREEN : RED }));
          if (k < 2) plot.arrow(ctx, x + 290, 165, x + 320, 165, th.muted, { w: 2 }); });
        const done = fr.k === 2 || !fr.r.ok && fr.r.steps.length <= fr.k + 1;
        plot.label(ctx, `host ${fr.host} · date ${fr.date}${fr.lab ? ' · ' + fr.lab : ''}`, 40, 320, { size: 14, color: th.text });
        if (fr.k === 2) plot.label(ctx, fr.r.ok ? '✔ chain trusted: continue the handshake' : `✘ rejected: ${fr.r.why}`, 40, 370, { size: 20, weight: 800, color: fr.r.ok ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">${fr.s === 3 ? 'CHAIN VALIDATION' : 'FAILURE CASE'}</span>` + (done && fr.k === 2 ? `<span class="ht-pill ${fr.r.ok ? 'g' : 'r'}">${fr.r.ok ? 'trusted' : fr.r.why}</span>` : '');
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'validation date', 0, 300, 1, DAY, v => { DAY = Math.round(v); kit.setFrames(build(), true); }, v => dstr(Math.round(v)));
    return { frames: build(), render };
  });
})();
