/* VisualCS simulation — Chen ER diagram with clickable cardinalities, mapped step by step to relational tables */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('er-modeling', function (kit) {
    const ER = VCS.er;
    const box = kit.h('div', { class: 'diagram-wrap er-wrap', style: 'margin:.3rem 0' }); kit.stage.appendChild(box);
    const tables = kit.h('div', { class: 'er-tables' }); kit.stage.appendChild(tables);
    let pid = 'company', S = ER.clone(ER.presets.company.S), M;
    const STEP = ['', 'Strong entities', 'Weak entities', '1:1 relationships', '1:N relationships', 'M:N relationships', 'Multivalued attributes', 'Schema complete'];
    function build() {
      M = ER.map(S);
      const fr = [{ s: 0, t: `${ER.presets[pid].name} ER diagram`, x: `${ER.presets[pid].note} Rectangles are entity types (double = weak), diamonds are relationships (double = identifying), ellipses are attributes (underlined = key, double = multivalued, dashed = derived). A double line means total participation. Click a diamond to change its cardinality.`, el: [], rels: [], changed: null }];
      M.steps.forEach(st => fr.push({ s: Math.min(st.step - 1, 5), t: `Step ${st.step} · ${STEP[st.step]}${st.changed ? ' — ' + st.changed.rel : ''}`, x: st.msg, el: st.el, rels: st.rels, changed: st.changed, end: st.step === 7 }));
      return fr;
    }
    const W = 1100, H = 560;
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    function edgePoint(cx, cy, hw, hh, tx, ty) {
      const dx = tx - cx, dy = ty - cy; if (!dx && !dy) return [cx, cy];
      const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
      return [cx + dx * t, cy + dy * t];
    }
    function render(i, f) {
      const th = VCS.plot.theme(), on = new Set(f.el || []);
      const ent = n => S.entities.find(e => e.n === n);
      const EW = 128, EH = 44, DW = 62, DH = 36;
      let lines = '', shapes = '', labels = '';
      const ell = (x, y, a, hot) => {
        const rx = Math.max(38, a.n.length * 4.3 + 14), ry = 15, stroke = hot ? th.tp : 'var(--border-strong)';
        let s = `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="var(--surface)" stroke="${stroke}" stroke-width="${hot ? 2 : 1.3}" ${a.d ? 'stroke-dasharray="4 3"' : ''}/>`;
        if (a.mv) s += `<ellipse cx="${x}" cy="${y}" rx="${rx - 4}" ry="${ry - 4}" fill="none" stroke="${stroke}" stroke-width="1"/>`;
        s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11.5" ${a.k ? 'text-decoration="underline"' : ''} ${a.k && a.partial ? 'stroke-dasharray="2"' : ''} style="fill:var(--text)">${esc(a.n)}</text>`;
        return s;
      };
      S.entities.forEach(e => {
        const hot = on.has(e.n), n = e.attrs.length, [a0, a1] = e.fan;
        e.attrs.forEach((a, k) => {
          const ang = (n === 1 ? (a0 + a1) / 2 : a0 + (a1 - a0) * k / (n - 1)) * Math.PI / 180;
          const r = 92, x = e.x + r * 1.25 * Math.cos(ang), y = e.y - r * 0.85 * Math.sin(ang);
          lines += `<line x1="${e.x}" y1="${e.y}" x2="${x}" y2="${y}" stroke="${th.axis}" stroke-width="1.2"/>`;
          if (a.c) a.c.forEach((c, j) => {
            const b = ang + (j - (a.c.length - 1) / 2) * 0.42, x2 = e.x + 1.25 * 165 * Math.cos(b), y2 = e.y - 0.85 * 150 * Math.sin(b);
            lines += `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${th.axis}" stroke-width="1"/>`;
            shapes += ell(x2, y2, { n: c }, hot);
          });
          shapes += ell(x, y, e.weak && a.k ? Object.assign({ partial: 1 }, a) : a, hot);
        });
      });
      S.rels.forEach((r, ri) => {
        const hot = on.has(r.n);
        r.ends.forEach(en => {
          const e = ent(en.e), col = hot ? th.tp : th.axis, w = hot ? 2.4 : 1.4;
          if (en.total) {
            const dx = e.x - r.x, dy = e.y - r.y, L = Math.hypot(dx, dy) || 1, ox = -dy / L * 2.6, oy = dx / L * 2.6;
            lines += `<line x1="${r.x + ox}" y1="${r.y + oy}" x2="${e.x + ox}" y2="${e.y + oy}" stroke="${col}" stroke-width="${w * 0.8}"/><line x1="${r.x - ox}" y1="${r.y - oy}" x2="${e.x - ox}" y2="${e.y - oy}" stroke="${col}" stroke-width="${w * 0.8}"/>`;
          } else lines += `<line x1="${r.x}" y1="${r.y}" x2="${e.x}" y2="${e.y}" stroke="${col}" stroke-width="${w}"/>`;
          const [bx, by] = edgePoint(e.x, e.y, EW / 2, EH / 2, r.x, r.y), dx = r.x - e.x, dy = r.y - e.y, L = Math.hypot(dx, dy) || 1;
          const lx = bx + dx / L * 14 - dy / L * 11, ly = by + dy / L * 14 + dx / L * 11;
          labels += `<text x="${lx}" y="${ly + 5}" text-anchor="middle" font-size="15" font-weight="800" style="fill:${hot ? th.tp : '#b45309'}">${en.c}</text>`;
        });
        (r.attrs || []).forEach((a, k) => {
          const x = r.x + (k - ((r.attrs.length - 1) / 2)) * 90 + (r.ends.every(en => ent(en.e).x === r.x) ? 105 : 0), y = r.y + (r.ends.every(en => ent(en.e).x === r.x) ? 0 : 50);
          lines += `<line x1="${r.x}" y1="${r.y}" x2="${x}" y2="${y}" stroke="${th.axis}" stroke-width="1"/>`;
          shapes += ell(x, y, a, hot);
        });
        const pts = `${r.x},${r.y - DH} ${r.x + DW},${r.y} ${r.x},${r.y + DH} ${r.x - DW},${r.y}`;
        shapes += `<g class="${r.ident ? '' : 'er-click'}" data-rel="${ri}" tabindex="${r.ident ? -1 : 0}" role="${r.ident ? 'img' : 'button'}" aria-label="${r.n} ${ER.cardLabel(r)}${r.ident ? '' : ', click to change cardinality'}"><polygon points="${pts}" fill="${hot ? VCS.rgba(th.tp, 0.18) : 'var(--surface-2)'}" stroke="${hot ? th.tp : '#b45309'}" stroke-width="${hot ? 2.6 : 1.6}"/>${r.ident ? `<polygon points="${r.x},${r.y - DH + 6} ${r.x + DW - 9},${r.y} ${r.x},${r.y + DH - 6} ${r.x - DW + 9},${r.y}" fill="none" stroke="#b45309" stroke-width="1.2"/>` : ''}<text x="${r.x}" y="${r.y - 1}" text-anchor="middle" font-size="11.5" font-weight="700" style="fill:var(--text)">${esc(r.n)}</text><text x="${r.x}" y="${r.y + 13}" text-anchor="middle" font-size="10.5" style="fill:var(--muted)">${ER.kind(r)}</text></g>`;
      });
      S.entities.forEach(e => {
        const hot = on.has(e.n), col = hot ? th.tp : VCS.color('p');
        shapes += `<rect x="${e.x - EW / 2}" y="${e.y - EH / 2}" width="${EW}" height="${EH}" rx="4" fill="var(--surface)"/><rect x="${e.x - EW / 2}" y="${e.y - EH / 2}" width="${EW}" height="${EH}" rx="4" fill="${VCS.rgba(col, hot ? 0.25 : 0.1)}" stroke="${col}" stroke-width="${hot ? 2.8 : 1.8}"/>`;
        if (e.weak) shapes += `<rect x="${e.x - EW / 2 + 4}" y="${e.y - EH / 2 + 4}" width="${EW - 8}" height="${EH - 8}" rx="3" fill="none" stroke="${col}" stroke-width="1.2"/>`;
        shapes += `<text x="${e.x}" y="${e.y + 5}" text-anchor="middle" font-size="14" font-weight="800" style="fill:var(--text)">${esc(e.n)}</text>`;
      });
      box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Entity–relationship diagram">${lines}${shapes}${labels}</svg>`;
      const ch = f.changed;
      tables.innerHTML = (f.rels || []).length ? (f.rels || []).map(r => `<div class="er-tab ${ch && ch.rel === r.n ? 'cur' : ''}"><div class="er-tn">${esc(r.n)}</div>${r.cols.map(c => `<div class="er-c ${ch && ch.rel === r.n && ch.cols.includes(c.n) ? 'new' : ''}">${c.pk ? '🔑 ' : ''}<span class="${c.pk ? 'pk' : ''}">${esc(c.n)}</span>${c.fk ? ` <small>→ ${esc(c.fk)}</small>` : ''}${c.nn && !c.pk ? ' <small class="nn">!</small>' : ''}</div>`).join('')}</div>`).join('') : '<p class="faint">Tables appear here as each mapping step runs.</p>';
    }
    box.addEventListener('click', e => {
      const g = e.target.closest('.er-click'); if (!g) return;
      ER.cycle(S.rels[+g.dataset.rel]);
      const cur = kit.stepper.i; kit.setFrames(build(), true); kit.goTo(Math.min(cur, kit.stepper.frames.length - 1));
    });
    box.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.er-click')) { e.preventDefault(); e.target.closest('.er-click').dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
    kit.caption('Schema');
    const pb = {};
    Object.entries(ER.presets).forEach(([id, p]) => { pb[id] = kit.button(p.name, () => { pid = id; S = ER.clone(p.S); Object.values(pb).forEach(b => b.classList.toggle('on', b === pb[id])); kit.setFrames(build(), false); }); });
    pb.company.classList.add('on');
    kit.button('↺ Reset cardinalities', () => { S = ER.clone(ER.presets[pid].S); kit.setFrames(build(), true); });
    kit.button('⏭ Final schema', () => kit.goTo(kit.stepper.frames.length - 1), 'btn-primary');
    return { frames: build(), render };
  });
})();
