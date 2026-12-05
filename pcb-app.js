// U 28 — PCB page controller.
// Data:   ./pcb-data.js   { PCB_SPEC, NETS, COMPONENTS, KEEPOUTS, TRACES, VIAS, TEST_POINTS, SCHEMATIC_SUBCIRCUITS }
// Viewer: ./pcb-viewer.js createPcbViewer(container, pcbData, { view, showSilk, showKeepouts, onSelect, onCursorMove })
//         -> { setView, setShowSilk, setShowKeepouts, selectComponent, selectNet, clearSelection,
//              zoomBy, resetZoom, resize, destroy }
//         onSelect({ type: 'component' | 'net' | 'testpoint' | null, component, net, testPoint })
//         onCursorMove({ xMm, yMm, inside })

import * as PCB from './pcb-data.js';

const { PCB_SPEC, NETS, COMPONENTS, KEEPOUTS, TRACES, VIAS, TEST_POINTS, SCHEMATIC_SUBCIRCUITS } = PCB;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const VIEWS = ['both', 'front', 'back'];
const KEY_NETS = [
  'VBUS_5V', 'VBAT', 'RF_VDD', 'RF_INHIBIT', '3V3', 'GATE_1MHZ', 'SW_NODE', 'PZT_HV',
  'I_SENSE', 'NTC_SENSE', 'I2C_SDA', 'I2C_SCL', 'ENC_A', 'LED_RING', 'GND',
];

// ── indexes ─────────────────────────────────────────────────
const NET_BY_ID = new Map(NETS.map((n) => [n.id, n]));
const COMP_BY_REF = new Map(COMPONENTS.map((c) => [c.ref, c]));
const TP_BY_REF = new Map(TEST_POINTS.map((t) => [t.ref, t]));

const isNc = (id) => /^NC_/.test(id);
const compNets = (c) => [...new Set((c.pads || []).map((p) => p.net).filter((n) => n && !isNc(n)))];

// net -> components that touch it
const NET_COMPS = new Map();
for (const c of COMPONENTS) {
  for (const n of compNets(c)) {
    if (!NET_COMPS.has(n)) NET_COMPS.set(n, []);
    NET_COMPS.get(n).push(c.ref);
  }
}
const NET_TRACES = new Map();
for (const t of TRACES) NET_TRACES.set(t.net, (NET_TRACES.get(t.net) || 0) + 1);
const NET_VIAS = new Map();
for (const v of VIAS) NET_VIAS.set(v.net, (NET_VIAS.get(v.net) || 0) + 1);
const NET_TPS = new Map();
for (const t of TEST_POINTS) {
  if (!NET_TPS.has(t.net)) NET_TPS.set(t.net, []);
  NET_TPS.get(t.net).push(t.ref);
}

const isActive = (c) => /^(U|Q|D)\d/.test(c.ref);

// ── state ───────────────────────────────────────────────────
const state = {
  view: 'both',
  showSilk: true,
  showKeepouts: false,
  filter: 'all',
  sel: { type: null, ref: null, net: null },
};
let viewer = null;
let viewerFailed = false;
let pendingTp = null; // TP clicked in the table; resolved when the viewer echoes the net selection

const els = {
  stage: $('#pcb-stage'),
  canvas: $('#pcb-canvas'),
  fallback: $('#pcb-fallback'),
  viewBtns: $$('[data-view]'),
  silk: $('#btn-silk'),
  keepouts: $('#btn-keepouts'),
  zoomIn: $('#btn-zoom-in'),
  zoomOut: $('#btn-zoom-out'),
  fit: $('#btn-fit'),
  cursor: $('#pcb-cursor'),
  x: $('#pcb-x'),
  y: $('#pcb-y'),
  viewLabel: $('#pcb-view-label'),
  inspector: $('#pcb-inspector'),
  netbar: $('#pcb-netbar'),
  schem: $('#pcb-schematics'),
  spec: $('#pcb-spec'),
  boardId: $('#pcb-board-id'),
  boardMeta: $('#pcb-board-meta'),
  filterBtns: $$('[data-filter]'),
  manifest: $('#manifest-body'),
  manifestCount: $('#manifest-count'),
  tpBody: $('#tp-body'),
};

// ── helpers ─────────────────────────────────────────────────
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ESC[ch]);
const signed = (n, digits = 2, pad = 0) => {
  const v = Number.isFinite(n) ? n : 0;
  const s = v < 0 ? '−' : '+';
  const [i, f] = Math.abs(v).toFixed(digits).split('.');
  return `${s}${i.padStart(pad, '0')}${f !== undefined ? '.' + f : ''}`;
};
const xy = (x, y) => `${signed(x, 2)}, ${signed(y, 2)}`;
const sideLabel = (s) => (s === 'back' ? 'B' : 'F');
const netChip = (id) =>
  `<button type="button" class="chip" data-net="${esc(id)}" title="${esc(NET_BY_ID.get(id)?.label || id)}">${esc(id)}</button>`;

function setToggle(btn, on) {
  btn.setAttribute('aria-pressed', String(on));
  const s = btn.querySelector('.ctl__state');
  if (s) s.textContent = on ? '[ON]' : '[OFF]';
}

// ── static content from data ────────────────────────────────
function renderSpec() {
  const s = PCB_SPEC;
  const realNets = NETS.filter((n) => !isNc(n.id)).length;
  els.boardId.textContent = `PCB · ${s.rev}`;
  els.boardMeta.textContent =
    `Ø${s.diameterMm} mm · ${COMPONENTS.length} parts · ${TRACES.length} traces · ${VIAS.length} vias · 0 DRC violations`;
  const rows = [
    ['Board', `${s.boardId} · ${s.rev} · Ø${s.diameterMm.toFixed(1)} mm round (r ${s.radiusMm.toFixed(1)})`],
    ['Stack-up', `${s.layers} layers · ${s.thicknessMm} mm FR-4 · ${s.copperOz} oz Cu · ${s.finish}`],
    ['Rules', `${s.minTraceMm} / ${s.minSpaceMm} mm trace / space · ${s.viaDrillMm} / ${s.viaAnnularMm} mm via drill / pad`],
    ['Housing', `Board Ø${s.diameterMm.toFixed(1)} inside the r ${s.housingRadiusMm.toFixed(1)} mm head band`],
    ['Content', `${COMPONENTS.length} parts · ${TRACES.length} traces · ${VIAS.length} vias · ${TEST_POINTS.length} test points`],
    ['Nets', `${realNets} routed nets · ${KEEPOUTS.length} keep-out zones · ${SCHEMATIC_SUBCIRCUITS.length} sub-circuits`],
    ['Placement', `${COMPONENTS.filter((c) => c.side === 'front').length} front · ${COMPONENTS.filter((c) => c.side === 'back').length} back`],
    ['DRC', '<strong>0 violations</strong>'],
  ];
  els.spec.innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${k === 'DRC' ? v : esc(v)}</dd></div>`).join('');
}

function linkNetsInDiagram(text) {
  // Wrap known net identifiers in the escaped diagram with clickable spans.
  const ids = NETS.map((n) => n.id).filter((id) => !isNc(id) && id.length > 2).sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?<![A-Za-z0-9_])(${ids.map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9_])`, 'g');
  return esc(text).replace(re, (m) => `<span class="nlink" data-net="${m}" role="button" tabindex="0">${m}</span>`);
}

function renderSchematics() {
  els.schem.innerHTML = SCHEMATIC_SUBCIRCUITS.map((s, i) => `
    <figure class="schem__fig" id="schem-${esc(s.id)}" aria-labelledby="schem-t-${esc(s.id)}">
      <figcaption>FIG. 2${String.fromCharCode(97 + i)} · BLOCK ${esc(s.id)}</figcaption>
      <h3 class="schem__title" id="schem-t-${esc(s.id)}">${esc(s.title)}</h3>
      <pre class="diagram">${linkNetsInDiagram(String(s.diagram).replace(/\s+$/, ''))}</pre>
      ${s.notes ? `<p class="schem__notes">${esc(s.notes)}</p>` : ''}
    </figure>`).join('');
}

function renderNetbar() {
  els.netbar.innerHTML =
    `<button type="button" class="chip" data-net="" aria-pressed="true">ALL</button>` +
    KEY_NETS.filter((id) => NET_BY_ID.has(id)).map((id) =>
      `<button type="button" class="chip" data-net="${esc(id)}" aria-pressed="false" title="${esc(NET_BY_ID.get(id).label)}">${esc(id)}</button>`
    ).join('');
}

function renderManifest() {
  const list = COMPONENTS.filter((c) =>
    state.filter === 'all' ? true :
    state.filter === 'active' ? isActive(c) :
    c.side === state.filter);
  els.manifest.innerHTML = list.map((c) => `
    <tr data-ref="${esc(c.ref)}" tabindex="0" aria-selected="${state.sel.ref === c.ref}">
      <td class="ref">${esc(c.ref)}</td>
      <td>${esc(c.mpn)}</td>
      <td>${esc(c.value)}</td>
      <td>${esc(c.footprint)}</td>
      <td class="side side--${esc(c.side)}">${sideLabel(c.side)}</td>
      <td class="num">${xy(c.x, c.y)}</td>
      <td class="notes">${esc(c.notes)}</td>
    </tr>`).join('');
  els.manifestCount.textContent = `${list.length} / ${COMPONENTS.length} PARTS`;
  for (const b of els.filterBtns) b.setAttribute('aria-pressed', String(b.dataset.filter === state.filter));
  syncRowHighlight();
}

function renderTestPoints() {
  els.tpBody.innerHTML = TEST_POINTS.map((t) => `
    <tr data-tp="${esc(t.ref)}" tabindex="0" aria-selected="false">
      <td class="ref">${esc(t.ref)}</td>
      <td>${netChip(t.net)}</td>
      <td class="side side--${esc(t.side)}">${sideLabel(t.side)}</td>
      <td class="num">${xy(t.x, t.y)}</td>
      <td>${esc(t.expected)}</td>
      <td class="notes">${esc(t.notes)}</td>
    </tr>`).join('');
}

// ── inspector ───────────────────────────────────────────────
const HINT = 'CLICK ANY PART, PAD, TRACE OR TEST POINT · SCROLL TO ZOOM · DRAG TO PAN';
const EMPTY = `<p class="inspector__hint"><span class="inspector__empty">SELECT A COMPONENT</span><span class="label">${HINT}</span></p>`;

// Hairline-divided inspector cells: label over value.
function inspectorRow(k, v, raw = false, wide = false) {
  return `<div class="icell${wide ? ' icell--wide' : ''}"><dt class="label">${esc(k)}</dt><dd>${raw ? v : esc(v)}</dd></div>`;
}

function renderInspector() {
  const { type } = state.sel;
  let html = '';
  if (type === 'component') {
    const c = COMP_BY_REF.get(state.sel.ref);
    if (c) {
      const nets = compNets(c);
      html = `
        <div class="inspector__head">
          <span class="inspector__kind label">PART</span>
          <span class="inspector__id">${esc(c.ref)}</span>
          <span class="inspector__sub">${esc(c.value)}</span>
          <span class="inspector__side label side--${esc(c.side)}">${c.side === 'back' ? 'B.CU' : 'F.CU'}</span>
        </div>
        <dl class="icells">
          ${inspectorRow('MPN', c.mpn)}
          ${inspectorRow('Package', c.footprint)}
          ${inspectorRow('Subsystem', c.subsystem)}
          ${inspectorRow('X, Y', `(${xy(c.x, c.y)}) mm${c.rotDeg ? ` · ${c.rotDeg}°` : ''}`)}
          ${inspectorRow('Nets', nets.length ? `<span class="chips">${nets.map(netChip).join('')}</span>` : '—', true, true)}
          ${inspectorRow('Notes', c.notes || c.spec || '—', false, true)}
        </dl>`;
    }
  } else if (type === 'net' || type === 'testpoint') {
    const n = NET_BY_ID.get(state.sel.net);
    const tp = type === 'testpoint' ? TP_BY_REF.get(state.sel.ref) : null;
    const comps = NET_COMPS.get(state.sel.net) || [];
    const tps = NET_TPS.get(state.sel.net) || [];
    const refBtn = (r) => `<button type="button" class="chip chip--ref" data-ref="${esc(r)}">${esc(r)}</button>`;
    html = `
      <div class="inspector__head">
        <span class="inspector__kind label">${tp ? 'TEST POINT' : 'NET'}</span>
        <span class="inspector__id">${esc(tp ? tp.ref : state.sel.net)}</span>
        <span class="inspector__sub">${esc(tp ? state.sel.net : n?.label || '')}</span>
        ${tp ? `<span class="inspector__side label side--${esc(tp.side)}">${tp.side === 'back' ? 'B.CU' : 'F.CU'}</span>` : ''}
      </div>
      <dl class="icells">
        ${tp ? inspectorRow('X, Y', `(${xy(tp.x, tp.y)}) mm · Ø${tp.diameterMm} mm pad`) : ''}
        ${tp ? inspectorRow('Expected', tp.expected) : ''}
        ${n ? inspectorRow('Net', `${n.label} · ${n.group}`) : ''}
        ${n ? inspectorRow('Level', n.voltage) : ''}
        ${inspectorRow('Copper', `${NET_TRACES.get(state.sel.net) || 0} traces · ${NET_VIAS.get(state.sel.net) || 0} vias · ${comps.length} parts${tps.length ? ` · ${tps.join(', ')}` : ''}`)}
        ${comps.length ? inspectorRow('Parts', `<span class="chips">${comps.slice(0, 40).map(refBtn).join('')}${comps.length > 40 ? `<span class="more">+${comps.length - 40}</span>` : ''}</span>`, true, true) : ''}
        ${inspectorRow('Notes', (tp ? tp.notes : '') || n?.notes || '—', false, true)}
      </dl>`;
  }
  els.inspector.innerHTML = html || EMPTY;
  els.inspector.classList.toggle('is-empty', !html);
}

// ── selection sync ──────────────────────────────────────────
function syncRowHighlight({ scroll = false } = {}) {
  for (const tr of els.manifest.querySelectorAll('tr')) {
    const on = state.sel.type === 'component' && tr.dataset.ref === state.sel.ref;
    tr.setAttribute('aria-selected', String(on));
    if (on && scroll) {
      const wrap = tr.closest('.tbl-wrap--scroll');
      if (wrap) {
        const top = tr.offsetTop - wrap.clientHeight / 2 + tr.offsetHeight / 2;
        wrap.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }
  }
  for (const tr of els.tpBody.querySelectorAll('tr')) {
    const on = state.sel.type === 'testpoint' && tr.dataset.tp === state.sel.ref;
    tr.setAttribute('aria-selected', String(on));
  }
  const activeNet = state.sel.type === 'net' || state.sel.type === 'testpoint' ? state.sel.net : null;
  for (const b of els.netbar.querySelectorAll('[data-net]')) {
    b.setAttribute('aria-pressed', String(activeNet ? b.dataset.net === activeNet : b.dataset.net === ''));
  }
}

function applySelection(sel, opts = {}) {
  state.sel = sel;
  renderInspector();
  syncRowHighlight(opts);
}

function netIdOf(net) {
  if (!net) return null;
  return typeof net === 'string' ? net : net.id ?? null;
}

// Viewer → page
function onSelect(sel) {
  if (!sel || !sel.type) {
    pendingTp = null;
    applySelection({ type: null, ref: null, net: null });
    return;
  }
  if (sel.type === 'component') {
    pendingTp = null;
    const ref = sel.component?.ref ?? sel.component;
    applySelection({ type: 'component', ref, net: null }, { scroll: true });
  } else if (sel.type === 'testpoint') {
    pendingTp = null;
    const ref = sel.testPoint?.ref ?? sel.testPoint;
    const net = netIdOf(sel.net) ?? TP_BY_REF.get(ref)?.net ?? null;
    applySelection({ type: 'testpoint', ref, net });
  } else if (sel.type === 'net') {
    const net = netIdOf(sel.net);
    if (pendingTp && pendingTp.net === net) {
      applySelection({ type: 'testpoint', ref: pendingTp.ref, net });
    } else {
      pendingTp = null;
      applySelection({ type: 'net', ref: null, net });
    }
  }
}

function onCursorMove({ xMm, yMm, inside } = {}) {
  els.x.textContent = `${signed(xMm, 1, 2)} mm`;
  els.y.textContent = `${signed(yMm, 1, 2)} mm`;
  els.cursor.dataset.inside = String(!!inside);
}

// Page → viewer (local state updates immediately; the viewer's onSelect echo is idempotent)
const actions = {
  selectComponent(ref, { reveal = false } = {}) {
    if (!COMP_BY_REF.has(ref)) return;
    pendingTp = null;
    applySelection({ type: 'component', ref, net: null });
    viewer?.selectComponent(ref);
    if (reveal) revealStage();
  },
  selectNet(id, { reveal = false } = {}) {
    if (!id) return actions.clear();
    pendingTp = null;
    applySelection({ type: 'net', ref: null, net: id });
    viewer?.selectNet(id);
    if (reveal) revealStage();
  },
  selectTestPoint(ref, { reveal = false } = {}) {
    const tp = TP_BY_REF.get(ref);
    if (!tp) return;
    pendingTp = { ref, net: tp.net };
    applySelection({ type: 'testpoint', ref, net: tp.net });
    viewer?.selectNet(tp.net);
    if (reveal) revealStage();
  },
  clear() {
    pendingTp = null;
    applySelection({ type: null, ref: null, net: null });
    viewer?.clearSelection();
  },
  view(v) {
    if (!VIEWS.includes(v)) return;
    state.view = v;
    viewer?.setView(v);
    renderControls();
  },
  silk(on = !state.showSilk) {
    state.showSilk = on;
    viewer?.setShowSilk(on);
    renderControls();
  },
  keepouts(on = !state.showKeepouts) {
    state.showKeepouts = on;
    viewer?.setShowKeepouts(on);
    renderControls();
  },
  zoom(f) { viewer?.zoomBy(f); },
  fit() { viewer?.resetZoom(); },
};

function revealStage() {
  const r = els.stage.getBoundingClientRect();
  const visible = r.top >= 0 && r.bottom <= (innerHeight || document.documentElement.clientHeight);
  if (!visible) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
}

function renderControls() {
  for (const b of els.viewBtns) b.setAttribute('aria-pressed', String(b.dataset.view === state.view));
  setToggle(els.silk, state.showSilk);
  setToggle(els.keepouts, state.showKeepouts);
  els.viewLabel.textContent = state.view.toUpperCase();
}

// ── events ──────────────────────────────────────────────────
function bind() {
  for (const b of els.viewBtns) b.addEventListener('click', () => actions.view(b.dataset.view));
  els.silk.addEventListener('click', () => actions.silk());
  els.keepouts.addEventListener('click', () => actions.keepouts());
  els.zoomIn.addEventListener('click', () => actions.zoom(1.25));
  els.zoomOut.addEventListener('click', () => actions.zoom(0.8));
  els.fit.addEventListener('click', () => actions.fit());

  for (const b of els.filterBtns) {
    b.addEventListener('click', () => { state.filter = b.dataset.filter; renderManifest(); });
  }

  // Delegated clicks: net chips, ref chips, diagram net links, table rows.
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const netEl = t.closest('[data-net]');
    if (netEl && !t.closest('#pcb-stage')) {
      const inStageArea = !!netEl.closest('.deck--pcb, .chamber--pcb');
      return actions.selectNet(netEl.dataset.net, { reveal: !inStageArea });
    }
    const refEl = t.closest('.chip--ref[data-ref]');
    if (refEl) return actions.selectComponent(refEl.dataset.ref);
    const row = t.closest('#manifest-body tr[data-ref]');
    if (row) return actions.selectComponent(row.dataset.ref, { reveal: true });
    const tpRow = t.closest('#tp-body tr[data-tp]');
    if (tpRow) return actions.selectTestPoint(tpRow.dataset.tp, { reveal: true });
  });

  // Keyboard activation for rows and diagram net links.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.matches('#manifest-body tr[data-ref]')) { e.preventDefault(); actions.selectComponent(t.dataset.ref, { reveal: true }); }
    else if (t.matches('#tp-body tr[data-tp]')) { e.preventDefault(); actions.selectTestPoint(t.dataset.tp, { reveal: true }); }
    else if (t.matches('.nlink[data-net]')) { e.preventDefault(); actions.selectNet(t.dataset.net, { reveal: true }); }
  });

  // Stage shortcuts.
  els.stage.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === '1' || k === '2' || k === '3') actions.view(VIEWS[Number(k) - 1]);
    else if (k === '+' || k === '=') actions.zoom(1.25);
    else if (k === '-' || k === '_') actions.zoom(0.8);
    else if (k === 'f' || k === '0') actions.fit();
    else if (k === 's') actions.silk();
    else if (k === 'k') actions.keepouts();
    else if (k === 'escape') actions.clear();
    else return;
    e.preventDefault();
  });
  els.stage.addEventListener('pointerdown', () => {
    if (document.activeElement !== els.stage) els.stage.focus({ preventScroll: true });
  });

  let rq = false;
  const onResize = () => {
    if (rq) return;
    rq = true;
    requestAnimationFrame(() => { rq = false; viewer?.resize?.(); });
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(onResize).observe(els.stage);
  else addEventListener('resize', onResize);
}

function disableViewerControls() {
  for (const b of [...els.viewBtns, els.silk, els.keepouts, els.zoomIn, els.zoomOut, els.fit]) b.disabled = true;
}

// ── boot ────────────────────────────────────────────────────
async function boot() {
  renderSpec();
  renderSchematics();
  renderNetbar();
  renderManifest();
  renderTestPoints();
  renderControls();
  renderInspector();
  bind();

  try {
    const mod = await import('./pcb-viewer.js');
    if (typeof mod.createPcbViewer !== 'function') throw new Error('pcb-viewer.js does not export createPcbViewer');
    const pcbData = { PCB_SPEC, NETS, COMPONENTS, KEEPOUTS, TRACES, VIAS, TEST_POINTS, SCHEMATIC_SUBCIRCUITS };
    viewer = mod.createPcbViewer(els.canvas, pcbData, {
      view: state.view,
      showSilk: state.showSilk,
      showKeepouts: state.showKeepouts,
      onSelect,
      onCursorMove,
    });
    viewer.resize?.();
  } catch (err) {
    console.error('[U 28] PCB viewer failed to load:', err);
    viewer = null;
    viewerFailed = true;
    els.fallback.hidden = false;
    els.stage.style.cursor = 'default';
    disableViewerControls();
  }

  addEventListener('pagehide', (e) => { if (!e.persisted) viewer?.destroy(); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();

