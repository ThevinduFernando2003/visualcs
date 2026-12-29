/* VisualCS content — Functional Dependencies & Normalisation (sections A–M). Simulation: js/viz/normalization.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- Functional-dependency engine: closure, keys, normal forms, minimal cover, BCNF / 3NF, chase ---- */
  const uniq = a => [...new Set(a)];
  const sub = (a, b) => a.every(x => b.includes(x));            // a ⊆ b
  const minus = (a, b) => a.filter(x => !b.includes(x));
  const same = (a, b) => sub(a, b) && sub(b, a);
  const ord = R => a => R.filter(x => a.includes(x));            // keep schema order
  const show = a => a.join(', ');
  const fdStr = f => `${f.l.join(', ')} → ${f.r.join(', ')}`;
  function parseAttrs(s) { return uniq(String(s).split(/[\s,;()]+/).map(x => x.trim()).filter(Boolean)); }
  function parseFDs(text) {
    const out = [], errs = [];
    String(text).split(/\n|;/).map(x => x.trim()).filter(Boolean).forEach(line => {
      const m = line.split(/->|→/);
      if (m.length !== 2) { errs.push(`“${line}” needs exactly one →`); return; }
      const l = parseAttrs(m[0]), r = parseAttrs(m[1]);
      if (!l.length || !r.length) { errs.push(`“${line}” has an empty side`); return; }
      out.push({ l, r });
    });
    return { fds: out, errs };
  }
  function closure(X, F) {
    let Z = uniq(X); const trace = []; let changed = true;
    while (changed) {
      changed = false;
      F.forEach(f => { if (sub(f.l, Z)) { const add = minus(f.r, Z); if (add.length) { Z = Z.concat(add); trace.push({ fd: f, add }); changed = true; } } });
    }
    return { set: Z, trace };
  }
  function subsets(R, max) {
    const out = [], n = R.length;
    for (let m = 1; m < (1 << n); m++) { const s = R.filter((_, i) => m >> i & 1); if (!max || s.length <= max) out.push(s); }
    return out.sort((a, b) => a.length - b.length);
  }
  function keys(R, F) {
    const found = [];
    // attributes on no right-hand side must be in every key
    const core = R.filter(a => !F.some(f => f.r.includes(a) && !f.l.includes(a)));
    subsets(minus(R, core)).concat([[]]).sort((a, b) => a.length - b.length).forEach(s => {
      const X = ord(R)(core.concat(s));
      if (found.some(k => sub(k, X))) return;
      if (sub(R, closure(X, F).set)) found.push(X);
    });
    return { keys: found, core };
  }
  const singles = F => F.flatMap(f => f.r.filter(a => !f.l.includes(a)).map(a => ({ l: f.l, r: [a] })));
  function analyse(R, F) {
    const K = keys(R, F), prime = uniq(K.keys.flat()), nonPrime = minus(R, prime);
    const superkey = X => sub(R, closure(X, F).set);
    const checks = singles(F).map(f => {
      const sk = superkey(f.l), pr = prime.includes(f.r[0]);
      const partial = !pr && K.keys.some(k => f.l.length < k.length && sub(f.l, k));
      return { fd: f, sk, prime: pr, partial, bcnf: sk, nf3: sk || pr, nf2: !partial };
    });
    // exact 2NF test: closure of every proper subset of every candidate key
    const partials = [];
    K.keys.forEach(k => subsets(k).filter(s => s.length < k.length).forEach(s => {
      const np = minus(closure(s, F).set, s).filter(a => nonPrime.includes(a));
      if (np.length && !partials.some(p => same(p.l, s))) partials.push({ l: s, r: np, key: k });
    }));
    const bcnf = checks.every(c => c.bcnf), nf3 = checks.every(c => c.nf3), nf2 = !partials.length;
    return { keys: K.keys, core: K.core, prime, nonPrime, checks, partials, nf: bcnf ? 'BCNF' : nf3 ? '3NF' : nf2 ? '2NF' : '1NF', bcnf, nf3, nf2 };
  }
  function minimalCover(F) {
    const steps = [];
    let G = singles(F); steps.push({ t: 'Split right-hand sides', F: G.slice() });
    G = G.map(f => {
      let l = f.l.slice();
      for (const a of f.l) {
        if (l.length < 2) break;
        const rest = l.filter(x => x !== a);
        if (closure(rest, G).set.includes(f.r[0])) { steps.push({ t: `${a} is extraneous in ${fdStr(f)}`, note: `(${show(rest)})⁺ already contains ${f.r[0]}` }); l = rest; }
      }
      return { l, r: f.r };
    });
    G = G.filter((f, i, A) => A.findIndex(g => same(g.l, f.l) && g.r[0] === f.r[0]) === i);
    for (let i = 0; i < G.length; i++) {
      const rest = G.filter((_, j) => j !== i);
      if (closure(G[i].l, rest).set.includes(G[i].r[0])) { steps.push({ t: `${fdStr(G[i])} is redundant`, note: `the other FDs already derive it` }); G = rest; i--; }
    }
    steps.push({ t: 'Minimal cover', F: G.slice() });
    return { F: G, steps };
  }
  // FDs that hold on a sub-schema (projection of F⁺), reduced to a readable minimal form
  function project(Ri, F) {
    const out = [];
    subsets(Ri, 4).forEach(X => {
      const r = minus(closure(X, F).set.filter(a => Ri.includes(a)), X);
      if (r.length && !out.some(f => sub(f.l, X) && sub(r, closure(f.l, out).set))) out.push({ l: X, r });
    });
    return minimalCover(out).F;
  }
  function bcnf(R, F) {
    const steps = [], done = [];
    const work = [R.slice()];
    while (work.length) {
      const Ri = work.shift();
      const cands = F.filter(f => sub(f.l, Ri)).map(f => f.l).concat(subsets(Ri, 4));
      let viol = null;
      for (const X of cands) {
        const Xp = closure(X, F).set.filter(a => Ri.includes(a));
        if (Xp.length > X.length && !sub(Ri, Xp)) { viol = { X, Xp: ord(R)(Xp) }; break; }
      }
      if (!viol) { done.push(Ri); steps.push({ t: 'ok', R: Ri, key: keys(Ri, project(Ri, F)).keys }); continue; }
      const R1 = viol.Xp, R2 = ord(R)(minus(Ri, minus(viol.Xp, viol.X)));
      steps.push({ t: 'split', R: Ri, X: viol.X, Y: minus(viol.Xp, viol.X), R1, R2 });
      work.unshift(R1, R2);
    }
    return { rels: done, steps };
  }
  function synth3NF(R, F) {
    const mc = minimalCover(F), groups = [];
    mc.F.forEach(f => { const g = groups.find(x => same(x.l, f.l)); if (g) g.r.push(f.r[0]); else groups.push({ l: f.l.slice(), r: f.r.slice() }); });
    let rels = groups.map(g => ({ attrs: ord(R)(g.l.concat(g.r)), key: g.l, why: `from ${fdStr(g)}` }));
    const K = keys(R, F).keys;
    let addedKey = null;
    if (!rels.some(r => K.some(k => sub(k, r.attrs)))) { addedKey = K[0]; rels.push({ attrs: K[0], key: K[0], why: 'no relation contains a candidate key — add one for a lossless join' }); }
    const removed = rels.filter((r, i) => rels.some((s, j) => j !== i && sub(r.attrs, s.attrs) && (r.attrs.length < s.attrs.length || j < i)));
    rels = rels.filter(r => !removed.includes(r));
    return { cover: mc, rels, addedKey, removed };
  }
  function chase(R, parts, F) {
    const T = parts.map((Ri, i) => R.map(a => (Ri.includes(a) ? 'a' : 'b' + (i + 1))));
    let changed = true;
    const G = singles(F);
    while (changed) {
      changed = false;
      G.forEach(f => {
        const li = f.l.map(a => R.indexOf(a)), ri = R.indexOf(f.r[0]);
        for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
          if (li.every(c => T[i][c] === T[j][c]) && T[i][ri] !== T[j][ri]) {
            const v = T[i][ri] === 'a' || T[j][ri] === 'a' ? 'a' : T[i][ri];
            const old = [T[i][ri], T[j][ri]];
            T.forEach(row => { if (old.includes(row[ri])) row[ri] = v; });
            changed = true;
          }
        }
      });
    }
    return { table: T, lossless: T.some(row => row.every(c => c === 'a')) };
  }
  function preserves(parts, F) {
    return singles(F).map(f => {
      let Z = f.l.slice(), ch = true;
      while (ch) { ch = false; parts.forEach(Ri => { const add = minus(closure(Z.filter(a => Ri.includes(a)), F).set.filter(a => Ri.includes(a)), Z); if (add.length) { Z = Z.concat(add); ch = true; } }); }
      return { fd: f, ok: Z.includes(f.r[0]) };
    });
  }
  const presets = {
    enrol: { name: 'Enrolment (1NF)', R: 'StudentID, WorkshopID, StudentName, WorkshopTitle, Trainer, Room, Grade', F: 'StudentID -> StudentName\nWorkshopID -> WorkshopTitle, Trainer\nTrainer -> Room\nStudentID, WorkshopID -> Grade', note: 'One row per student per workshop, with student, workshop and trainer details repeated.' },
    emp: { name: 'Employee (2NF)', R: 'EmpID, EmpName, DeptID, DeptName, DeptCity', F: 'EmpID -> EmpName, DeptID\nDeptID -> DeptName, DeptCity', note: 'Department facts depend on DeptID, which depends on EmpID — a transitive dependency.' },
    sci: { name: 'Student–Workshop–Instructor (3NF)', R: 'Student, Workshop, Instructor', F: 'Student, Workshop -> Instructor\nInstructor -> Workshop', note: 'Each instructor teaches one workshop; a student has one instructor per workshop.' },
    abc: { name: 'Abstract R(A,B,C,D,E)', R: 'A, B, C, D, E', F: 'A -> B\nB, C -> E\nE, D -> A', note: 'A classic exam relation with three candidate keys.' },
    appt: { name: 'Clinic appointment', R: 'ApptID, PatientID, PatientName, DoctorID, DoctorName, BranchID, BranchCity, Slot', F: 'ApptID -> PatientID, DoctorID, Slot\nPatientID -> PatientName\nDoctorID -> DoctorName, BranchID\nBranchID -> BranchCity\nDoctorID, Slot -> ApptID', note: 'A doctor cannot have two appointments in the same slot, so (DoctorID, Slot) is a second key.' }
  };
  function load(id) { const p = presets[id]; return { R: parseAttrs(p.R), F: parseFDs(p.F).fds }; }
  VCS.fd = { parseAttrs, parseFDs, closure, keys, analyse, minimalCover, project, bcnf, synth3NF, chase, preserves, presets, load, fdStr, show, sub, minus, singles };

  VCS.defineTopic('normalization', {
    tagline: 'A table that stores the same fact twice will eventually disagree with itself. <b>Functional dependencies</b> say which columns determine which — and <b>normalisation</b> splits the table until every fact lives in exactly one place.',
    A: {
      what: 'A functional dependency X → Y means any two rows that agree on X must agree on Y. From the FDs we compute attribute closures, find candidate keys and test normal forms: 2NF (no non-key attribute depends on part of a key), 3NF (no non-key attribute depends on another non-key attribute) and BCNF (every determinant is a superkey). A table that fails is decomposed into smaller tables that join back losslessly.',
      why: 'Redundancy causes update, insertion and deletion anomalies: change a trainer’s room in one row and forget another; cannot record a workshop with no students; delete the last enrolment and lose the workshop. Normalisation removes the redundancy at design time, so the database cannot contradict itself.',
      problem: 'Designing tables so that each fact is stored once, without losing information and while still being able to enforce the rules.',
      where: 'Logical database design for every OLTP system — student records, banking, hospital and clinic systems — and when reviewing an existing schema. Warehouses deliberately denormalise for read speed.',
      happens: 'List the attributes and FDs → compute closures to find candidate keys → mark prime attributes → test each FD against BCNF/3NF/2NF → if a test fails, split the table on the offending FD (BCNF) or build one table per FD group of a minimal cover (3NF synthesis) → check the join is lossless and the FDs are preserved.',
      model: '<b>One fact, one place.</b> If knowing the WorkshopID is enough to know the trainer, the trainer belongs in a Workshop table — not repeated beside every student who takes the workshop.',
      outcomes: ['Compute the closure X⁺ of a set of attributes.', 'Find all candidate keys and the prime attributes.', 'Identify the highest normal form (1NF–BCNF) and name the violating FD.', 'Decompose into BCNF and synthesise 3NF from a minimal cover.', 'Prove a decomposition lossless (common attributes / chase) and check dependency preservation.']
    },
    B: {
      title: 'The class register that kept lying',
      story: 'A department keeps one big spreadsheet: student, workshop, workshop title, trainer, trainer’s room, grade. When Dr Silva moves office, someone updates 40 rows and misses 3 — now the sheet says Dr Silva is in two rooms. A new workshop cannot be added until a student enrols. When the last student drops a workshop, the workshop itself vanishes. Every one of these problems comes from the same cause: facts about trainers and workshops are stored once per enrolment instead of once.',
      life: [['🔁', 'Same room typed 40 times', 'Redundancy → update anomaly.'], ['🚫', 'Cannot add an empty workshop', 'Insertion anomaly.'], ['🗑️', 'Dropping a student deletes the workshop', 'Deletion anomaly.'], ['✂️', 'Separate Workshop and Trainer sheets', 'Decomposition.'], ['🔗', 'Look up by WorkshopID', 'Natural join to rebuild the view.']],
      tech: [['FD X → Y', 'X determines Y', 'Rows equal on X are equal on Y.'], ['Closure X⁺', 'Everything X determines', 'Repeatedly apply FDs.'], ['Candidate key', 'Minimal X with X⁺ = all attributes', 'Several may exist.'], ['Prime attribute', 'Part of some candidate key', 'Matters for 3NF.'], ['Decomposition', 'Split R into R₁, R₂ …', 'Must be lossless.']],
      map: [['WorkshopID → Trainer', 'Partial dependency on key (StudentID, WorkshopID)', 'Violates 2NF.'], ['Trainer → Room', 'Transitive dependency', 'Violates 3NF.'], ['Instructor → Workshop where Workshop is prime', 'Non-superkey determinant', 'Allowed in 3NF, violates BCNF.']],
      reality: 'Real schemas are usually designed from an ER model, which already produces near-3NF tables. FD analysis is how you prove a design is right — or find the table that is quietly duplicating data.'
    },
    C: {
      intro: 'The normalisation pipeline. Every arrow is mechanical once the FDs are written down.',
      math: `<div class="formula">X → Y holds ⇔ ∀ rows t₁, t₂: t₁[X] = t₂[X] ⇒ t₁[Y] = t₂[Y]</div>
        <div class="formula" style="font-size:1rem">Armstrong: reflexivity (Y ⊆ X ⇒ X → Y) · augmentation (X → Y ⇒ XZ → YZ) · transitivity (X → Y, Y → Z ⇒ X → Z)</div>
        <div class="formula" style="font-size:1rem">BCNF: every non-trivial X → A has X a superkey · 3NF: … or A is prime · 2NF: no non-prime A depends on a proper subset of a key</div>
        <div class="formula" style="font-size:1rem">Binary split R → R₁, R₂ is lossless ⇔ (R₁ ∩ R₂) → R₁ or (R₁ ∩ R₂) → R₂</div>`,
      diagram: {
        w: 1100, h: 230, title: 'From FDs to normalised tables', desc: 'Attributes and functional dependencies feed attribute closure, which finds the candidate keys. Each dependency is tested against BCNF, 3NF and 2NF. A failing table is decomposed either by BCNF decomposition or by 3NF synthesis from a minimal cover; the result is checked for a lossless join and dependency preservation.',
        nodes: [['in', 20, 85, 150, 64, 'R + FDs', 'attributes, X → Y', 'slate'], ['cl', 210, 85, 150, 64, 'Closure X⁺', 'apply FDs to fixpoint', 'blue'], ['key', 400, 85, 150, 64, 'Candidate keys', 'minimal X, X⁺ = R', 'blue'], ['nf', 590, 85, 150, 64, 'Test NF', '2NF · 3NF · BCNF', 'amber'], ['bc', 790, 20, 150, 60, 'BCNF split', 'R−(X⁺−X), X⁺', 'red'], ['s3', 790, 150, 150, 60, '3NF synthesis', 'minimal cover', 'green'], ['ok', 970, 85, 115, 64, 'Check', 'lossless · preserved', 'purple']],
        edges: [['in', 'cl', ''], ['cl', 'key', ''], ['key', 'nf', 'prime attrs'], ['nf', 'bc', 'violation'], ['nf', 's3', 'or'], ['bc', 'ok', ''], ['s3', 'ok', '']]
      },
      legend: [['red', 'BCNF: always lossless, may lose an FD'], ['green', '3NF synthesis: lossless and dependency-preserving']]
    },
    D: {
      intro: 'Pick a relation (or type your own attributes and FDs). Step through: the FD diagram, the closure of every determinant, the candidate keys, a per-FD normal-form verdict, then a decomposition. Switch between BCNF decomposition and 3NF synthesis to compare their results.',
      whatif: 'Load “Student–Workshop–Instructor”: it is already 3NF (Workshop is prime) but not BCNF because Instructor is not a superkey. BCNF decomposition gives (Instructor, Workshop) and (Student, Instructor) — lossless, but the FD Student, Workshop → Instructor can no longer be checked inside one table. 3NF synthesis keeps the original table. That trade-off is the whole reason 3NF exists.',
      reality: 'The engine finds keys by testing attribute subsets in size order and projects FDs exactly, so it is fine for exam-sized schemas (up to ~12 attributes). Real design tools use the same algorithms.'
    },
    E: [
      ['List attributes and FDs', 'Write the universal relation and every rule of the form X → Y from the requirements.', 'FDs are business rules — they come from meaning, not from sample data.', 'Designer', 'Requirements', 'R, F', 'Compute closures.'],
      ['Compute closures', 'X⁺: start with X; whenever an FD’s left side is inside the set, add its right side; repeat until nothing changes.', 'Closure answers “what does X determine?” — used for every other test.', 'Closure algorithm', 'X, F', 'X⁺', 'Find keys.'],
      ['Find candidate keys', 'Test subsets smallest first; X is a key if X⁺ = R and no subset is. Attributes on no right-hand side are in every key.', 'Keys define prime attributes and superkeys.', 'Key search', 'R, F', 'Keys, prime attributes', 'Test normal forms.'],
      ['Test the normal form', 'For each X → A: BCNF needs X superkey; 3NF also allows A prime; 2NF fails if a non-prime A depends on part of a key.', 'Pinpoints the FD causing redundancy.', 'Designer', 'FDs, keys', 'Highest NF, violations', 'Decompose if needed.'],
      ['Decompose', 'BCNF: split R on violating X → Y into (X ∪ Y) and R − Y, recurse. 3NF: one table per left side of a minimal cover, plus a key table if needed.', 'Removes the redundancy.', 'Algorithm', 'R, violating FD', 'Smaller relations', 'Verify.'],
      ['Verify', 'Lossless: common attributes are a key of one side (or chase test). Preservation: every FD still checkable within the tables.', 'A wrong split loses data or rules.', 'Chase / closure', 'Decomposition', 'Proof', 'Implement tables.']
    ],
    F: [
      { term: 'Functional dependency', alias: ['fd', 'determinant', 'x -> y'], def: 'X → Y: the value of X determines the value of Y in every valid state of the relation.', purpose: 'Formalise the rules that cause redundancy.', how: 'From the meaning of data (one workshop has one title).', example: 'WorkshopID → WorkshopTitle.', related: 'Closure', deep: '<p>Trivial FDs have Y ⊆ X. A sample table can disprove an FD but never prove it.</p>' },
      { term: 'Armstrong’s axioms', alias: ['reflexivity', 'augmentation', 'transitivity', 'inference rules'], def: 'Sound and complete rules to derive all implied FDs: reflexivity, augmentation, transitivity (plus derived union, decomposition, pseudotransitivity).', purpose: 'Reason about F⁺.', how: 'Closure applies them efficiently.', example: 'A → B, B → C ⊢ A → C.', related: 'Closure', deep: '<p>Completeness means anything true in all relations satisfying F can be derived.</p>' },
      { term: 'Attribute closure', alias: ['closure', 'x+', 'x⁺'], def: 'X⁺ = all attributes functionally determined by X under F.', purpose: 'Test X → Y (is Y ⊆ X⁺?) and superkeys (X⁺ = R).', how: 'Fixpoint: add right sides of FDs whose left side is already included.', example: '{WorkshopID}⁺ = {WorkshopID, WorkshopTitle, Trainer, Room}.', related: 'Candidate key', deep: '<p>Runs in polynomial time — much cheaper than computing F⁺.</p>' },
      { term: 'Candidate key', alias: ['key', 'superkey', 'primary key', 'prime attribute', 'non-prime'], def: 'A minimal set of attributes whose closure is all of R. A superkey is any superset of a key. Prime attributes belong to some candidate key.', purpose: 'Identify rows; basis of all normal forms.', how: 'Subset search, starting from attributes that appear on no right-hand side.', example: 'R(A,B,C,D,E), A→B, BC→E, ED→A: keys ACD, BCD, CDE.', related: '3NF', deep: '<p>A relation can have exponentially many keys; one is chosen as primary key.</p>' },
      { term: '1NF and 2NF', alias: ['first normal form', 'second normal form', '1nf', '2nf', 'partial dependency', 'atomic'], def: '1NF: atomic values, no repeating groups. 2NF: 1NF and no non-prime attribute depends on a proper subset of any candidate key.', purpose: 'Remove partial dependencies.', how: 'Check closures of subsets of composite keys.', example: 'WorkshopID → WorkshopTitle with key (StudentID, WorkshopID) violates 2NF.', related: '3NF', deep: '<p>A relation whose keys are all single attributes is automatically 2NF.</p>' },
      { term: '3NF', alias: ['third normal form', 'transitive dependency'], def: 'For every non-trivial X → A, X is a superkey or A is prime.', purpose: 'Remove transitive dependencies while guaranteeing dependency preservation.', how: 'Synthesis from a minimal cover.', example: 'EmpID → DeptID → DeptName violates 3NF.', related: 'BCNF', deep: '<p>3NF synthesis is always lossless and dependency-preserving.</p>' },
      { term: 'BCNF', alias: ['boyce codd normal form', 'boyce-codd'], def: 'For every non-trivial X → A, X is a superkey.', purpose: 'Eliminate all FD-based redundancy.', how: 'Recursive decomposition on violating FDs.', example: 'Instructor → Workshop where Instructor is not a key violates BCNF.', related: 'Lossless join', deep: '<p>Always lossless, but some FDs may become uncheckable without a join.</p>' },
      { term: 'Lossless join', alias: ['lossless decomposition', 'chase', 'spurious tuples'], def: 'Joining the decomposed tables gives back exactly the original relation, with no spurious rows.', purpose: 'Decomposition must not invent or lose data.', how: 'Binary: R₁ ∩ R₂ is a superkey of R₁ or R₂. General: chase test.', example: 'Workshop(WorkshopID, Title) ⋈ Enrol(StudentID, WorkshopID) — WorkshopID is the key of Workshop.', related: 'Dependency preservation', deep: '<p>The chase builds a tableau and applies FDs; lossless if some row becomes all a-symbols.</p>' },
      { term: 'Dependency preservation', alias: ['preserving', 'minimal cover', 'canonical cover'], def: 'Every FD can be checked using the decomposed tables alone; a minimal cover is an equivalent FD set with single right sides, no extraneous attributes and no redundant FDs.', purpose: 'Enforce rules without joins.', how: 'Restricted closure across tables; minimal cover by three reduction steps.', example: 'BCNF split of Student–Workshop–Instructor loses Student, Workshop → Instructor.', related: '3NF', deep: '<p>Minimal covers are not unique — different orders give different but equivalent covers.</p>' }
    ],
    G: function () {
      const F = VCS.fd, P = F.load('enrol'), A = F.analyse(P.R, P.F), B = F.bcnf(P.R, P.F), S = F.synth3NF(P.R, P.F);
      const cl = X => { const c = F.closure(X, P.F); return `{${F.show(X)}}⁺ = {${F.show(c.set)}}`; };
      const ch = F.chase(P.R, B.rels, P.F), pr = F.preserves(B.rels, P.F);
      return {
        intro: `Enrolment(${F.show(P.R)}) with FDs: ${P.F.map(F.fdStr).join('; ')}.`,
        steps: [
          ['Closures', `<div class="calc">${cl(['StudentID'])}\n${cl(['WorkshopID'])}\n${cl(['Trainer'])}\n${cl(['StudentID', 'WorkshopID'])}</div>`],
          ['Candidate keys', `<div class="calc">StudentID and WorkshopID appear on no right-hand side, so both are in every key.\n{StudentID, WorkshopID}⁺ = all 7 attributes → key = <span class="hl">(${A.keys.map(F.show).join(') , (')})</span>\nprime: ${F.show(A.prime)}   non-prime: ${F.show(A.nonPrime)}</div>`],
          ['Normal-form tests', `<div class="calc">${A.checks.map(c => `${F.fdStr(c.fd).padEnd(30)} ${c.sk ? 'superkey ✔' : c.partial ? 'PARTIAL (violates 2NF)' : c.prime ? 'RHS prime (3NF ok)' : 'TRANSITIVE (violates 3NF)'}`).join('\n')}\n→ highest normal form: ${A.nf}</div>`],
          ['BCNF decomposition', `<div class="calc">${B.steps.filter(s => s.t === 'split').map(s => `split {${F.show(s.R)}} on ${F.show(s.X)} → ${F.show(s.Y)}\n   R₁ = {${F.show(s.R1)}}   R₂ = {${F.show(s.R2)}}`).join('\n')}</div>`],
          ['Verify', `<div class="calc">chase tableau has an all-a row → lossless: ${ch.lossless ? 'YES' : 'NO'}\nall FDs preserved: ${pr.every(p => p.ok) ? 'YES' : 'NO'}\n3NF synthesis gives ${S.rels.length} tables: ${S.rels.map(r => '(' + F.show(r.attrs) + ')').join(' ')}</div>`]
        ],
        result: `<p>The table is only <b>${A.nf}</b>: WorkshopID → WorkshopTitle, Trainer and StudentID → StudentName are partial dependencies, and Trainer → Room is transitive. Decomposition gives <b>${B.rels.length} BCNF tables</b> — ${B.rels.map(r => '(' + F.show(r) + ')').join(', ')} — lossless and preserving every FD.</p>`,
        interpret: 'Each output table holds one kind of fact: student names, workshop details, trainer rooms and grades. A room change is now one UPDATE of one row, a workshop can exist with no students, and dropping the last enrolment no longer deletes the workshop.',
        tryit: ['R(A, B, C, D), FDs AB → C, C → D, D → A. Find the keys and the normal form.', '<p>B is on no RHS. {A,B}⁺ = ABCD, {B,C}⁺ = BCDA, {B,D}⁺ = BDAC → keys <b>AB, BC, BD</b>; all attributes are prime, so <b>3NF</b>. C → D and D → A have non-superkey left sides, so not BCNF.</p>']
      };
    },
    H: {
      tables: [{ title: 'Normal forms at a glance', head: ['Form', 'Rule', 'Removes', 'Typical violation'], rows: [['1NF', 'Atomic values, no repeating groups', 'Multi-valued cells', 'Phone = “077…, 071…”'], ['2NF', 'No non-prime attribute depends on part of a key', 'Partial dependencies', 'WorkshopID → Title with key (StudentID, WorkshopID)'], ['3NF', 'X superkey or A prime', 'Transitive dependencies', 'EmpID → DeptID → DeptName'], ['BCNF', 'X superkey', 'All FD redundancy', 'Instructor → Workshop (Workshop prime)']] },
        { title: 'BCNF decomposition vs 3NF synthesis', head: ['Property', 'BCNF decomposition', '3NF synthesis'], rows: [['Lossless join', 'Always', 'Always (key table added if needed)'], ['Dependency preserving', 'Not guaranteed', 'Always'], ['Redundancy left', 'None from FDs', 'Possible when A is prime'], ['Algorithm', 'Split on violating FD, recurse', 'Table per minimal-cover group']] }],
      choose: { options: ['Go to BCNF', 'Stop at 3NF', 'Denormalise'], questions: [['Must every FD be enforced cheaply by a key or unique constraint?', [0, 3, 0], [1, 0, 1], '3NF preserves every FD.'], ['Is the table write-heavy and redundancy-sensitive?', [3, 1, 0], [0, 1, 1], 'BCNF removes all FD redundancy.'], ['Is it a read-only reporting table where joins are the bottleneck?', [0, 0, 3], [1, 1, 0], 'Warehouses denormalise deliberately.']] }
    },
    I: {
      adv: [['No anomalies', 'Each fact updated in one place.'], ['Less storage', 'No repeated values.'], ['Clear meaning', 'One table = one entity or relationship.'], ['Easier constraints', 'Keys enforce FDs.']],
      dis: [['More joins', 'Queries reassemble the data.'], ['BCNF may lose FDs', 'Some rules need triggers or joins.'], ['Over-normalisation', 'Many tiny tables hurt readability.']],
      lim: [['FDs only', 'Multivalued dependencies need 4NF, join dependencies 5NF.'], ['Garbage in', 'Wrong FDs give wrong designs.'], ['Exponential keys', 'Key search can blow up on huge schemas.']],
      apps: [['OLTP schemas', 'Banking, student records, clinics.'], ['Schema review', 'Finding duplicated data.'], ['Exam design questions', 'Closure, keys, NF, decomposition.'], ['Data migration', 'Splitting spreadsheets into tables.']]
    },
    J: {
      defs: [['Functional dependency', `X → Y holds if ${kw('rows that agree on X agree on Y')}.`], ['BCNF', `Every non-trivial FD has a ${kw('superkey on the left')}.`], ['Lossless decomposition', `Natural join of the parts ${kw('returns exactly the original relation')}.`]],
      two: [['Difference between 3NF and BCNF?', `<p>3NF also allows X → A when ${kw('A is prime')}; BCNF does not.</p>`], ['Name the three anomalies.', `<p>${kw('Insertion, update and deletion')} anomalies.</p>`], ['When is a binary decomposition lossless?', `<p>When ${kw('R₁ ∩ R₂ is a superkey')} of R₁ or R₂.</p>`]],
      five: [['Find the keys of R(A,B,C,D,E) with A→B, BC→E, ED→A and state its normal form.', '<p>C, D on no RHS. ACD⁺, BCD⁺, CDE⁺ = R → keys ACD, BCD, CDE; all attributes prime → 3NF; A → B has non-superkey LHS → not BCNF.</p>'], ['Explain why BCNF decomposition may not preserve dependencies, with an example.', '<p>Student–Workshop–Instructor: split on Instructor → Workshop gives (Instructor, Workshop), (Student, Instructor); SC → I spans both tables.</p>']],
      ten: [['Explain normalisation from 1NF to BCNF with anomalies, FDs, closure, keys, decomposition algorithms and correctness properties, using a worked example.', '<p>Anomalies → FDs and Armstrong’s axioms → closure → keys and prime attributes → 1NF/2NF/3NF/BCNF definitions → worked Enrolment example (Section G) → BCNF decomposition and 3NF synthesis → lossless (chase) and dependency preservation → trade-offs and denormalisation.</p>']],
      numerical: [['R(A,B,C,D,E,F), FDs A→BC, C→D, E→F. Compute {A,E}⁺ and the key.', '<div class="calc">{A,E}⁺ = A E B C D F = R; A and E are on no RHS → key <span class="hl">AE</span>; A → BC is partial → 1NF</div>'], ['Is R(A,B,C) → R₁(A,B), R₂(B,C) lossless if B → C?', '<div class="calc">R₁ ∩ R₂ = {B}; B → C so B is a key of R₂ → <span class="hl">lossless</span></div>']],
      marks: '<ul class="mb-0"><li>Closures shown: 2.</li><li>All candidate keys: 2.</li><li>Correct NF with violating FD named: 2.</li><li>Decomposition steps: 3.</li><li>Lossless / preservation argument: 1.</li></ul>',
      keywords: ['functional dependency', 'closure', 'candidate key', 'prime', 'partial dependency', 'transitive dependency', '2NF', '3NF', 'BCNF', 'minimal cover', 'lossless join', 'dependency preservation', 'anomaly']
    },
    K: [
      { t: 'mcq', q: 'R(A,B,C) with A → B and B → C. Which is the only candidate key?', o: ['B', 'A', 'AB', 'C'], a: 1, why: 'A⁺ = ABC.', no: ['B⁺ = BC.', null, 'Not minimal.', 'C⁺ = C.'] },
      { t: 'tf', q: 'True or false: every BCNF relation is also in 3NF.', a: true, why: 'BCNF is strictly stronger.' },
      { t: 'fill', q: 'An attribute that belongs to some candidate key is called a ____ attribute.', a: ['prime'], why: 'Prime attribute.' },
      { t: 'mcq', q: 'Key (StudentID, WorkshopID); FD WorkshopID → WorkshopTitle. Which normal form is violated?', o: ['1NF', '2NF', 'Only BCNF', 'None'], a: 1, why: 'Non-prime attribute depends on part of the key — partial dependency.', no: ['Values are atomic.', null, 'It already fails 2NF.', 'It is a violation.'] },
      { t: 'num', q: 'R(A,B,C,D,E), A→B, BC→E, ED→A. How many candidate keys?', a: 3, tol: 0, why: 'ACD, BCD, CDE.' },
      { t: 'scn', q: 'Student, Workshop → Instructor and Instructor → Workshop. The team needs every FD enforced without joins. Best target?', o: ['BCNF', '3NF', '1NF', '4NF'], a: 1, why: 'The relation is 3NF already; BCNF would lose SC → I.', no: ['Loses an FD.', null, 'Too weak.', 'Concerns MVDs.'] },
      { t: 'tf', q: 'True or false: BCNF decomposition always produces a lossless join.', a: true, why: 'Each split is on X → Y with X a key of (X ∪ Y).' },
      { t: 'order', q: 'Order the steps of normalising a relation.', o: ['Write down the FDs', 'Compute attribute closures', 'Find candidate keys', 'Test each FD against the normal form', 'Decompose and verify lossless join'], why: 'FDs → closure → keys → test → decompose.' },
      { t: 'match', q: 'Match each dependency to the form it violates (key = (S, C)).', o: [['C → Title', '2NF (partial)'], ['Trainer → Room', '3NF (transitive)'], ['Instructor → Workshop, Workshop prime', 'BCNF only'], ['Phone list in one cell', '1NF']], why: 'Partial, transitive, prime-RHS, non-atomic.' },
      { t: 'mcq', q: 'Splitting R(A,B,C) with B → C into (A,B) and (B,C) is lossless because…', o: ['A is a key', 'B is a key of (B, C)', 'C is prime', 'It is never lossless'], a: 1, why: 'Common attribute B determines R₂.', no: ['Irrelevant to the test.', null, 'Not the criterion.', 'It is lossless.'] },
      { t: 'fill', q: 'An equivalent FD set with single right sides, no extraneous attributes and no redundant FDs is a ____ cover.', a: ['minimal', 'canonical'], why: 'Minimal (canonical) cover.' }
    ],
    L: { scenario: 'A teammate asks why the project schema splits “Appointment” into separate Patient, Doctor and Branch tables when one wide table would be easier.', model: '<p>“In one wide table, the patient’s name, the doctor’s name and the branch city are repeated in every appointment row. Each of those is decided by something other than the appointment: PatientID decides the name, DoctorID decides the branch, BranchID decides the city. Those are <b>functional dependencies</b> whose left side is not a key of the appointment table, so the same fact gets stored many times. If a branch moves city we would have to update thousands of rows, and a doctor with no appointments yet could not be stored at all. Splitting on those dependencies puts each fact in exactly one table; the appointment keeps only the IDs, and a join rebuilds the wide view whenever we need it — with no data lost, because each shared ID is the key of its own table.”</p>', checklist: ['Redundancy', 'Functional dependency', 'Key on the left', 'Anomalies', 'Decomposition', 'Lossless join'] },
    M: {
      myths: [['Normalised means fast.', 'It means consistent; reads may need more joins.', ''], ['3NF and BCNF are the same.', 'They differ when a non-key determines a prime attribute.', ''], ['You can find FDs from sample data.', 'Data can only disprove an FD; FDs come from the rules of the domain.', ''], ['More tables is always better.', 'Decompose only on real FDs; a lossy split corrupts data.', ''], ['A table with a single-column key can violate 2NF.', 'No — partial dependencies need a composite key.', '']],
      sheet: { def: 'Use FDs to find keys and remove redundancy: 2NF (no partial), 3NF (no transitive), BCNF (every determinant a superkey).', flow: 'R, F → closures → keys/prime → test FDs → BCNF split or 3NF synthesis → lossless + preservation', points: ['X⁺: add RHS of FDs whose LHS ⊆ set.', 'Key = minimal X with X⁺ = R; RHS-free attributes are in every key.', 'BCNF ⊂ 3NF ⊂ 2NF ⊂ 1NF.', 'BCNF: lossless, may lose FDs; 3NF synthesis keeps both.', 'Binary lossless test: R₁ ∩ R₂ → R₁ or R₂.'], keywords: ['closure', 'candidate key', '3NF', 'BCNF', 'lossless'], formula: 'BCNF: X → A ⇒ X⁺ = R' }
    }
  });
})();
