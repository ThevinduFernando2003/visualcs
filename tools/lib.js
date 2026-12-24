/* Shared helpers for dev tools: load browser scripts into a Node sandbox. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const SITE = 'https://thevindufernando2003.github.io/visualcs/';

/** Minimal browser-like sandbox so registry/content/viz files can be evaluated. */
function sandbox() {
  const store = {};
  const noop = () => {};
  const el = () => ({ style: { setProperty: noop }, appendChild: noop, append: noop, prepend: noop, addEventListener: noop, setAttribute: noop, querySelector: () => null, querySelectorAll: () => [], classList: { add: noop, remove: noop, toggle: noop } });
  const win = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    matchMedia: () => ({ matches: false }),
    addEventListener: noop, dispatchEvent: noop, CustomEvent: function () {},
    devicePixelRatio: 1, innerWidth: 1200, innerHeight: 800
  };
  const doc = {
    currentScript: { src: 'file:///x/js/core.js' }, scripts: [], readyState: 'complete',
    documentElement: { setAttribute: noop, style: {}, lang: 'en' }, body: { dataset: {}, style: { setProperty: noop } },
    createElement: el, createElementNS: el, addEventListener: noop, getElementById: () => null, querySelector: () => null, querySelectorAll: () => []
  };
  win.window = win; win.document = doc;
  const ctx = vm.createContext(Object.assign(win, { console, Math, JSON, Date, Object, Array, Number, String, Set, Map, Promise, setTimeout, clearTimeout, URL, getComputedStyle: () => ({ getPropertyValue: () => '' }), performance: { now: () => 0 }, requestAnimationFrame: noop }));
  return ctx;
}

/** Evaluate a project file inside the sandbox. */
function run(ctx, rel) { vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel }); }

/** Load the registry (and core) and return window.VCS. */
function loadRegistry() {
  const ctx = sandbox();
  run(ctx, 'js/registry.js');
  run(ctx, 'js/core.js');
  return ctx.VCS;
}

/** Load registry + core + every available content file; returns {VCS, ctx}. */
function loadAll(withViz) {
  const ctx = sandbox();
  run(ctx, 'js/registry.js');
  run(ctx, 'js/core.js');
  run(ctx, 'js/algos.js');
  for (const f of ['js/codelab.js', 'js/codelab-graphs.js', 'js/codelab-draw.js', 'js/codelab-views.js']) run(ctx, f);
  for (const t of ctx.VCS.topics) {
    const c = `js/content/${t.id}.js`;
    if (fs.existsSync(path.join(ROOT, c))) run(ctx, c);
    if (withViz) { const v = `js/viz/${t.id}.js`; if (fs.existsSync(path.join(ROOT, v))) run(ctx, v); }
  }
  return { VCS: ctx.VCS, ctx };
}

module.exports = { ROOT, SITE, sandbox, run, loadRegistry, loadAll };
