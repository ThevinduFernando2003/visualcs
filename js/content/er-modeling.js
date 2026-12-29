/* VisualCS content — ER Modelling & Relational Mapping (sections A–M). Simulation: js/viz/er-modeling.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  /* ---- ER model + the ER → relational mapping algorithm (strong, weak, 1:1, 1:N, M:N, multivalued) ---- */
  // entity: { n, x, y, fan:[deg0,deg1], weak, attrs:[{ n, k (key / partial key), mv, d (derived), c:[components] }] }
  // rel:    { n, x, y, ends:[{ e, c:'1'|'N'|'M', total }], attrs:[...], ident (identifying), as (FK column name) }
  const clone = o => JSON.parse(JSON.stringify(o));
  const kind = r => { const [a, b] = r.ends.map(e => (e.c === '1' ? '1' : 'N')); return a === '1' && b === '1' ? '1:1' : a === 'N' && b === 'N' ? 'M:N' : '1:N'; };
  const cardLabel = r => r.ends.map(e => e.c).join(':');
  function cycle(r) {
    const seq = [['1', 'N'], ['N', '1'], ['M', 'N'], ['1', '1']];
    const cur = seq.findIndex(s => s[0] === r.ends[0].c && s[1] === r.ends[1].c);
    const nx = seq[(cur + 1) % seq.length]; r.ends[0].c = nx[0]; r.ends[1].c = nx[1];
  }
  function simpleCols(attrs) { return attrs.filter(a => !a.mv && !a.d).flatMap(a => (a.c ? a.c.map(n => ({ n, pk: !!a.k })) : [{ n: a.n, pk: !!a.k }])); }
  function map(S) {
    const rels = [], steps = [];
    const R = n => rels.find(r => r.n === n);
    const pkOf = n => R(n).cols.filter(c => c.pk);
    const snap = (step, el, msg, changed) => steps.push({ step, el, msg, rels: clone(rels), changed });
    const ent = n => S.entities.find(e => e.n === n);
    const idRel = w => S.rels.find(r => r.ident && r.ends.some(e => e.e === w.n));
    S.entities.filter(e => !e.weak).forEach(e => {
      const cols = simpleCols(e.attrs);
      rels.push({ n: e.n, cols });
      const comp = e.attrs.filter(a => a.c), der = e.attrs.filter(a => a.d), mv = e.attrs.filter(a => a.mv);
      snap(1, [e.n], `Strong entity <b>${e.n}</b> becomes a table. Its key <b>${e.attrs.filter(a => a.k).map(a => a.n).join(', ')}</b> becomes the primary key.${comp.length ? ` Composite ${comp.map(a => a.n).join(', ')} is flattened into ${comp.flatMap(a => a.c).join(', ')}.` : ''}${der.length ? ` Derived ${der.map(a => a.n).join(', ')} is not stored — it is computed when queried.` : ''}${mv.length ? ` Multivalued ${mv.map(a => a.n).join(', ')} is left for step 6.` : ''}`, { rel: e.n, cols: cols.map(c => c.n) });
    });
    S.entities.filter(e => e.weak).forEach(e => {
      const r = idRel(e), owner = r ? r.ends.find(x => x.e !== e.n).e : null;
      const own = owner ? pkOf(owner).map(c => ({ n: c.n, pk: true, fk: owner, nn: true })) : [];
      const cols = own.concat(simpleCols(e.attrs));
      rels.push({ n: e.n, cols });
      snap(2, [e.n].concat(r ? [r.n] : []), `Weak entity <b>${e.n}</b> has no key of its own. Its table takes the owner’s key ${own.map(c => c.n).join(', ')} (from ${owner}) as a foreign key, and the primary key is owner key + partial key <b>${e.attrs.filter(a => a.k).map(a => a.n).join(', ')}</b>. Deleting the owner cascades to it.`, { rel: e.n, cols: cols.map(c => c.n) });
    });
    const addFK = (into, from, r, total) => {
      const t = R(into), cols = [];
      pkOf(from).forEach(c => { let n = r.as || c.n; if (t.cols.some(x => x.n === n)) n = `${r.n}_${c.n}`; cols.push({ n, fk: from, nn: !!total }); });
      simpleCols(r.attrs || []).forEach(c => cols.push({ n: c.n }));
      t.cols.push(...cols); return cols;
    };
    S.rels.filter(r => !r.ident && kind(r) === '1:1').forEach(r => {
      const [a, b] = r.ends, into = a.total && !b.total ? a : b, from = into === a ? b : a;
      const cols = addFK(into.e, from.e, r, into.total);
      snap(3, [r.n, a.e, b.e], `1:1 <b>${r.n}</b>: add ${from.e}’s key to <b>${into.e}</b> as a foreign key${into.total ? ` — ${into.e} participates totally, so the column is never NULL` : ''}${r.attrs && r.attrs.length ? `, plus the relationship attribute ${r.attrs.map(x => x.n).join(', ')}` : ''}. Declare it UNIQUE to keep the 1:1.`, { rel: into.e, cols: cols.map(c => c.n) });
    });
    S.rels.filter(r => !r.ident && kind(r) === '1:N').forEach(r => {
      const many = r.ends.find(e => e.c !== '1'), one = r.ends.find(e => e.c === '1');
      const cols = addFK(many.e, one.e, r, many.total);
      snap(4, [r.n, one.e, many.e], `1:N <b>${r.n}</b>: each ${many.e} relates to at most one ${one.e}, so put ${one.e}’s key in <b>${many.e}</b> (the N side) as a foreign key${many.total ? ' with NOT NULL (total participation)' : ''}${r.attrs && r.attrs.length ? ` together with ${r.attrs.map(x => x.n).join(', ')}` : ''}. No new table is needed.`, { rel: many.e, cols: cols.map(c => c.n) });
    });
    S.rels.filter(r => !r.ident && kind(r) === 'M:N').forEach(r => {
      const cols = [];
      r.ends.forEach(e => pkOf(e.e).forEach(c => { let n = c.n; if (cols.some(x => x.n === n)) n = `${e.e}_${c.n}`; cols.push({ n, pk: true, fk: e.e, nn: true }); }));
      simpleCols(r.attrs || []).forEach(c => cols.push({ n: c.n }));
      rels.push({ n: r.n, cols });
      snap(5, [r.n, r.ends[0].e, r.ends[1].e], `M:N <b>${r.n}</b> cannot be stored as a foreign key — one ${r.ends[0].e} relates to many ${r.ends[1].e} and vice versa. Create a new table whose primary key combines both keys${r.attrs && r.attrs.length ? `; the relationship attribute ${r.attrs.map(x => x.n).join(', ')} lives here` : ''}.`, { rel: r.n, cols: cols.map(c => c.n) });
    });
    S.entities.forEach(e => e.attrs.filter(a => a.mv).forEach(a => {
      const n = `${e.n}_${a.n}`, cols = pkOf(e.n).map(c => ({ n: c.n, pk: true, fk: e.n, nn: true })).concat([{ n: a.n.replace(/s$/, ''), pk: true }]);
      rels.push({ n, cols });
      snap(6, [e.n], `Multivalued <b>${a.n}</b> of ${e.n} gets its own table: one row per value, primary key = (${cols.map(c => c.n).join(', ')}).`, { rel: n, cols: cols.map(c => c.n) });
    }));
    const fks = rels.reduce((s, r) => s + r.cols.filter(c => c.fk).length, 0);
    snap(7, [], `Done: ${rels.length} tables, ${fks} foreign-key columns. (A ternary relationship would become a table with three foreign keys, like step 5.)`, null);
    return { rels, steps };
  }
  const E = (n, x, y, fan, attrs, weak) => ({ n, x, y, fan, attrs, weak: !!weak });
  const At = (n, o) => Object.assign({ n }, o || {});
  const Rl = (n, x, y, a, ca, b, cb, o) => Object.assign({ n, x, y, ends: [{ e: a, c: ca, total: !!(o && o.ta) }, { e: b, c: cb, total: !!(o && o.tb) }], attrs: (o && o.attrs) || [] }, o && o.ident ? { ident: true } : {}, o && o.as ? { as: o.as } : {});
  const presets = {
    company: { name: 'Company', note: 'The classic company schema: employees work for departments, manage them, work on projects and have dependants.', S: {
      entities: [E('Employee', 230, 250, [105, 250], [At('SSN', { k: 1 }), At('Name', { c: ['FName', 'LName'] }), At('Salary'), At('Age', { d: 1 })]),
        E('Department', 790, 240, [-60, 85], [At('DNumber', { k: 1 }), At('DName'), At('Locations', { mv: 1 })]),
        E('Project', 790, 450, [-80, 10], [At('PNumber', { k: 1 }), At('PName')]),
        E('Dependent', 230, 450, [195, 290], [At('DepName', { k: 1 }), At('Relationship')], true)],
      rels: [Rl('works_for', 510, 165, 'Department', '1', 'Employee', 'N', { tb: 1 }), Rl('manages', 510, 300, 'Employee', '1', 'Department', '1', { tb: 1, attrs: [At('StartDate')], as: 'MgrSSN' }),
        Rl('works_on', 510, 440, 'Employee', 'M', 'Project', 'N', { attrs: [At('Hours')] }), Rl('controls', 790, 345, 'Department', '1', 'Project', 'N', { tb: 1 }),
        Rl('dependents_of', 230, 350, 'Employee', '1', 'Dependent', 'N', { tb: 1, ident: 1 })] } },
    clinic: { name: 'Clinic', note: 'A multi-branch clinic: doctors belong to branches, patients book appointments, appointments use treatments and are billed once.', S: {
      entities: [E('Branch', 150, 130, [70, 170], [At('BranchID', { k: 1 }), At('City'), At('Phone')]),
        E('Doctor', 520, 130, [40, 140], [At('DoctorID', { k: 1 }), At('DName'), At('Phones', { mv: 1 })]),
        E('Patient', 930, 130, [-20, 120], [At('PatientID', { k: 1 }), At('PName', { c: ['First', 'Last'] }), At('DOB'), At('Age', { d: 1 })]),
        E('Treatment', 150, 400, [190, 300], [At('Code', { k: 1 }), At('TName'), At('Price')]),
        E('Appointment', 520, 400, [235, 305], [At('ApptID', { k: 1 }), At('Slot'), At('Status')]),
        E('Invoice', 930, 400, [-80, 10], [At('InvoiceNo', { k: 1 }), At('Total')])],
      rels: [Rl('employs', 335, 130, 'Branch', '1', 'Doctor', 'N', { tb: 1 }), Rl('attends', 520, 265, 'Doctor', '1', 'Appointment', 'N', { tb: 1 }),
        Rl('books', 725, 265, 'Patient', '1', 'Appointment', 'N', { tb: 1 }), Rl('uses', 335, 400, 'Appointment', 'M', 'Treatment', 'N', { attrs: [At('Qty')] }),
        Rl('billed', 725, 400, 'Appointment', '1', 'Invoice', '1', { tb: 1 })] } },
    uni: { name: 'Training academy', note: 'Students enrol in workshops taught by trainers; trainers belong to departments and one of them heads each department.', S: {
      entities: [E('Student', 190, 170, [100, 260], [At('StudentID', { k: 1 }), At('SName'), At('Emails', { mv: 1 })]),
        E('Workshop', 620, 170, [20, 160], [At('Code', { k: 1 }), At('Title'), At('Credits')]),
        E('Trainer', 620, 430, [190, 300], [At('StaffID', { k: 1 }), At('LName'), At('Office')]),
        E('Dept', 960, 430, [-80, 60], [At('DeptCode', { k: 1 }), At('DeptName')])],
      rels: [Rl('enrols', 405, 170, 'Student', 'M', 'Workshop', 'N', { attrs: [At('Grade')] }), Rl('teaches', 620, 300, 'Trainer', '1', 'Workshop', 'N', { tb: 1 }),
        Rl('belongs', 790, 345, 'Dept', '1', 'Trainer', 'N', { tb: 1 }), Rl('heads', 790, 515, 'Trainer', '1', 'Dept', '1', { tb: 1, as: 'HeadID' })] } }
  };
  VCS.er = { map, kind, cycle, cardLabel, presets, clone };

  VCS.defineTopic('er-modeling', {
    tagline: 'Before writing a single CREATE TABLE, draw the world: <b>entities</b>, their <b>attributes</b> and the <b>relationships</b> between them. A fixed 7-step algorithm then turns the diagram into tables and foreign keys.',
    A: {
      what: 'An Entity–Relationship (ER) model describes data conceptually: entity types (Employee), attributes (simple, composite, multivalued, derived, key), relationship types (works_for) with cardinality ratios (1:1, 1:N, M:N) and participation constraints (total or partial). Weak entities depend on an owner for identity. The model is mapped to relational tables by a standard algorithm.',
      why: 'Requirements are written in words; databases are tables. The ER model is the bridge that non-programmers can read and check, and the mapping algorithm guarantees the tables follow from it — keys, foreign keys and NOT NULL constraints included.',
      problem: 'Turning business requirements into a correct relational schema without missing relationships, duplicating data or inventing keys.',
      where: 'The conceptual-design phase of every database project: clinic and hospital systems, student records, e-commerce, ERP. Tools like MySQL Workbench, draw.io and Lucidchart draw ER (Chen or crow’s-foot) diagrams.',
      happens: 'Identify entities from nouns → attributes and keys → relationships from verbs → cardinality and participation from rules (“each appointment is with exactly one doctor”) → map: strong entities, weak entities, 1:1, 1:N, M:N, multivalued attributes, n-ary relationships.',
      model: '<b>Nouns become tables, verbs become links.</b> A 1:N link is a foreign key on the “many” side; an M:N link needs a table of its own.',
      outcomes: ['Read and draw Chen-notation ER diagrams.', 'Choose cardinality and participation from requirement sentences.', 'Model weak entities, composite, multivalued and derived attributes.', 'Apply the 7-step mapping to produce tables, primary and foreign keys.', 'Explain why M:N relationships and multivalued attributes need new tables.']
    },
    B: {
      title: 'The clinic on a whiteboard',
      story: 'A clinic owner explains: “We have branches. Each doctor works at one branch. Patients book appointments with a doctor for a time slot. An appointment may use several treatments, and each treatment is used in many appointments. Every completed appointment gets one invoice.” Underline the nouns — branch, doctor, patient, appointment, treatment, invoice — they are entities. Circle the verbs — works at, books, uses, gets — they are relationships. Words like “one”, “several” and “every” become cardinality and participation.',
      life: [['🏥', 'Branch, Doctor, Patient', 'Entity types.'], ['🪪', 'Patient ID card number', 'Key attribute.'], ['📞', 'A doctor’s several phone numbers', 'Multivalued attribute.'], ['🎂', 'Age from date of birth', 'Derived attribute.'], ['🧾', 'Payment line that only exists on an invoice', 'Weak entity.']],
      tech: [['Entity type', 'Rectangle', 'Double rectangle if weak.'], ['Attribute', 'Ellipse', 'Underlined if key; double if multivalued; dashed if derived.'], ['Relationship', 'Diamond', 'Double if identifying.'], ['Cardinality', '1, N, M on the lines', 'Max participation.'], ['Participation', 'Double line = total', 'Min participation ≥ 1.']],
      map: [['“Each doctor works at one branch”', '1:N, Doctor total', 'FK BranchID in Doctor, NOT NULL.'], ['“Appointments use many treatments, treatments appear in many appointments”', 'M:N', 'New table Uses(ApptID, Code, Qty).'], ['“A doctor may have several phone numbers”', 'Multivalued attribute', 'Table Doctor_Phones(DoctorID, Phone).']],
      reality: 'The ER diagram is the document you show the client; the relational schema is what you build. Getting the cardinality wrong here is the most expensive database bug, because it is baked into every table and query.'
    },
    C: {
      intro: 'The ER → relational mapping algorithm, applied in a fixed order so that foreign keys always refer to tables that already exist.',
      math: `<div class="formula">1:N (A 1 — N B) ⇒ B gets FK → A &nbsp;&nbsp; 1:1 ⇒ FK on the total side, UNIQUE &nbsp;&nbsp; M:N ⇒ new table R(PK<sub>A</sub>, PK<sub>B</sub>, attrs)</div>
        <div class="formula" style="font-size:1rem">weak W of owner O ⇒ W(PK<sub>O</sub>, partial key, …), PK = (PK<sub>O</sub>, partial key) &nbsp;&nbsp; multivalued a of E ⇒ E_a(PK<sub>E</sub>, a)</div>`,
      diagram: {
        w: 1100, h: 220, title: 'ER to relational mapping steps', desc: 'Step 1 maps strong entities to tables, step 2 weak entities with the owner key, step 3 one-to-one relationships with a foreign key on the total side, step 4 one-to-many with a foreign key on the many side, step 5 many-to-many to a new table, step 6 multivalued attributes to a new table and step 7 n-ary relationships to a new table.',
        nodes: [['s1', 15, 80, 135, 64, '1 Strong', 'entity → table', 'blue'], ['s2', 170, 80, 135, 64, '2 Weak', '+ owner key', 'blue'], ['s3', 325, 80, 135, 64, '3 1:1', 'FK, total side', 'amber'], ['s4', 480, 80, 135, 64, '4 1:N', 'FK on N side', 'amber'], ['s5', 635, 80, 135, 64, '5 M:N', 'new table', 'red'], ['s6', 790, 80, 135, 64, '6 Multivalued', 'new table', 'green'], ['s7', 945, 80, 140, 64, '7 n-ary', 'new table', 'purple']],
        edges: [['s1', 's2', ''], ['s2', 's3', ''], ['s3', 's4', ''], ['s4', 's5', ''], ['s5', 's6', ''], ['s6', 's7', '']]
      },
      legend: [['amber', 'No new table — just a foreign key'], ['red', 'Needs a new table']]
    },
    D: {
      intro: 'Choose a schema and step through the mapping. The highlighted element in the Chen diagram is being mapped; new columns flash in the tables below (🔑 primary key, → foreign key, ! NOT NULL). <b>Click any diamond</b> to cycle its cardinality (1:N → N:1 → M:N → 1:1) and watch the tables change.',
      whatif: 'In “Company”, click <i>works_for</i> until it reads M:N: Employee loses its DNumber column and a new works_for table appears. Set <i>manages</i> to 1:N and the foreign key moves from Department to the N side. Cardinality is not decoration — it decides where every foreign key lives.',
      reality: 'Real projects also map specialisation (superclass/subclass) hierarchies and ternary relationships; those follow the same pattern — a key-sharing table or a table of foreign keys.'
    },
    E: [
      ['Strong entities', 'Each regular entity type becomes a table with its simple attributes; composite attributes are flattened; derived ones dropped.', 'Every other table refers to these keys.', 'Designer', 'Entity types', 'Base tables + PKs', 'Weak entities.'],
      ['Weak entities', 'Table with the owner’s PK as FK plus the partial key; PK = both.', 'A weak entity is identified only through its owner.', 'Designer', 'Weak entity, identifying relationship', 'Dependent table', 'Binary relationships.'],
      ['1:1 relationships', 'Add the other entity’s key as a UNIQUE FK on the side with total participation (merging is an alternative).', 'Avoids NULL-heavy columns.', 'Designer', '1:1 relationship', 'FK column', '1:N.'],
      ['1:N relationships', 'Add the 1-side key as a FK in the N-side table, with relationship attributes.', 'Each N-side row has at most one partner.', 'Designer', '1:N relationship', 'FK column', 'M:N.'],
      ['M:N relationships', 'New table: both keys as FKs, together the PK, plus relationship attributes.', 'A single FK column cannot hold many partners.', 'Designer', 'M:N relationship', 'Junction table', 'Multivalued attributes.'],
      ['Multivalued and n-ary', 'Multivalued attribute → table (owner PK, value). n-ary relationship → table with n FKs.', 'First normal form: no lists in a cell.', 'Designer', 'Remaining constructs', 'Final schema', 'Normalise and build.']
    ],
    F: [
      { term: 'Entity and entity type', alias: ['entity', 'entity set', 'strong entity'], def: 'An entity is a thing with independent existence; an entity type is the set of entities with the same attributes.', purpose: 'Becomes a table.', how: 'Find nouns in the requirements.', example: 'Patient, Doctor.', related: 'Attribute', deep: '<p>An entity type is to a table as an entity is to a row.</p>' },
      { term: 'Attribute types', alias: ['composite attribute', 'multivalued attribute', 'derived attribute', 'simple attribute', 'key attribute'], def: 'Simple vs composite (has parts), single vs multivalued (several values), stored vs derived (computed); a key attribute is unique.', purpose: 'Decide columns and extra tables.', how: 'Composite → flattened; multivalued → own table; derived → not stored.', example: 'Name(First, Last); Phones; Age from DOB.', related: 'Mapping', deep: '<p>Chen notation: double ellipse = multivalued, dashed = derived, underlined = key.</p>' },
      { term: 'Relationship type', alias: ['relationship', 'degree', 'binary', 'ternary', 'recursive relationship'], def: 'An association among entity types; its degree is the number of participating types.', purpose: 'Becomes a foreign key or a table.', how: 'Find verbs in the requirements.', example: 'Doctor attends Appointment.', related: 'Cardinality', deep: '<p>Recursive relationships (Employee supervises Employee) use role names.</p>' },
      { term: 'Cardinality ratio', alias: ['cardinality', '1:1', '1:n', 'm:n', 'many to many', 'one to many'], def: 'The maximum number of relationship instances an entity can take part in: 1:1, 1:N or M:N.', purpose: 'Decides where the foreign key goes.', how: 'Ask “how many B per A?” and “how many A per B?”.', example: 'Branch 1 : N Doctor.', related: 'Participation', deep: '<p>(min, max) notation writes both constraints on each end, e.g. (1, 1) and (0, N).</p>' },
      { term: 'Participation constraint', alias: ['total participation', 'partial participation', 'existence dependency'], def: 'Total: every entity must take part (double line); partial: some may not.', purpose: 'Maps to NOT NULL foreign keys.', how: 'Ask “can an X exist without a Y?”.', example: 'Every appointment has a doctor → total.', related: 'Cardinality', deep: '<p>Total participation on the N side of 1:N gives a NOT NULL FK.</p>' },
      { term: 'Weak entity', alias: ['weak entity type', 'identifying relationship', 'partial key', 'owner', 'discriminator'], def: 'An entity with no key of its own, identified by its owner’s key plus a partial key.', purpose: 'Models dependants, line items, rooms in a building.', how: 'PK = owner PK + partial key; ON DELETE CASCADE.', example: 'Dependent(SSN, DepName).', related: 'Total participation', deep: '<p>Weak entities always have total participation in the identifying relationship.</p>' },
      { term: 'Foreign key', alias: ['fk', 'referential integrity', 'primary key', 'pk'], def: 'A column whose values must match a primary key in another table.', purpose: 'Implements relationships in the relational model.', how: 'REFERENCES clause; ON DELETE behaviour.', example: 'Doctor.BranchID REFERENCES Branch.', related: 'Mapping', deep: '<p>Joins (see SQL Joins) follow foreign keys.</p>' },
      { term: 'Junction table', alias: ['associative table', 'bridge table', 'link table', 'relationship table'], def: 'A table created for an M:N relationship, holding both keys and the relationship’s attributes.', purpose: 'Represents many-to-many in tables.', how: 'PK = (FK₁, FK₂).', example: 'Enrols(StudentID, Code, Grade).', related: 'Cardinality', deep: '<p>Its attributes (Grade, Hours) belong to the pair, not to either entity.</p>' }
    ],
    G: function () {
      const M = map(presets.company.S), cols = r => r.cols.map(c => `${c.pk ? '<u>' + c.n + '</u>' : c.n}${c.fk ? '→' + c.fk : ''}`).join(', ');
      const byStep = k => M.steps.filter(s => s.step === k);
      const last = M.steps[M.steps.length - 1].rels;
      return {
        intro: 'Company schema: Employee(SSN, Name(FName, LName), Salary, Age derived), Department(DNumber, DName, Locations multivalued), Project(PNumber, PName), weak Dependent(DepName, Relationship). Relationships: works_for Department 1:N Employee (Employee total), manages Employee 1:1 Department (Department total, StartDate), works_on Employee M:N Project (Hours), controls Department 1:N Project, identifying dependents_of.',
        steps: [
          ['Step 1 — strong entities', `<div class="calc">${byStep(1).map(s => s.changed.rel + '(' + s.changed.cols.join(', ') + ')').join('\n')}</div>`],
          ['Step 2 — weak entity', `<div class="calc">Dependent(${byStep(2)[0].changed.cols.join(', ')})   PK = (SSN, DepName)</div>`],
          ['Steps 3–4 — 1:1 and 1:N become foreign keys', `<div class="calc">${byStep(3).concat(byStep(4)).map(s => `${s.el[0]}: add ${s.changed.cols.join(', ')} to ${s.changed.rel}`).join('\n')}</div>`],
          ['Steps 5–6 — new tables', `<div class="calc">${byStep(5).concat(byStep(6)).map(s => `${s.changed.rel}(${s.changed.cols.join(', ')})`).join('\n')}</div>`],
          ['Final schema', `<div class="calc">${last.map(r => `${r.n}(${cols(r)})`).join('\n')}</div>`]
        ],
        result: `<p>The diagram maps to <b>${last.length} tables</b>. Only the M:N relationship and the multivalued attribute needed new tables; every 1:1 and 1:N relationship became a foreign-key column.</p>`,
        interpret: 'Age is derived from a birth date, so it is not stored. Name is composite, so it becomes FName and LName. The manager’s SSN is stored in Department, not Employee: only one employee manages a department, but most employees manage nothing. Putting the key on the total side avoids a column that would be NULL for almost every row.',
        tryit: ['Library: Member (MemberID), Book (ISBN), Copy is a weak entity of Book (CopyNo); a Member borrows many Copies, each Copy is borrowed by at most one Member at a time (DueDate). Map it.', '<p>Member(<u>MemberID</u>, …); Book(<u>ISBN</u>, …); Copy(<u>ISBN</u>→Book, <u>CopyNo</u>, MemberID→Member NULL, DueDate) — borrows is 1:N, so the FK goes into Copy.</p>']
      };
    },
    H: {
      tables: [{ title: 'Mapping rules', head: ['ER construct', 'Relational result', 'Key', 'New table?'], rows: [['Strong entity', 'Table of simple attributes', 'Entity key', 'Yes'], ['Weak entity', 'Table + owner key', 'Owner key + partial key', 'Yes'], ['1:1 relationship', 'FK on total side (UNIQUE)', '—', 'No'], ['1:N relationship', 'FK on N side', '—', 'No'], ['M:N relationship', 'Junction table', 'Both FKs', 'Yes'], ['Multivalued attribute', 'Table (owner key, value)', 'Both columns', 'Yes'], ['n-ary relationship', 'Table of n FKs', 'Usually all FKs', 'Yes']] },
        { title: 'Chen vs crow’s-foot notation', head: ['Concept', 'Chen', 'Crow’s foot'], rows: [['Entity', 'Rectangle', 'Rectangle with attribute list'], ['Relationship', 'Diamond', 'Line with verb label'], ['Many', 'N / M near entity', 'Three-pronged foot'], ['Total participation', 'Double line', 'Bar (|) — minimum one'], ['Attribute', 'Ellipse', 'Row inside the entity box']] }],
      choose: { options: ['Foreign key in existing table', 'New junction table', 'Merge into one table'], questions: [['Can each entity on both sides relate to many on the other?', [0, 3, 0], [1, 0, 1], 'M:N needs a junction table.'], ['Is it 1:N or 1:1 with one side total?', [3, 0, 1], [0, 1, 0], 'A foreign key suffices.'], ['Is it 1:1 with total participation on both sides?', [1, 0, 3], [0, 1, 0], 'Both always exist together — one table is simplest.']] }
    },
    I: {
      adv: [['Readable by clients', 'Diagrams validate requirements early.'], ['Systematic mapping', 'Tables follow mechanically.'], ['Produces near-3NF schemas', 'Each table holds one kind of fact.'], ['Tool support', 'Forward-engineer DDL.']],
      dis: [['Notation variety', 'Chen, crow’s foot, UML, IE.'], ['No behaviour', 'Only structure, not processes.'], ['Ambiguous requirements', 'Cardinality may be guessed wrong.']],
      lim: [['Large models', 'Hundreds of entities become unreadable.'], ['Constraints beyond keys', 'Need triggers/CHECKs.'], ['NoSQL', 'Document models map differently.']],
      apps: [['Clinic and hospital systems', 'Appointments, billing, insurance.'], ['University records', 'Students, workshops, enrolments.'], ['E-commerce', 'Orders, items, customers.'], ['ERP', 'Departments, employees, projects.']]
    },
    J: {
      defs: [['Weak entity', `An entity type ${kw('without a key of its own')}, identified by its owner’s key plus a ${kw('partial key')}.`], ['Total participation', `${kw('Every')} entity must take part in the relationship (double line).`], ['Cardinality ratio', `${kw('Maximum')} number of relationship instances per entity: 1:1, 1:N, M:N.`]],
      two: [['Why does an M:N relationship need its own table?', `<p>A single FK column can hold ${kw('only one partner')} per row.</p>`], ['How is a multivalued attribute mapped?', `<p>${kw('New table (owner key, value)')}, both forming the PK.</p>`], ['Where does the FK go in a 1:N relationship?', `<p>In the ${kw('N-side')} table.</p>`]],
      five: [['Map a weak entity and its identifying relationship, with an example.', '<p>Dependent(SSN→Employee, DepName, …), PK (SSN, DepName), ON DELETE CASCADE; partial key underlined dashed; total participation.</p>'], ['Compare the three options for mapping a 1:1 relationship.', '<p>FK approach (total side), merged-relation approach (both total), cross-reference table (both partial, rare).</p>']],
      ten: [['Draw an ER diagram for a given scenario and map it to a relational schema, explaining each step.', '<p>Identify entities/attributes/keys → relationships with cardinality and participation → draw Chen diagram → apply steps 1–7 (Section G) → list tables with PK/FK/NOT NULL → justify choices (1:1 side, M:N table) → note normal form.</p>']],
      numerical: [['An ER model has 5 strong entities, 1 weak entity, 3 1:N, 1 1:1, 2 M:N relationships and 2 multivalued attributes. How many tables?', '<div class="calc">5 + 1 + 0 + 0 + 2 + 2 = <span class="hl">10 tables</span></div>'], ['Junction table for Student M:N Workshop with 300 students each taking 6 workshops: how many rows?', '<div class="calc">300 × 6 = <span class="hl">1800</span></div>']],
      marks: '<ul class="mb-0"><li>Entities and keys: 2.</li><li>Relationships with correct cardinality/participation: 3.</li><li>Weak/multivalued handled: 2.</li><li>Correct mapping with PK/FK: 3.</li></ul>',
      keywords: ['entity', 'attribute', 'relationship', 'cardinality', 'participation', 'weak entity', 'partial key', 'multivalued', 'derived', 'foreign key', 'junction table', 'mapping']
    },
    K: [
      { t: 'mcq', q: 'Department 1 : N Employee. Where does the foreign key go?', o: ['In Department', 'In Employee', 'In a new table', 'In both'], a: 1, why: 'FK goes on the N side.', no: ['A department has many employees — one column cannot hold them.', null, 'Only needed for M:N.', 'Redundant.'] },
      { t: 'tf', q: 'True or false: a derived attribute such as Age is normally stored as a column.', a: false, why: 'It is computed from DOB when queried.' },
      { t: 'fill', q: 'An entity type without a key of its own is a ____ entity.', a: ['weak'], why: 'Weak entity.' },
      { t: 'num', q: 'Student M:N Workshop with attribute Grade maps to how many tables in total (no other attributes multivalued)?', a: 3, tol: 0, why: 'Student, Workshop and Enrols.' },
      { t: 'mcq', q: 'A double line between an entity and a relationship in Chen notation means…', o: ['Many', 'Total participation', 'Weak relationship', 'Derived'], a: 1, why: 'Every entity must participate.', no: ['Shown with N/M.', null, 'Double diamond.', 'Dashed ellipse.'] },
      { t: 'scn', q: 'A doctor can have several phone numbers. Best mapping?', o: ['Phone1, Phone2, Phone3 columns', 'Comma-separated Phones column', 'Doctor_Phones(DoctorID, Phone) table', 'Ignore it'], a: 2, why: 'Multivalued attribute → own table (1NF).', no: ['Fixed limit, many NULLs.', 'Violates 1NF.', null, 'Loses data.'] },
      { t: 'order', q: 'Order the mapping steps.', o: ['Strong entities', 'Weak entities', '1:1 relationships', '1:N relationships', 'M:N relationships', 'Multivalued attributes'], why: 'Algorithm order — referenced tables exist before FKs point to them.' },
      { t: 'match', q: 'Match the construct to its result.', o: [['M:N relationship', 'Junction table'], ['1:N relationship', 'FK on the N side'], ['Composite attribute', 'Separate columns'], ['Weak entity', 'PK = owner key + partial key']], why: 'Mapping rules.' },
      { t: 'tf', q: 'True or false: in a 1:1 relationship the FK should go into the entity with total participation.', a: true, why: 'Avoids mostly-NULL columns.' },
      { t: 'mcq', q: 'Which symbol represents a relationship type in Chen notation?', o: ['Rectangle', 'Ellipse', 'Diamond', 'Triangle'], a: 2, why: 'Diamond.', no: ['Entity.', 'Attribute.', null, 'Specialisation (ISA) in some notations.'] },
      { t: 'mcq', q: 'The primary key of a junction table for Employee M:N Project is…', o: ['SSN', 'PNumber', '(SSN, PNumber)', 'Hours'], a: 2, why: 'Both FKs together.', no: ['Not unique alone.', 'Not unique alone.', null, 'An attribute.'] }
    ],
    L: { scenario: 'A non-technical clinic manager asks why the database needs a separate “uses” table between Appointment and Treatment.', model: '<p>“One appointment can include several treatments — say a consultation and an X-ray — and the same X-ray treatment appears in thousands of appointments. If we stored the treatment inside the appointment row we would need a list in one cell, or columns like Treatment1, Treatment2… that run out. If we stored the appointment inside the treatment row we would have the same problem the other way round. So we add a small table where each row says “this appointment used this treatment, this many times”. It is exactly what a paper invoice line is. Each line points to one appointment and one treatment, so both sides can have as many as they need.”</p>', checklist: ['Many-to-many', 'Why one column is not enough', 'Junction table', 'Two foreign keys', 'Relationship attribute (quantity)', 'Everyday analogy'] },
    M: {
      myths: [['Every relationship becomes a table.', 'Only M:N (and n-ary); 1:1 and 1:N become foreign keys.', ''], ['Weak entities are unimportant entities.', '“Weak” means identified through an owner.', ''], ['Cardinality and participation are the same.', 'Maximum vs minimum participation.', ''], ['Derived attributes should be stored for speed.', 'Only as a deliberate denormalisation, kept in sync.', ''], ['ER diagrams are only for exams.', 'They are the main communication tool with clients.', '']],
      sheet: { def: 'Conceptual model of entities, attributes and relationships, mapped to tables by a 7-step algorithm.', flow: 'strong → weak → 1:1 → 1:N → M:N → multivalued → n-ary', points: ['Rectangle = entity, diamond = relationship, ellipse = attribute.', 'Double line = total participation → NOT NULL FK.', '1:N → FK on N side; 1:1 → FK on total side.', 'M:N and multivalued → new table.', 'Weak entity PK = owner key + partial key.'], keywords: ['entity', 'cardinality', 'participation', 'weak entity', 'junction table'], formula: 'A 1—N B ⇒ B.fk → A.pk' }
    }
  });
})();
