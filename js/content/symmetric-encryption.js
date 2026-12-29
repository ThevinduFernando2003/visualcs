/* VisualCS content — symmetric encryption: block ciphers (AES), why ECB leaks patterns, CBC with random IVs and padding, CTR mode and the danger of nonce reuse, authenticated encryption (GCM, ChaCha20-Poly1305, encrypt-then-MAC), key sizes and safe practice (sections A–M). Simulation: js/viz/symmetric-encryption.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('symmetric-encryption', {
    tagline: 'Symmetric encryption uses one shared key to lock and unlock data. A <b>block cipher</b> such as <b>AES</b> scrambles one fixed-size block, and a <b>mode of operation</b> decides how blocks are chained. The mode matters as much as the cipher. Encrypt a padlock picture in <b>ECB</b> mode and the padlock is still visible in the ciphertext. CBC or CTR turns it into noise. Reuse a CTR nonce and an eavesdropper can XOR two ciphertexts to recover the XOR of the two plaintexts. Modern systems use <b>authenticated encryption</b> (AES-GCM, ChaCha20-Poly1305), which also detects tampering.',
    A: {
      what: '<p><b>Symmetric encryption</b> means the same secret key k encrypts and decrypts: c = E<sub>k</sub>(p), p = D<sub>k</sub>(c).</p><ul><li>A <b>block cipher</b> is a keyed permutation of fixed-size blocks. <b>AES</b> (the Advanced Encryption Standard) uses 128-bit blocks and 128, 192 or 256-bit keys. It runs 10, 12 or 14 rounds of substitution, permutation and key mixing.</li><li>A <b>mode</b> extends the cipher to long messages:<ul><li><b>ECB</b> encrypts each block on its own, so equal plaintext blocks give equal ciphertext blocks and patterns leak. Never use it for data.</li><li><b>CBC</b> XORs each block with the previous ciphertext block before encrypting. It needs an unpredictable <b>IV</b> and <b>padding</b>.</li><li><b>CTR</b> encrypts a nonce and counter to make a keystream and XORs it with the data, like a stream cipher. A (key, nonce) pair must <b>never be reused</b>.</li></ul></li><li><b>Authenticated encryption (AEAD)</b> gives both confidentiality and integrity. <b>AES-GCM</b> is CTR mode plus a polynomial MAC. <b>ChaCha20-Poly1305</b> is a stream cipher plus a one-time MAC. Each produces a tag, and decryption fails if a single bit of the data changes. The generic safe composition is <b>encrypt-then-MAC</b>.</li></ul><p>The simulation below uses a <i>toy 16-bit cipher</i> so that you can see the blocks. Real systems use AES with 128-bit blocks.</p>',
      why: 'Encryption protects data at rest (disks, databases, backups) and in transit (TLS, VPNs, messaging). Most real failures come from misuse (ECB, reused nonces, no integrity check, hard-coded keys), not from breaking AES itself, so knowing how modes behave matters in practice.',
      problem: 'Keep data confidential and tamper-evident between parties who share a secret key.',
      where: 'TLS record encryption (AES-GCM, ChaCha20-Poly1305), full-disk encryption (AES-XTS), encrypted databases and cloud storage, Wi-Fi (WPA2/WPA3 use AES), VPNs, messaging apps after key agreement, and password managers.',
      happens: 'Agree on a key (via key exchange or a key-management service) → pick an AEAD mode → generate a fresh nonce per message → encrypt and attach the tag → on receipt verify the tag before using any plaintext → rotate keys before nonce or data limits.',
      model: '<b>A locked box with a shared key:</b> both sides own a copy of the key. ECB is like painting each tile of a mosaic with the same colour code: the picture shows through. CBC and CTR mix in something different for every tile, so the result looks like noise. AEAD adds a tamper-evident seal on the box.',
      outcomes: ['Explain block ciphers and AES parameters.', 'Show why ECB leaks patterns.', 'Describe CBC with IVs and padding, and CTR with nonces.', 'Explain the damage caused by nonce reuse in CTR/GCM.', 'Explain AEAD and encrypt-then-MAC.', 'Choose key sizes and modes for a system.']
    },
    B: {
      title: 'The penguin problem',
      story: 'A team encrypted user profile pictures with AES in ECB mode, because the library defaulted to it. A tester opened an encrypted file as an image and could still make out every face outline. Identical background pixels had encrypted to identical ciphertext blocks. Switching to AES-GCM with a random 96-bit nonce per file removed the pattern. It also caught a bug: a storage layer had silently flipped bits, and the tag check now rejected those files instead of serving corrupted images.',
      life: [['🧰', 'A lockbox with two keys', 'Shared secret key.'], ['🧩', 'A mosaic painted by colour code', 'ECB leaks patterns.'], ['🎲', 'Rolling dice for each tile', 'Random IV / nonce.'], ['🏷️', 'A tamper-evident seal', 'Authentication tag.'], ['🔁', 'Reusing a one-time pad', 'Nonce reuse.']],
      tech: [['AES-GCM', 'AEAD in TLS, IPsec, cloud KMS', ''], ['ChaCha20-Poly1305', 'Fast AEAD without AES hardware', ''], ['AES-XTS', 'Full-disk encryption', ''], ['AES-NI / ARMv8 crypto', 'Hardware AES instructions', '']],
      map: [['Same key both sides', 'Symmetric', ''], ['Mosaic leak', 'ECB', ''], ['Fresh dice per message', 'Nonce / IV', ''], ['Seal', 'MAC tag', '']],
      reality: 'Use a high-level library (for example libsodium, or your platform’s AEAD API) rather than assembling modes yourself.'
    },
    C: {
      intro: 'The cipher scrambles a block; the mode decides how blocks relate.',
      math: `<div class="formula">ECB: cᵢ = E<sub>k</sub>(pᵢ) · CBC: cᵢ = E<sub>k</sub>(pᵢ ⊕ cᵢ₋₁), c₀ = IV · CTR: cᵢ = pᵢ ⊕ E<sub>k</sub>(nonce ‖ i)</div>
        <div class="formula">CTR nonce reuse: c ⊕ c′ = (p ⊕ s) ⊕ (p′ ⊕ s) = p ⊕ p′ — the keystream cancels</div>
        <div class="formula">encrypt-then-MAC: c = E<sub>k₁</sub>(p), t = MAC<sub>k₂</sub>(nonce ‖ c) · AEAD: (c, t) = Enc(k, nonce, p, associated data)</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Modes of operation', desc: 'From leaky to authenticated.',
        nodes: [['e', 20, 70, 180, 56, 'ECB', 'equal blocks → equal output', 'red'], ['c', 240, 20, 200, 56, 'CBC', 'chain + random IV + padding', 'amber'], ['t', 240, 120, 200, 56, 'CTR', 'keystream from nonce ‖ counter', 'blue'], ['g', 500, 70, 230, 56, 'AEAD (GCM, ChaCha20-Poly1305)', 'encrypt + tag', 'green'], ['v', 790, 70, 280, 56, 'Verify tag before use', 'reject any modified byte', 'purple']],
        edges: [['e', 'c', 'hide patterns'], ['e', 't', 'hide patterns'], ['t', 'g', 'add a MAC'], ['g', 'v', '']]
      },
      legend: [['red', 'Never use for data'], ['green', 'Default choice']]
    },
    D: {
      intro: 'A 24 × 16 padlock picture is encrypted with a toy 16-bit block cipher, two pixels per block. Compare ECB, CBC and CTR. See what an attacker gets when a CTR nonce is reused for a second picture. Pad a short message with PKCS#7. Then flip one ciphertext byte and watch an encrypt-then-MAC tag (HMAC-SHA-256) reject it. The slider sets the key.',
      whatif: 'Change the key in ECB mode. Does the padlock outline ever disappear? Why not?',
      reality: 'The toy cipher here is for illustration only; real systems use AES-128/256 or ChaCha20 through a vetted library.'
    },
    E: [
      ['Plaintext blocks', 'Split data into fixed-size blocks.', 'Feed the cipher.', '384 pixels → 192 two-byte blocks', 'Picture', 'Blocks', 'ECB.'],
      ['ECB', 'Encrypt each block alone.', 'See the leak.', 'only 8 distinct ciphertext bytes: outline visible', 'Blocks, key', 'Patterned noise', 'CBC.'],
      ['CBC', 'XOR with previous ciphertext; random IV.', 'Hide repeats.', '205 distinct bytes; decrypts back exactly', 'Blocks, key, IV', 'Noise', 'CTR.'],
      ['CTR and nonce reuse', 'XOR with E(nonce ‖ counter).', 'Stream-like mode; never reuse a nonce.', 'c ⊕ c′ = p ⊕ p′ reveals both outlines', 'Blocks, nonce', 'Leak', 'Padding.'],
      ['Padding', 'PKCS#7 adds n bytes of value n.', 'Fill the last block.', '“HELLO” → HELLO 03 03 03 (block 8)', 'Bytes', 'Padded bytes', 'Integrity.'],
      ['Encrypt-then-MAC', 'Tag the ciphertext; verify first.', 'Detect tampering.', 'one flipped bit → tag mismatch → reject', 'Ciphertext, MAC key', 'Accept / reject', 'Use.']
    ],
    F: [
      { term: 'Block cipher', alias: ['block cipher', 'aes', 'advanced encryption standard', 'des', 'rijndael'], def: 'A keyed permutation on fixed-size blocks.', purpose: 'Core primitive for symmetric encryption.', how: 'Rounds of substitution, permutation and key mixing.', example: 'AES: 128-bit block, 128/192/256-bit key.', related: 'Mode of operation', deep: '<p>DES (56-bit key) fell to brute force in the late 1990s; AES has no practical attack on the full cipher.</p>' },
      { term: 'Mode of operation', alias: ['mode of operation', 'cipher mode', 'ecb', 'cbc', 'ctr', 'counter mode', 'block mode'], def: 'A rule for applying a block cipher to many blocks.', purpose: 'Encrypt long messages securely.', how: 'ECB, CBC, CTR, GCM, XTS …', example: 'ECB leaks the padlock outline; CBC does not.', related: 'IV / nonce', deep: '<p>XTS is designed for disk sectors; GCM and CCM add authentication.</p>' },
      { term: 'IV / nonce', alias: ['iv', 'initialisation vector', 'initialization vector', 'nonce', 'number used once'], def: 'A per-message value that makes identical plaintexts encrypt differently.', purpose: 'Semantic security.', how: 'CBC: unpredictable IV; CTR/GCM: unique nonce.', example: 'GCM: 96-bit nonce.', related: 'Nonce reuse', deep: '<p>With random 96-bit GCM nonces, NIST limits a key to 2³² messages to keep collision risk negligible.</p>' },
      { term: 'Nonce reuse', alias: ['nonce reuse', 'two time pad', 'keystream reuse', 'iv reuse'], def: 'Using the same (key, nonce) twice in a stream-like mode.', purpose: 'A classic catastrophic mistake.', how: 'c ⊕ c′ = p ⊕ p′; in GCM it also leaks the authentication key.', example: 'Two pictures XOR into both outlines.', related: 'CTR mode', deep: '<p>Nonce-misuse-resistant modes such as AES-GCM-SIV limit the damage.</p>' },
      { term: 'Padding (PKCS#7)', alias: ['padding', 'pkcs7', 'pkcs#7', 'pkcs 7', 'padding oracle'], def: 'Bytes added so the message fills whole blocks; n bytes each of value n.', purpose: 'CBC/ECB need full blocks.', how: 'Always pad, even a full block (adds a whole block).', example: 'HELLO → HELLO 03 03 03.', related: 'Padding oracle', deep: '<p>Servers that reveal “bad padding” vs “bad MAC” enable padding-oracle attacks that decrypt CBC data; AEAD avoids this.</p>' },
      { term: 'Authenticated encryption', alias: ['aead', 'authenticated encryption', 'gcm', 'aes-gcm', 'chacha20-poly1305', 'chacha20', 'poly1305'], def: 'Encryption that also produces a tag proving the data was not altered.', purpose: 'Confidentiality + integrity in one step.', how: 'Encrypt; MAC ciphertext and associated data; verify before decrypting output is used.', example: 'TLS 1.3 uses only AEAD suites.', related: 'Encrypt-then-MAC', deep: '<p>Associated data (such as headers) is authenticated but not encrypted.</p>' },
      { term: 'Encrypt-then-MAC', alias: ['encrypt then mac', 'encrypt-then-mac', 'etm', 'mac then encrypt'], def: 'Encrypt first, then MAC the ciphertext (and nonce).', purpose: 'Generic secure composition.', how: 'Separate keys; reject if the tag fails.', example: 'HMAC-SHA-256 over nonce ‖ ciphertext.', related: 'HMAC', deep: '<p>MAC-then-encrypt and encrypt-and-MAC have led to real attacks; encrypt-then-MAC is provably safe with secure parts.</p>' }
    ],
    G: function () {
      const Q = VCS.sec, px = Q.PIC.px, K = 0x5a, e = Q.ecb(px, K), cb = Q.cbc(px, K, 0x3c71), ct = Q.ctr(px, K, 0x2b), ct2 = Q.ctr(Q.PIC2.px, K, 0x2b);
      const x = ct.map((v, i) => v ^ ct2[i]), leak = x.every((v, i) => v === (px[i] ^ Q.PIC2.px[i]));
      const mk = Q.utf8('mac-key'), tag = Q.hmac(Q.sha256, mk, [0x2b].concat(ct)), bad = ct.slice(); bad[100] ^= 1; const tag2 = Q.hmac(Q.sha256, mk, [0x2b].concat(bad));
      return {
        intro: '24 × 16 picture, pixels 40 (lock) or 220 (background); toy cipher key 0x5a; CBC IV 0x3c71; CTR nonce 0x2b; MAC key “mac-key”.',
        steps: [
          ['Blocks', `<div class="calc">${px.length} pixels → ${px.length / 2} blocks of 2 bytes · distinct plaintext bytes: ${new Set(px).size}</div>`],
          ['ECB', `<div class="calc">distinct ciphertext bytes: <span class="hl">${new Set(e).size}</span> → equal blocks stay equal, outline survives</div>`],
          ['CBC', `<div class="calc">distinct ciphertext bytes: ${new Set(cb).size} · decrypts back exactly: ${JSON.stringify(Q.cbcDec(cb, K, 0x3c71)) === JSON.stringify(px) ? 'yes' : 'no'}</div>`],
          ['CTR nonce reuse', `<div class="calc">c ⊕ c′ equals p ⊕ p′ at every byte: <span class="hl">${leak ? 'yes' : 'no'}</span> → the attacker sees both pictures overlaid without the key</div>`],
          ['PKCS#7', `<div class="calc">“HELLO” → ${Q.pkcs7(Q.utf8('HELLO'), 8).map(v => v.toString(16).padStart(2, '0')).join(' ')} · an 8-byte message gains a full block of 08s</div>`],
          ['Encrypt-then-MAC', `<div class="calc">tag ${Q.hex(tag).slice(0, 16)}… · flip 1 bit of byte 100 → tag ${Q.hex(tag2).slice(0, 16)}… → <span class="hl">${Q.hex(tag) === Q.hex(tag2) ? 'accepted' : 'rejected'}</span></div>`]
        ],
        result: `<p>ECB leaves ${new Set(e).size} distinct byte values (the outline shows); CBC/CTR look random; reusing a CTR nonce leaks p ⊕ p′; the MAC rejects a single flipped bit.</p>`,
        interpret: 'Confidentiality depends on the mode and on never reusing nonces; integrity needs a MAC or AEAD tag checked before the plaintext is trusted.',
        tryit: ['PKCS#7-pad the 6-byte message “SECRET” to 8-byte blocks.', '<div class="calc">S E C R E T 02 02 → <span class="hl">2 bytes of value 2</span></div>'],
        verify: { ecb: new Set(e).size, cbcBack: JSON.stringify(Q.cbcDec(cb, K, 0x3c71)) === JSON.stringify(px), ctrBack: JSON.stringify(Q.ctr(ct, K, 0x2b)) === JSON.stringify(px), leak, pad: Q.pkcs7(Q.utf8('HELLO'), 8), tamper: Q.hex(tag) !== Q.hex(tag2), tag: Q.hex(tag) }
      };
    },
    H: {
      tables: [
        { title: 'Modes compared', head: ['Mode', 'Hides patterns', 'Integrity', 'Parallel encrypt', 'Main pitfall'], rows: [['ECB', 'No', 'No', 'Yes', 'Leaks equal blocks'], ['CBC', 'Yes (random IV)', 'No', 'No', 'Padding oracles; predictable IVs'], ['CTR', 'Yes', 'No', 'Yes', 'Nonce reuse leaks p ⊕ p′'], ['GCM', 'Yes', 'Yes (tag)', 'Yes', 'Nonce reuse also breaks the tag'], ['ChaCha20-Poly1305', 'Yes', 'Yes (tag)', 'Yes', 'Nonce reuse'], ['XTS', 'Per sector', 'No', 'Yes', 'Disk-only design']] },
        { title: 'Key sizes', head: ['Algorithm', 'Key', 'Status'], rows: [['DES', '56-bit', 'Broken by brute force'], ['3DES', '112-bit effective', 'Deprecated (64-bit blocks)'], ['AES-128', '128-bit', 'Secure'], ['AES-256', '256-bit', 'Secure; extra margin against quantum search'], ['ChaCha20', '256-bit', 'Secure']] }
      ],
      choose: { options: ['AES-GCM', 'ChaCha20-Poly1305', 'AES-XTS', 'AES-GCM-SIV'], questions: [['Does the hardware have AES instructions?', [3, 0, 2, 2], [0, 3, 0, 0], 'Without AES-NI, ChaCha20 is faster in software.'], ['Is this full-disk sector encryption?', [0, 0, 3, 0], [1, 1, 0, 1], 'XTS is built for sectors.'], ['Might nonces accidentally repeat?', [0, 0, 0, 3], [2, 2, 0, 0], 'SIV modes tolerate misuse.'], ['Do you need integrity for network messages?', [2, 2, 0, 2], [0, 0, 2, 0], 'AEAD.']] }
    },
    I: {
      adv: [['Fast', 'Gigabytes per second with hardware AES.'], ['Small keys', '128–256 bits.'], ['Mature', 'AES studied for over two decades.'], ['AEAD', 'Confidentiality and integrity together.']],
      dis: [['Key distribution', 'Both sides need the same secret.'], ['Misuse-prone', 'ECB, nonce reuse, missing MACs.'], ['No non-repudiation', 'Either party could have made a message.']],
      lim: [['Nonce limits', 'Per-key message limits for random nonces.'], ['Key rotation', 'Needed for long-lived systems.'], ['Metadata', 'Lengths and timing still leak.']],
      apps: [['TLS record layer', ''], ['Disk encryption', ''], ['VPNs and Wi-Fi', ''], ['Encrypted storage', '']]
    },
    J: {
      defs: [['Mode of operation', `Rule for applying a ${kw('block cipher')} to many blocks.`], ['Nonce', `A value that must be ${kw('unique')} per key and message.`], ['AEAD', `Encryption with an ${kw('authentication tag')}.`]],
      two: [['Why is ECB insecure?', '<p>Equal plaintext blocks encrypt to equal ciphertext blocks, so structure leaks.</p>'], ['What happens if a CTR nonce is reused?', '<p>The keystream repeats, so c ⊕ c′ = p ⊕ p′, revealing relationships between the plaintexts; known text in one reveals the other.</p>'], ['Why verify the tag before using plaintext?', '<p>Unauthenticated plaintext can be attacker-modified and can enable oracle attacks.</p>']],
      five: [['Compare ECB, CBC and CTR.', '<p>ECB leaks patterns; CBC hides them with a random IV but is sequential and needs padding; CTR is parallel and needs no padding but nonce reuse is catastrophic. None authenticate; use GCM or encrypt-then-MAC.</p>'], ['Explain encrypt-then-MAC.', '<p>Encrypt with k₁, then compute t = MAC<sub>k₂</sub>(nonce ‖ c); the receiver checks t in constant time before decrypting.</p>']],
      ten: [['Explain block ciphers and modes of operation, demonstrate why ECB and nonce reuse fail, and describe authenticated encryption and how to use it safely.', '']],
      numerical: [['AES-128 blocks in a 1 MiB file?', '<div class="calc">2²⁰ / 16 = <span class="hl">65 536</span></div>'], ['PKCS#7 bytes added to a 16-byte message (block 16)?', '<div class="calc"><span class="hl">16</span></div>'], ['Brute-force keys for a 56-bit key?', '<div class="calc">2⁵⁶ ≈ <span class="hl">7.2 × 10¹⁶</span></div>']],
      marks: '<ul class="mb-0"><li>Block ciphers: 2.</li><li>Modes: 3.</li><li>Nonce reuse: 2.</li><li>AEAD: 3.</li></ul>',
      keywords: ['symmetric key', 'block cipher', 'AES', 'mode', 'ECB', 'CBC', 'CTR', 'IV', 'nonce', 'padding', 'AEAD', 'GCM']
    },
    K: [
      { t: 'mcq', q: 'Which mode leaks the outline of an image?', o: ['ECB', 'CBC with random IV', 'CTR with unique nonces', 'GCM'], a: 0, why: 'Equal blocks → equal ciphertext.', no: [null, 'Chaining hides repeats.', 'Keystream differs per block.', 'CTR-based.'] },
      { t: 'tf', q: 'True or false: AES-GCM detects if a ciphertext byte was modified.', a: true, why: 'Its tag fails.' },
      { t: 'fill', q: 'In CTR mode, reusing a nonce with the same key makes c ⊕ c′ equal to p ⊕ ____.', a: ['p′', "p'", 'p2', 'pprime'], why: 'Keystream cancels.' },
      { t: 'num', q: 'How many bytes of PKCS#7 padding are added to a 13-byte message with 16-byte blocks?', a: 3, tol: 0.001, why: '16 − 13.' },
      { t: 'mcq', q: 'What is the AES block size?', o: ['128 bits', '64 bits', '256 bits', 'It depends on the key size'], a: 0, why: 'Always 128 bits.', no: [null, 'That is DES/3DES.', 'That is the largest key size.', 'Key size changes rounds, not block size.'] },
      { t: 'order', q: 'Order a safe AEAD encryption.', o: ['Obtain a key from a KMS or key exchange', 'Generate a fresh unique nonce', 'Encrypt and compute the tag over ciphertext and associated data', 'Send nonce, ciphertext and tag', 'Receiver verifies the tag before using the plaintext'], why: 'AEAD flow.' },
      { t: 'tf', q: 'True or false: encryption alone guarantees that a message was not altered.', a: false, why: 'Integrity needs a MAC or AEAD.' },
      { t: 'match', q: 'Match the mode to its property.', o: [['ECB', 'Leaks equal blocks'], ['CBC', 'Needs a random IV and padding'], ['CTR', 'Turns a block cipher into a stream'], ['GCM', 'Adds an authentication tag']], why: 'Modes.' },
      { t: 'scn', q: 'A service encrypts each message with AES-CTR using a counter that resets to 0 on every restart, with the same key. Risk?', o: ['Nonce reuse after restarts leaks XORs of plaintexts', 'None: CTR is secure', 'Only performance', 'The key length is too short'], a: 0, why: 'Same (key, nonce) pairs repeat.', no: [null, 'Only with unique nonces.', 'It is a confidentiality break.', 'Key size is not the issue.'] },
      { t: 'mcq', q: 'Which is the generic safe way to combine a cipher and a MAC?', o: ['Encrypt-then-MAC', 'MAC-then-encrypt', 'Encrypt-and-MAC', 'Encrypt twice'], a: 0, why: 'MAC the ciphertext; verify first.', no: [null, 'Has enabled padding-oracle attacks.', 'MAC of plaintext can leak.', 'No integrity.'] }
    ],
    L: { scenario: 'Explain how to encrypt files safely with a symmetric cipher and what goes wrong with ECB and nonce reuse.', model: '<p>“With symmetric encryption both sides share one key. A block cipher like AES scrambles 128-bit blocks, and the mode decides how blocks are combined. ECB encrypts each block on its own, so equal blocks give equal ciphertext. In the padlock picture the outline survives, because the ciphertext keeps only eight distinct byte values. CBC chains each block with the previous ciphertext and starts from a random IV. CTR XORs the data with a keystream made from a nonce and a counter. Both hide patterns, but neither detects tampering. If a CTR nonce is ever reused with the same key, XOR-ing the two ciphertexts gives the XOR of the two plaintexts, and the overlaid pictures show through. So I use an AEAD mode such as AES-GCM or ChaCha20-Poly1305. I generate a fresh nonce for every message and verify the tag before trusting any plaintext; in the demo, one flipped bit makes the tag fail. Keys come from a key-management service, not from source code.”</p>', checklist: ['Shared key, block cipher', 'ECB leak', 'CBC/CTR', 'Nonce reuse', 'AEAD + tag check', 'Key management'] },
    M: {
      myths: [['AES is secure, so any use of AES is secure.', 'ECB, nonce reuse and missing integrity break real systems.', ''], ['Encryption proves who sent a message.', 'Symmetric keys are shared; use signatures for that.', ''], ['A random IV can be reused if it is random.', 'Uniqueness matters; repeated values break CTR/GCM.', ''], ['Bigger keys fix bad modes.', 'AES-256 in ECB still leaks patterns.', ''], ['Base64 is encryption.', 'It is an encoding anyone can reverse.', '']],
      sheet: { def: 'One shared key; block cipher + mode; prefer AEAD.', flow: 'key → fresh nonce → AEAD encrypt (ciphertext + tag) → send → verify tag → decrypt', points: ['AES: 128-bit blocks.', 'ECB leaks patterns.', 'CBC: random IV + padding.', 'CTR/GCM: never reuse a nonce.', 'Encrypt-then-MAC.', 'Use a vetted library.'], keywords: ['AES', 'ECB', 'CBC', 'CTR', 'GCM', 'nonce'] }
    }
  });
})();
