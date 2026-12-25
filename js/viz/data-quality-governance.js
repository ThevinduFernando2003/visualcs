/* VisualCS simulation — data quality and governance: profiling a seven-row customer table dimension by dimension, cleaning fixes, governance models, the five privacy techniques, and generalising a patient table with k and l recomputed (sliders: age band width, postcode digits kept), from VCS.bda */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('data-quality-governance', function (kit) {
    const B = VCS.bda, plot = VCS.plot, R = B.CUSTOMERS, COLS = B.CUST_COLS;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 430, 'Data quality and governance');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', GREEN = '#16a34a', RED = '#dc2626', AMBER = '#d97706', PURPLE = '#7c3aed', SLATE = '#94a3b8';
    const GCOL = [BLUE, PURPLE, AMBER, GREEN, RED, '#0891b2', '#db2777', '#65a30d', '#9333ea'];
    let band = 10, keep = 3;
    const W = [40, 90, 110, 110, 100, 130];
    const gen = rows => rows.map(([a, z, d]) => { const lo = Math.floor(a / band) * band; return [band === 1 ? String(a) : `${lo}–${lo + band - 1}`, z.slice(0, keep) + '*'.repeat(5 - keep), d]; });
    function build() {
      const q = B.quality(R), f = [], kl = B.kl(gen(B.PATIENTS));
      const bad = { completeness: (r, j) => r[j] === '', uniqueness: (r, j, i) => j === 0 && R.findIndex(x => x[0] === r[0]) !== i, validity: (r, j) => j === 5 && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(r[5]), consistency: (r, j) => j === 3 && r[3] !== '' && r[3] !== 'California' };
      f.push({ s: 0, kind: 'table', dim: null, t: 'A customer table of seven rows. Before trusting it, profile each column', x: 'Six columns: id, name, city, state, country, email.' });
      f.push({ s: 0, kind: 'table', dim: 'completeness', bad, q, t: `Completeness: ${COLS.map((c, j) => `${c} ${q.completeness[j]}`).join(', ')} (mean ${q.overall})`, x: 'Red cells are missing.' });
      f.push({ s: 0, kind: 'table', dim: 'uniqueness', bad, q, t: `Uniqueness of id: 6 distinct of 7 = ${q.uniqueness}; ${q.duplicates} exact duplicate row`, x: 'Customer 6 appears twice.' });
      f.push({ s: 0, kind: 'table', dim: 'validity', bad, q, t: `Validity of e-mail: ${q.validity} (one has no domain, one is blank)`, x: 'Rule: local@domain.tld' });
      f.push({ s: 0, kind: 'table', dim: 'consistency', bad, q, t: `Consistency of state against the reference list: ${q.consistency}`, x: '“Califonia” is not a state.' });
      f.push({ s: 1, kind: 'clean', t: 'Cleaning rules: drop the duplicate, map “Califonia” → “California”, flag invalid e-mails, look up missing countries from cities', x: 'Rules are versioned and rerun, not edited by hand.' });
      f.push({ s: 2, kind: 'gov', t: 'Governance models: centralised (one team), decentralised (each unit), federated (central standards, domain ownership)', x: 'Roles: owner (accountable), steward (rules and definitions), custodian (platform).' });
      f.push({ s: 3, kind: 'lineage', t: 'Catalogue and lineage: web form → staging → cleaned table → warehouse → churn report; each step names its owner and rule', x: 'Lineage answers: which reports break if this column changes?' });
      f.push({ s: 4, kind: 'priv', t: 'Five privacy techniques: suppression, generalisation, perturbation, swapping, anatomization', x: 'All trade some analytical detail for protection.' });
      f.push({ s: 5, kind: 'kl', raw: true, kl: B.kl(B.PATIENTS), rows: B.PATIENTS.map(([a, z, d]) => [String(a), z, d]), t: `Raw patients: every (age, postcode) pair is unique, so k = ${B.kl(B.PATIENTS).k}`, x: 'Anyone who knows a neighbour’s age and postcode learns the diagnosis.' });
      f.push({ s: 5, kind: 'kl', kl, rows: gen(B.PATIENTS), t: `Age bands of ${band}, keep ${keep} postcode digits: ${kl.classes} groups, k = ${kl.k}, l = ${kl.l}`, x: kl.l < 2 ? 'Some group has only one diagnosis: homogeneity attack.' : 'Every group mixes diagnoses.', end: true });
      return f;
    }
    function render(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme();
      if (fr.kind === 'table') {
        let x = 20; const xs = W.map(w => { const r = x; x += w + 6; return r; });
        COLS.forEach((c, j) => { ctx.save(); ctx.fillStyle = VCS.rgba(SLATE, 0.25); ctx.fillRect(xs[j], 20, W[j], 30); ctx.restore(); plot.label(ctx, c, xs[j] + 8, 40, { size: 12, weight: 800, color: th.text }); });
        R.forEach((r, i2) => r.forEach((v, j) => { const y = 56 + i2 * 46, b = fr.dim && fr.bad[fr.dim](r, j, i2); ctx.save(); ctx.fillStyle = VCS.rgba(b ? RED : BLUE, b ? 0.35 : 0.06); ctx.fillRect(xs[j], y, W[j], 40); ctx.restore(); plot.label(ctx, v === '' ? '—' : String(v), xs[j] + 8, y + 25, { size: 12, color: th.text }); }));
        if (fr.dim) { const val = fr.dim === 'completeness' ? fr.q.overall : fr.q[fr.dim]; plot.label(ctx, fr.dim, 830, 120, { size: 15, weight: 800, align: 'center', color: th.text }); plot.circle(ctx, 830, 220, 60, val > 0.8 ? GREEN : val > 0.5 ? AMBER : RED, { lw: 8 }); plot.label(ctx, `${Math.round(val * 100)} %`, 830, 228, { size: 20, weight: 800, align: 'center', color: th.text }); }
        head.innerHTML = `<span class="ht-pill">PROFILE</span><span class="ht-pill b">${fr.dim || '7 rows'}</span><span class="ht-pill g">veracity</span>`;
      } else if (fr.kind === 'clean') {
        [['dedupe', 'row 7 = row 6 → drop', RED], ['standardise', 'Califonia → California', AMBER], ['validate', 'brian@x → flag', PURPLE], ['enrich', 'Pune → India (lookup)', BLUE], ['document', 'rule id, owner, date', GREEN]].forEach(([t, s, c], k) => { const y = 30 + k * 76; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(200, y, 600, 60); ctx.strokeRect(200, y, 600, 60); ctx.restore(); plot.label(ctx, t, 220, y + 36, { size: 15, weight: 800, color: c }); plot.label(ctx, s, 420, y + 36, { size: 14, color: th.text }); });
        head.innerHTML = '<span class="ht-pill">CLEAN</span><span class="ht-pill b">5 rule types</span><span class="ht-pill g">repeatable</span>';
      } else if (fr.kind === 'gov') {
        const M = [['Centralised', 'one team decides', 'consistent · slow'], ['Decentralised', 'each unit decides', 'fast · inconsistent'], ['Federated', 'central standards + domain owners', 'balanced']];
        M.forEach(([t, s, tr], k) => { const cx = 170 + k * 330, cy = 200; plot.label(ctx, t, cx, 50, { size: 15, weight: 800, align: 'center', color: th.text }); plot.label(ctx, s, cx, 75, { size: 12, align: 'center', color: th.muted });
          const units = [[-90, 90], [0, 110], [90, 90]];
          if (k !== 1) { plot.circle(ctx, cx, cy - 40, 30, PURPLE, { fill: VCS.rgba(PURPLE, 0.25), lw: 2 }); plot.label(ctx, 'central', cx, cy - 35, { size: 11, weight: 700, align: 'center', color: th.text }); }
          units.forEach(([dx, dy]) => { plot.circle(ctx, cx + dx, cy + dy, 24, k === 0 ? SLATE : GREEN, { fill: VCS.rgba(k === 0 ? SLATE : GREEN, 0.2), lw: 2 }); if (k !== 1) plot.line(ctx, [[cx, cy - 10], [cx + dx, cy + dy - 24]], k === 0 ? PURPLE : VCS.rgba(PURPLE, 0.5), k === 0 ? 3 : 1.5, k === 2 ? [5, 4] : null); });
          plot.label(ctx, tr, cx, 380, { size: 12, weight: 700, align: 'center', color: [AMBER, RED, GREEN][k] }); });
        head.innerHTML = '<span class="ht-pill">GOVERNANCE</span><span class="ht-pill b">owner · steward · custodian</span><span class="ht-pill g">3 models</span>';
      } else if (fr.kind === 'lineage') {
        const N = [['web form', BLUE], ['staging', SLATE], ['cleaned table', AMBER], ['warehouse', PURPLE], ['churn report', GREEN]];
        N.forEach(([t, c], k) => { const x = 20 + k * 196; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.15); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.fillRect(x, 150, 170, 70); ctx.strokeRect(x, 150, 170, 70); ctx.restore(); plot.label(ctx, t, x + 85, 190, { size: 13, weight: 800, align: 'center', color: th.text }); if (k < 4) plot.arrow(ctx, x + 172, 185, x + 194, 185, SLATE, { w: 2 }); });
        [['owner: Sales', 20], ['rules: dedupe, states', 412], ['steward: Customer data', 608]].forEach(([t, x]) => plot.label(ctx, t, x + 85, 250, { size: 11, align: 'center', color: th.muted }));
        plot.label(ctx, 'catalogue entry: customer · “a person who bought at least once” · PII: email', 500, 330, { size: 13, align: 'center', color: th.text });
        head.innerHTML = '<span class="ht-pill">LINEAGE</span><span class="ht-pill b">5 hops</span><span class="ht-pill g">catalogued</span>';
      } else if (fr.kind === 'priv') {
        B.PRIVACY.forEach(([t, s, e], k) => { const y = 20 + k * 80; ctx.save(); ctx.fillStyle = VCS.rgba(GCOL[k], 0.12); ctx.strokeStyle = GCOL[k]; ctx.lineWidth = 2; ctx.fillRect(30, y, 940, 66); ctx.strokeRect(30, y, 940, 66); ctx.restore(); plot.label(ctx, t, 50, y + 28, { size: 14, weight: 800, color: th.text }); plot.label(ctx, s.length > 80 ? s.slice(0, 79) + '…' : s, 50, y + 50, { size: 11, color: th.muted }); plot.label(ctx, e, 950, y + 38, { size: 13, weight: 700, align: 'right', color: GCOL[k] }); });
        head.innerHTML = '<span class="ht-pill">PRIVACY</span><span class="ht-pill b">5 techniques</span><span class="ht-pill g">utility vs risk</span>';
      } else if (fr.kind === 'kl') {
        const keys = fr.rows.map(r => r[0] + '|' + r[1]), uniq = [...new Set(keys)];
        ['age', 'postcode', 'diagnosis'].forEach((h, j) => plot.label(ctx, h, 60 + j * 160, 30, { size: 13, weight: 800, color: th.text }));
        fr.rows.forEach((r, k) => { const y = 42 + k * 40, c = GCOL[uniq.indexOf(keys[k]) % GCOL.length]; ctx.save(); ctx.fillStyle = VCS.rgba(c, 0.2); ctx.fillRect(50, y, 470, 34); ctx.restore(); r.forEach((v, j) => plot.label(ctx, v, 60 + j * 160, y + 22, { size: 13, weight: j === 2 ? 700 : 400, color: th.text })); });
        Object.entries(fr.kl.groups).slice(0, 9).forEach(([g, ds], k) => { const c = GCOL[uniq.indexOf(g) % GCOL.length], y = 50 + k * 38; plot.label(ctx, `${g.replace('|', ', ')}: ${ds.length} rec, ${new Set(ds).size} diag`, 560, y + 16, { size: 12, weight: 700, color: c }); });
        plot.label(ctx, `k = ${fr.kl.k}`, 760, 400, { size: 20, weight: 800, align: 'center', color: fr.kl.k >= 3 ? GREEN : RED }); plot.label(ctx, `l = ${fr.kl.l}`, 900, 400, { size: 20, weight: 800, align: 'center', color: fr.kl.l >= 2 ? GREEN : RED });
        head.innerHTML = `<span class="ht-pill">k-ANONYMITY</span><span class="ht-pill b">${fr.raw ? 'raw' : `band ${band}, ${keep} digits`}</span><span class="ht-pill g">${fr.kl.classes} groups</span>`;
      }
      calc.textContent = fr.t;
    }
    kit.slider(ctrl, 'age band width', 1, 40, 1, band, v => { band = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)} y`);
    kit.slider(ctrl, 'postcode digits kept', 0, 5, 1, keep, v => { keep = Math.round(v); kit.setFrames(build(), true); }, v => `${Math.round(v)}`);
    return { frames: build(), render };
  });
})();
