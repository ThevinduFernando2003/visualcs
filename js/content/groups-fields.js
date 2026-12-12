/* VisualCS content — Groups and fields: group axioms, abelian groups, ℤn under + and ×, fields and ℤp, extended Euclid inverses, a non-abelian group (sections A–M). Simulation: js/viz/groups-fields.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;
  const mod = (a, n) => ((a % n) + n) % n;
  /* Symmetries of an equilateral triangle as permutations of the corners 0,1,2. */
  const D3 = { names: ['R0', 'R120', 'R240', 'F0', 'F1', 'F2'], perms: [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]] };
  /** (a∘b)(x) = a(b(x)): do b first, then a. */
  const compose = (a, b) => [0, 1, 2].map(x => a[b[x]]);
  /** A finite structure: elements (labels) and an operation on indices. */
  function structure(kind, n) {
    if (kind === 'add') return { name: `(ℤ${sub(n)}, +)`, els: [...Array(n).keys()], op: (a, b) => mod(a + b, n), sym: '+' };
    if (kind === 'mul') return { name: `(ℤ${sub(n)}, ×)`, els: [...Array(n).keys()], op: (a, b) => mod(a * b, n), sym: '×' };
    if (kind === 'mulx') return { name: `(ℤ${sub(n)} \\ {0}, ×)`, els: [...Array(n - 1).keys()].map(i => i + 1), op: (a, b) => mod(a * b, n), sym: '×' };
    if (kind === 'units') { const u = [...Array(n).keys()].filter(a => a && gcd(a, n) === 1); return { name: `(ℤ${sub(n)}*, ×) units`, els: u, op: (a, b) => mod(a * b, n), sym: '×' }; }
    const key = p => D3.perms.findIndex(q => q.join() === p.join());
    return { name: 'D₃ symmetries, ∘', els: [0, 1, 2, 3, 4, 5], op: (a, b) => key(compose(D3.perms[a], D3.perms[b])), sym: '∘', label: i => D3.names[i] };
  }
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function sub(n) { return String(n).split('').map(c => SUBS[+c]).join(''); }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }
  /** Check every group axiom by brute force, with a counterexample for each failure. */
  function check(S) {
    const E = S.els, inS = x => E.includes(x), r = {};
    r.table = E.map(a => E.map(b => S.op(a, b)));
    let bad = null; for (const a of E) { for (const b of E) if (!inS(S.op(a, b))) { bad = [a, b, S.op(a, b)]; break; } if (bad) break; }
    r.closure = { ok: !bad, ex: bad };
    bad = null; outer: for (const a of E) for (const b of E) for (const c of E) if (S.op(a, S.op(b, c)) !== S.op(S.op(a, b), c)) { bad = [a, b, c]; break outer; }
    r.assoc = { ok: !bad, ex: bad, checked: E.length ** 3 };
    const e = E.find(x => E.every(a => S.op(x, a) === a && S.op(a, x) === a));
    r.identity = { ok: e !== undefined, e };
    const inv = {}; let noInv = []; if (e !== undefined) E.forEach(a => { const b = E.find(y => S.op(a, y) === e && S.op(y, a) === e); if (b === undefined) noInv.push(a); else inv[a] = b; });
    r.inverse = { ok: e !== undefined && !noInv.length, inv, missing: e === undefined ? E.slice() : noInv };
    bad = null; for (const a of E) { for (const b of E) if (S.op(a, b) !== S.op(b, a)) { bad = [a, b]; break; } if (bad) break; }
    r.comm = { ok: !bad, ex: bad };
    r.group = r.closure.ok && r.assoc.ok && r.identity.ok && r.inverse.ok;
    r.abelian = r.group && r.comm.ok;
    return r;
  }
  /** Is ℤn a field?  Needs (ℤn,+) abelian, (ℤn\{0},×) abelian, distributivity (always true in ℤn). */
  function field(n) {
    const add = check(structure('add', n)), mul = check(structure('mulx', n));
    const zd = []; for (let a = 1; a < n; a++) for (let b = a; b < n; b++) if (mod(a * b, n) === 0) zd.push([a, b]);
    return { n, add, mul, zeroDivisors: zd, isField: n > 1 && add.abelian && mul.abelian };
  }
  /** Extended Euclid on (a, n): rows of q, r, s, t with s·n + t·a = r; inverse of a mod n if gcd = 1. */
  function egcd(a, n) {
    const rows = [{ q: '', r: n, s: 1, t: 0 }, { q: '', r: a, s: 0, t: 1 }];
    while (rows[rows.length - 1].r !== 0) { const p = rows[rows.length - 2], c = rows[rows.length - 1], q = Math.floor(p.r / c.r); rows.push({ q, r: p.r - q * c.r, s: p.s - q * c.s, t: p.t - q * c.t }); }
    const g = rows[rows.length - 2];
    return { rows, g: g.r, inv: g.r === 1 ? mod(g.t, n) : null, t: g.t };
  }
  VCS.gf = { mod, gcd, D3, compose, structure, check, field, egcd, sub };

  VCS.defineTopic('groups-fields', {
    tagline: 'A <b>group</b> is a set with one operation that is closed, associative, has an identity and has inverses. A <b>field</b> is a set where you can add, subtract, multiply and divide (except by 0) — like ℝ, ℚ and ℂ, and also the finite <b>ℤ<sub>p</sub></b> for every prime p. Fields are the scalars every vector space is built on.',
    A: {
      what: 'A group (G, ∗) is a non-empty set with a binary operation satisfying closure, associativity, identity and inverses; if a∗b = b∗a always, it is abelian. A field (F, +, ×) is a set with two operations where (F, +) is an abelian group with identity 0, (F \\ {0}, ×) is an abelian group with identity 1, and × distributes over +. The integers modulo n, ℤ<sub>n</sub>, are always an abelian group under +, but are a field only when n is prime — otherwise some non-zero numbers multiply to 0 and cannot have inverses.',
      why: 'Linear algebra is done “over a field”: scalars must be added, multiplied and divided. Choosing the field changes everything — ℝ for geometry, ℂ for eigenvalues, ℤ<sub>2</sub> for error-correcting codes, and finite fields GF(p) and GF(2<sup>k</sup>) for cryptography (RSA, elliptic curves, AES).',
      problem: 'Decide whether a set with an operation is a group or a field, and compute inverses in modular arithmetic.',
      where: 'Cryptography (Diffie–Hellman, RSA, elliptic curves), error-correcting codes (Reed–Solomon over GF(2⁸) in QR codes and disks), hashing, checksums, symmetry in chemistry and physics, Rubik’s-cube puzzles.',
      happens: 'Write the Cayley table → check closure (every entry in the set) → associativity (a(bc) = (ab)c for all triples) → find an identity row/column → find an inverse for every element (the identity appears in every row) → check symmetry for commutativity → for a field, repeat for × without 0.',
      model: '<b>A clock:</b> adding hours on a 12-hour clock never leaves the clock (closure), 0 changes nothing (identity), and every time has a way back (inverse). That is the group ℤ<sub>12</sub>. Multiplying on that clock breaks down: 3 × 4 = 12 ≡ 0, so 3 has no way back — ℤ<sub>12</sub> is not a field.',
      outcomes: ['State the group and field axioms.', 'Check them from a Cayley table.', 'Explain why ℤₙ is a field exactly when n is prime.', 'Find modular inverses with the extended Euclidean algorithm.', 'Recognise a non-abelian group.', 'Connect fields to vector spaces and cryptography.']
    },
    B: {
      title: 'The lock that only works on a prime clock',
      story: 'A messaging app encrypts numbers by multiplying them by a secret key k on a clock of size n, and decrypts by multiplying by the “undo” number k⁻¹. With n = 12 and k = 3, messages 0 and 4 and 8 all encrypt to 0 — the mapping isn’t reversible and information is lost. With n = 13 (prime), every non-zero k has an undo number: 3 × 9 = 27 = 2·13 + 1 ≡ 1, so k⁻¹ = 9. Encryption is a perfect shuffle. This is why real cryptography works in prime fields or in fields of size p<sup>k</sup>.',
      life: [['🕛', 'A clock', 'ℤ₁₂ under +.'], ['🔁', 'Undoing a move', 'Inverse element.'], ['🧍', 'Doing nothing', 'Identity.'], ['🧦', 'Socks then shoes ≠ shoes then socks', 'Non-commutative (non-abelian).'], ['🔐', 'Key and undo-key', 'Multiplicative inverse mod p.']],
      tech: [['Group', '1 operation, 4 axioms', ''], ['Abelian', '+ commutative', ''], ['Field', '+, ×, ÷ (not by 0)', ''], ['ℤₚ', 'Field for prime p', ''], ['GF(2⁸)', 'Field with 256 elements (AES)', '']],
      map: [['Clock', 'ℤₙ', ''], ['Undo', 'Inverse', ''], ['Prime clock', 'Field', ''], ['Shoes/socks', 'D₃ non-abelian', '']],
      reality: 'Finite fields exist exactly for sizes pᵏ (p prime). GF(4), GF(8), GF(256) are not ℤ₄, ℤ₈, ℤ₂₅₆ — they are built from polynomials over ℤ₂; ℤ₄ is not a field because 2 × 2 ≡ 0.'
    },
    C: {
      intro: 'From a set with one operation to a field.',
      math: `<div class="formula">Group: closure · associativity · identity e · inverses a⁻¹ &nbsp;&nbsp; Abelian: + commutativity</div>
        <div class="formula" style="font-size:1rem">Field: (F,+) abelian with 0 · (F∖{0},×) abelian with 1 · a(b + c) = ab + ac &nbsp;&nbsp; ℤₙ field ⇔ n prime &nbsp;&nbsp; a⁻¹ mod n exists ⇔ gcd(a, n) = 1</div>`,
      diagram: {
        w: 1100, h: 230, title: 'Algebraic structures', desc: 'A set with an operation that is closed and associative is a semigroup; with an identity a monoid; with inverses a group; with commutativity an abelian group. A ring adds a second, distributive operation; a field also needs multiplicative inverses for every non-zero element.',
        nodes: [['set', 20, 85, 140, 60, 'Set + operation', 'closure', 'slate'], ['sg', 195, 85, 140, 60, 'Semigroup', '+ associative', 'blue'], ['mo', 370, 85, 140, 60, 'Monoid', '+ identity', 'blue'], ['gr', 545, 85, 140, 60, 'Group', '+ inverses', 'purple'], ['ab', 720, 85, 140, 60, 'Abelian group', '+ commutative', 'purple'], ['fi', 900, 20, 170, 60, 'Field', '× group on F∖{0}', 'green'], ['ri', 900, 145, 170, 60, 'Ring (ℤₙ, n composite)', 'no ÷ for all', 'amber']],
        edges: [['set', 'sg', ''], ['sg', 'mo', ''], ['mo', 'gr', ''], ['gr', 'ab', ''], ['ab', 'fi', '2nd op'], ['ab', 'ri', '2nd op']]
      },
      legend: [['purple', 'Group'], ['green', 'Field'], ['amber', 'Not a field']]
    },
    D: {
      intro: 'Choose a structure and step through the axioms. The Cayley table shows a∗b for every pair, coloured by result; each frame highlights what an axiom needs — every entry in the set, the identity row, the identity appearing once in every row (inverses), symmetry about the diagonal. The Field frame puts (ℤₙ,+) and (ℤₙ∖{0},×) side by side and marks zero divisors in red. The last frame runs the extended Euclidean algorithm to find an inverse.',
      whatif: 'Try ℤ₁₂ under ×∖{0}: count the red zero divisors, then switch n to 13. Try D₃: the table is not symmetric — R120 ∘ F0 ≠ F0 ∘ R120. Try “units” for n = 12: keeping only numbers coprime to 12 gives a group again.',
      reality: 'Every check is brute force over the table: closure n², associativity n³ triples, identity, inverses and commutativity — exactly the definitions, with a counterexample shown when one fails.'
    },
    E: [
      ['Set and operation', 'List the elements and fill the Cayley table a∗b.', 'All checks read the table.', 'You', 'Set, rule', 'Table', 'Closure.'],
      ['Closure', 'Every entry of the table is in the set.', 'The operation must stay inside.', 'Table', 'Entries', 'Yes / counterexample', 'Associativity.'],
      ['Associativity', 'a∗(b∗c) = (a∗b)∗c for every triple.', 'Brackets don’t matter.', 'Brute force', 'n³ triples', 'Yes / triple', 'Identity.'],
      ['Identity', 'A row and column that copy the headers.', 'The “do nothing” element.', 'Table', 'Rows', 'e', 'Inverses.'],
      ['Inverses', 'e appears in every row (and column).', 'Every element can be undone.', 'Table', 'e', 'a⁻¹ list', 'Commutativity.'],
      ['Commutativity → field', 'Table symmetric? Then check × on F∖{0} for a field.', 'Abelian; then division.', 'You', 'Both tables', 'Group / abelian / field', 'Use as scalars.']
    ],
    F: [
      { term: 'Group', alias: ['group', 'group axioms', 'binary operation', 'closure', 'associativity', 'identity element', 'inverse element', 'semigroup', 'monoid'], def: 'A non-empty set with a binary operation that is closed, associative, has an identity, and gives every element an inverse.', purpose: 'Captures reversible operations and symmetry.', how: 'Check the four axioms.', example: '(ℤ, +), (ℝ∖{0}, ×), invertible 2×2 matrices under ×.', related: 'Abelian group', deep: '<p>(ℝ, ×) is not a group: 0 has no inverse. (ℝ∖{1}, +) is not closed: 0.5 + 0.5 = 1.</p>' },
      { term: 'Abelian group', alias: ['abelian', 'commutative group', 'non abelian', 'commutative'], def: 'A group whose operation is commutative, a∗b = b∗a.', purpose: 'Order doesn’t matter.', how: 'Cayley table is symmetric about the diagonal.', example: '(ℤₙ, +) is abelian; D₃ and invertible matrices are not.', related: 'Group', deep: '<p>Every group of order ≤ 5 is abelian; D₃ (order 6) is the smallest non-abelian group.</p>' },
      { term: 'Field', alias: ['field', 'field axioms', 'distributive', 'scalar field', 'rational numbers', 'real numbers', 'complex numbers'], def: 'A set with + and × where both form abelian groups (× without 0) and × distributes over +.', purpose: 'Scalars for vector spaces; you can solve linear equations.', how: 'Check both groups and distributivity.', example: 'ℚ, ℝ, ℂ, ℤₚ; not ℤ (2 has no inverse) and not ℤ₆.', related: 'Vector space', deep: '<p>A field has at least two elements (0 ≠ 1).</p>' },
      { term: 'ℤₙ and modular arithmetic', alias: ['zn', 'modular arithmetic', 'mod n', 'congruence', 'residue', 'integers mod n', 'zero divisor', 'zero divisors'], def: 'The numbers 0…n−1 with + and × taken mod n; a field exactly when n is prime, since a composite n = ab gives zero divisors a·b ≡ 0.', purpose: 'The simplest finite fields.', how: 'Reduce mod n after each operation.', example: 'In ℤ₆: 2·3 = 0, so 2 and 3 have no inverses.', related: 'Field', deep: '<p>The units ℤₙ* (numbers coprime to n) always form a group under ×, of size φ(n).</p>' },
      { term: 'Multiplicative inverse (extended Euclid)', alias: ['modular inverse', 'multiplicative inverse', 'extended euclidean', 'euclidean algorithm', 'gcd', 'bezout'], def: 'a⁻¹ mod n exists iff gcd(a, n) = 1; the extended Euclidean algorithm finds s, t with s·n + t·a = 1, so a⁻¹ ≡ t.', purpose: 'Division in ℤₚ; RSA key generation.', how: 'Repeated division, tracking coefficients.', example: '3⁻¹ mod 13 = 9 since 27 = 2·13 + 1.', related: 'ℤₙ', deep: '<p>For prime p, Fermat gives a⁻¹ ≡ a<sup>p−2</sup> mod p too.</p>' },
      { term: 'Finite fields GF(pᵏ)', alias: ['finite field', 'galois field', 'gf', 'gf(2)', 'gf(256)', 'characteristic', 'binary field'], def: 'A finite field has pᵏ elements for a prime p; GF(p) = ℤₚ and GF(pᵏ) is built from polynomials mod an irreducible polynomial.', purpose: 'Codes and crypto on bytes and bits.', how: 'Polynomial arithmetic mod an irreducible.', example: 'GF(2): XOR is +, AND is ×. AES works in GF(2⁸).', related: 'ℤₚ', deep: '<p>Any two finite fields of the same size are isomorphic.</p>' }
    ],
    G: function () {
      const F = VCS.gf, f6 = F.field(6), f7 = F.field(7), e = F.egcd(3, 13);
      return {
        intro: 'Is ℤ₆ a field? Is ℤ₇? Then find 3⁻¹ in ℤ₁₃ with the extended Euclidean algorithm.',
        steps: [
          ['(ℤ₆, +)', `<div class="calc">closure ✔, associative ✔ (${f6.add.assoc.checked} triples), identity 0, inverses ${Object.entries(f6.add.inverse.inv).map(([a, b]) => a + '↔' + b).join(', ')}, symmetric ✔ → abelian group</div>`],
          ['(ℤ₆ ∖ {0}, ×)', `<div class="calc">zero divisors: ${f6.zeroDivisors.map(([a, b]) => `${a}·${b} ≡ 0`).join(', ')}\nclosure ${f6.mul.closure.ok ? '✔' : '✘ (' + f6.mul.closure.ex[0] + '×' + f6.mul.closure.ex[1] + ' = ' + f6.mul.closure.ex[2] + ' ∉ set)'}; no inverse for ${f6.mul.inverse.missing.join(', ')}</div>`],
          ['Verdict for ℤ₆', `<div class="calc"><span class="hl">ℤ₆ is ${f6.isField ? '' : 'not '}a field</span> (6 = 2 · 3)</div>`],
          ['ℤ₇', `<div class="calc">no zero divisors; inverses ${Object.entries(f7.mul.inverse.inv).map(([a, b]) => a + '⁻¹=' + b).join(', ')} → <span class="hl">ℤ₇ is ${f7.isField ? '' : 'not '}a field</span></div>`],
          ['Extended Euclid (3, 13)', `<div class="calc">${e.rows.map(r => `q=${r.q === '' ? '–' : r.q}  r=${r.r}  s=${r.s}  t=${r.t}`).join('\n')}</div>`],
          ['Read the inverse', `<div class="calc">gcd = ${e.g}, t = ${e.t} → 3⁻¹ ≡ ${e.t} ≡ <span class="hl">${e.inv}</span> (mod 13); check 3 × ${e.inv} = ${3 * e.inv} = ${Math.floor(3 * e.inv / 13)}·13 + 1</div>`]
        ],
        result: `<p>ℤ₆ fails because 2·3 ≡ 0; ℤ₇ is a field. In ℤ₁₃, 3⁻¹ = <b>${e.inv}</b>.</p>`,
        interpret: 'A zero divisor can never have an inverse: if ab ≡ 0 and a⁻¹ existed, b = a⁻¹ab ≡ 0. Composite n always has zero divisors, prime n never does.',
        tryit: ['Find 5⁻¹ mod 11.', '<div class="calc">5 × 9 = 45 = 4·11 + 1 → <span class="hl">9</span></div>']
      };
    },
    H: {
      tables: [
        { title: 'Is it a group / field?', head: ['Structure', 'Group?', 'Abelian?', 'Field?', 'Why'], rows: [['(ℤ, +)', '✔', '✔', '—', ''], ['(ℤ, +, ×)', '—', '—', '✘', '2 has no × inverse'], ['(ℝ, ×)', '✘', '—', '—', '0 has no inverse'], ['(ℝ∖{0}, ×)', '✔', '✔', '—', ''], ['ℤ₆', '+ ✔', '✔', '✘', '2·3 ≡ 0'], ['ℤ₇', '+ ✔', '✔', '✔', 'prime'], ['GL₂(ℝ), ×', '✔', '✘', '—', 'AB ≠ BA'], ['D₃, ∘', '✔', '✘', '—', 'rotation∘flip ≠ flip∘rotation']] },
        { title: 'Fields in computing', head: ['Field', 'Size', 'Used in'], rows: [['ℝ / ℂ', '∞', 'Geometry, signals, eigenvalues'], ['GF(2)', '2', 'Parity, CRC, linear codes'], ['GF(p)', 'p', 'Diffie–Hellman, ECC'], ['GF(2⁸)', '256', 'AES, Reed–Solomon']] }
      ],
      choose: { options: ['Group', 'Abelian group', 'Field'], questions: [['Invertible 3×3 matrices under multiplication', [3, 0, 0], [1, 0, 0], 'Not commutative.'], ['(ℤ₁₀, +)', [1, 3, 0], [0, 1, 0], 'Not a field under ×.'], ['ℤ₁₁ with + and ×', [0, 1, 3], [0, 0, 1], 'Prime.']] }
    },
    I: {
      adv: [['Unifying language', 'Same theorems for numbers, matrices, symmetries.'], ['Finite fields', 'Exact arithmetic on bits and bytes.'], ['Linear algebra over any field', 'Codes over GF(2), crypto over GF(p).'], ['Symmetry', 'Groups classify symmetry.']],
      dis: [['Abstract', 'Axioms feel distant at first.'], ['Brute-force checking', 'n³ for associativity.'], ['Composite moduli', 'Not fields — need care.']],
      lim: [['Finite field sizes', 'Only pᵏ.'], ['ℤ is not a field', 'Need ℚ or ℤₚ.'], ['Non-abelian', 'Order matters.']],
      apps: [['RSA / ECC', ''], ['AES', ''], ['QR codes', ''], ['Crystallography', '']]
    },
    J: {
      defs: [['Group', `Set with an operation that is ${kw('closed, associative')}, has ${kw('identity')} and ${kw('inverses')}.`], ['Field', `(F,+) and (F∖{0},×) ${kw('abelian groups')} + ${kw('distributive')}.`], ['Zero divisor', `Non-zero a, b with ${kw('ab = 0')}.`]],
      two: [['Why is ℤ₈ not a field?', `<p>${kw('2 · 4 ≡ 0')}: zero divisors have no inverses.</p>`], ['Is (ℝ∖{1}, +) a group?', `<p>No — not ${kw('closed')}: 0.5 + 0.5 = 1.</p>`], ['Smallest non-abelian group?', `<p>${kw('D₃ / S₃')}, order 6.</p>`]],
      five: [['Show that ℤₚ is a field iff p is prime.', '<p>Composite → zero divisors; prime → Bezout gives inverses.</p>'], ['Find 7⁻¹ mod 26 by extended Euclid.', '<p>26 = 3·7 + 5, 7 = 5 + 2, 5 = 2·2 + 1 → 7⁻¹ = 15 (7·15 = 105 = 4·26 + 1).</p>']],
      ten: [['Check the group axioms for D₃ with its Cayley table and show it is non-abelian.', '<p>Table, identity R0, inverses (R120↔R240, flips self-inverse), counterexample.</p>']],
      numerical: [['4⁻¹ mod 9?', '<div class="calc">4 × 7 = 28 = 3·9 + 1 → <span class="hl">7</span></div>'], ['Number of units in ℤ₁₂?', '<div class="calc">{1,5,7,11} → <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>Axioms: 3.</li><li>Table/check: 4.</li><li>Inverse computation: 3.</li></ul>',
      keywords: ['group', 'abelian', 'field', 'closure', 'associativity', 'identity', 'inverse', 'zero divisor', 'prime', 'extended Euclid']
    },
    K: [
      { t: 'mcq', q: 'Which is NOT a group?', o: ['(ℤ, +)', '(ℝ∖{0}, ×)', '(ℝ, ×)', '(ℤ₅, +)'], a: 2, why: '0 has no inverse.', no: ['Group.', 'Group.', null, 'Group.'] },
      { t: 'tf', q: 'True or false: ℤ₉ is a field.', a: false, why: '3·3 ≡ 0.' },
      { t: 'num', q: 'Find 3⁻¹ in ℤ₁₁.', a: 4, tol: 0, why: '12 ≡ 1.' },
      { t: 'num', q: 'In ℤ₇, compute 5 × 6.', a: 2, tol: 0, why: '30 = 28 + 2.' },
      { t: 'mcq', q: 'A Cayley table that is symmetric about its main diagonal shows the operation is…', o: ['Associative', 'Commutative', 'Closed', 'Invertible'], a: 1, why: 'a∗b = b∗a.', no: ['Not visible directly.', null, 'Entries in set.', 'e in every row.'] },
      { t: 'scn', q: 'In ℤ₁₀, 4 has no multiplicative inverse because…', o: ['4 is even', 'gcd(4, 10) = 2 ≠ 1', '4 > 10/2', '10 is not a power of 2'], a: 1, why: 'Inverse ⇔ coprime.', no: ['Parity isn’t the reason: 5 is odd and still has no inverse mod 10.', null, 'No.', 'No.'] },
      { t: 'fill', q: 'A group whose operation is commutative is called ____.', a: ['abelian'], why: 'Abelian.' },
      { t: 'order', q: 'Order the group axioms as usually checked.', o: ['Closure', 'Associativity', 'Identity', 'Inverses'], why: 'Inverses need the identity.' },
      { t: 'match', q: 'Match.', o: [['ℤ₁₃', 'Field'], ['ℤ₁₂ under ×', 'Has zero divisors'], ['D₃', 'Non-abelian group'], ['GF(2)', 'Bits with XOR and AND']], why: 'Structures.' },
      { t: 'tf', q: 'True or false: every finite field has a prime-power number of elements.', a: true, why: 'Size pᵏ.' },
      { t: 'num', q: 'How many triples does a brute-force associativity check examine for a 5-element set?', a: 125, tol: 0, why: '5³.' }
    ],
    L: { scenario: 'A teammate wants to “encrypt” byte values by multiplying them by 6 mod 256 and decrypting by multiplying by the inverse.', model: '<p>“That can’t be undone: 6 shares a factor 2 with 256, so <b>gcd(6, 256) = 2 ≠ 1</b> and 6 has <b>no inverse</b> mod 256 — for example 0 and 128 both map to 0. ℤ₂₅₆ isn’t a field. Use an odd multiplier, or work in a real <b>field</b> such as GF(2⁸) (what AES uses) or ℤₚ for a prime p, where every non-zero number has an inverse we can find with the extended Euclidean algorithm.”</p>', checklist: ['gcd condition', 'Zero divisor example', 'Field needed', 'GF(2⁸) / ℤₚ', 'Extended Euclid'] },
    M: {
      myths: [['ℤₙ is always a field.', 'Only for prime n.', ''], ['GF(256) = ℤ₂₅₆.', 'GF(2⁸) uses polynomial arithmetic.', ''], ['Groups must be commutative.', 'D₃, matrices are not.', ''], ['ℤ is a field.', 'No division: 2⁻¹ ∉ ℤ.', ''], ['Associativity is obvious.', 'Must be checked (e.g. subtraction fails).', '']],
      sheet: { def: 'Group: closed, associative, identity, inverses. Field: + and × abelian groups (× without 0) + distributive.', flow: 'Table → closure → associativity → identity → inverses → commutativity → field', points: ['ℤₙ field ⇔ n prime.', 'a⁻¹ ⇔ gcd(a,n)=1.', 'Extended Euclid.', 'D₃ non-abelian.', 'GF(pᵏ).'], keywords: ['group', 'field', 'abelian', 'zero divisor', 'inverse'], formula: 's·n + t·a = 1 ⇒ a⁻¹ ≡ t' }
    }
  });
})();
