/* VisualCS simulation — authentication and OAuth: a server session, a JWT split into header/payload/signature, three forged tokens rejected, TOTP codes on a 30-second timeline with a ±1 drift window, the OAuth authorisation code flow with PKCE and a stolen code, and a passkey assertion bound to its origin (slider: clock offset), from VCS.sec and VCS.secb */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('authentication-oauth', function (kit) {
    const Q = VCS.sec, B = VCS.secb, plot = VCS.plot, u = Q.utf8;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const cv = plot.canvas(kit.stage, 1000, 440, 'Sessions, tokens, MFA, OAuth and passkeys');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed';
    const NOW = 1798500000, T0 = 1798500017, K = u('demo-totp-secret!!!!');
    let OFF = 45;
    function box(ctx, th, x, y, w, h, t1, t2, c) { ctx.fillStyle = VCS.rgba(c, 0.12); ctx.fillRect(x, y, w, h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); plot.label(ctx, t1, x + w / 2, y + (t2 ? h / 2 - 3 : h / 2 + 6), { size: 15, weight: 800, align: 'center', color: th.text }); if (t2) plot.label(ctx, t2, x + w / 2, y + h / 2 + 19, { size: 12, align: 'center', color: th.muted }); }
    function build() {
      const f = [];
      f.push({ s: 0, kind: 'session', t: 'login OK → server stores {user: u42, role: viewer} under a random 128-bit ID and sets the cookie; later requests send only the ID', x: 'Revoke by deleting the server entry; rotate the ID at login to stop fixation.' });
      const tok = B.jwtSign({ sub: 'u42', role: 'viewer', iat: NOW, exp: NOW + 900 }, B.JWT_KEY);
      f.push({ s: 1, kind: 'jwt', tok, t: `JWT = header.payload.signature · payload decodes to ${B.unb64(tok.split('.')[1])}`, x: 'Base64url is an encoding, not encryption: anyone can read the claims.' });
      const [h, , s] = tok.split('.'), forged = h + '.' + B.b64json({ sub: 'u42', role: 'admin', iat: NOW, exp: NOW + 900 }) + '.' + s, none = B.b64json({ alg: 'none', typ: 'JWT' }) + '.' + B.b64json({ sub: 'u42', role: 'admin' }) + '.';
      const checks = [['honest token, t + 60 s', B.jwtVerify(tok, B.JWT_KEY, NOW + 60)], ['role edited to admin', B.jwtVerify(forged, B.JWT_KEY, NOW + 60)], ['alg: none, no signature', B.jwtVerify(none, B.JWT_KEY, NOW + 60)], ['honest token, t + 900 s', B.jwtVerify(tok, B.JWT_KEY, NOW + 900)]];
      f.push({ s: 2, kind: 'checks', checks, t: checks.map(([n, r]) => `${n}: ${r.why}`).join(' · '), x: 'Pin the algorithm, verify the signature, then check exp, iss and aud.' });
      const c0 = Q.totp(K, T0), cur = Q.totp(K, T0 + OFF), ok = Math.abs(cur.T - c0.T) <= 1;
      f.push({ s: 3, kind: 'totp', c0, cur, ok, t: `code ${c0.code} made at step ${c0.T}; server clock +${OFF} s is in step ${cur.T} → ${ok ? 'accepted (within ±1 step)' : 'rejected (outside ±1 step)'}`, x: 'TOTP = HMAC-SHA-1(secret, ⌊t / 30⌋), truncated to 6 digits.' });
      const ver = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk', ch = B.pkceChallenge(ver);
      [0, 1].forEach(k => f.push({ s: 4, kind: 'oauth', k, ch, ex: [B.codeExchange(ch, ver), B.codeExchange(ch, null)], t: k ? 'a malicious app intercepts the redirect and redeems the code without the verifier → missing code_verifier → no tokens' : `client sends challenge ${ch.slice(0, 16)}…; after login the code comes back; code + verifier → tokens`, x: 'The verifier never leaves the client until the back-channel token request.' }));
      const a1 = B.assertion('c-91f2', 'https://shop.example'), a2 = B.assertion('c-91f2', 'https://shop-example.net');
      f.push({ s: 5, kind: 'passkey', a1, a2, r1: B.verifyAssertion(a1, 'c-91f2', 'https://shop.example'), r2: B.verifyAssertion(a2, 'c-91f2', 'https://shop.example'), t: 'the browser writes the real origin into the signed data: the look-alike site’s assertion fails the origin check', x: 'Phishing-resistant: there is nothing the user can type into a fake page.', end: true });
      return f;
    }
    function render(i, fr) {
      cv.clear(); const ctx = cv.ctx, th = plot.theme();
      if (fr.kind === 'session') {
        box(ctx, th, 40, 60, 260, 90, 'Browser', 'cookie jar', BLUE); box(ctx, th, 640, 60, 320, 90, 'Server', 'session store', PURPLE);
        plot.arrow(ctx, 300, 90, 640, 90, BLUE, { w: 2, label: 'POST /login (password + 2nd factor)' });
        plot.arrow(ctx, 640, 125, 300, 125, PURPLE, { w: 2, label: 'Set-Cookie: sid=9f2c…e1; Secure; HttpOnly; SameSite=Lax' });
        plot.table(ctx, 640, 190, [['session ID', 'user', 'role', 'expires'], ['9f2c…e1', 'u42', 'viewer', '+30 min idle']], { colW: [100, 70, 70, 80], rowH: 34, head: true, size: 12 });
        plot.arrow(ctx, 300, 300, 640, 300, BLUE, { w: 2, label: 'GET /orders  Cookie: sid=9f2c…e1' }); plot.label(ctx, 'lookup → u42 ✔', 800, 340, { size: 15, weight: 800, align: 'center', color: GREEN });
        plot.label(ctx, 'logout / disable account = delete the row → instant revocation', 500, 405, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">SESSION</span>';
      } else if (fr.kind === 'jwt') {
        const [h, p, s] = fr.tok.split('.'), col = [RED, PURPLE, BLUE];
        [h, p, s].forEach((part, k) => { const y = 50 + k * 120; plot.label(ctx, ['header', 'payload (claims)', 'signature'][k], 40, y, { size: 14, weight: 800, color: col[k] }); (part.match(/.{1,64}/g)).forEach((c, j) => plot.label(ctx, c, 40, y + 24 + j * 20, { size: 13, mono: true, color: col[k] })); });
        plot.label(ctx, B.unb64(h), 600, 74, { size: 13, mono: true, color: th.text }); plot.label(ctx, '{"sub":"u42","role":"viewer",', 600, 194, { size: 13, mono: true, color: th.text }); plot.label(ctx, ' "iat":1798500000,"exp":1798500900}', 600, 214, { size: 13, mono: true, color: th.text });
        plot.label(ctx, 'HMAC-SHA-256(key, header.payload)', 600, 314, { size: 13, mono: true, color: th.text });
        plot.label(ctx, 'decoded by anyone · changed by no one without the key', 500, 420, { size: 14, weight: 700, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">JWT</span><span class="ht-pill b">HS256</span>';
      } else if (fr.kind === 'checks') {
        const rows = [['token', 'result']].concat(fr.checks.map(([n, r]) => [n, r.why]));
        plot.table(ctx, 120, 60, rows, { colW: [360, 400], rowH: 60, head: true, size: 15, mono: false, fill: (a, b) => a > 0 && b === 1 ? VCS.rgba(fr.checks[a - 1][1].ok ? GREEN : RED, 0.18) : null });
        plot.label(ctx, 'checks in order: algorithm allowed → signature → exp / nbf → iss / aud', 500, 400, { size: 14, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">JWT</span><span class="ht-pill r">forgeries</span>';
      } else if (fr.kind === 'totp') {
        const s0 = fr.c0.T - 1, x0 = 60, w = 176;
        for (let k = 0; k < 5; k++) { const T = s0 + k, c = Q.totp(K, T * 30).code, inWin = Math.abs(T - fr.cur.T) <= 1, x = x0 + k * w; ctx.fillStyle = VCS.rgba(T === fr.cur.T ? AMBER : inWin ? BLUE : '#94a3b8', T === fr.cur.T ? 0.3 : 0.12); ctx.fillRect(x, 120, w - 8, 110); ctx.strokeStyle = T === fr.c0.T ? GREEN : '#94a3b8'; ctx.lineWidth = T === fr.c0.T ? 3 : 1; ctx.strokeRect(x, 120, w - 8, 110); plot.label(ctx, 'step ' + T, x + (w - 8) / 2, 150, { size: 12, align: 'center', color: th.muted }); plot.label(ctx, c, x + (w - 8) / 2, 195, { size: 22, weight: 800, mono: true, align: 'center', color: th.text }); }
        const pos = x0 + (T0 + OFF - s0 * 30) / 30 * w; plot.line(ctx, [[pos, 100], [pos, 250]], AMBER, 3); plot.label(ctx, 'server clock', pos, 92, { size: 12, weight: 700, align: 'center', color: AMBER });
        const p0 = x0 + (T0 - s0 * 30) / 30 * w; plot.line(ctx, [[p0, 240], [p0, 270]], GREEN, 3); plot.label(ctx, 'code typed (t₀)', p0, 290, { size: 12, weight: 700, align: 'center', color: GREEN });
        plot.label(ctx, `${fr.c0.code} ${fr.ok ? 'accepted ✔' : 'rejected ✘'} with a ±1-step window`, 500, 345, { size: 20, weight: 800, align: 'center', color: fr.ok ? GREEN : RED });
        plot.label(ctx, 'blue = steps the server accepts now · amber = current step · green outline = step the code came from', 500, 385, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = '<span class="ht-pill">TOTP</span><span class="ht-pill b">RFC 6238</span>';
      } else if (fr.kind === 'oauth') {
        const X = [110, 400, 690, 900], names = ['Client app', 'Browser + user', 'Auth server', 'API'];
        names.forEach((n, k) => { plot.label(ctx, n, X[k], 30, { size: 14, weight: 800, align: 'center', color: [PURPLE, BLUE, AMBER, GREEN][k] }); plot.line(ctx, [[X[k], 42], [X[k], 420]], VCS.rgba('#94a3b8', 0.6), 2); });
        const M = [[0, 2, 'authorize?…&code_challenge=' + fr.ch.slice(0, 10) + '…&method=S256', PURPLE], [1, 2, 'login + consent', BLUE], [2, 0, 'redirect: code=SplxlOBe…', AMBER], [0, 2, 'POST /token code + code_verifier', PURPLE], [2, 0, 'access_token (+ refresh, id_token)', AMBER], [0, 3, 'GET /events  Authorization: Bearer …', GREEN]];
        M.slice(0, fr.k ? 3 : 6).forEach(([a, b, t, c], k) => { const y = 75 + k * 52; plot.arrow(ctx, X[a], y, X[b], y, c, { w: 2 }); plot.label(ctx, t, (X[a] + X[b]) / 2, y - 7, { size: 12, weight: 700, align: 'center', color: th.text }); });
        if (fr.k) { plot.label(ctx, '😈 malicious app', X[1], 262, { size: 14, weight: 800, align: 'center', color: RED }); plot.arrow(ctx, X[2] - 40, 185, X[1] + 40, 250, RED, { w: 2, dash: [6, 4], label: 'intercepts code' }); plot.arrow(ctx, X[1], 290, X[2], 290, RED, { w: 2.5 }); plot.label(ctx, 'POST /token code=SplxlOBe… (no code_verifier)', (X[1] + X[2]) / 2, 283, { size: 12, weight: 700, align: 'center', color: th.text }); plot.label(ctx, '✘ ' + fr.ex[1].why + ' → no tokens', X[2], 330, { size: 14, weight: 800, align: 'center', color: RED }); plot.label(ctx, 'only the real client holds the verifier whose SHA-256 is the stored challenge', 500, 400, { size: 13, align: 'center', color: th.muted }); }
        head.innerHTML = `<span class="ht-pill">OAuth 2.0</span><span class="ht-pill ${fr.k ? 'r' : 'g'}">PKCE</span>`;
      } else {
        box(ctx, th, 40, 60, 260, 80, 'shop.example', 'challenge c-91f2', GREEN); box(ctx, th, 40, 260, 260, 80, 'shop-example.net', 'look-alike, relays c-91f2', RED); box(ctx, th, 680, 160, 280, 90, 'shop.example server', 'expects origin shop.example', BLUE);
        plot.arrow(ctx, 300, 100, 680, 190, GREEN, { w: 2.5, label: `sig ${fr.a1.sig} over {challenge, origin: shop.example}` }); plot.arrow(ctx, 300, 300, 680, 225, RED, { w: 2.5, label: 'sig over {challenge, origin: shop-example.net}' });
        plot.label(ctx, fr.r1.ok ? '✔ ' + fr.r1.why : '✘ ' + fr.r1.why, 500, 380, { size: 15, weight: 800, align: 'center', color: GREEN }); plot.label(ctx, '✘ ' + fr.r2.why, 500, 408, { size: 15, weight: 800, align: 'center', color: RED });
        head.innerHTML = '<span class="ht-pill">PASSKEY</span><span class="ht-pill g">origin-bound</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'server clock offset after the code was typed (s)', 0, 90, 5, OFF, v => { OFF = Math.round(v); kit.setFrames(build(), true); }, v => '+' + Math.round(v) + ' s');
    return { frames: build(), render };
  });
})();
