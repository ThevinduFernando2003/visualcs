/* VisualCS simulation — Dockerfile → layers → registry → containers, cache on rebuild, VM comparison */
(function () {
  const VCS = window.VCS;
  const spec = {
    w: 1100, h: 480, title: 'Docker build, ship and run simulation', desc: 'A Dockerfile is built into image layers on a laptop, pushed to a registry, pulled on a server and run as two containers with writable layers isolated by namespaces and cgroups.',
    groups: [[10, 10, 520, 460, 'Developer laptop', 'amber'], [790, 10, 300, 460, 'Production server', 'blue']],
    nodes: [
      ['df', 25, 45, 230, 200, 'Dockerfile', '', 'amber', { d: 'FROM python:3.12-slim · WORKDIR · COPY requirements.txt · RUN pip install · COPY . . · CMD' }],
      ['img', 285, 45, 230, 300, 'Image myshop:1.0', 'read-only layers', 'purple', { d: 'Each instruction produced one layer.' }],
      ['code', 25, 290, 230, 70, 'Source code', 'app.py edited', 'slate'],
      ['reg', 555, 160, 210, 120, 'Registry', 'ghcr.io/myshop', 'teal', { d: 'Stores layers by content digest.' }],
      ['simg', 805, 45, 270, 130, 'Pulled image', 'layers on server', 'purple'],
      ['c1', 805, 200, 130, 140, 'Container 1', ':8001', 'green'],
      ['c2', 945, 200, 130, 140, 'Container 2', ':8002', 'green'],
      ['k', 805, 370, 270, 80, 'Host Linux kernel', 'namespaces · cgroups', 'red']
    ],
    edges: [['df', 'img', 'docker build'], ['code', 'img', ''], ['img', 'reg', 'push'], ['reg', 'simg', 'pull'], ['simg', 'c1', ''], ['simg', 'c2', ''], ['c1', 'k', '', { dash: true }], ['c2', 'k', '', { dash: true }]]
  };
  const L = ['base 125MB', 'workdir 0B', 'reqs 1KB', 'pip 25MB', 'code 2MB'];
  const steps = [
    { s: 0, t: 'The Dockerfile', x: 'Six instructions describe the environment. Dependencies are copied and installed <b>before</b> the source code — this order matters for caching.', a: ['df'], c: { df: ['FROM', 'WORKDIR', 'COPY req', 'RUN pip', 'COPY .', 'CMD'] } },
    { s: 1, t: 'Build: base image layers', x: '<code>FROM python:3.12-slim</code> pulls the base layers (Debian slim + Python): ≈125 MB, read-only.', a: ['df', 'img'], p: [['df', 'img', 'FROM', 'amber']], c: { img: ['*base 125MB'] } },
    { s: 1, t: 'Build: dependencies layer', x: '<code>COPY requirements.txt</code> then <code>RUN pip install</code> produce two more layers (≈25 MB). This is the slow step (~40 s).', a: ['df', 'img'], p: [['df', 'img', 'RUN pip', 'amber']], c: { img: ['base 125MB', 'workdir 0B', '*reqs 1KB', '*pip 25MB'] } },
    { s: 1, t: 'Build: code layer and metadata', x: '<code>COPY . .</code> adds the app code (2 MB); CMD records the start command as metadata. Image <code>myshop:1.0</code> ≈ 152 MB.', a: ['code', 'img'], p: [['code', 'img', 'COPY .', 'slate']], c: { img: L.map((x, i) => (i === 4 ? '*' + x : x)) }, n: { img: '≈152 MB total' } },
    { s: 2, t: 'Push to the registry', x: 'Layers are uploaded and addressed by content digest (sha256). The registry now holds myshop:1.0.', a: ['img', 'reg'], p: [['img', 'reg', '5 layers', 'purple']], c: { reg: ['*myshop:1.0'] } },
    { s: 2, t: 'Pull on the production server', x: 'The server downloads the layers it does not have yet (the base layer may already be cached from other Python apps).', a: ['reg', 'simg'], p: [['reg', 'simg', 'layers', 'teal']], c: { simg: ['base', 'deps', 'code'] } },
    { s: 3, t: 'docker run → container 1', x: 'A thin <b>writable layer</b> is placed on top of the read-only image, new namespaces (PID, network, mount…) and cgroup limits (512 MB, 1 CPU) are created, and <code>python app.py</code> starts as PID 1 inside the container.', a: ['simg', 'c1', 'k'], p: [['simg', 'c1', 'run', 'green']], c: { c1: ['*rw layer', 'PID 1'] }, n: { k: 'ns: pid,net,mnt · cg: 512MB' } },
    { s: 4, t: 'A second container from the same image', x: 'Container 2 shares every image layer with container 1 (stored once) but has its own writable layer, process tree and network port. Starting it takes under a second.', a: ['simg', 'c2', 'k'], p: [['simg', 'c2', 'run', 'green']], c: { c2: ['*rw layer', 'PID 1'] } },
    { s: 4, t: 'Containers vs VMs on this host', x: 'Two containers ≈ 152 MB image (shared) + a few MB each, start in ~1 s. Two VMs would each need a full guest OS (~2 GB) and ~30–60 s to boot — but would not share the kernel, so isolation is stronger.', a: ['c1', 'c2', 'k'] }
  ];
  const rebuild = [
    { s: 1, t: 'Edit code & rebuild', x: 'app.py changes; requirements.txt does not. Docker re-checks each instruction: FROM, WORKDIR, COPY requirements.txt and RUN pip are <b>cache hits</b>.', a: ['code', 'img'], c: { img: ['base ✓cache', 'workdir ✓cache', 'reqs ✓cache', 'pip ✓cache', '!code rebuild'] } },
    { s: 1, t: 'Only the code layer is rebuilt', x: 'Rebuild takes ~2 s instead of ~56 s. Pushing v1.1 uploads just the 2 MB code layer; servers pull only that layer.', a: ['img', 'reg'], p: [['img', 'reg', '2MB layer', 'purple']], c: { img: ['base', 'workdir', 'reqs', 'pip', '*code v1.1'], reg: ['myshop:1.0', '*myshop:1.1'] } }
  ];
  VCS.defineSim('docker', VCS.flowSim(spec, steps.concat(rebuild), {
    tools(kit) {
      kit.caption('What if…');
      kit.button('✏ Edit code & rebuild', () => { kit.goTo(steps.length); kit.stepper.play(); }, 'btn-primary');
    }
  }));
})();
