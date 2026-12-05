// U 28 — page controller. Wires the datasheet controls to the 3D device viewer.
// Viewer contract (./ascii3d.js):
//   createAsciiDeviceViewer(pre, {
//     mode, wave, autoRotate, onStateChange,
//     canvasElement, overlayElement, interactionElement, renderStyle: 'ascii' | 'shaded',
//     prfHz  // default 1000, presets [10, 40, 100, 250, 500, 1000]
//   }) -> { setMode, setWave, setAutoRotate, setRenderStyle, setPrf, clickDial, resetView, resize, destroy }
//   onStateChange({ yawDeg, pitchDeg, mode, wave, autoRotate, renderStyle, prfHz })

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const MODES = ['assembled', 'exploded', 'cutaway'];
const STYLES = ['ascii', 'shaded'];
const PRF_PRESETS = [10, 40, 100, 250, 500, 1000];
// Thumbwheel: six presets span 5 detents, rendered -60deg..+60deg (24deg per detent).
const DIAL_SWEEP = 120;

const reducedMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  mode: 'assembled',
  wave: false,
  autoRotate: !reducedMotion,
  renderStyle: 'ascii',
  prfHz: 1000,
  yawDeg: 0,
  pitchDeg: 0,
};

const els = {
  well: $('#stage-well'),
  pre: $('#ascii-viewport'),
  canvas: $('#shaded-viewport'),
  overlay: $('#shaded-overlay'),
  fallback: $('#ascii-fallback'),
  modeBtns: $$('[data-mode]'),
  renderBtns: $$('[data-render]'),
  wave: $('#btn-wave'),
  dial: $('#btn-dial'),
  wheel: $('#prf-wheel'),
  burst: $('#burst'),
  burstReadout: $('#burst-readout'),
  burstState: $('#burst-state'),
  prfDown: $('#btn-prf-down'),
  prfUp: $('#btn-prf-up'),
  prfBtns: $$('[data-prf]'),
  prfLabel: $('#tm-prf'),
  txState: $('#tm-state'),
  txLabel: $('#tm-state-label'),
  spin: $('#btn-spin'),
  reset: $('#btn-reset'),
  yaw: $('#tm-yaw'),
  pitch: $('#tm-pitch'),
  modeLabel: $('#tm-mode'),
  renderLabel: $('#tm-render'),
  emit: $('#tm-emit'),
};

let viewer = null;
let viewerFailed = false;

// ── formatting ──────────────────────────────────────────────
function fmtAngle(deg, intDigits) {
  const n = Number.isFinite(deg) ? deg : 0;
  const sign = n < 0 ? '−' : '+';
  const [i, f] = Math.abs(n).toFixed(1).split('.');
  return `${sign}${i.padStart(intDigits, '0')}.${f}°`;
}

function normYaw(deg) {
  // present yaw as −180…+180
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

// ── render UI from state ────────────────────────────────────
function prfIndex(hz) {
  const i = PRF_PRESETS.indexOf(hz);
  if (i >= 0) return i;
  // nearest preset for any off-grid value reported by the viewer
  let best = 0;
  for (let k = 1; k < PRF_PRESETS.length; k++) {
    if (Math.abs(PRF_PRESETS[k] - hz) < Math.abs(PRF_PRESETS[best] - hz)) best = k;
  }
  return best;
}

function setToggle(btn, on) {
  btn.setAttribute('aria-pressed', String(on));
  const s = btn.querySelector('.ctl__state');
  if (s) s.textContent = on ? '[ON]' : '[OFF]';
}

function setLayer(el, visible) {
  el.hidden = !visible;
  el.setAttribute('aria-hidden', String(!visible));
}

function renderLayers() {
  const shaded = state.renderStyle === 'shaded';
  setLayer(els.pre, !shaded);
  setLayer(els.canvas, shaded);
  setLayer(els.overlay, shaded);
}

function renderControls() {
  for (const b of els.modeBtns) b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode));
  for (const b of els.renderBtns) b.setAttribute('aria-pressed', String(b.dataset.render === state.renderStyle));
  setToggle(els.wave, state.wave);
  setToggle(els.spin, state.autoRotate);
  els.modeLabel.textContent = state.mode.toUpperCase();
  els.renderLabel.textContent = state.renderStyle === 'shaded' ? '3D' : 'ASCII';
  // emission: WAVE button, dial and OLED mirror always reflect the same state
  els.dial.setAttribute('aria-pressed', String(state.wave));
  els.txState.classList.toggle('is-tx', state.wave);
  els.txLabel.textContent = state.wave ? 'TX' : 'STBY';
  // PRF: dial tick, preset scale, OLED mirror
  const i = prfIndex(state.prfHz);
  const rot = -DIAL_SWEEP / 2 + (DIAL_SWEEP / (PRF_PRESETS.length - 1)) * i;
  els.dial.style.setProperty('--dial-rot', `${rot}deg`);
  els.dial.setAttribute('aria-label',
    `PRF thumbwheel click, ${state.prfHz} Hz, ${state.wave ? 'transmitting' : 'standby'}. Toggles emission.`);
  for (const b of els.prfBtns) b.setAttribute('aria-pressed', String(Number(b.dataset.prf) === state.prfHz));
  els.prfLabel.textContent = String(state.prfHz);
  // knurled wheel rolls 8px per detent (120ms, CSS)
  els.wheel?.style.setProperty('--detent', String(i));
  renderBurst();
  if (!viewerFailed) {
    els.prfDown.disabled = i === 0;
    els.prfUp.disabled = i === PRF_PRESETS.length - 1;
  }
}

// Burst-train visualizer: CSS gradients driven by --n (bursts per 100 ms window), --duty and data-tx.
const DUTY = 0.2;
const CARRIER_HZ = 1e6;
function fmtTime(us) {
  if (us < 1000) return `${Math.round(us)} µs`;
  const ms = us / 1000;
  return `${ms < 10 ? ms.toFixed(2) : ms < 100 ? ms.toFixed(1) : ms.toFixed(0)} ms`;
}
function renderBurst() {
  if (!els.burst) return;
  const prf = state.prfHz;
  const periodUs = 1e6 / prf;
  const onUs = periodUs * DUTY;
  const cycles = Math.round(onUs * 1e-6 * CARRIER_HZ);
  els.burst.style.setProperty('--n', String(prf / 10));
  els.burst.style.setProperty('--duty', String(DUTY));
  els.burst.dataset.tx = String(state.wave);
  if (els.burstState) els.burstState.textContent = state.wave ? 'TX · BURST TRAIN LIVE' : 'STBY · OUTPUT OFF';
  if (els.burstReadout) {
    els.burstReadout.textContent =
      `PRF ${prf} Hz · PERIOD ${fmtTime(periodUs)} · ON-TIME ${fmtTime(onUs)} · ${cycles.toLocaleString('en-US')} CYCLES/BURST`;
  }
}

let telemetryQueued = false;
function renderTelemetry() {
  if (telemetryQueued) return;
  telemetryQueued = true;
  requestAnimationFrame(() => {
    telemetryQueued = false;
    els.yaw.textContent = fmtAngle(normYaw(state.yawDeg), 3);
    els.pitch.textContent = fmtAngle(state.pitchDeg, 2);
  });
}

function onStateChange(s) {
  if (!s || typeof s !== 'object') return;
  let controlsDirty = false;
  if (Number.isFinite(s.yawDeg)) state.yawDeg = s.yawDeg;
  if (Number.isFinite(s.pitchDeg)) state.pitchDeg = s.pitchDeg;
  if (MODES.includes(s.mode) && s.mode !== state.mode) { state.mode = s.mode; controlsDirty = true; }
  if (typeof s.wave === 'boolean' && s.wave !== state.wave) { state.wave = s.wave; controlsDirty = true; }
  if (typeof s.autoRotate === 'boolean' && s.autoRotate !== state.autoRotate && !document.hidden) {
    state.autoRotate = s.autoRotate; controlsDirty = true;
  }
  if (Number.isFinite(s.prfHz) && s.prfHz !== state.prfHz) { state.prfHz = s.prfHz; controlsDirty = true; }
  if (STYLES.includes(s.renderStyle) && s.renderStyle !== state.renderStyle) {
    state.renderStyle = s.renderStyle; renderLayers(); controlsDirty = true;
  }
  if (controlsDirty) renderControls();
  renderTelemetry();
}

// ── actions ─────────────────────────────────────────────────
const actions = {
  mode(m) {
    if (!MODES.includes(m)) return;
    state.mode = m;
    viewer?.setMode(m);
    renderControls();
  },
  render(style = state.renderStyle === 'ascii' ? 'shaded' : 'ascii') {
    if (!STYLES.includes(style) || !viewer) return;
    if (style === state.renderStyle) return;
    state.renderStyle = style;
    renderLayers();
    renderControls();
    viewer.setRenderStyle?.(style);
    // The revealed layer had no box while hidden; size it on the next frame.
    viewer.resize?.();
    requestAnimationFrame(() => viewer?.resize?.());
  },
  wave(on = !state.wave) {
    state.wave = on;
    viewer?.setWave(on);
    renderControls();
  },
  // Click the thumbwheel: the viewer depresses the 3D dial and toggles wave.
  dial() {
    if (!viewer) return;
    if (typeof viewer.clickDial === 'function') {
      state.wave = !state.wave; // optimistic; onStateChange confirms
      renderControls();
      viewer.clickDial();
    } else {
      actions.wave();
    }
  },
  prf(hz) {
    if (!PRF_PRESETS.includes(hz)) return;
    if (hz === state.prfHz) return;
    state.prfHz = hz;
    viewer?.setPrf?.(hz);
    renderControls();
  },
  prfStep(dir) {
    const i = prfIndex(state.prfHz) + dir;
    if (i < 0 || i >= PRF_PRESETS.length) return; // clamped, no wrap
    actions.prf(PRF_PRESETS[i]);
  },
  spin(on = !state.autoRotate) {
    state.autoRotate = on;
    viewer?.setAutoRotate(on);
    renderControls();
  },
  reset() {
    viewer?.resetView();
  },
};

function bindControls() {
  for (const b of els.modeBtns) b.addEventListener('click', () => actions.mode(b.dataset.mode));
  for (const b of els.renderBtns) b.addEventListener('click', () => actions.render(b.dataset.render));
  els.wave.addEventListener('click', () => actions.wave());
  els.dial.addEventListener('click', () => actions.dial());
  els.prfDown.addEventListener('click', () => actions.prfStep(-1));
  els.prfUp.addEventListener('click', () => actions.prfStep(+1));
  for (const b of els.prfBtns) b.addEventListener('click', () => actions.prf(Number(b.dataset.prf)));

  // ←/→ while any part of the thumbwheel has focus rolls it one detent.
  els.wheel?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { actions.prfStep(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { actions.prfStep(+1); e.preventDefault(); }
  });

  // Scroll on the wheel = roll the thumbwheel, one detent per gesture tick.
  let wheelAcc = 0;
  let wheelT = 0;
  (els.wheel || els.dial).addEventListener('wheel', (e) => {
    e.preventDefault();
    const now = performance.now();
    if (now - wheelT > 250) wheelAcc = 0;
    wheelT = now;
    wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? -e.deltaX : e.deltaY;
    if (Math.abs(wheelAcc) >= 40) {
      actions.prfStep(wheelAcc < 0 ? +1 : -1);
      wheelAcc = 0;
    }
  }, { passive: false });
  els.spin.addEventListener('click', () => actions.spin());
  els.reset.addEventListener('click', () => actions.reset());

  // Keyboard shortcuts while the stage well has focus:
  // 1/2/3 mode · V ASCII↔3D · ←/→, [ ] or - + PRF · Space/W click dial (TX) · S spin · R reset.
  els.well.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const stepKey = k === '[' || k === '-' || k === '_' || k === ']' || k === '+' || k === '='
      || k === 'arrowleft' || k === 'arrowright';
    if (e.repeat && !stepKey) return;
    if (k === '1' || k === '2' || k === '3') actions.mode(MODES[Number(k) - 1]);
    else if (k === 'v') actions.render();
    else if (k === '[' || k === '-' || k === '_' || k === 'arrowleft') actions.prfStep(-1);
    else if (k === ']' || k === '+' || k === '=' || k === 'arrowright') actions.prfStep(+1);
    else if (k === ' ' || k === 'w') actions.dial();
    else if (k === 's') actions.spin();
    else if (k === 'r') actions.reset();
    else return;
    e.preventDefault();
  });

  // Give the well keyboard focus on pointer interaction so shortcuts work right after a drag.
  els.well.addEventListener('pointerdown', () => {
    if (document.activeElement !== els.well) els.well.focus({ preventScroll: true });
  });

  let resizeQueued = false;
  const onResize = () => {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => { resizeQueued = false; viewer?.resize?.(); });
  };
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(onResize).observe(els.well);
  } else {
    addEventListener('resize', onResize);
  }

  // Pause spin while the tab is hidden; restore the user's choice when it returns.
  document.addEventListener('visibilitychange', () => {
    if (!viewer) return;
    viewer.setAutoRotate(document.hidden ? false : state.autoRotate);
  });
}

function disableViewerControls() {
  for (const b of [...els.renderBtns, ...els.modeBtns, ...els.prfBtns, els.wave, els.dial, els.prfDown, els.prfUp, els.spin, els.reset]) {
    b.disabled = true;
  }
}

// ── boot ────────────────────────────────────────────────────
async function boot() {
  renderLayers();
  renderControls();
  renderTelemetry();
  bindControls();

  try {
    const mod = await import('./ascii3d.js');
    if (typeof mod.createAsciiDeviceViewer !== 'function') {
      throw new Error('ascii3d.js does not export createAsciiDeviceViewer');
    }
    viewer = mod.createAsciiDeviceViewer(els.pre, {
      mode: state.mode,
      wave: state.wave,
      autoRotate: state.autoRotate,
      renderStyle: state.renderStyle,
      prfHz: state.prfHz,
      canvasElement: els.canvas,
      overlayElement: els.overlay,
      interactionElement: els.well,
      onStateChange,
    });
    viewer.resize?.();
    if (typeof viewer.setRenderStyle !== 'function') {
      // Older viewer without a shaded path: keep ASCII only.
      for (const b of els.renderBtns) b.disabled = true;
    }
  } catch (err) {
    console.error('[U 28] 3D viewer failed to load:', err);
    viewer = null;
    viewerFailed = true;
    state.renderStyle = 'ascii';
    renderLayers();
    renderControls();
    els.fallback.hidden = false;
    els.pre.textContent = STATIC_FALLBACK;
    els.well.style.cursor = 'default';
    disableViewerControls();
  }

  // Tear down only on a real unload; keep the viewer alive for back/forward-cache restores.
  addEventListener('pagehide', (e) => { if (!e.persisted) viewer?.destroy(); });
}

// Static side profile shown only if the module cannot load (e.g. opened via file://).
const STATIC_FALLBACK = String.raw`

     U 28 — SIDE PROFILE   (z = 0 at skin face, +Z rearward)

            head Ø46
          ___________
         /  ·dial    \________________________________________
   face |   PZT  PCB  |  18350 Li-ion                         |) cap + OLED
   Ø28  |   Al        |______________________________________ |)
         \___USB-C___/            grip Ø28
     z:  0      10   25                                    58   66 mm
`;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
