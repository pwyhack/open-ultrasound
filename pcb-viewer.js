// Board coordinates are millimeters, looking at F.Cu. Only SVG's Y axis flips.
const SVG_NS = "http://www.w3.org/2000/svg";
const ink = {
  stage: "#1A1B1D", board: "#222528", edge: "#6E6C67",
  front: "#C89B54", back: "#5D8AA8", gold: "#D9B675",
  silk: "#ECEBE7", secondary: "#A8ACB0", active: "#E8500A",
  ledge: "#8E8C87", hv: "#C97A4A",
};
let instanceCount = 0;

function element(parent, tag, attrs = {}) {
  const node = parent.ownerDocument.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.appendChild(node);
  return node;
}

function label(parent, x, y, value, size, attrs = {}) {
  const node = element(parent, "text", {
    x, y, "font-size": size, fill: ink.secondary, "text-anchor": "middle", ...attrs,
  });
  node.textContent = value;
  return node;
}

function rect({ x, y, w, h }) {
  return { x: x - w / 2, y: -y - h / 2, width: w, height: h };
}

function circle({ x, y }, r) {
  return { cx: x, cy: -y, r };
}

function ringPath(x, y, r) {
  return `M ${x-r} ${y} a ${r} ${r} 0 1 0 ${2*r} 0 a ${r} ${r} 0 1 0 ${-2*r} 0 Z`;
}

function body(parent, c, attrs) {
  if (c.shape === "toroid") {
    return element(parent, "path", {
      d: ringPath(c.x, -c.y, c.outerR) + ringPath(c.x, -c.y, c.innerR),
      "fill-rule": "evenodd", ...attrs,
    });
  }
  if (c.shape === "circle") return element(parent, "circle", { ...circle(c, c.outerR), ...attrs });
  return element(parent, "rect", {
    ...rect(c), transform: `rotate(${-c.rotDeg} ${c.x} ${-c.y})`, ...attrs,
  });
}

function sector(zone) {
  const { x, y, startDeg, endDeg, outerR, innerR } = zone;
  function point(r, degrees) {
    const a = degrees * Math.PI / 180;
    return `${x + r * Math.cos(a)} ${-y - r * Math.sin(a)}`;
  }
  return `M ${point(outerR, startDeg)} A ${outerR} ${outerR} 0 0 0 ${point(outerR, endDeg)}
    L ${point(innerR, endDeg)} A ${innerR} ${innerR} 0 0 1 ${point(innerR, startDeg)} Z`;
}

export function createPcbViewer(containerElement, pcbData, options = {}) {
  const { PCB_SPEC, NETS, COMPONENTS, TRACES, VIAS, TEST_POINTS, KEEPOUTS } = pcbData;
  const nets = new Map(NETS.map(n => [n.id, n]));
  const components = new Map(COMPONENTS.map(c => [c.ref, c]));
  const doc = containerElement?.ownerDocument ?? globalThis.document;
  const win = doc?.defaultView ?? globalThis;
  const prefix = `pcb-viewer-${++instanceCount}`;
  const radius = PCB_SPEC.radiusMm;
  const layers = [];
  const drawings = [];
  const targets = new WeakMap();
  const listeners = [];
  let view = ["front", "back"].includes(options.view) ? options.view : "both";
  let showSilk = options.showSilk ?? true;
  let showKeepouts = options.showKeepouts ?? true;
  let svg, grid, highlight, observer, selection, gesture, animation;
  let destroyed = false;
  let centerX = 0, centerY = 0, zoom = 1, targetZoom = 1;
  let fitWidth = 54, fitHeight = 46;

  function group(side, kind) {
    const node = element(svg, "g", { "data-side": side, "data-kind": kind });
    layers.push({ side, kind, node });
    return node;
  }

  function visible(side) {
    return side === "both" || view === "both" || view === side;
  }

  function updateLayers() {
    for (const { side, kind, node } of layers) {
      const enabled = visible(side) && (kind !== "silk" || showSilk)
        && (kind !== "keepout" || showKeepouts);
      node.setAttribute("display", enabled ? "inline" : "none");
      // In the composite view, let front copper read first at crossings.
      const rearCopper = side === "back" && (kind === "traces" || kind === "pads");
      node.setAttribute("opacity", view === "both" && rearCopper ? 0.68 : 1);
    }
    updateHighlight();
  }

  function selectable(node, pick) {
    targets.set(node, pick);
    node.setAttribute("cursor", "pointer");
  }

  // Keep selected geometry above both layers so crossings stay legible.
  // Clones pass pointer events through to the original selectable geometry.
  function updateHighlight() {
    if (!highlight) return;
    highlight.replaceChildren();
    if (!selection?.type) return;
    for (const { node, side, net, component, paint } of drawings) {
      if (!visible(side)) continue;
      const matches = selection.type === "component"
        ? selection.component === component : selection.net?.id === net;
      if (!matches) continue;
      const copy = node.cloneNode(true);
      copy.setAttribute(paint, ink.active);
      copy.setAttribute("pointer-events", "none");
      if (paint === "stroke" && component) copy.setAttribute("stroke-width", 0.17);
      highlight.appendChild(copy);
    }
  }

  function select(next) {
    if (destroyed) return;
    selection = next;
    updateHighlight();
    options.onSelect?.({ ...next });
  }
  function selectComponent(ref) {
    const component = components.get(ref);
    if (component) select({ type: "component", component, net: null });
  }
  function selectNet(id) {
    const net = nets.get(id);
    if (net) select({ type: "net", net, component: null });
  }
  function clearSelection() {
    select({ type: null, component: null, net: null, testPoint: null });
  }

  function pattern(defs, name, pitch, path, stroke, width, opacity) {
    const p = element(defs, "pattern", {
      id: prefix + name, patternUnits: "userSpaceOnUse", width: pitch, height: pitch,
    });
    element(p, "path", { d: path, stroke, "stroke-width": width, opacity, fill: "none" });
  }
  function paintUrl(name) { return `url(#${prefix}${name})`; }

  function drawKeepouts(parent, side) {
    for (const zone of KEEPOUTS.filter(k => k.side === side)) {
      const air = zone.id === "AIR_BACKING";
      const ledge = zone.shape === "sector";
      const attrs = {
        "data-zone": zone.id, fill: air ? "none" : paintUrl(ledge ? "ledge" : "hv"),
        stroke: ledge || air ? ink.ledge : ink.hv, "stroke-width": 0.075,
        "stroke-opacity": 0.8, "stroke-dasharray": air ? "0.55 0.32" : "none",
      };
      if (ledge) element(parent, "path", { ...attrs, d: sector(zone) });
      else if (zone.shape === "circle") element(parent, "circle", { ...attrs, ...circle(zone, zone.outerR) });
      else element(parent, "rect", { ...attrs, ...rect(zone) });
    }
    parent.setAttribute("pointer-events", "none");
  }

  function drill(parent, item, diameter) {
    element(parent, "circle", { ...circle(item, diameter / 2), fill: ink.stage });
  }

  function drawBoard() {
    const defs = element(svg, "defs");
    for (const [name, pitch, width, opacity] of [["minor", 2, 0.05, 0.12], ["major", 10, 0.08, 0.21]]) {
      pattern(defs, name, pitch, `M 0 ${pitch} V 0 H ${pitch}`, ink.secondary, width, opacity);
    }
    for (const name of ["ledge", "hv"]) {
      pattern(defs, name, 0.5, "M -.25 .25 l .5 -.5 M 0 .5 l .5 -.5 M .25 .75 l .5 -.5",
        ink[name], 0.065, 0.52);
    }
    element(svg, "circle", { cx: 0, cy: 0, r: radius, fill: ink.board });
    grid = element(svg, "g", { "pointer-events": "none" });
    for (const name of ["minor", "major"]) element(grid, "rect", { fill: paintUrl(name) });
    element(svg, "circle", { cx: 0, cy: 0, r: radius, stroke: ink.edge, "stroke-width": 0.14, fill: "none" });

    const sides = ["back", "front"];
    for (const side of sides) drawKeepouts(group(side, "keepout"), side);
    for (const side of sides) {
      const parent = group(side, "footprints");
      for (const c of COMPONENTS.filter(c => c.side === side)) {
        const node = body(parent, c, {
          fill: ink[side], "fill-opacity": 0.065, "data-ref": c.ref,
        });
        selectable(node, { component: c });
        drawings.push({ node, side, component: c, paint: "stroke" });
      }
    }
    for (const side of sides) {
      const parent = group(side, "traces");
      for (const t of TRACES.filter(t => t.layer === side)) {
        const node = element(parent, "polyline", {
          points: t.points.map(([x, y]) => `${x},${-y}`).join(" "),
          stroke: ink[side], "stroke-width": t.widthMm, fill: "none",
          "stroke-linejoin": "round", "stroke-linecap": "round", "data-net": t.net,
        });
        selectable(node, { net: t.net });
        drawings.push({ node, net: t.net, side, paint: "stroke" });
      }
    }
    for (const side of sides) {
      const silk = group(side, "silk");
      for (const c of COMPONENTS.filter(c => c.side === side)) {
        const color = side === "front" ? ink.silk : ink.secondary;
        const outline = body(silk, c, { fill: "none", stroke: color, "stroke-width": 0.082 });
        selectable(outline, { component: c });
        const a = c.rotDeg * Math.PI / 180;
        const halfHeight = c.outerR ?? (Math.abs(c.w*Math.sin(a)) + Math.abs(c.h*Math.cos(a))) / 2;
        const ref = label(silk, c.x, -c.y - halfHeight - 0.13, c.ref, 0.57, {
          fill: color, stroke: ink.board, "stroke-width": 0.12, "paint-order": "stroke",
        });
        selectable(ref, { component: c });
        const pin = c.pads.find(p => p.num === "K" || p.num === "P1"
          || (/^[UQ]/.test(c.ref) && p.num === "1") || (c.ref === "D8" && p.num === "2"));
        if (pin) {
          // Place the marker just inboard of the identified land.
          const dx = c.x - pin.x, dy = c.y - pin.y;
          const length = Math.hypot(dx, dy) || 1;
          const inset = Math.min(length, Math.min(pin.w, pin.h) / 2 + 0.15);
          element(silk, "circle", {
            cx: pin.x + dx/length*inset, cy: -pin.y - dy/length*inset,
            r: 0.095, fill: color, "pointer-events": "none",
          });
        }
      }
      if (side === "back") drawRimNotes(silk);
    }
    for (const side of sides) {
      const pads = group(side, "pads");
      for (const c of COMPONENTS.filter(c => c.side === side)) {
        for (const pad of c.pads) {
          const parent = pad.drill ? group("both", "through-pad") : pads;
          const node = element(parent, "g", {
            fill: pad.drill ? ink.gold : ink[side], "data-pad": pad.num, "data-net": pad.net,
          });
          element(node, "rect", { ...rect(pad) });
          if (pad.drill) drill(node, pad, pad.drill);
          selectable(node, { net: pad.net });
          drawings.push({ node, side: pad.drill ? "both" : side, component: c, net: pad.net, paint: "fill" });
        }
      }
    }
    const vias = group("both", "vias");
    for (const via of VIAS) {
      const node = element(vias, "g", { fill: ink.gold, "data-net": via.net });
      element(node, "circle", circle(via, via.padMm / 2));
      drill(node, via, via.drillMm);
      selectable(node, { net: via.net });
      drawings.push({ node, side: "both", net: via.net, paint: "fill" });
    }
    for (const side of sides) {
      const points = group(side, "testpoints");
      const silk = group(side, "silk");
      for (const tp of TEST_POINTS.filter(tp => tp.side === side)) {
        const node = element(points, "g", { fill: ink.gold, "data-ref": tp.ref, "data-net": tp.net });
        element(node, "circle", circle(tp, tp.diameterMm / 2));
        // Dark probe-center glyph. The data specifies a surface contact diameter only.
        element(node, "circle", { ...circle(tp, tp.diameterMm / 6), fill: ink.stage });
        selectable(node, { testPoint: tp });
        drawings.push({ node, side, net: tp.net, paint: "fill" });
        const ref = label(silk, tp.x, -tp.y - tp.diameterMm / 2 - 0.12, tp.ref, 0.52, { fill: ink.gold });
        selectable(ref, { testPoint: tp });
      }
    }
    highlight = element(svg, "g", { "pointer-events": "none", "data-kind": "selection" });
    drawLegend();
    updateLayers();
  }

  function drawRimNotes(parent) {
    const notes = element(parent, "g", {
      fill: "none", stroke: ink.secondary, "stroke-width": 0.08, "pointer-events": "none",
    });
    // Wheel pivot (18,0), radius 6 mm. Dashed arc is the 0.6 mm inward stroke.
    element(notes, "path", { d: "M 21 -5.19615 A 6 6 0 0 1 21 5.19615 M -20 -4.47 v 8.94" });
    element(notes, "path", {
      d: "M 20.4 -5.19615 A 6 6 0 0 1 20.4 5.19615", "stroke-dasharray": ".3 .23",
    });
    element(notes, "path", { d: "M 24 0 h .65 v 6.5 h -1.2 M -20 0 h -1.5 v 6.5 h 1" });
    const textStyle = { stroke: "none" };
    label(notes, 21.7, 7.7, "SW1 · R24 mm", 0.65, textStyle);
    label(notes, -21, 7.7, "J1 · −20 mm", 0.65, textStyle);
  }

  function drawLegend() {
    const g = element(svg, "g", { "pointer-events": "none" });
    const pathStyle = { fill: "none", stroke: ink.secondary, "stroke-width": 0.08 };
    element(g, "path", { ...pathStyle, opacity: 0.65, d: "M -.7 0 H .7 M 0 -.7 V .7" });
    label(g, 0, -19.45, "+Y FT37-43", 0.82);
    label(g, 0, 20.15, "-Y L1 CHOKE", 0.82);
    label(g, -25.8, -8.6, "-X USB-C (θ180°)", 0.75, { "text-anchor": "start" });
    label(g, 25.8, -8.6, "+X THUMBWHEEL (θ0°)", 0.75, { "text-anchor": "end" });
    label(g, 25.8, -7.35, "+X DIAL", 0.64, { "text-anchor": "end" });
    const x = -24, y = 20.65;
    let d = `M ${x} ${y} h 10`;
    for (let i = 0; i <= 10; i++) d += ` M ${x+i} ${y} v ${i % 5 === 0 ? -0.7 : -0.33}`;
    element(g, "path", { ...pathStyle, stroke: ink.silk, d });
    label(g, x, y + 1.25, "0", 0.76);
    label(g, x + 10, y + 1.25, "10 mm", 0.76);
  }

  function camera() {
    if (!svg) return;
    const w = fitWidth / zoom, h = fitHeight / zoom;
    const x = centerX - w / 2, y = centerY - h / 2;
    svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
    for (const tile of grid.children) {
      for (const [key, value] of Object.entries({ x, y, width: w, height: h })) tile.setAttribute(key, value);
    }
  }
  function resize() {
    if (!svg || destroyed) return;
    const { width, height } = svg.getBoundingClientRect();
    if (width > 0 && height > 0) {
      fitWidth = Math.max(54, 46 * width / height);
      fitHeight = Math.max(46, 54 * height / width);
    }
    camera();
  }
  function world(event) {
    const r = svg.getBoundingClientRect();
    const mmPerPixel = Math.max(fitWidth / (r.width || 1), fitHeight / (r.height || 1)) / zoom;
    return {
      x: centerX + (event.clientX - r.left - r.width / 2) * mmPerPixel,
      y: centerY + (event.clientY - r.top - r.height / 2) * mmPerPixel,
    };
  }
  function cursor(event, outside = false) {
    if (!options.onCursorMove) return;
    const { x, y } = world(event);
    options.onCursorMove({ xMm: x, yMm: -y, inside: !outside && Math.hypot(x, y) <= radius });
  }

  function stopAnimation() {
    if (animation != null) win.cancelAnimationFrame(animation);
    animation = null;
    targetZoom = zoom;
  }
  function clamp(value) { return Math.min(8, Math.max(0.6, value)); }
  function zoomBy(factor) {
    if (destroyed || !Number.isFinite(factor) || factor <= 0) return;
    const end = clamp(targetZoom * factor);
    stopAnimation();
    targetZoom = end;
    if (!svg || !win.requestAnimationFrame || end === zoom) {
      zoom = end;
      camera();
      return;
    }
    const from = zoom, start = win.performance.now();
    function frame(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 150));
      zoom = t === 1 ? end : from * (end / from) ** (1 - (1 - t) ** 3);
      camera();
      animation = t === 1 ? null : win.requestAnimationFrame(frame);
    }
    animation = win.requestAnimationFrame(frame);
  }
  function resetZoom() {
    stopAnimation();
    centerX = centerY = 0;
    zoom = targetZoom = 1;
    camera();
  }

  function pick(target) {
    for (let n = target; n && n !== svg; n = n.parentNode) {
      if (targets.has(n)) return targets.get(n);
    }
  }
  function pointerDown(e) {
    if (gesture || e.button !== 0 || e.isPrimary === false) return;
    stopAnimation();
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, anchor: world(e), pick: pick(e.target), drag: false };
    svg.setPointerCapture?.(e.pointerId);
  }
  function pan(e) {
    if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 4) gesture.drag = true;
    if (gesture.drag) {
      const point = world(e);
      centerX += gesture.anchor.x - point.x;
      centerY += gesture.anchor.y - point.y;
      svg.style.cursor = "grabbing";
      camera();
    }
  }
  function pointerMove(e) {
    if (gesture && gesture.id !== e.pointerId) return;
    if (gesture) pan(e);
    cursor(e);
  }
  function cancelGesture(e) {
    if (!gesture || gesture.id !== e.pointerId) return;
    gesture = null;
    svg.style.cursor = "grab";
    if (svg.hasPointerCapture?.(e.pointerId)) svg.releasePointerCapture(e.pointerId);
  }
  function pointerUp(e) {
    if (!gesture || gesture.id !== e.pointerId) return;
    pan(e);
    const { drag, pick: hit } = gesture;
    cancelGesture(e);
    if (drag) return;
    if (hit?.testPoint) {
      const testPoint = hit.testPoint;
      select({ type: "testpoint", testPoint, net: nets.get(testPoint.net) });
    } else if (hit?.component) selectComponent(hit.component.ref);
    else if (hit?.net) selectNet(hit.net);
    else clearSelection();
  }
  function wheel(e) {
    e.preventDefault();
    if (gesture) return;
    stopAnimation();
    const before = world(e);
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? svg.getBoundingClientRect().height : 1;
    zoom = targetZoom = clamp(zoom * Math.exp(-e.deltaY * unit * 0.0015));
    const after = world(e);
    centerX += before.x - after.x;
    centerY += before.y - after.y;
    camera();
    cursor(e);
  }
  function listen(node, name, handler, opts) {
    node.addEventListener(name, handler, opts);
    listeners.push(() => node.removeEventListener(name, handler, opts));
  }

  if (doc?.createElementNS && containerElement?.appendChild) {
    svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("aria-label", `${PCB_SPEC.boardId} PCB, front-looking millimeter coordinates`);
    svg.setAttribute("font-family", "ui-monospace, Menlo, Consolas, monospace");
    svg.style.cssText = `display:block;background:${ink.stage};touch-action:none;user-select:none;cursor:grab`;
    drawBoard();
    containerElement.appendChild(svg);
    resize();
    listen(svg, "pointerdown", pointerDown);
    listen(svg, "pointermove", pointerMove);
    listen(svg, "pointerup", pointerUp);
    listen(svg, "pointercancel", cancelGesture);
    listen(svg, "lostpointercapture", cancelGesture);
    listen(svg, "pointerleave", e => cursor(e, true));
    listen(svg, "wheel", wheel, { passive: false });
    if (win.ResizeObserver) {
      observer = new win.ResizeObserver(resize);
      observer.observe(svg);
    } else if (win.addEventListener) listen(win, "resize", resize);
  }

  return {
    setView(value) {
      if (!["both", "front", "back"].includes(value)) return;
      view = value;
      updateLayers();
    },
    setShowSilk(value) { showSilk = Boolean(value); updateLayers(); },
    setShowKeepouts(value) { showKeepouts = Boolean(value); updateLayers(); },
    selectComponent, selectNet, clearSelection, zoomBy, resetZoom, resize,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopAnimation();
      if (gesture) cancelGesture({ pointerId: gesture.id });
      observer?.disconnect();
      for (const remove of listeners.splice(0)) remove();
      svg?.remove();
      svg = grid = highlight = null;
      drawings.length = layers.length = 0;
    },
  };
}
