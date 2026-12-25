/* VisualCS simulation — IPv4 subnetting: an address split into network and host bits at the prefix (sliders: prefix, last octet), network/broadcast/host range, classful sizes vs need, a VLSM plan packed largest-first into a /24 drawn to scale (slider: branch size), and public vs private addressing with NAT, from VCS.net */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('ipv4-subnetting-cidr', function (kit) {
    const N = VCS.net, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'IPv4 subnetting, CIDR and VLSM');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const PC = [BLUE, GREEN, PURPLE, AMBER, RED];
    let pre = 26, last = 77, branch = 100;
    const box = (ctx, x, y, w, h, c, t, s, th, a = 0.12) => { ctx.save(); ctx.fillStyle = VCS.rgba(c, a); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.restore(); plot.label(ctx, t, x + w / 2, y + (s ? h / 2 - 2 : h / 2 + 5), { size: 13, weight: 800, align: 'center', color: th.text }); if (s) plot.label(ctx, s, x + w / 2, y + h / 2 + 16, { size: 11, align: 'center', color: th.muted }); };
    function build() {
      const ip = `192.168.10.${last}`, c = N.cidr(`${ip}/${pre}`), f = [];
      const v = N.vlsm('192.168.10.0/24', [['Branch', branch], ['HR', 50], ['Accounts', 20], ['Servers', 10], ['WAN link', 2]]);
      f.push({ s: 0, kind: 'bits', ip, c, t: `${ip}/${pre}: ${pre} network bits, ${32 - pre} host bits, mask ${c.mask}`, x: 'The prefix length says where the network part ends.' });
      f.push({ s: 1, kind: 'range', ip, c, t: `network ${c.net} · hosts ${c.first} – ${c.last} (${c.hosts}) · broadcast ${c.bcast}`, x: 'Block = 2^(32−p); first and last addresses are reserved.' });
      f.push({ s: 2, kind: 'class', t: 'Classful: 300 hosts → class B (65 534) — 99.5 % wasted; CIDR allows a /23 (510)', x: 'Classes fixed the prefix at /8, /16 or /24.' });
      v.blocks.forEach((b, k) => f.push({ s: 3, kind: 'vlsm', v, k, t: `${b.name} (${b.hosts} hosts) → ${b.net}/${b.prefix}, ${b.size} addresses${b.fits ? '' : ' — DOES NOT FIT'}`, x: 'Largest first; each block starts on a multiple of its size.' }));
      f.push({ s: 4, kind: 'vlsm', v, k: v.blocks.length - 1, all: true, t: `Used ${v.used} of 256${v.used > 256 ? ' — over budget: needs a bigger block' : `; ${256 - v.used} spare for growth`}`, x: 'Leftover space stays contiguous at the end.' });
      f.push({ s: 5, kind: 'nat', t: 'Private RFC 1918 space inside with NAT; a small public block for DMZ servers and the NAT pool', x: 'Private: 10/8, 172.16/12, 192.168/16.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'bits' || fr.kind === 'range') {
        const n = N.ip2n(fr.ip), b = n.toString(2).padStart(32, '0');
        [...b].forEach((x, k) => { const X = 60 + k * 27 + Math.floor(k / 8) * 12, net = k < pre; ctx.save(); ctx.fillStyle = VCS.rgba(net ? BLUE : GREEN, 0.25); ctx.fillRect(X, 60, 24, 40); ctx.restore(); plot.label(ctx, x, X + 12, 87, { size: 16, mono: true, weight: 800, align: 'center', color: th.text }); });
        plot.label(ctx, `network (${pre})`, 60, 130, { size: 14, weight: 800, color: BLUE }); plot.label(ctx, `host (${32 - pre})`, 940, 130, { size: 14, weight: 800, align: 'right', color: GREEN });
        if (fr.kind === 'range') { const c = fr.c; [['network', c.net, BLUE], ['first host', c.first, GREEN], ['last host', c.last, GREEN], ['broadcast', c.bcast, RED]].forEach(([l, a, col], k) => box(ctx, 60 + k * 225, 200, 205, 70, col, a, l, th)); plot.label(ctx, `${c.hosts} usable hosts · block ${c.size}`, 500, 330, { size: 20, weight: 800, align: 'center', color: th.text }); }
        else plot.label(ctx, `mask ${fr.c.mask}`, 500, 220, { size: 24, weight: 800, mono: true, align: 'center', color: th.text });
        head.innerHTML = `<span class="ht-pill">/${pre}</span><span class="ht-pill b">${fr.c.mask}</span><span class="ht-pill g">${fr.c.hosts} hosts</span>`;
      } else if (fr.kind === 'class') {
        [['need', 300, AMBER], ['class C (/24)', 254, RED], ['class B (/16)', 65534, SLATE], ['CIDR /23', 510, GREEN]].forEach(([l, v, c], k) => { const w = Math.min(800, Math.log10(v + 1) / Math.log10(65535) * 800); box(ctx, 150, 50 + k * 85, w, 60, c, `${v}`, '', th, 0.3); plot.label(ctx, l, 140, 86 + k * 85, { size: 14, weight: 800, align: 'right', color: th.text }); });
        plot.label(ctx, 'log scale', 940, 410, { size: 11, align: 'right', color: th.muted });
        head.innerHTML = '<span class="ht-pill">CLASSFUL</span><span class="ht-pill b">fixed sizes</span><span class="ht-pill g">CIDR fits</span>';
      } else if (fr.kind === 'vlsm') {
        const W = 880, x0 = 60;
        ctx.save(); ctx.strokeStyle = th.axis; ctx.strokeRect(x0, 120, W, 90); ctx.restore();
        fr.v.blocks.slice(0, fr.k + 1).forEach((b, j) => { const start = N.ip2n(b.net) - N.ip2n('192.168.10.0'); if (start >= 256) return; const w = Math.min(b.size, 256 - start) / 256 * W; box(ctx, x0 + start / 256 * W, 120, w, 90, b.fits ? PC[j] : RED, b.size >= 32 ? `${b.name} /${b.prefix}` : `/${b.prefix}`, b.size >= 32 ? `.${start} – .${start + b.size - 1}` : '', th, j === fr.k && !fr.all ? 0.45 : 0.22); });
        [0, 64, 128, 192, 256].forEach(o => plot.label(ctx, `.${o}`, x0 + o / 256 * W, 235, { size: 12, align: 'center', color: th.muted }));
        fr.v.blocks.slice(0, fr.k + 1).forEach((b, j) => plot.label(ctx, `${b.name}: ${b.hosts} hosts → ${b.size} (${b.waste} spare)`, 80, 290 + j * 26, { size: 14, color: b.fits ? th.text : RED }));
        head.innerHTML = `<span class="ht-pill">VLSM</span><span class="ht-pill b">branch ${branch}</span><span class="ht-pill g">used ${fr.v.used}/256</span>`;
      } else if (fr.kind === 'nat') {
        box(ctx, 40, 60, 360, 300, BLUE, '', '', th, 0.06); plot.label(ctx, 'private 192.168.10.0/24', 220, 90, { size: 15, weight: 800, align: 'center', color: BLUE });
        ['Branch PCs', 'HR', 'Accounts'].forEach((l, k) => box(ctx, 80, 120 + k * 70, 280, 50, BLUE, l, 'private', th));
        box(ctx, 450, 160, 160, 80, AMBER, 'NAT router', 'private ↔ public', th, 0.2);
        box(ctx, 660, 60, 300, 120, GREEN, 'DMZ (public block)', 'web, mail servers', th);
        box(ctx, 660, 240, 300, 120, SLATE, 'Internet', '', th);
        plot.arrow(ctx, 400, 200, 450, 200, th.muted, { w: 2 }); plot.arrow(ctx, 610, 210, 660, 290, th.muted, { w: 2 }); plot.arrow(ctx, 810, 240, 810, 180, th.muted, { w: 2 });
        head.innerHTML = '<span class="ht-pill">ADDRESSING</span><span class="ht-pill b">private + NAT</span><span class="ht-pill g">public DMZ</span>';
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'prefix length', 16, 30, 1, pre, v => { pre = Math.round(v); kit.setFrames(build(), true); }, v => '/' + Math.round(v));
    kit.slider(ctrl, 'last octet', 0, 255, 1, last, v => { last = Math.round(v); kit.setFrames(build(), true); }, v => '.' + Math.round(v));
    kit.slider(ctrl, 'branch hosts', 10, 200, 1, branch, v => { branch = Math.round(v); kit.setFrames(build(), true); }, v => String(Math.round(v)));
    return { frames: build(), render };
  });
})();
