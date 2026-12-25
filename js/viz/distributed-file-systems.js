/* VisualCS simulation — distributed file systems: remote access vs upload/download traffic, the flat file / directory / client module architecture, NFS layers and mounting remote subtrees, client cache validation on a timeline with the freshness condition (slider: freshness interval t), file-sharing semantics, and GFS chunking with three replicas across chunkservers (slider: file size), from VCS.ds */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('distributed-file-systems', function (kit) {
    const D = VCS.ds, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Distributed file systems');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    let t = 30, size = 1000;
    const CHECKS = [[100, 90, 5, 5], [100, 60, 5, 5], [100, 60, 5, 7]];
    function build() {
      const f = [], am = D.accessModel(100, 0.1, 0.02);
      f.push({ s: 0, kind: 'req', t: 'Requirements: transparency, concurrent updates, replication, heterogeneity, fault tolerance (stateless, idempotent), consistency, security, efficiency', x: 'A good DFS performs close to a local disk.' });
      f.push({ s: 1, kind: 'models', am, t: `Reading 10 MB and writing 2 MB of a 100 MB file: remote access moves ${am.remote} MB; upload/download moves ${am.updown} MB`, x: 'Upload/download fits session semantics; remote access fits partial reads and shared writes.' });
      f.push({ s: 1, kind: 'arch', t: 'File service architecture: the client module talks to a directory service (name → UFID) and a flat file service (read/write by UFID)', x: 'Flat-file operations take explicit positions, so they are idempotent.' });
      f.push({ s: 2, kind: 'mount', t: 'Mounting: the client’s /usr/students is server 1’s /export/people and /usr/staff is server 2’s /nfs/users', x: 'Hard mounts retry until the server returns; soft mounts give up with an error.' });
      CHECKS.forEach(([T, Tc, a, b], k) => { const v = D.nfsValid(T, Tc, t, a, b); f.push({ s: 3, kind: 'fresh', k, T, Tc, a, b, v, t: `T = ${T}, Tc = ${Tc}, t = ${t}: T − Tc = ${T - Tc} ${T - Tc < t ? '<' : '≥'} ${t}${v.getattr ? ` → getattr: Tm_client ${a} ${a === b ? '=' : '≠'} Tm_server ${b}` : ''} → ${v.action}`, x: v.getattr ? 'Outside the interval the client must ask the server.' : 'Inside the interval the client trusts its cache without any message.' }); });
      f.push({ s: 4, kind: 'sem', t: 'File-sharing semantics: UNIX (instant), session (after close), immutable (no updates), transactions (atomic)', x: 'Client caching makes UNIX semantics expensive, so most systems are weaker.' });
      const g = D.gfs(size);
      f.push({ s: 5, kind: 'gfs', g, t: `GFS: ${size} MB → ⌈${size}/64⌉ = ${g.chunks} chunks (last ${g.lastChunkMB} MB), × 3 replicas = ${g.replicas} chunk copies, ${g.storedMB} MB of disk`, x: 'The master stores only metadata; clients read data straight from chunkservers.', end: true });
      return f;
    }
    const box = (ctx, th, x, y, w, h, c, tt, s) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.13); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, tt, x + w / 2, y + h / 2 + (s ? -3 : 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'req') {
        [['Transparency', BLUE], ['Concurrent updates', PURPLE], ['Replication', GREEN], ['Heterogeneity', AMBER], ['Fault tolerance', RED], ['Consistency', BLUE], ['Security', PURPLE], ['Efficiency', GREEN]].forEach(([tt, c], k) => box(ctx, th, 40 + (k % 4) * 235, 90 + Math.floor(k / 4) * 140, 210, 100, c, tt));
        head.innerHTML = '<span class="ht-pill">REQUIREMENTS</span><span class="ht-pill b">8 goals</span><span class="ht-pill g">like a local disk</span>';
      } else if (fr.kind === 'models') {
        box(ctx, th, 60, 60, 180, 70, BLUE, 'client'); box(ctx, th, 760, 60, 180, 70, GREEN, 'server', 'file 100 MB');
        plot.arrow(ctx, 242, 85, 756, 85, BLUE, { w: 2, label: 'read(10 MB), write(2 MB)' }); plot.label(ctx, `remote access: ${fr.am.remote} MB`, 500, 160, { size: 15, weight: 800, align: 'center', color: BLUE });
        box(ctx, th, 60, 240, 180, 70, BLUE, 'client', 'local copy'); box(ctx, th, 760, 240, 180, 70, GREEN, 'server');
        plot.arrow(ctx, 756, 260, 242, 260, AMBER, { w: 4, label: '1 download 100 MB' }); plot.arrow(ctx, 242, 295, 756, 295, AMBER, { w: 4, label: '2 upload 100 MB' }); plot.label(ctx, `upload/download: ${fr.am.updown} MB`, 500, 350, { size: 15, weight: 800, align: 'center', color: AMBER });
        head.innerHTML = '<span class="ht-pill">ACCESS MODELS</span><span class="ht-pill b">remote</span><span class="ht-pill g">upload/download</span>';
      } else if (fr.kind === 'arch') {
        box(ctx, th, 60, 160, 220, 90, BLUE, 'client module', 'API, cache, locations'); box(ctx, th, 640, 60, 300, 90, PURPLE, 'directory service', 'Lookup(dir, name) → UFID'); box(ctx, th, 640, 260, 300, 90, GREEN, 'flat file service', 'Read(UFID, i, n), Write(UFID, i, data)');
        plot.arrow(ctx, 282, 190, 636, 105, PURPLE, { w: 2, label: '1 resolve name' }); plot.arrow(ctx, 282, 225, 636, 300, GREEN, { w: 2, label: '2 read by UFID' });
        box(ctx, th, 60, 300, 220, 60, SLATE, 'user program', 'open, read');
        head.innerHTML = '<span class="ht-pill">ARCHITECTURE</span><span class="ht-pill b">UFIDs</span><span class="ht-pill g">idempotent ops</span>';
      } else if (fr.kind === 'mount') {
        const tree = (x, y, root, kids, c) => { box(ctx, th, x, y, 160, 40, c, root); kids.forEach((k, j) => { box(ctx, th, x - 60 + j * 150, y + 110, 130, 40, c, k); plot.line(ctx, [[x + 80, y + 40], [x + 5 + j * 150, y + 110]], SLATE, 2); }); };
        tree(80, 40, 'server 1: /export', ['people', 'big'], GREEN); tree(720, 40, 'server 2: /nfs', ['users', 'jim'], PURPLE);
        tree(400, 230, 'client: /usr', ['students', 'staff', 'x'], BLUE);
        plot.arrow(ctx, 360, 360, 105, 196, AMBER, { w: 3, label: 'mount' }); plot.arrow(ctx, 520, 360, 735, 196, AMBER, { w: 3, label: 'mount' });
        head.innerHTML = '<span class="ht-pill">MOUNTING</span><span class="ht-pill b">remote subtrees</span><span class="ht-pill g">hard vs soft</span>';
      } else if (fr.kind === 'fresh') {
        const X = v => 80 + v / 120 * 840; plot.line(ctx, [[80, 200], [920, 200]], th.axis, 2);
        [0, 30, 60, 90, 120].forEach(v => plot.label(ctx, String(v), X(v), 225, { size: 11, align: 'center', color: th.muted }));
        ctx.save(); ctx.fillStyle = VCS.rgba(GREEN, 0.15); ctx.fillRect(X(fr.Tc), 160, X(Math.min(120, fr.Tc + t)) - X(fr.Tc), 80); ctx.restore();
        plot.label(ctx, `trusted window [Tc, Tc + t) = [${fr.Tc}, ${fr.Tc + t})`, X(fr.Tc) + 6, 150, { size: 12, weight: 700, color: GREEN });
        plot.circle(ctx, X(fr.Tc), 200, 8, BLUE, { fill: BLUE }); plot.label(ctx, 'Tc', X(fr.Tc), 260, { size: 13, weight: 800, align: 'center', color: BLUE });
        plot.circle(ctx, X(fr.T), 200, 8, RED, { fill: RED }); plot.label(ctx, 'T (now)', X(fr.T), 260, { size: 13, weight: 800, align: 'center', color: RED });
        plot.label(ctx, fr.v.action, 500, 330, { size: 18, weight: 800, align: 'center', color: fr.v.valid ? GREEN : RED });
        if (fr.v.getattr) plot.label(ctx, `getattr → Tm_server = ${fr.b}, cached Tm_client = ${fr.a}`, 500, 365, { size: 13, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">FRESHNESS</span><span class="ht-pill b">t = ${t}</span><span class="ht-pill g">${fr.v.getattr ? 'getattr sent' : 'no server contact'}</span>`;
      } else if (fr.kind === 'sem') {
        D.SHARING.forEach(([a, b, c], k) => { const y = 40 + k * 90; box(ctx, th, 40, y, 220, 70, [BLUE, PURPLE, GREEN, AMBER][k], a); plot.label(ctx, b, 290, y + 32, { size: 14, weight: 700, color: th.text }); plot.label(ctx, c, 290, y + 54, { size: 12, color: th.muted }); });
        head.innerHTML = '<span class="ht-pill">SEMANTICS</span><span class="ht-pill b">UNIX · session</span><span class="ht-pill g">immutable · transactions</span>';
      } else if (fr.kind === 'gfs') {
        box(ctx, th, 40, 30, 200, 70, PURPLE, 'master', 'metadata, chunk map'); box(ctx, th, 40, 300, 200, 70, BLUE, 'client');
        plot.arrow(ctx, 140, 296, 140, 104, PURPLE, { w: 2, label: 'where is chunk i?' });
        const S = 5, cs = Array.from({ length: S }, () => []), show = Math.min(fr.g.chunks, 12);
        for (let c = 0; c < show; c++) for (let r = 0; r < 3; r++) cs[(c + r * 2) % S].push(c);
        cs.forEach((list, s) => { const x = 300 + s * 136; ctx.save(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.strokeRect(x, 40, 120, 340); ctx.restore(); plot.label(ctx, `chunkserver ${s + 1}`, x + 60, 30, { size: 11, weight: 800, align: 'center', color: GREEN }); list.forEach((c, j) => { const y = 50 + j * 24; if (y > 360) return; ctx.save(); ctx.fillStyle = VCS.rgba([BLUE, AMBER, RED, PURPLE][c % 4], 0.6); ctx.fillRect(x + 10, y, 100, 20); ctx.restore(); plot.label(ctx, `chunk ${c}`, x + 60, y + 15, { size: 11, weight: 700, align: 'center', color: '#fff' }); }); });
        plot.arrow(ctx, 242, 335, 296, 300, GREEN, { w: 3, label: 'data' });
        if (fr.g.chunks > show) plot.label(ctx, `showing ${show} of ${fr.g.chunks} chunks`, 640, 410, { size: 12, align: 'center', color: th.muted });
        head.innerHTML = `<span class="ht-pill">GFS</span><span class="ht-pill b">${fr.g.chunks} × 64 MB</span><span class="ht-pill g">${fr.g.replicas} replicas</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'freshness interval t (s)', 3, 60, 1, t, v => { t = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    kit.slider(ctrl, 'file size (MB)', 64, 2048, 8, size, v => { size = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
