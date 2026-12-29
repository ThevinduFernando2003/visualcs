/* VisualCS content — bit manipulation: binary and two's complement, AND/OR/XOR/NOT and shifts, testing, setting, clearing and toggling bits, x & (x − 1) and x & −x, popcount, power-of-two tests, XOR tricks, masks as sets and sub-mask enumeration, and Gray codes (sections A–M). Simulation: js/viz/bit-manipulation.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('bit-manipulation', {
    tagline: 'An integer is a row of bits, and <b>bitwise operators</b> work on all of them at once. <b>x &amp; (x − 1)</b> turns 44 (00101100) into 40 by clearing its lowest 1. <b>x &amp; −x</b> isolates that bit, which is 4. XOR-ing [4, 7, 2, 7, 4, 9, 2] together leaves the one unpaired value, 9. A 3-bit number can stand for any subset of {a, b, c}, or for the <i>rwx</i> permissions of a file. These one-line tricks underpin flags, hashing, compression, graphics and chess engines.',
    A: {
      what: '<p>Computers store integers in <b>binary</b>. Bit k (counting from 0 on the right) is worth 2<sup>k</sup>, so 44 = 32 + 8 + 4 = 00101100. Negative numbers use <b>two’s complement</b>: −x = ~x + 1. In 8 bits that makes −44 = 11010100, and the range is −128 … 127.</p><p><b>Bitwise operators</b> act on every bit position in parallel:</p><ul><li><b>AND (&amp;)</b> keeps bits set in both operands. Use it to test or clear bits.</li><li><b>OR (|)</b> keeps bits set in either. Use it to set bits.</li><li><b>XOR (^)</b> keeps bits that differ. Use it to toggle bits. x ^ x = 0 and x ^ 0 = x.</li><li><b>NOT (~)</b> flips every bit.</li><li><b>Shifts</b>: x &lt;&lt; k multiplies by 2<sup>k</sup>. x &gt;&gt; k divides by 2<sup>k</sup>, rounding down. An <i>arithmetic</i> shift copies the sign bit; a <i>logical</i> shift fills with zeros.</li></ul><p>A few identities do most of the work:</p><ul><li>x &amp; (x − 1) clears the lowest set bit.</li><li>x &amp; −x keeps only the lowest set bit.</li><li>x &gt; 0 and x &amp; (x − 1) = 0 means x is a power of two.</li></ul><p>A bit <b>mask</b> can also stand for a <b>set</b>: bit i set means item i is in the set. Union, intersection and difference become |, &amp; and &amp; ~.</p>',
      why: 'Bit operations are single machine instructions, so packing yes/no facts into the bits of one word saves memory and time. Many low-level formats (network headers, file permissions, colour values, hash functions) are defined in bits, so reading and writing them needs these operators.',
      problem: 'Test, set, clear and count individual bits quickly, and use integers as compact sets of flags.',
      where: 'Unix permissions (chmod 754), feature and option flags, IP subnet masks, hash functions and Bloom filters, compression and checksums, graphics (packed RGBA colours), chess engines (64-bit “bitboards”), bitmask dynamic programming, and finding the parity or count of set bits (popcount instructions).',
      happens: 'Represent flags or sets as bits → build a mask with 1 &lt;&lt; k → combine with &amp;, |, ^, ~ → test with (x &gt;&gt; k) &amp; 1 → use identities such as x &amp; (x − 1) to walk the set bits.',
      model: '<b>A panel of light switches:</b> each switch is a bit. One integer records the whole panel. A mask is a stencil laid over it. AND keeps only the switches the stencil shows, OR flips them on, and XOR flips them over.',
      outcomes: ['Convert between decimal, binary and two’s complement.', 'Use AND, OR, XOR, NOT and shifts to test, set, clear and toggle bits.', 'Explain x &amp; (x − 1) and x &amp; −x and use them for popcount and power-of-two tests.', 'Use XOR to find an unpaired value.', 'Represent subsets as masks and enumerate sub-masks.', 'Generate and use Gray codes, and know language pitfalls (signed shifts, 32-bit limits).']
    },
    B: {
      title: 'Permissions in three bits',
      story: 'A shared folder kept getting the wrong access rights. Someone had typed chmod 777, giving everyone write access. Reading the number as bits fixed it. Each digit is three bits, read (4), write (2) and execute (1), for the owner, the group and everyone else. 7 = 111 is rwx, 5 = 101 is r-x, and 4 = 100 is r--. The team set 754: the owner gets full rights, the group can read and run, and others can only read. Their deploy script now checks one permission with a single AND, (mode &gt;&gt; 6) &amp; 2, which is non-zero when the owner can write.',
      life: [['💡', 'A row of light switches', 'Bits in a word.'], ['🧾', 'A tick-box form', 'Flags in a mask.'], ['🔐', 'File permissions rwx', '3 bits per class.'], ['🎛️', 'A rotary encoder dial', 'Gray code: one bit changes per click.'], ['🧦', 'Pairing socks to find the odd one', 'XOR cancels pairs.']],
      tech: [['chmod / Unix permissions', 'Three bits per class: r 4, w 2, x 1', ''], ['Subnet masks', '255.255.255.0 = 24 one-bits; address &amp; mask = network', ''], ['Bitboards', 'One 64-bit word per piece type in chess engines', ''], ['POPCNT / bit_count()', 'Hardware and library popcount', '']],
      map: [['Switch on', 'OR with a mask', ''], ['Switch off', 'AND with the inverted mask', ''], ['Flip', 'XOR', ''], ['Is it on?', 'AND then compare with 0', '']],
      reality: 'Most bit tricks are about speed or compactness. Modern compilers already turn x * 8 into a shift, so write the clear version unless profiling says otherwise.'
    },
    C: {
      intro: 'Masks pick bits; identities rewrite the lowest set bit.',
      math: `<div class="formula">test bit k: (x &gt;&gt; k) &amp; 1 · set: x | (1 &lt;&lt; k) · clear: x &amp; ~(1 &lt;&lt; k) · toggle: x ^ (1 &lt;&lt; k)</div>
        <div class="formula">x &amp; (x − 1) clears the lowest 1 · x &amp; −x isolates it · power of two ⇔ x &gt; 0 and x &amp; (x − 1) = 0</div>
        <div class="formula">two’s complement: −x = ~x + 1 · n bits hold −2<sup>n−1</sup> … 2<sup>n−1</sup> − 1 · Gray code g = i ^ (i &gt;&gt; 1)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Why x & (x − 1) clears the lowest set bit', desc: 'Subtracting 1 flips the lowest 1 and every 0 below it; AND keeps only the untouched upper bits.',
        nodes: [['x', 20, 70, 220, 56, 'x = 44', '0010 1100', 'blue'], ['m', 300, 70, 220, 56, 'x − 1 = 43', '0010 1011', 'amber'], ['a', 580, 20, 220, 56, 'x & (x − 1) = 40', '0010 1000 · bit cleared', 'green'], ['l', 580, 120, 220, 56, 'x & −x = 4', '0000 0100 · bit isolated', 'purple'], ['p', 860, 70, 220, 56, 'repeat until 0', '44 → 40 → 32 → 0: 3 ones', 'slate']],
        edges: [['x', 'm', 'subtract 1'], ['m', 'a', 'AND with x'], ['x', 'l', 'AND with −x'], ['a', 'p', 'popcount']]
      },
      legend: [['green', 'Lowest set bit removed'], ['purple', 'Lowest set bit kept alone']]
    },
    D: {
      intro: 'Watch an 8-bit value go through the basic operations: binary and two’s complement, then x − 1, x &amp; (x − 1) and x &amp; −x. Count its set bits by clearing the lowest one each round. Then XOR a list to find the unpaired value, list every sub-mask of a mask, and step through a 3-bit Gray code. The slider sets x.',
      whatif: 'Set x to 64, then to 96. Which one does the power-of-two test accept, and how many popcount rounds does each take?',
      reality: 'Real CPUs count bits with one instruction (POPCNT on x86, CNT on ARM). The clearing loop is how you do it without that instruction, and it runs once per set bit, not once per bit.'
    },
    E: [
      ['Binary and negatives', 'Place values and two’s complement.', 'Read any bit pattern.', '44 = 00101100; −44 = 11010100', 'Value', 'Bits', 'Masks.'],
      ['Masks', 'Shift 1 to position k, combine with & | ^ ~.', 'Test, set, clear, toggle.', 'bit 3 of 44 is 1; 44 ^ 8 = 36', 'Bits', 'Edited bits', 'Identities.'],
      ['Lowest set bit', 'x & (x − 1) and x & −x.', 'Walk set bits quickly.', '44 & 43 = 40; 44 & −44 = 4', 'Value', 'Bit removed / isolated', 'Count.'],
      ['Popcount', 'Clear the lowest 1 until zero.', 'Rounds = number of ones.', '44 → 40 → 32 → 0: 3', 'Value', 'Count', 'XOR.'],
      ['XOR cancels pairs', 'a ^ a = 0, a ^ 0 = a.', 'Find the odd one out.', '[4, 7, 2, 7, 4, 9, 2] → 9', 'List', 'Unpaired value', 'Sets.'],
      ['Masks as sets', 'Sub-masks and Gray codes.', 'Enumerate subsets cheaply.', '1011 has 8 sub-masks; Gray 000 001 011 010 …', 'Mask', 'Subsets', 'Use.']
    ],
    F: [
      { term: 'Two’s complement', alias: ['twos complement', 'two\'s complement', 'two’s complement', 'signed binary', 'negative binary'], def: 'The standard signed-integer encoding, where −x = ~x + 1.', purpose: 'One adder handles positive and negative numbers.', how: 'Invert every bit and add 1.', example: '−44 in 8 bits = 11010100.', related: 'Arithmetic shift', deep: '<p>n bits hold −2<sup>n−1</sup> to 2<sup>n−1</sup> − 1, and the top bit is the sign. Overflow wraps around: 127 + 1 = −128 in 8 bits.</p>' },
      { term: 'Bit mask', alias: ['mask', 'bitmask', 'bit mask', 'flag mask'], def: 'An integer whose 1-bits select the positions an operation should affect.', purpose: 'Address several bits at once.', how: '1 &lt;&lt; k for one bit; OR several together.', example: 'Mask 0b110 selects read and write.', related: 'Bitwise AND', deep: '<p>Masks also represent sets: union |, intersection &amp;, difference &amp; ~, membership test (m &gt;&gt; i) &amp; 1.</p>' },
      { term: 'Bitwise XOR', alias: ['xor', 'exclusive or', 'bitwise xor', '^'], def: 'Each output bit is 1 when the input bits differ.', purpose: 'Toggling, parity, cancelling pairs.', how: 'x ^ x = 0, x ^ 0 = x; associative and commutative.', example: 'XOR of [4, 7, 2, 7, 4, 9, 2] = 9.', related: 'Parity', deep: '<p>XOR underlies parity bits, RAID-5 parity and many hash functions. The XOR swap trick saves a temporary, but it zeroes the value if both names refer to the same variable.</p>' },
      { term: 'Bit shift', alias: ['shift', 'left shift', 'right shift', 'arithmetic shift', 'logical shift', '>>>'], def: 'Moving all bits k places left or right.', purpose: 'Multiply or divide by powers of two; build masks.', how: 'x &lt;&lt; k fills with zeros; an arithmetic x &gt;&gt; k copies the sign bit; a logical shift fills with zeros.', example: '−16 &gt;&gt; 2 = −4; in JavaScript −1 &gt;&gt;&gt; 28 = 15.', related: 'Two’s complement', deep: '<p>Right-shifting a negative signed value is implementation-defined in C; Java and JavaScript have both &gt;&gt; (arithmetic) and &gt;&gt;&gt; (logical).</p>' },
      { term: 'Lowest set bit', alias: ['lowest set bit', 'least significant set bit', 'lsb', 'x & -x', 'lowbit'], def: 'The rightmost 1 in a value.', purpose: 'Walk set bits; Fenwick tree jumps.', how: 'x &amp; −x keeps it; x &amp; (x − 1) removes it.', example: '44 &amp; −44 = 4.', related: 'Popcount', deep: '<p>Fenwick trees move between nodes by adding or subtracting exactly this value.</p>' },
      { term: 'Popcount', alias: ['popcount', 'population count', 'hamming weight', 'bit count', 'bitcount', 'count set bits'], def: 'The number of 1-bits in a value.', purpose: 'Set sizes, Hamming distance, parity.', how: 'Clear the lowest 1 until zero (one round per set bit), or use a hardware instruction.', example: 'popcount(44) = 3.', related: 'Hamming distance', deep: '<p>The Hamming distance between a and b is popcount(a ^ b). Library forms: C++20 std::popcount, Java Integer.bitCount, Python int.bit_count().</p>' },
      { term: 'Gray code', alias: ['gray code', 'reflected binary', 'reflected binary code'], def: 'An ordering of n-bit values in which neighbours differ in exactly one bit.', purpose: 'Avoid glitches when several bits change together.', how: 'g = i ^ (i &gt;&gt; 1); decode by XOR-ing all right shifts.', example: '000 001 011 010 110 111 101 100.', related: 'Karnaugh maps', deep: '<p>Used in rotary encoders, Karnaugh map layouts, and to enumerate subsets one element change at a time.</p>' }
    ],
    G: function () {
      const Q = VCS.tqb, x = 44, p = Q.pop(x), s = Q.single([4, 7, 2, 7, 4, 9, 2]), sub = Q.submasks(0b1011), g = Q.gray(3);
      return {
        intro: 'x = 44 in 8 bits; the list [4, 7, 2, 7, 4, 9, 2]; mask 1011 over items {a, b, c, d} (bit 0 = a); 3-bit Gray code.',
        steps: [
          ['Binary and two’s complement', `<div class="calc">44 = 32 + 8 + 4 = ${Q.bin(x)} · −44 = ~44 + 1 = ${Q.bin(~x)} + 1 = <span class="hl">${Q.bin(-x)}</span> (= 256 − 44 = 212 unsigned)</div>`],
          ['Masks on bit 3', `<div class="calc">test (44 &gt;&gt; 3) &amp; 1 = ${(x >> 3) & 1} · clear 44 &amp; ~8 = ${x & ~8} · toggle 44 ^ 8 = ${x ^ 8} · set bit 0: 44 | 1 = ${x | 1}</div>`],
          ['Lowest set bit', `<div class="calc">x − 1 = ${Q.bin(x - 1)} · x &amp; (x − 1) = ${Q.bin(x & (x - 1))} = <span class="hl">${x & (x - 1)}</span> · x &amp; −x = ${Q.bin(Q.lowbit(x))} = ${Q.lowbit(x)}</div>`],
          ['Popcount by clearing', `<div class="calc">${p.steps.map(([a, b]) => `${a} → ${b}`).join(' · ')} → <span class="hl">${p.count}</span> rounds = 3 ones · power of two? 64 ${Q.isPow2(64) ? 'yes' : 'no'}, 96 ${Q.isPow2(96) ? 'yes' : 'no'}</div>`],
          ['XOR the list', `<div class="calc">running XOR ${s.trace.join(', ')} → pairs cancel, unpaired value <span class="hl">${s.val}</span></div>`],
          ['Sub-masks and Gray code', `<div class="calc">sub-masks of 1011: ${sub.map(m => Q.bin(m, 4)).join(', ')} (${sub.length} = 2<sup>3</sup>) · as sets: ${sub.slice(0, 3).map(m => '{' + Q.subsets(['a', 'b', 'c', 'd'], m).join(', ') + '}').join(', ')} … · Gray: ${g.map(v => Q.bin(v, 3)).join(' ')}</div>`]
        ],
        result: `<p>44 has ${p.count} set bits, lowest bit value ${Q.lowbit(x)}; XOR finds ${s.val}; mask 1011 has ${sub.length} sub-masks.</p>`,
        interpret: 'Each trick is one or two instructions, independent of how many bits are set, apart from loops that run once per set bit.',
        tryit: ['Permissions 754: can the group write? (group bits are bits 3–5)', `<div class="calc">754 octal = 111 101 100 · group = 101 · (group &gt;&gt; 1) &amp; 1 = 0 → <span class="hl">no</span></div>`],
        verify: { neg: Q.bin(-x), lowclear: x & (x - 1), low: Q.lowbit(x), pop: p.count, single: s.val, sub, gray: g, pow2: [Q.isPow2(64), Q.isPow2(96)], toggle: x ^ 8, shifts: [-16 >> 2, -1 >>> 28] }
      };
    },
    H: {
      tables: [
        { title: 'Operation cheat sheet (k = bit index)', head: ['Goal', 'Expression', 'Example with x = 44'], rows: [['Test bit k', '(x >> k) & 1', 'k = 2 → 1'], ['Set bit k', 'x | (1 &lt;&lt; k)', 'k = 0 → 45'], ['Clear bit k', 'x & ~(1 &lt;&lt; k)', 'k = 3 → 36'], ['Toggle bit k', 'x ^ (1 &lt;&lt; k)', 'k = 3 → 36'], ['Clear lowest 1', 'x & (x − 1)', '40'], ['Isolate lowest 1', 'x & −x', '4'], ['Power of two?', 'x > 0 && (x & (x − 1)) == 0', 'no']] },
        { title: 'Shifts and widths in common languages', head: ['Language', 'Integer width for bit ops', 'Right shifts'], rows: [['C / C++', 'Type width (int, uint64_t …)', '>> on negative signed: implementation-defined in C, arithmetic in C++20'], ['Java', '32-bit int, 64-bit long', '>> arithmetic, >>> logical'], ['JavaScript', 'Numbers converted to 32-bit signed (BigInt for more)', '>> arithmetic, >>> logical'], ['Python', 'Unbounded integers', '>> arithmetic (floor division by 2ᵏ)']] }
      ],
      choose: { options: ['Bit mask', 'Boolean array / set', 'Hash set'], questions: [['Is the universe small (say ≤ 64 items)?', [3, 1, 0], [0, 2, 2], 'Fits in one word.'], ['Do you need fast union and intersection of whole sets?', [3, 1, 0], [0, 1, 1], 'One instruction per word.'], ['Are the items arbitrary keys like strings?', [0, 0, 3], [1, 1, 0], 'Hash set.'], ['Is readability more important than speed?', [0, 2, 2], [2, 0, 0], 'Named fields or sets read better.']] }
    },
    I: {
      adv: [['Fast', 'One instruction for 32 or 64 bits at once.'], ['Compact', '64 flags in one word.'], ['Matches hardware formats', 'Headers, registers, permissions.'], ['Neat identities', 'Lowest bit, power of two, parity.']],
      dis: [['Hard to read', 'x & -x is opaque without a comment.'], ['Language traps', 'Signed shifts, 32-bit limits in JavaScript, overflow.'], ['Easy off-by-one', 'Bit index vs bit count.']],
      lim: [['Small universes', 'Masks over n items need 2ⁿ subsets to enumerate.'], ['Fixed width', 'Bits beyond the word are lost.'], ['Premature optimisation', 'Compilers already do many tricks.']],
      apps: [['Permissions and flags', ''], ['Networking masks', ''], ['Bitboards and bitmask DP', ''], ['Hashing and checksums', '']]
    },
    J: {
      defs: [['Bit mask', `An integer whose ${kw('1-bits')} select positions to act on.`], ['Two’s complement', `Signed encoding with ${kw('−x = ~x + 1')}.`], ['Popcount', `The number of ${kw('set bits')} in a value.`]],
      two: [['Why does x & (x − 1) clear the lowest set bit?', '<p>Subtracting 1 turns the lowest 1 into 0 and the 0s below it into 1s; AND with x keeps the higher bits and zeroes that tail.</p>'], ['How does XOR find the unpaired element?', '<p>XOR is associative and commutative, and a ^ a = 0, so every pair cancels and only the unpaired value remains.</p>'], ['Arithmetic vs logical right shift?', '<p>Arithmetic copies the sign bit (−16 &gt;&gt; 2 = −4); logical fills with zeros, treating the value as unsigned.</p>']],
      five: [['Show −44 in 8-bit two’s complement and check it.', '<p>44 = 00101100, ~44 = 11010011, +1 = 11010100. Check: 11010100 + 00101100 = 1 00000000, and the carry out of 8 bits is dropped, so the sum is 0.</p>'], ['List the sub-masks of 1011 and explain the loop s = (s − 1) & m.', '<p>1011, 1010, 1001, 1000, 0011, 0010, 0001, 0000 (8 = 2<sup>3</sup>). Subtracting 1 and AND-ing with m steps to the next smaller value that uses only m’s bits.</p>']],
      ten: [['Explain binary representation, bitwise operators and the main bit tricks, and show how masks represent sets and permissions.', '']],
      numerical: [['popcount(255)?', '<div class="calc"><span class="hl">8</span></div>'], ['How many sub-masks does a mask with 5 set bits have?', '<div class="calc">2<sup>5</sup> = <span class="hl">32</span></div>'], ['Gray code of 6?', '<div class="calc">6 ^ 3 = 110 ^ 011 = <span class="hl">101</span> = 5</div>']],
      marks: '<ul class="mb-0"><li>Representation: 2.</li><li>Operators: 3.</li><li>Identities: 3.</li><li>Applications: 2.</li></ul>',
      keywords: ['binary', 'two’s complement', 'AND', 'OR', 'XOR', 'NOT', 'shift', 'mask', 'lowest set bit', 'popcount', 'power of two', 'Gray code']
    },
    K: [
      { t: 'mcq', q: 'What is 44 & 43?', o: ['40', '43', '4', '47'], a: 0, why: '00101100 & 00101011 = 00101000.', no: [null, 'That is x − 1.', 'That is x & −x.', 'That is 44 | 43.'] },
      { t: 'tf', q: 'True or false: x & (x − 1) == 0 for every positive power of two.', a: true, why: 'A power of two has a single 1 bit.' },
      { t: 'fill', q: 'XOR-ing a value with itself gives ____.', a: ['0', 'zero'], why: 'Every bit differs from nothing.' },
      { t: 'num', q: 'How many set bits does 0b10110110 have?', a: 5, tol: 0.001, why: '1+0+1+1+0+1+1+0.' },
      { t: 'mcq', q: 'Which expression sets bit k of x?', o: ['x | (1 &lt;&lt; k)', 'x & (1 &lt;&lt; k)', 'x ^ (1 &lt;&lt; k)', 'x & ~(1 &lt;&lt; k)'], a: 0, why: 'OR turns it on.', no: [null, 'That tests it.', 'That toggles it.', 'That clears it.'] },
      { t: 'order', q: 'Order the steps to negate 44 in 8-bit two’s complement.', o: ['Write 44 in binary: 00101100', 'Invert every bit: 11010011', 'Add 1: 11010100', 'Check: adding 44 gives 0 after dropping the carry'], why: 'Invert and add one.' },
      { t: 'tf', q: 'True or false: in JavaScript, 1 &lt;&lt; 31 is a large positive number.', a: false, why: 'Bit operations use 32-bit signed integers, so it is −2147483648.' },
      { t: 'match', q: 'Match each expression to its effect.', o: [['x & (x − 1)', 'Clear the lowest set bit'], ['x & −x', 'Keep only the lowest set bit'], ['x ^ (1 &lt;&lt; k)', 'Toggle bit k'], ['i ^ (i >> 1)', 'Gray code of i']], why: 'Identities.' },
      { t: 'scn', q: 'A file mode is 640 (octal). Can “others” read it?', o: ['No: the last digit 0 = 000 gives no rights', 'Yes: 6 includes read', 'Yes: 4 is read for others', 'Only if they are in the group'], a: 0, why: 'Owner 6 = rw-, group 4 = r--, others 0 = ---.', no: [null, '6 is the owner’s digit.', '4 is the group’s digit.', 'Group membership gives group rights, not others’ rights.'] },
      { t: 'mcq', q: 'How many subsets of an 8-item set can a loop over all 8-bit masks visit?', o: ['256', '8', '64', '255'], a: 0, why: '2⁸ including the empty set.', no: [null, 'That is the number of items.', 'That is 2⁶.', 'Forgets the empty set.'] }
    ],
    L: { scenario: 'Explain how bit manipulation lets one integer store a set of flags, using permissions and the x & (x − 1) trick.', model: '<p>“An integer is a row of bits, and bitwise operators act on every position at once. To treat bits as flags I build a mask with 1 shifted to position k. I test a flag by AND-ing with the mask, set it with OR, clear it with AND of the inverted mask, and toggle it with XOR. Unix permissions work this way: each class gets three bits, read 4, write 2, execute 1, so 754 means rwx for the owner, r-x for the group and r-- for others. Two identities help. x &amp; (x − 1) clears the lowest set bit, so 44 becomes 40, and repeating it counts the ones, three for 44. x &amp; −x isolates that bit, which is 4. Because a ^ a = 0, XOR-ing a list cancels every pair and leaves the odd one out. Watch the traps: negative values use two’s complement, and in JavaScript bit operations are 32-bit signed.”</p>', checklist: ['Bits and masks', 'Test, set, clear, toggle', 'Permissions example', 'x & (x − 1)', 'XOR trick', 'Pitfalls'] },
    M: {
      myths: [['Bit tricks are always faster than arithmetic.', 'Compilers already turn x * 8 into a shift; clarity often matters more.', ''], ['x >> 1 always equals x / 2.', 'For negative odd numbers an arithmetic shift rounds down, while integer division in C and Java rounds toward zero.', ''], ['The XOR swap is a safe optimisation.', 'It zeroes the value if both operands are the same variable and is rarely faster.', ''], ['JavaScript bit operations use 64 bits.', 'They convert to 32-bit signed integers.', ''], ['−x is just x with the sign bit set.', 'Two’s complement inverts and adds 1.', '']],
      sheet: { def: 'Operate on all bits of an integer at once with masks and bitwise operators.', flow: 'mask = 1 &lt;&lt; k → & test / clear, | set, ^ toggle → x & (x − 1) and x & −x for the lowest bit', points: ['−x = ~x + 1.', 'x & (x − 1) clears lowest 1.', 'x & −x isolates it.', 'Power of two: x & (x − 1) == 0.', 'a ^ a = 0.', 'Gray: i ^ (i >> 1).'], keywords: ['mask', 'two’s complement', 'popcount', 'XOR', 'Gray code'] }
    }
  });
})();
