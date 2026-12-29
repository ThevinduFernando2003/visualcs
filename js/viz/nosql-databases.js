/* VisualCS simulation — NoSQL databases: relational rows embedded into a document, MongoDB-style queries over a student collection, a Cypher pattern in an access-control graph, keys on a consistent-hashing ring with the keys that move when a node joins, read/write quorums, and the CAP triangle (all computed by VCS.nosql) */
(function () {
  const VCS = window.VCS;
  VCS.defineSim('nosql-databases', function (kit) {
    const N = VCS.nosql, plot = VCS.plot;
    const head = kit.h('div', { class: 'ht-head' }); kit.stage.appendChild(head);
    const C = plot.canvas(kit.stage, 1000, 400, 'Documents, graphs, consistent hashing and quorums');
    const calc = kit.h('div', { class: 'calc ht-calc' }); kit.stage.appendChild(calc);
    const ctrl = kit.h('div', { class: 'sim-row' }); kit.below.appendChild(ctrl);
    const BLUE = '#2563eb', RED = '#dc2626', GREEN = '#16a34a', AMBER = '#d97706', PURPLE = '#7c3aed', GREY = '#94a3b8';
    const COL = ['#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#0891b2'];
    let qi = 0, nodes = 4, R = 2, W = 2; const NR = 3;
    function build() {
      const q = N.QUERIES[qi], res = N.find(N.STUDENTS, q[1], q[2]), rb = N.rebalance(nodes), qq = N.quorum(NR, R, W);
      return [
        { s: 1, ph: 'model', t: 'From two tables to one document', x: 'The screen “show a student and their classes” reads one student and all their enrolments. A document store embeds the enrolments in the student, so one read replaces a join.' },
        { s: 2, ph: 'mongo', t: q[0], x: `Matched ${res.length} of 6 documents. Dotted paths reach into nested objects; a path through an array matches if any element matches; the second argument is a projection.` },
        { s: 3, ph: 'graph', t: 'Cypher: who may deploy?', x: 'MATCH (p:Person)-[:MEMBER_OF]->(g:Group)-[:HAS_ROLE]->(r:Role {name: "deploy"}). The pattern is matched by walking relationships directly — no join tables.' },
        { s: 4, ph: 'ring', t: `Consistent hashing: ${nodes} nodes → add node ${nodes + 1}`, x: `Each key belongs to the first node clockwise from its hash. When a node joins, only the keys in the arc it takes over move: ${rb.ring} of 40 here, against ${rb.mod} with hash mod n.` },
        { s: 5, ph: 'quorum', t: `Quorum: N = 3, R = ${R}, W = ${W}`, x: qq.strong ? `R + W = ${R + W} > 3: every read set overlaps every write set, so a read always reaches a replica holding the latest write.` : `R + W = ${R + W} ≤ 3: a read can hit only replicas the last write has not reached yet — a stale read is possible, but latency is lower.` },
        { s: 6, ph: 'cap', t: 'CAP: during a partition, choose C or A', x: 'Partitions happen in any network, so real systems are CP (refuse or wait to stay consistent) or AP (answer, maybe stale, and converge later). “CA” exists only on a single node.', end: true }
      ];
    }
    function txt(ctx, lines, x, y, o = {}) { lines.forEach((l, q) => plot.label(ctx, l, x, y + q * (o.lh || 18), { size: o.size || 12.5, mono: true, color: o.color })); }
    function draw(i, fr) {
      C.clear(); const ctx = C.ctx, th = plot.theme(), rb = N.rebalance(nodes), qq = N.quorum(NR, R, W);
      head.innerHTML = `<span class="ht-pill">6 documents</span><span class="ht-pill b">${N.NODES.length} graph nodes · ${N.RELS.length} relationships</span><span class="ht-pill g">ring ${nodes} nodes: ${rb.ring} keys move (mod n: ${rb.mod})</span><span class="ht-pill">R + W ${qq.strong ? '>' : '≤'} N</span>`;
      if (fr.ph === 'model') {
        plot.table(ctx, 20, 30, [['sid', 'name', 'year', 'gpa', 'city'], ...N.STUDENTS.slice(0, 3).map(s => [String(s._id), s.name, String(s.year), String(s.gpa), s.address.city])], { colW: [44, 80, 50, 50, 80], rowH: 30, head: true, size: 12, mono: true, fill: q => (q === 1 ? VCS.rgba(BLUE, 0.15) : null) });
        const en = N.STUDENTS.slice(0, 3).flatMap(s => s.classes.map(c => [String(s._id), c.cname, c.grade]));
        plot.table(ctx, 20, 170, [['sid', 'cname', 'grade'], ...en], { colW: [44, 80, 70], rowH: 28, head: true, size: 12, mono: true, fill: q => (q && en[q - 1][0] === '1' ? VCS.rgba(BLUE, 0.15) : null) });
        plot.label(ctx, 'Student', 20, 22, { size: 12, weight: 800, color: th.muted }); plot.label(ctx, 'Enrol', 20, 162, { size: 12, weight: 800, color: th.muted });
        plot.arrow(ctx, 360, 200, 440, 200, GREEN, { w: 3 });
        const s = N.STUDENTS[0]; txt(ctx, ['{', `  "_id": ${s._id},`, `  "name": "${s.name}",`, `  "year": ${s.year},`, `  "gpa": ${s.gpa},`, `  "address": { "city": "${s.address.city}" },`, '  "classes": [', ...s.classes.map((c, q) => `    { "cname": "${c.cname}", "grade": "${c.grade}" }${q < s.classes.length - 1 ? ',' : ''}`), '  ]', '}'], 470, 60, { size: 14, lh: 24, color: GREEN });
        calc.textContent = 'embed what is read together (classes); reference what is shared or unbounded (e.g. the product catalogue)'; return;
      }
      if (fr.ph === 'mongo') {
        const q = N.QUERIES[qi], hit = new Set(N.find(N.STUDENTS, q[1]).map(d => d._id)), res = N.find(N.STUDENTS, q[1], q[2]);
        N.STUDENTS.forEach((d, r) => { const y = 30 + r * 58, on = hit.has(d._id); ctx.save(); ctx.fillStyle = VCS.rgba(on ? GREEN : GREY, on ? 0.16 : 0.07); ctx.strokeStyle = on ? GREEN : VCS.rgba(GREY, 0.5); ctx.fillRect(16, y, 560, 50); ctx.strokeRect(16, y, 560, 50); ctx.restore(); plot.label(ctx, `{ _id: ${d._id}, name: "${d.name}", year: ${d.year}, gpa: ${d.gpa},`, 26, y + 20, { size: 12, mono: true, color: on ? th.text : th.muted }); plot.label(ctx, `  address: { city: "${d.address.city}" }, classes: [${d.classes.map(c => c.cname).join(', ')}] }`, 26, y + 40, { size: 12, mono: true, color: on ? th.text : th.muted }); });
        plot.label(ctx, 'result', 610, 40, { size: 14, weight: 800, color: GREEN }); txt(ctx, res.map(d => JSON.stringify(d).replace(/"(\w+)":/g, '$1: ')), 610, 66, { size: 12, lh: 24 });
        calc.textContent = q[0]; return;
      }
      if (fr.ph === 'graph') {
        const cols = { Person: 120, Group: 470, Role: 820 }, pos = {}; ['Person', 'Group', 'Role'].forEach(lb => { const ns = N.NODES.filter(n => n.label === lb); ns.forEach((n, q) => { pos[n.id] = [cols[lb], ns.length > 1 ? 70 + q * 290 / (ns.length - 1) : 215]; }); plot.label(ctx, ':' + lb, cols[lb], 30, { size: 13, weight: 800, align: 'center', color: th.muted }); });
        const paths = N.cypher(N.GQ[1]), onE = new Set(paths.flatMap(p => [p[0] + '>' + p[1], p[1] + '>' + p[2]]));
        N.RELS.forEach(r => { const a = pos[r.a], b = pos[r.b], on = onE.has(r.a + '>' + r.b); plot.arrow(ctx, a[0] + 46, a[1], b[0] - 46, b[1], on ? RED : VCS.rgba(GREY, 0.6), { w: on ? 2.8 : 1.2 }); });
        const inPath = new Set(paths.flat()); N.NODES.forEach(n => { const [x, y] = pos[n.id], col = n.label === 'Person' ? BLUE : n.label === 'Group' ? AMBER : PURPLE, on = inPath.has(n.id); ctx.save(); ctx.fillStyle = VCS.rgba(col, on ? 0.85 : 0.18); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 46, 20, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); plot.label(ctx, n.name, x, y + 5, { size: 13, weight: 800, align: 'center', color: on ? '#fff' : th.text }); });
        plot.label(ctx, 'MEMBER_OF', 295, 385, { size: 11, align: 'center', color: th.muted }); plot.label(ctx, 'HAS_ROLE', 645, 385, { size: 11, align: 'center', color: th.muted });
        calc.textContent = 'RETURN ' + paths.map(p => `${N.NODES.find(n => n.id === p[0]).name} (${N.NODES.find(n => n.id === p[1]).name})`).join(', '); return;
      }
      if (fr.ph === 'ring') {
        const A = N.ring(nodes), B = N.ring(nodes + 1), cx = 250, cy = 205, rr = 160, P = h => [cx + rr * Math.sin(2 * Math.PI * h), cy - rr * Math.cos(2 * Math.PI * h)], newN = N.NODE_NAMES[nodes], ci = n => COL[N.NODE_NAMES.indexOf(n) % COL.length];
        plot.circle(ctx, cx, cy, rr, th.axis, { lw: 2 });
        N.KEYS.forEach(k => { const h = N.fnv(k), [x, y] = P(h), o = N.owner(A, k)[0], o2 = N.owner(B, k)[0], mv = o !== o2; const [x2, y2] = [cx + (rr - 18) * Math.sin(2 * Math.PI * h), cy - (rr - 18) * Math.cos(2 * Math.PI * h)]; plot.circle(ctx, x2, y2, mv ? 5 : 3.5, mv ? RED : ci(o), { fill: mv ? RED : VCS.rgba(ci(o), 0.8) }); void x; void y; });
        B.forEach(nd => { const [x, y] = P(nd.h), isNew = nd.n === newN; ctx.save(); ctx.fillStyle = isNew ? th.bg : ci(nd.n); ctx.strokeStyle = ci(nd.n); ctx.lineWidth = 3; if (isNew) ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); const [lx, ly] = [cx + (rr + 30) * Math.sin(2 * Math.PI * nd.h), cy - (rr + 30) * Math.cos(2 * Math.PI * nd.h)]; plot.label(ctx, nd.n + (isNew ? ' (joins)' : ''), lx, ly + 4, { size: 12, weight: 800, align: 'center', color: ci(nd.n) }); });
        const cnt = {}; N.KEYS.forEach(k => { const o = N.owner(A, k)[0]; cnt[o] = (cnt[o] || 0) + 1; });
        plot.label(ctx, `keys per node before (${nodes} nodes)`, 540, 60, { size: 14, weight: 800 }); A.forEach((nd, q) => plot.label(ctx, `${nd.n}: ${cnt[nd.n] || 0}`, 560, 88 + q * 22, { size: 13, mono: true, color: ci(nd.n) }));
        const y0 = 110 + A.length * 22; plot.label(ctx, `keys moving to ${newN}: ${rb.ring} (red)`, 540, y0, { size: 14, weight: 800, color: RED }); plot.label(ctx, `with hash mod n → mod ${nodes + 1}: ${rb.mod} of 40 move`, 540, y0 + 26, { size: 14, color: th.muted }); plot.label(ctx, 'virtual nodes would even out the arcs', 540, y0 + 52, { size: 12, color: th.muted });
        calc.textContent = 'owner(key) = first node clockwise from hash(key); replicas = the next N − 1 distinct nodes'; return;
      }
      if (fr.ph === 'quorum') {
        const reps = [0, 1, 2], X = q => 180 + q * 260, wset = reps.slice(0, W), rset = reps.slice(NR - R);
        reps.forEach(q => { const w = wset.includes(q), rd = rset.includes(q); ctx.save(); ctx.fillStyle = VCS.rgba(w ? GREEN : GREY, w ? 0.25 : 0.1); ctx.strokeStyle = w ? GREEN : GREY; ctx.lineWidth = 2; ctx.fillRect(X(q) - 80, 140, 160, 110); ctx.strokeRect(X(q) - 80, 140, 160, 110); ctx.restore(); plot.label(ctx, `replica ${q + 1}`, X(q), 168, { size: 14, weight: 800, align: 'center' }); plot.label(ctx, w ? 'cart = v2 (new)' : 'cart = v1 (old)', X(q), 200, { size: 13, mono: true, align: 'center', color: w ? GREEN : th.muted }); if (rd) { plot.arrow(ctx, X(q), 300, X(q), 254, w ? BLUE : RED, { w: 2.5 }); plot.label(ctx, 'read', X(q), 320, { size: 12, weight: 800, align: 'center', color: w ? BLUE : RED }); } plot.arrow(ctx, X(q), 70, X(q), 136, w ? GREEN : VCS.rgba(GREY, 0.4), { w: w ? 2.5 : 1, dash: w ? null : [4, 4] }); });
        plot.label(ctx, `write W = ${W} (acknowledged by ${W})`, 30, 60, { size: 14, weight: 800, color: GREEN }); plot.label(ctx, `read R = ${R}`, 30, 360, { size: 14, weight: 800, color: BLUE });
        const sees = rset.some(q => wset.includes(q)); plot.label(ctx, sees ? 'read sees v2 ✓' : 'read may return v1 ✗', 760, 360, { size: 15, weight: 800, color: sees ? GREEN : RED });
        calc.textContent = `R + W = ${R + W} ${qq.strong ? '>' : '≤'} N = 3 · writes ${qq.noConflict ? 'cannot' : 'can'} conflict (2W ${2 * W > NR ? '>' : '≤'} N) · reads tolerate ${qq.readTolerates} slow replica(s), writes ${qq.writeTolerates}`; return;
      }
      const T = [[500, 50], [180, 350], [820, 350]]; plot.line(ctx, [...T, T[0]], th.axis, 2);
      [['Consistency', T[0], 0, -14], ['Availability', T[1], -10, 26], ['Partition tolerance', T[2], 10, 26]].forEach(([s, p, dx, dy]) => plot.label(ctx, s, p[0] + dx, p[1] + dy, { size: 15, weight: 800, align: 'center' }));
      [['CP', 'HBase, BigTable, MongoDB (majority)', (T[0][0] + T[2][0]) / 2 + 40, (T[0][1] + T[2][1]) / 2, BLUE], ['AP', 'Dynamo, Cassandra, CouchDB, Riak', (T[0][0] + T[1][0]) / 2 - 40, (T[0][1] + T[1][1]) / 2, GREEN], ['CA', 'single-node RDBMS (no partitions)', 500, 380, th.muted]].forEach(([a, b, x, y, col]) => { plot.label(ctx, a, x, y, { size: 18, weight: 800, align: 'center', color: col }); plot.label(ctx, b, x, y + 20, { size: 12, align: 'center', color: col }); });
      calc.textContent = 'BASE: basically available, soft state, eventually consistent — the AP side of the trade-off';
    }
    function render(i, fr) { draw(i, fr); }
    kit.slider(ctrl, 'MongoDB query', 0, N.QUERIES.length - 1, 1, qi, v => { qi = v; kit.setFrames(build(), true); }, v => `#${v + 1}`);
    kit.slider(ctrl, 'ring nodes', 3, 5, 1, nodes, v => { nodes = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'read quorum R', 1, 3, 1, R, v => { R = v; kit.setFrames(build(), true); }, v => String(v));
    kit.slider(ctrl, 'write quorum W', 1, 3, 1, W, v => { W = v; kit.setFrames(build(), true); }, v => String(v));
    return { frames: build(), render };
  });
})();
