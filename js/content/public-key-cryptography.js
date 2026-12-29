/* VisualCS content — public-key cryptography: RSA key generation, encryption and signatures on small numbers, why textbook RSA needs padding (OAEP, PSS), Diffie–Hellman key agreement and man-in-the-middle, elliptic curves, key sizes, hybrid encryption, and post-quantum algorithms (sections A–M). Simulation: js/viz/public-key-cryptography.js */
(function () {
  const VCS = window.VCS;
  const kw = s => `<mark class="kw">${s}</mark>`;

  VCS.defineTopic('public-key-cryptography', {
    tagline: 'Public-key cryptography gives each party two keys. The <b>public</b> key can be shared with anyone; the <b>private</b> key stays secret. With toy RSA (n = 47 · 59 = 2773, e = 17, d = 157), anyone can encrypt 920 to 948, but only the private-key holder can turn 948 back into 920. Running the maths the other way gives a <b>signature</b>. <b>Diffie–Hellman</b> lets two strangers derive the same secret (367 here) over an open channel. Real systems use these slow operations only to agree on keys and sign, then switch to fast symmetric encryption. Large quantum computers would break RSA and elliptic curves, which is why <b>post-quantum</b> algorithms (ML-KEM, ML-DSA) are being deployed.',
    A: {
      what: '<p><b>Asymmetric</b> (public-key) cryptography uses a key pair: what one key does, only the other can undo.</p><ul><li><b>RSA</b>: pick primes p and q, set n = pq and φ = (p − 1)(q − 1), and choose e coprime to φ (usually 65537). Then d = e<sup>−1</sup> mod φ. To encrypt, c = m<sup>e</sup> mod n. To decrypt, m = c<sup>d</sup> mod n. To sign, s = h<sup>d</sup> mod n, where h is a hash of the message. To verify, check that s<sup>e</sup> ≡ h. Security rests on the difficulty of factoring n.</li><li><b>Textbook RSA is insecure</b>. It is deterministic (the same message always gives the same ciphertext) and <b>malleable</b> (multiplying c by 2<sup>e</sup> doubles the plaintext). Real use needs randomised padding: <b>OAEP</b> for encryption and <b>PSS</b> for signatures.</li><li><b>Diffie–Hellman (DH)</b>: with a public prime p and generator g, Alice sends g<sup>a</sup> and Bob sends g<sup>b</sup>. Both compute g<sup>ab</sup>, which an eavesdropper cannot work out (the discrete-log problem). Unauthenticated DH is open to a <b>man-in-the-middle</b>, so the exchanged values must be signed or certified. Fresh (<b>ephemeral</b>) keys for each session give <b>forward secrecy</b>.</li><li><b>Elliptic curves</b> (X25519 for key agreement, Ed25519 and ECDSA for signatures) give the same security with much smaller keys: 256-bit ECC ≈ 3072-bit RSA ≈ 128-bit security.</li><li><b>Hybrid encryption</b>: use public-key methods to agree on or wrap a symmetric key, then encrypt the bulk data with AEAD.</li><li><b>Post-quantum</b>: Shor’s algorithm on a large quantum computer would break RSA, DH and ECC. NIST standardised <b>ML-KEM</b> (key encapsulation) and <b>ML-DSA</b> and <b>SLH-DSA</b> (signatures) in 2024. Browsers already use hybrid X25519 + ML-KEM key exchange.</li></ul>',
      why: 'Public-key cryptography solves key distribution: two parties who have never met can set up a shared secret and prove identity. Every HTTPS connection, software update signature, SSH login and messaging app depends on it.',
      problem: 'Agree on secrets and prove authorship without a pre-shared key.',
      where: 'TLS handshakes (ECDHE + certificates), SSH keys, code and package signing, email signing and encryption (S/MIME, OpenPGP), cryptocurrency signatures, passkeys (WebAuthn), and end-to-end encrypted messaging.',
      happens: 'Generate a key pair → publish the public key (often inside a certificate) → peers encrypt to it or verify signatures with it → use ephemeral DH for session keys → switch to symmetric AEAD for data.',
      model: '<b>A padlock you hand out freely:</b> anyone can snap your open padlock shut on a box (encrypt with the public key), but only your key opens it (decrypt with the private key). A <b>signature</b> is like a wax seal pressed with your private ring: anyone can check it against your public seal pattern, but nobody else can make it.',
      outcomes: ['Generate a toy RSA key and encrypt, decrypt, sign and verify.', 'Explain why padding (OAEP, PSS) is required.', 'Run Diffie–Hellman and explain the man-in-the-middle risk.', 'Explain forward secrecy with ephemeral keys.', 'Compare RSA and ECC key sizes.', 'Explain hybrid encryption and the post-quantum transition.']
    },
    B: {
      title: 'Signing a software update',
      story: 'A small company shipped desktop updates over plain downloads, and a compromised mirror once served a tampered installer. They now sign every release with an Ed25519 private key that is kept offline. The updater carries the matching public key and refuses any file whose signature does not verify. The download channel no longer has to be trusted, only the key. When the team reviewed their TLS settings, they saw that their CDN already negotiated a hybrid post-quantum key exchange (X25519 + ML-KEM). They added “move signing to a post-quantum scheme” to their long-term plan.',
      life: [['🔓', 'An open padlock anyone can close', 'Public-key encryption.'], ['🕯️', 'A wax seal from a signet ring', 'Digital signature.'], ['🎨', 'Mixing paint colours in public', 'Diffie–Hellman.'], ['📮', 'A locked mailbox slot', 'Anyone can post, only you open.'], ['🧑‍🤝‍🧑', 'A go-between swapping letters', 'Man-in-the-middle.']],
      tech: [['TLS 1.3', 'ECDHE key exchange + certificate signatures', ''], ['SSH', 'Ed25519 / RSA host and user keys', ''], ['Code signing', 'Signed packages and updates', ''], ['ML-KEM hybrids', 'Post-quantum key exchange in browsers', '']],
      map: [['Open padlock', 'Public key', ''], ['Your only key', 'Private key', ''], ['Seal', 'Signature', ''], ['Mixed paint', 'Shared DH secret', '']],
      reality: 'Never implement RSA or curve arithmetic yourself for production; use a vetted library with OAEP/PSS or X25519/Ed25519 defaults.'
    },
    C: {
      intro: 'Easy in one direction, hard to reverse without the trapdoor.',
      math: `<div class="formula">RSA: n = pq, φ = (p−1)(q−1), d = e⁻¹ mod φ · c = mᵉ mod n · m = cᵈ mod n · sign s = hᵈ, verify sᵉ ≡ h</div>
        <div class="formula">malleability: (c · 2ᵉ)ᵈ ≡ 2m (mod n) → use OAEP / PSS padding</div>
        <div class="formula">DH: A = gᵃ mod p, B = gᵇ mod p, K = Bᵃ = Aᵇ = gᵃᵇ mod p · security ≈ RSA-3072 ≈ ECC-256 ≈ 128 bits</div>`,
      diagram: {
        w: 1100, h: 200, title: 'Hybrid encryption in practice', desc: 'Public-key steps set up keys; symmetric AEAD protects data.',
        nodes: [['c', 20, 70, 180, 56, 'Certificate', 'server public key', 'blue'], ['k', 240, 20, 220, 56, 'Ephemeral DH / ML-KEM', 'shared secret', 'purple'], ['s', 240, 120, 220, 56, 'Signature', 'proves key ownership', 'amber'], ['d', 520, 70, 200, 56, 'Key derivation', 'session keys', 'slate'], ['a', 780, 70, 280, 56, 'AEAD (AES-GCM / ChaCha20)', 'bulk data', 'green']],
        edges: [['c', 's', 'verify'], ['k', 'd', 'secret'], ['s', 'd', 'authenticated'], ['d', 'a', 'keys']]
      },
      legend: [['purple', 'Key agreement'], ['green', 'Fast symmetric encryption']]
    },
    D: {
      intro: 'Build a toy RSA key from p = 47 and q = 59, encrypt 920 and decrypt it again. Then double the plaintext without knowing the key, which is why textbook RSA needs padding. Sign 1234 and watch a changed message fail verification. Then run Diffie–Hellman with p = 467 and see a man-in-the-middle sit between the two parties. The slider sets the message m.',
      whatif: 'Set m larger than n = 2773 (it cannot be: the slider stops at n − 1). Why must the message be smaller than n?',
      reality: 'Real RSA moduli have 2048–4096 bits; real DH uses 2048+-bit groups or, more commonly, the X25519 curve.'
    },
    E: [
      ['Key generation', 'Primes → n, φ, e, d.', 'Make a key pair.', 'n = 2773, φ = 2668, e = 17, d = 157', 'p, q, e', 'Public (n, e), private d', 'Encrypt.'],
      ['Encrypt / decrypt', 'mᵉ mod n, cᵈ mod n.', 'Confidentiality.', '920 → 948 → 920', 'm, keys', 'c, m', 'Malleability.'],
      ['Malleability', 'Multiply ciphertexts.', 'Why padding is required.', '948 · 2¹⁷ decrypts to 1840 = 2 · 920', 'c', 'Altered m', 'Sign.'],
      ['Sign / verify', 'hᵈ and sᵉ.', 'Authenticity.', 'sign(1234) = 726; verifies; 1235 fails', 'h, keys', 'Valid / invalid', 'DH.'],
      ['Diffie–Hellman', 'Exchange gᵃ, gᵇ.', 'Shared secret in public.', 'p = 467, g = 2: A = 224, B = 87 → K = 367', 'p, g, a, b', 'K', 'MITM.'],
      ['Man-in-the-middle', 'Attacker swaps keys.', 'Why authentication matters.', 'two different secrets; attacker relays both', 'Exchanged values', 'Compromise', 'Use.']
    ],
    F: [
      { term: 'Public / private key', alias: ['public key', 'private key', 'key pair', 'asymmetric key', 'asymmetric cryptography', 'public key cryptography'], def: 'A mathematically linked pair: one is shared, the other kept secret.', purpose: 'Encryption to a party and signatures by a party.', how: 'Generated together; private derived from secret trapdoor data.', example: '(n, e) = (2773, 17), d = 157.', related: 'RSA', deep: '<p>Knowing the public key must not reveal the private key; for RSA this relies on factoring n being hard.</p>' },
      { term: 'RSA', alias: ['rsa', 'rivest shamir adleman', 'rsa encryption', 'rsa signature'], def: 'Public-key system based on modular exponentiation with n = pq.', purpose: 'Encryption and signatures.', how: 'c = mᵉ mod n, m = cᵈ mod n.', example: '920 → 948 → 920.', related: 'OAEP / PSS', deep: '<p>Common public exponent 65537; 2048-bit moduli are the current minimum, 3072-bit for 128-bit security.</p>' },
      { term: 'OAEP / PSS padding', alias: ['oaep', 'pss', 'rsa padding', 'textbook rsa', 'pkcs1'], def: 'Randomised padding schemes for RSA encryption (OAEP) and signatures (PSS).', purpose: 'Remove determinism and malleability.', how: 'Mix the message with randomness and hashes before exponentiation.', example: 'Textbook RSA lets 948 · 2¹⁷ decrypt to 2 · 920.', related: 'RSA', deep: '<p>Older PKCS#1 v1.5 encryption padding enabled padding-oracle attacks; TLS 1.3 dropped RSA key transport entirely.</p>' },
      { term: 'Digital signature', alias: ['digital signature', 'signature', 'signing', 'ecdsa', 'ed25519', 'eddsa', 'verify signature'], def: 'A value only the private-key holder can create and anyone can verify.', purpose: 'Authenticity, integrity, non-repudiation.', how: 'Sign a hash of the message.', example: 'sign(1234) = 726; 1235 fails.', related: 'Certificate', deep: '<p>Ed25519 is deterministic and fast; ECDSA needs a fresh secret nonce per signature—reusing it leaks the private key.</p>' },
      { term: 'Diffie–Hellman', alias: ['diffie hellman', 'diffie-hellman', 'diffie–hellman', 'dh', 'ecdh', 'ecdhe', 'x25519', 'key exchange', 'key agreement'], def: 'Two parties derive gᵃᵇ from public gᵃ and gᵇ.', purpose: 'Shared secret over an open channel.', how: 'Exponentiate the other’s value with your secret.', example: 'p = 467: K = 367.', related: 'Forward secrecy', deep: '<p>ECDH on Curve25519 (X25519) is the most common form today.</p>' },
      { term: 'Forward secrecy', alias: ['forward secrecy', 'perfect forward secrecy', 'pfs', 'ephemeral keys', 'ephemeral'], def: 'Past sessions stay safe even if a long-term key later leaks.', purpose: 'Limit damage of key compromise.', how: 'Fresh DH keys per session, discarded afterwards.', example: 'TLS 1.3 handshakes always use ephemeral (EC)DHE.', related: 'Diffie–Hellman', deep: '<p>RSA key transport (encrypting the session key to the server’s long-term key) lacked forward secrecy.</p>' },
      { term: 'Post-quantum cryptography', alias: ['post quantum', 'post-quantum', 'pqc', 'ml-kem', 'kyber', 'ml-dsa', 'dilithium', 'slh-dsa', 'quantum safe'], def: 'Algorithms believed secure against quantum computers.', purpose: 'Replace RSA/ECC before large quantum computers exist.', how: 'Lattice and hash-based constructions (FIPS 203, 204, 205).', example: 'Hybrid X25519 + ML-KEM-768 in TLS.', related: 'Diffie–Hellman', deep: '<p>“Harvest now, decrypt later” attacks motivate early deployment for key exchange.</p>' }
    ],
    G: function () {
      const Q = VCS.sec, K = Q.RSA, m = 920, c = Q.rsaEnc(m), c2 = c * Q.rsaEnc(2) % K.n, s = Q.sign(1234), D = Q.dh(467, 153, 197);
      return {
        intro: 'Toy RSA with p = 47, q = 59, e = 17; message m = 920; signature on hash value 1234; Diffie–Hellman with p = 467, secrets a = 153, b = 197.',
        steps: [
          ['Key generation', `<div class="calc">n = 47 · 59 = ${K.n} · φ = 46 · 58 = ${K.phi} · d = 17⁻¹ mod ${K.phi} = <span class="hl">${K.d}</span> (check 17 · ${K.d} = ${17 * K.d} = ${Math.floor(17 * K.d / K.phi)} · ${K.phi} + 1)</div>`],
          ['Encrypt and decrypt', `<div class="calc">c = 920¹⁷ mod ${K.n} = <span class="hl">${c}</span> · c¹⁵⁷ mod ${K.n} = ${Q.rsaDec(c)}</div>`],
          ['Malleability', `<div class="calc">2¹⁷ mod ${K.n} = ${Q.rsaEnc(2)} · c′ = ${c} · ${Q.rsaEnc(2)} mod ${K.n} = ${c2} → decrypts to <span class="hl">${Q.rsaDec(c2)}</span> = 2 · 920</div>`],
          ['Sign and verify', `<div class="calc">s = 1234¹⁵⁷ mod ${K.n} = ${s} · s¹⁷ mod ${K.n} = ${Q.pw(s, 17, K.n)} ✔ · for 1235: ${Q.verify(1235, s) ? 'valid' : 'invalid'}</div>`],
          ['Diffie–Hellman', `<div class="calc">g = ${D.g} (a generator mod 467) · A = 2¹⁵³ mod 467 = ${D.A} · B = 2¹⁹⁷ mod 467 = ${D.B} · Bᵃ = ${D.kA}, Aᵇ = ${D.kB} → K = <span class="hl">${D.kA}</span></div>`],
          ['Man-in-the-middle', `<div class="calc">attacker uses its own secrets 101 and 59: shares ${Q.pw(D.A, 59, 467)} with Alice and ${Q.pw(D.B, 101, 467)} with Bob — different keys, both known to the attacker</div>`]
        ],
        result: `<p>d = ${K.d}; 920 ↔ ${c}; textbook RSA is malleable (${c2} → ${Q.rsaDec(c2)}); signature ${s} verifies only for 1234; DH secret ${D.kA}.</p>`,
        interpret: 'The maths works, but only padding, authentication of exchanged keys, and large parameters make it secure.',
        tryit: ['With n = 2773 and e = 17, encrypt m = 2.', `<div class="calc">2¹⁷ = 131 072 mod 2773 = <span class="hl">${Q.rsaEnc(2)}</span></div>`],
        verify: { d: K.d, c, back: Q.rsaDec(c), mall: Q.rsaDec(c2), sig: s, ok: Q.verify(1234, s), bad: Q.verify(1235, s), dh: [D.g, D.A, D.B, D.kA, D.kB] }
      };
    },
    H: {
      tables: [
        { title: 'Comparable strengths (NIST)', head: ['Security bits', 'Symmetric', 'RSA / DH modulus', 'Elliptic curve'], rows: [['112', '3DES (legacy)', '2048', '224'], ['128', 'AES-128', '3072', '256 (X25519, P-256)'], ['192', 'AES-192', '7680', '384'], ['256', 'AES-256', '15360', '512']] },
        { title: 'Algorithms in use', head: ['Job', 'Classical', 'Post-quantum'], rows: [['Key agreement', 'ECDHE (X25519), DH', 'ML-KEM (FIPS 203), often hybrid'], ['Signatures', 'Ed25519, ECDSA, RSA-PSS', 'ML-DSA (FIPS 204), SLH-DSA (FIPS 205)'], ['Encryption of small data', 'RSA-OAEP', 'KEM + AEAD']] }
      ],
      choose: { options: ['Ephemeral ECDH', 'Signature (Ed25519 / RSA-PSS)', 'RSA-OAEP', 'Hybrid PQ (X25519 + ML-KEM)'], questions: [['Do you need to prove who wrote something?', [0, 3, 0, 0], [1, 0, 1, 1], 'Signatures.'], ['Do you need a fresh shared session key with forward secrecy?', [3, 0, 0, 2], [0, 1, 1, 0], 'Ephemeral key agreement.'], ['Must the session stay secret against future quantum computers?', [0, 0, 0, 3], [2, 1, 1, 0], 'Harvest-now-decrypt-later.'], ['Must a legacy system encrypt a small key to a fixed RSA key?', [0, 0, 3, 0], [1, 1, 0, 1], 'Key wrapping.']] }
    },
    I: {
      adv: [['No pre-shared secret', 'Strangers can communicate securely.'], ['Signatures', 'Authenticity and non-repudiation.'], ['Scales', 'One public key serves everyone.'], ['Forward secrecy', 'With ephemeral DH.']],
      dis: [['Slow', 'Orders of magnitude slower than AES.'], ['Large keys (RSA)', 'Thousands of bits.'], ['Trust in public keys', 'Need certificates or another way to bind keys to identities.']],
      lim: [['Quantum threat', 'Shor’s algorithm breaks RSA/ECC.'], ['Padding pitfalls', 'Textbook use is insecure.'], ['Randomness', 'Bad randomness leaks keys (e.g. ECDSA nonces).']],
      apps: [['TLS and SSH', ''], ['Code signing', ''], ['Messaging', ''], ['Passkeys', '']]
    },
    J: {
      defs: [['Digital signature', `Value made with a ${kw('private key')}, verified with the public key.`], ['Forward secrecy', `Past sessions stay safe if long-term keys leak, via ${kw('ephemeral')} DH.`], ['Hybrid encryption', `Public-key key setup + ${kw('symmetric')} bulk encryption.`]],
      two: [['Why is textbook RSA insecure?', '<p>It is deterministic (equal messages give equal ciphertexts) and malleable (multiplying ciphertexts multiplies plaintexts).</p>'], ['How does a man-in-the-middle defeat plain DH?', '<p>The attacker runs separate exchanges with each side and relays traffic; signing the DH values prevents it.</p>'], ['Why use hybrid encryption?', '<p>Public-key operations are slow and limited in size; they set up a symmetric key that encrypts the data quickly.</p>']],
      five: [['Generate an RSA key with p = 47, q = 59, e = 17 and encrypt 920.', '<p>n = 2773, φ = 2668, d = 157 since 17 · 157 = 2669 ≡ 1. c = 920¹⁷ mod 2773 = 948; 948¹⁵⁷ mod 2773 = 920.</p>'], ['Run DH with p = 467, g = 2, a = 153, b = 197.', '<p>A = 224, B = 87, both sides compute K = 367.</p>']],
      ten: [['Explain RSA and Diffie–Hellman with a worked example, the role of padding and authentication, forward secrecy, key sizes, and the post-quantum transition.', '']],
      numerical: [['φ(n) for p = 11, q = 13?', '<div class="calc">10 · 12 = <span class="hl">120</span></div>'], ['d for e = 7, φ = 120?', '<div class="calc">7 · 103 = 721 = 6 · 120 + 1 → <span class="hl">103</span></div>'], ['DH: p = 23, g = 5, a = 4 → A?', '<div class="calc">5⁴ = 625 = 27 · 23 + 4 → <span class="hl">4</span></div>']],
      marks: '<ul class="mb-0"><li>RSA maths: 3.</li><li>Padding: 2.</li><li>DH + MITM: 3.</li><li>Key sizes, PQ: 2.</li></ul>',
      keywords: ['public key', 'private key', 'RSA', 'φ(n)', 'OAEP', 'PSS', 'signature', 'Diffie–Hellman', 'MITM', 'forward secrecy', 'ECC', 'ML-KEM']
    },
    K: [
      { t: 'mcq', q: 'Which key does a sender use to encrypt a message to Bob with RSA?', o: ['Bob’s public key', 'Bob’s private key', 'The sender’s private key', 'A key shared in advance'], a: 0, why: 'Only Bob’s private key decrypts.', no: [null, 'Nobody else has it.', 'That is for signing.', 'Not needed with public keys.'] },
      { t: 'tf', q: 'True or false: unauthenticated Diffie–Hellman is safe against an active man-in-the-middle.', a: false, why: 'The attacker can run two exchanges.' },
      { t: 'fill', q: 'Using fresh DH keys per session so past sessions stay secret after a key leak is called ____ secrecy.', a: ['forward', 'perfect forward'], why: 'Ephemeral keys.' },
      { t: 'num', q: 'With p = 5 and q = 11, what is φ(n)?', a: 40, tol: 0.001, why: '4 · 10.' },
      { t: 'mcq', q: 'Roughly what RSA modulus matches the security of a 256-bit elliptic curve?', o: ['3072 bits', '256 bits', '1024 bits', '15 360 bits'], a: 0, why: 'Both ≈ 128-bit security.', no: [null, 'Far too small for RSA.', 'Below today’s minimum.', 'Matches ~512-bit curves.'] },
      { t: 'order', q: 'Order RSA key generation.', o: ['Choose two large random primes p and q', 'Compute n = pq and φ = (p−1)(q−1)', 'Choose e coprime to φ (often 65537)', 'Compute d = e⁻¹ mod φ', 'Publish (n, e), keep d secret'], why: 'Key generation.' },
      { t: 'tf', q: 'True or false: a large quantum computer running Shor’s algorithm would break RSA and elliptic-curve cryptography.', a: true, why: 'It solves factoring and discrete logs efficiently.' },
      { t: 'match', q: 'Match the algorithm to its job.', o: [['X25519', 'Key agreement'], ['Ed25519', 'Signatures'], ['RSA-OAEP', 'Encrypting a small key'], ['ML-KEM', 'Post-quantum key encapsulation']], why: 'Roles.' },
      { t: 'scn', q: 'An app encrypts the same short status message (“OK”) with textbook RSA each time. An observer sees identical ciphertexts. What is wrong?', o: ['No randomised padding: use OAEP', 'The key is too long', 'RSA cannot encrypt text', 'The observer must have the private key'], a: 0, why: 'Deterministic encryption leaks equality.', no: [null, 'Key length is not the issue.', 'Text is encoded as numbers.', 'Equality leaks without any key.'] },
      { t: 'mcq', q: 'Why does TLS use AES-GCM for data after the handshake instead of RSA?', o: ['Symmetric ciphers are far faster for bulk data', 'RSA cannot be used with TLS', 'AES needs no keys', 'RSA is not secure at all'], a: 0, why: 'Hybrid encryption.', no: [null, 'RSA can sign in TLS.', 'It needs keys from the handshake.', 'With proper padding and size it is fine for small data.'] }
    ],
    L: { scenario: 'Explain how public-key cryptography lets two strangers communicate securely, using RSA and Diffie–Hellman examples.', model: '<p>“Each party has a key pair. Anyone can use the public key, but only the owner holds the private key. In RSA I pick primes p and q, here 47 and 59, so n = 2773. φ is 2668, e is 17, and d is the inverse of e mod φ, which is 157. Encrypting 920 gives 920<sup>17</sup> mod 2773 = 948, and raising 948 to the 157th power gives 920 back. Raising a hash to d gives a signature, which anyone can check with e. Textbook RSA is deterministic and malleable: multiplying 948 by 2<sup>17</sup> decrypts to 1840, twice the message. That is why real systems use OAEP and PSS padding. For session keys I use Diffie–Hellman: with p = 467 and g = 2 each side sends g to its secret power and both get 367. A man-in-the-middle could run two separate exchanges, so the exchanged values must be signed and backed by certificates. Fresh keys for each session give forward secrecy. The bulk data then goes over AES-GCM, and for the future we move to hybrid X25519 plus ML-KEM because of quantum computers.”</p>', checklist: ['Key pair idea', 'RSA example', 'Padding / malleability', 'DH example', 'MITM + authentication', 'Hybrid + post-quantum'] },
    M: {
      myths: [['You encrypt with your private key to keep data secret.', 'Encrypt to the recipient’s public key; private-key operations make signatures.', ''], ['RSA alone encrypts large files.', 'It encrypts only small values; use hybrid encryption.', ''], ['Diffie–Hellman authenticates the other party.', 'Plain DH has no authentication; MITM is possible.', ''], ['Bigger RSA keys stop quantum attacks.', 'Shor’s algorithm scales; post-quantum algorithms are needed.', ''], ['Textbook RSA is fine for short messages.', 'It is deterministic and malleable; use OAEP.', '']],
      sheet: { def: 'Key pairs: public encrypts/verifies, private decrypts/signs; DH agrees secrets.', flow: 'keys → certificate → ephemeral DH (signed) → session keys → AEAD data', points: ['RSA: d = e⁻¹ mod φ.', 'Pad: OAEP / PSS.', 'DH: K = gᵃᵇ.', 'Authenticate DH (MITM).', 'Ephemeral = forward secrecy.', 'ECC-256 ≈ RSA-3072; ML-KEM for PQ.'], keywords: ['RSA', 'signature', 'Diffie–Hellman', 'forward secrecy', 'ML-KEM'] }
    }
  });
})();
