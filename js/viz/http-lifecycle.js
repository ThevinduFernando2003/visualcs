/* VisualCS simulation — one HTTPS request hop by hop with messages and a latency budget */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 470, title: 'HTTPS request simulation', desc: 'Browser, DNS resolver and DNS hierarchy, load balancer, app server, cache and database exchange messages to serve one page.',
    groups: [[700, 150, 390, 310, 'shop.example.com data centre', 'p']],
    nodes: [
      ['br', 20, 170, 190, 130, 'Browser', 'chrome · cache', 'blue', { d: 'Parses the URL, caches DNS and HTTP responses, renders the page.' }],
      ['res', 270, 30, 170, 70, 'Recursive resolver', '1.1.1.1', 'amber', { d: 'Does the DNS legwork and caches answers.' }],
      ['root', 500, 10, 170, 44, 'Root server', '', 'slate'], ['tld', 500, 62, 170, 44, '.com TLD server', '', 'slate'], ['auth', 500, 114, 170, 44, 'Authoritative DNS', 'example.com zone', 'slate'],
      ['lb', 720, 190, 160, 80, 'Load balancer', ':443 · TLS', 'purple', { d: 'Terminates TLS, picks a healthy app server.' }],
      ['app', 720, 330, 160, 100, 'App server', 'products handler', 'p', { d: 'Runs the code for GET /products?id=7.' }],
      ['cache', 920, 190, 150, 80, 'Cache', 'Redis', 'red'], ['db', 920, 330, 150, 100, 'Database', 'PostgreSQL', 'green'],
      ['scr', 260, 330, 400, 110, 'Screen', 'rendering pipeline', 'cyan', { d: 'DOM → CSSOM → render tree → layout → paint.' }]
    ],
    edges: [['br', 'res', ''], ['res', 'root', ''], ['res', 'tld', ''], ['res', 'auth', ''], ['br', 'lb', '', { via: [[460, 230]] }], ['lb', 'app', ''], ['app', 'cache', ''], ['app', 'db', ''], ['br', 'scr', '']]
  };
  const base = (ms, total) => ({ n: { br: `+${ms} ms · total ${total} ms` } });
  const steps = [
    { s: 0, t: 'Parse the URL and check caches', x: 'https = scheme (port 443), shop.example.com = host, /products = path, id=7 = query. No cached DNS entry or page, so we go to the network.', a: ['br'], c: { br: ['https', 'host', '/path', '?id=7'] }, ...base(0, 0) },
    { s: 1, t: 'DNS: ask the recursive resolver', x: '“What is the IP of shop.example.com?” The resolver has no cached answer either.', a: ['br', 'res'], p: [['br', 'res', 'A? shop.example.com', 'amber']], ...base(5, 5) },
    { s: 1, t: 'Root → TLD → authoritative', x: 'Root: “ask the .com servers”. TLD: “ask example.com’s name servers”. Authoritative: “93.184.216.34, TTL 300 s”.', a: ['res', 'root', 'tld', 'auth'], p: [['res', 'root', '?', 'slate'], ['res', 'tld', '?', 'slate'], ['res', 'auth', '?', 'slate'], ['auth', 'res', '93.184.216.34', 'green']], n: { res: 'cached for 300 s', br: '+75 ms · total 80 ms' } },
    { s: 1, t: 'Resolver answers the browser', x: 'The browser now knows where to connect and caches the answer too.', a: ['res', 'br'], p: [['res', 'br', '93.184.216.34', 'amber']], c: { br: ['IP ✓'] } },
    { s: 2, t: 'TCP three-way handshake', x: 'SYN (seq = x) → SYN-ACK (seq = y, ack = x+1) → ACK. One round trip (60 ms) before any data.', a: ['br', 'lb'], p: [['br', 'lb', 'SYN', 'slate'], ['lb', 'br', 'SYN-ACK', 'slate'], ['br', 'lb', 'ACK', 'slate']], n: { br: '+60 ms · total 140 ms', lb: 'connection open' } },
    { s: 3, t: 'TLS 1.3 handshake', x: 'ClientHello (supported ciphers, key share) → ServerHello + certificate for shop.example.com + Finished. The browser verifies the certificate chain to a trusted CA and both derive session keys.', a: ['br', 'lb'], p: [['br', 'lb', 'ClientHello', 'purple'], ['lb', 'br', 'ServerHello+cert', 'purple']], c: { br: ['IP ✓', '🔒 keys'] }, n: { br: '+60 ms · total 200 ms', lb: 'TLS session ready' } },
    { s: 4, t: 'HTTP request', x: '<code>GET /products?id=7 HTTP/2</code> with headers (Host, Accept, Cookie) — encrypted inside TLS.', a: ['br', 'lb', 'app'], p: [['br', 'lb', 'GET /products?id=7', 'p'], ['lb', 'app', 'forward', 'purple']] },
    { s: 4, t: 'Server processing', x: 'The app checks Redis (miss), queries PostgreSQL for product 7 (20 ms), renders HTML (15 ms) and stores the result in cache.', a: ['app', 'cache', 'db'], p: [['app', 'cache', 'GET p:7 (miss)', 'red'], ['app', 'db', 'SELECT … WHERE id=7', 'green'], ['db', 'app', '1 row', 'green']], n: { app: 'DB 20 ms + render 15 ms' } },
    { s: 5, t: 'HTTP response', x: '<code>HTTP/2 200</code> · content-type: text/html · cache-control: max-age=60 · body = HTML. First byte arrives 295 ms after pressing Enter.', a: ['app', 'lb', 'br'], p: [['app', 'lb', '200 OK', 'green'], ['lb', 'br', '200 + HTML', 'green']], c: { br: ['IP ✓', '🔒 keys', '200 ✓'] }, n: { br: '+95 ms · total 295 ms (TTFB)' } },
    { s: 6, t: 'Rendering', x: 'HTML → DOM; CSS → CSSOM; render tree → layout → paint. Images and scripts are fetched in parallel over the same connection.', a: ['br', 'scr'], p: [['br', 'scr', 'pixels', 'cyan']], c: { scr: ['*DOM', '*CSSOM', '*layout', '*paint'] } }
  ];
  const codes = {
    301: [{ s: 5, t: 'What if: 301 Moved Permanently', x: 'The server replies <code>301</code> with <code>Location: https://www.example.com/products?id=7</code>. The browser must start again for the new host — extra DNS, TCP and TLS round trips.', a: ['lb', 'br'], p: [['lb', 'br', '301 → Location', 'amber']], c: { br: ['IP ✓', '🔒 keys', '301 ↻'] } }],
    404: [{ s: 5, t: 'What if: 404 Not Found', x: 'Everything worked (DNS, TCP, TLS, server) but no route/resource matches the path — a client error. The server still returns a 404 page.', a: ['app', 'lb', 'br'], p: [['app', 'lb', '404', 'amber'], ['lb', 'br', '404 page', 'amber']], c: { br: ['IP ✓', '🔒 keys', '!404'] } }],
    500: [{ s: 5, t: 'What if: 500 Internal Server Error', x: 'The database query throws (e.g. connection pool exhausted) and the app returns 500 — a server-side error. Check app logs, not DNS or the browser.', a: ['app', 'db', 'br'], c: { db: ['!timeout'], br: ['IP ✓', '🔒 keys', '!500'] }, p: [['app', 'br', '500', 'red']] }]
  };
  VCS.defineSim('http-lifecycle', function (kit) {
    const api = VCS.flowSim(spec, steps.slice(), {
      tools(k, flow, a) {
        k.caption('Status codes');
        [301, 404, 500].forEach(code => k.button(String(code), () => { a.frames = steps.slice(0, 8).concat(codes[code]); k.setFrames(a.frames); k.goTo(8); }));
        k.button('↺ Happy path (200)', () => { a.frames = steps.slice(); k.setFrames(a.frames); k.goTo(8); });
      }
    })(kit);
    return api;
  });
})();
