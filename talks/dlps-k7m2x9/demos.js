// Interactive demos. Each factory takes the .demo element and returns {destroy}.
// Slides live on a 1920x1080 canvas that reveal.js scales, so pointer positions are
// mapped through getBoundingClientRect. 3D demos use three.js (vendor/three.js, global THREE).

const DEMOS = {};
const INK = "#333333";
const BLUE = "#2a5fa0";
const RED = "#c0282d";
const FONT = '"Linux Biolinum O", sans-serif';

function makeCanvas(el, w, h) {
  w = w || el.clientWidth; h = h || el.clientHeight;
  const c = document.createElement("canvas");
  c.width = w * 2; c.height = h * 2;
  c.style.width = w + "px"; c.style.height = h + "px";
  el.appendChild(c);
  const g = c.getContext("2d");
  g.scale(2, 2);
  return { c, g, w, h };
}

function pointer(c, w, h, e) {
  const r = c.getBoundingClientRect();
  return { x: (e.clientX - r.left) * w / r.width, y: (e.clientY - r.top) * h / r.height };
}

function animate(step) {
  let id = 0, alive = true, last = performance.now();
  function tick(now) {
    if (!alive) return;
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    step(dt, now / 1000);
    id = requestAnimationFrame(tick);
  }
  id = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(id); };
}

function html(parent, tag, cls, style, inner) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) e.style.cssText = style;
  if (inner) e.innerHTML = inner;
  parent.appendChild(e);
  return e;
}

// ================================================================ jelly
// Soft blobs by shape matching, with real contact between blobs: a vertex that
// enters another blob is pushed back out through the nearest edge, and that edge
// is pushed the other way.
const BLOB_N = 32;
function makeBlob(cx, cy, r, color) {
  const n = BLOB_N, x = [], y = [], rx = [], ry = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    rx.push(Math.cos(a) * r); ry.push(Math.sin(a) * r);
    x.push(cx + rx[i]); y.push(cy + ry[i]);
  }
  return { n, r, color, x, y, px: x.slice(), py: y.slice(), rx, ry, vx: new Array(n).fill(0), vy: new Array(n).fill(0), ang: 0, cx, cy };
}

function blobPredict(b, dt) {
  for (let i = 0; i < b.n; i++) {
    b.vy[i] += 2600 * dt;
    b.px[i] = b.x[i] + b.vx[i] * dt;
    b.py[i] = b.y[i] + b.vy[i] * dt;
  }
}

function blobShape(b, stiff) {
  const n = b.n;
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += b.px[i]; cy += b.py[i]; }
  cx /= n; cy /= n;
  let a = 0, s = 0;
  for (let i = 0; i < n; i++) {
    const qx = b.px[i] - cx, qy = b.py[i] - cy;
    a += qx * b.rx[i] + qy * b.ry[i];
    s += qy * b.rx[i] - qx * b.ry[i];
  }
  const th = Math.atan2(s, a), co = Math.cos(th), si = Math.sin(th);
  for (let i = 0; i < n; i++) {
    const gx = cx + co * b.rx[i] - si * b.ry[i], gy = cy + si * b.rx[i] + co * b.ry[i];
    b.px[i] += (gx - b.px[i]) * stiff;
    b.py[i] += (gy - b.py[i]) * stiff;
  }
  b.ang = th; b.cx = cx; b.cy = cy;
}

function insidePoly(b, x, y) {
  let inside = false;
  for (let i = 0, j = b.n - 1; i < b.n; j = i++) {
    const xi = b.px[i], yi = b.py[i], xj = b.px[j], yj = b.py[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function blobContact(a, b) {            // vertices of a against the outline of b
  if (Math.hypot(a.cx - b.cx, a.cy - b.cy) > (a.r + b.r) * 1.5) return;
  for (let i = 0; i < a.n; i++) {
    const x = a.px[i], y = a.py[i];
    if (!insidePoly(b, x, y)) continue;
    let best = 1e9, bj = 0, bt = 0, qx = 0, qy = 0;
    for (let j = 0; j < b.n; j++) {
      const k = (j + 1) % b.n, ex = b.px[k] - b.px[j], ey = b.py[k] - b.py[j];
      let t = ((x - b.px[j]) * ex + (y - b.py[j]) * ey) / (ex * ex + ey * ey || 1);
      t = Math.max(0, Math.min(1, t));
      const cx = b.px[j] + ex * t, cy = b.py[j] + ey * t, d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
      if (d < best) { best = d; bj = j; bt = t; qx = cx; qy = cy; }
    }
    const dx = qx - x, dy = qy - y, k = (bj + 1) % b.n;
    a.px[i] += dx * 0.5; a.py[i] += dy * 0.5;
    b.px[bj] -= dx * 0.5 * (1 - bt); b.py[bj] -= dy * 0.5 * (1 - bt);
    b.px[k] -= dx * 0.5 * bt; b.py[k] -= dy * 0.5 * bt;
  }
}

function blobFinish(b, dt, w, floor) {
  for (let i = 0; i < b.n; i++) {
    let hit = false;
    if (b.py[i] > floor) { b.py[i] = floor; hit = true; }
    if (b.px[i] < 6) b.px[i] = 6;
    if (b.px[i] > w - 6) b.px[i] = w - 6;
    if (b.py[i] < -3000) b.py[i] = -3000;
    b.vx[i] = (b.px[i] - b.x[i]) / dt * 0.995;
    b.vy[i] = (b.py[i] - b.y[i]) / dt * 0.995;
    if (hit) b.vx[i] *= 0.8;
    b.x[i] = b.px[i]; b.y[i] = b.py[i];
  }
}

function drawBlob(g, b) {
  const n = b.n;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const i0 = i % n, i1 = (i + 1) % n;
    const mx = (b.x[i0] + b.x[i1]) / 2, my = (b.y[i0] + b.y[i1]) / 2;
    if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(b.x[i0], b.y[i0], mx, my);
  }
  g.closePath();
  g.fillStyle = b.color; g.fill();
  g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  const co = Math.cos(b.ang), si = Math.sin(b.ang), e = b.r * 0.3;
  for (const sx of [-1, 1]) {
    const lx = sx * e, ly = -e * 0.5;
    const ex = b.cx + co * lx - si * ly, ey = b.cy + si * lx + co * ly;
    g.beginPath(); g.arc(ex, ey, b.r * 0.13, 0, 7); g.fillStyle = "#fff"; g.fill();
    g.beginPath(); g.arc(ex, ey, b.r * 0.065, 0, 7); g.fillStyle = INK; g.fill();
  }
}

DEMOS.jelly = (el) => {
  const { c, g, w, h } = makeCanvas(el);
  const floor = h - 46, m = Math.min(w, h), lively = el.dataset.lively === "1";
  const blobs = lively ? [
    makeBlob(w * 0.30, h * 0.30, m * 0.17, "#9dbde0"),
    makeBlob(w * 0.66, -h * 0.10, m * 0.13, "#ecab9c"),
    makeBlob(w * 0.45, -h * 0.45, m * 0.105, "#b3d9bf"),
    makeBlob(w * 0.78, -h * 0.80, m * 0.085, "#e6cf8f"),
    makeBlob(w * 0.22, -h * 1.15, m * 0.095, "#c6b5e3"),
    makeBlob(w * 0.58, -h * 1.50, m * 0.07, "#9dbde0"),
    makeBlob(w * 0.40, -h * 1.85, m * 0.06, "#ecab9c"),
  ] : [
    makeBlob(w * 0.28, h * 0.25, m * 0.2, "#9dbde0"),
    makeBlob(w * 0.62, h * 0.10, m * 0.155, "#ecab9c"),
    makeBlob(w * 0.78, h * 0.45, m * 0.12, "#b3d9bf"),
  ];
  let grab = null, idle = 0, touched = false;
  const pin = () => { if (grab) { grab.blob.px[grab.i] = grab.x; grab.blob.py[grab.i] = grab.y; } };
  function down(e) {
    const p = pointer(c, w, h, e);
    let best = null, bd = 1e9;
    for (const b of blobs) for (let i = 0; i < b.n; i++) {
      const d = Math.hypot(b.x[i] - p.x, b.y[i] - p.y);
      if (d < bd) { bd = d; best = { blob: b, i, x: p.x, y: p.y }; }
    }
    if (best && Math.hypot(best.blob.cx - p.x, best.blob.cy - p.y) < best.blob.r * 1.6) { grab = best; touched = true; c.setPointerCapture(e.pointerId); }
  }
  function move(e) { if (grab) { const p = pointer(c, w, h, e); grab.x = p.x; grab.y = p.y; } }
  function up() { grab = null; }
  c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move);
  c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  const stop = animate((dt) => {
    const hdt = 1 / 180;
    for (let s = 0; s < 3; s++) {
      for (const b of blobs) blobPredict(b, hdt);
      pin();
      for (let it = 0; it < 3; it++) {
        for (const b of blobs) blobShape(b, 0.2);
        pin();
        for (let i = 0; i < blobs.length; i++) for (let j = 0; j < blobs.length; j++) if (i !== j) blobContact(blobs[i], blobs[j]);
      }
      for (const b of blobs) blobFinish(b, hdt, w, floor);
    }
    idle += dt;
    if (lively ? idle > 1.3 : (!touched && idle > 4.5)) {
      idle = 0;
      const b = blobs[Math.floor(Math.random() * blobs.length)];
      if (!grab || grab.blob !== b) {
        const kx = (Math.random() - 0.5) * (lively ? 1500 : 900), ky = lively ? 1300 + Math.random() * 900 : 1500;
        for (let i = 0; i < b.n; i++) { b.vy[i] -= ky; b.vx[i] += kx; }
      }
    }
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#f2f2f2"; g.fillRect(0, floor, w, h - floor);
    g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, floor); g.lineTo(w, floor); g.stroke();
    for (const b of blobs) drawBlob(g, b);
    if (grab) { g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.arc(grab.x, grab.y, 12, 0, 7); g.stroke(); }
  });
  return { destroy: stop };
};

// ================================================================ energy (1 number)
DEMOS.energy = (el) => {
  const { c, g, w, h } = makeCanvas(el);
  const X0 = 70, X1 = w - 40, Y0 = 70, Y1 = h - 90;
  const E = (u) => 0.55 * (u - 0.62) * (u - 0.62) * 4 + 0.16 * Math.cos(u * 15.5) + 0.2;
  const dE = (u) => (E(u + 1e-3) - E(u - 1e-3)) / 2e-3;
  const sx = (u) => X0 + u * (X1 - X0);
  const sy = (e) => Y1 - e / 1.25 * (Y1 - Y0);
  let u = 0.06, v = 0, idle = 0, touched = false, trail = [];
  c.addEventListener("pointerdown", (e) => {
    const p = pointer(c, w, h, e);
    u = Math.max(0.02, Math.min(0.98, (p.x - X0) / (X1 - X0))); v = 0; trail = []; touched = true; idle = 0;
  });
  const stop = animate((dt) => {
    for (let k = 0; k < 4; k++) {
      v += (-dE(u) * 1.6 - v * 1.5) * dt / 4;
      u += v * dt / 4;
      if (u < 0.01) { u = 0.01; v = 0; } if (u > 0.99) { u = 0.99; v = 0; }
    }
    idle += dt;
    if (!touched && idle > 6) { idle = 0; u = 0.04 + Math.random() * 0.92; v = 0; trail = []; }
    trail.push(u); if (trail.length > 90) trail.shift();
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#8c8c8c"; g.lineWidth = 2; g.beginPath();
    g.moveTo(X0, Y0 - 30); g.lineTo(X0, Y1 + 30); g.lineTo(X1, Y1 + 30); g.stroke();
    g.fillStyle = "#595959"; g.font = "26px " + FONT;
    g.save(); g.translate(X0 - 24, (Y0 + Y1) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("E_step(x)", 0, 0); g.restore();
    g.textAlign = "center"; g.fillText("x: one number describing the state", (X0 + X1) / 2, Y1 + 66);
    g.beginPath();
    for (let i = 0; i <= 300; i++) { const t = i / 300; if (i === 0) g.moveTo(sx(t), sy(E(t))); else g.lineTo(sx(t), sy(E(t))); }
    g.lineTo(X1, Y1 + 30); g.lineTo(X0, Y1 + 30); g.closePath();
    g.fillStyle = "#eef3f8"; g.fill();
    g.beginPath();
    for (let i = 0; i <= 300; i++) { const t = i / 300; if (i === 0) g.moveTo(sx(t), sy(E(t))); else g.lineTo(sx(t), sy(E(t))); }
    g.strokeStyle = BLUE; g.lineWidth = 5; g.stroke();
    for (let i = 0; i < trail.length; i++) {
      g.beginPath(); g.arc(sx(trail[i]), sy(E(trail[i])) - 20, 5, 0, 7);
      g.fillStyle = "rgba(192,40,45," + (i / trail.length * 0.25) + ")"; g.fill();
    }
    g.beginPath(); g.arc(sx(u), sy(E(u)) - 20, 20, 0, 7); g.fillStyle = RED; g.fill();
    g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    if (Math.abs(v) < 0.004 && Math.abs(dE(u)) < 0.05) {
      g.fillStyle = INK; g.font = "bold 28px " + FONT; g.textAlign = "center";
      g.fillText("a minimum: the next state", sx(u), sy(E(u)) - 62);
    }
  });
  return { destroy: stop };
};

// ================================================================ caterpillar
const CAT_NU = 60, CAT_NV = 12;
function drawCaterpillar(g, w, h, k, phase, scale, noise) {
  const LEN = w * 0.74 * (scale || 1), THICK = Math.min(h * 0.24, w * 0.14) * (scale || 1);
  const bend = k[0] * 1.9, str = 1 + k[1] * 0.35, wig = k[2] * 0.9;
  const L = LEN * str, T = THICK / Math.sqrt(str);
  const px = [0], py = [0], ang = [];
  for (let i = 0; i < CAT_NU; i++) {
    const s = i / (CAT_NU - 1);
    const a = bend * (s - 0.5) + wig * Math.sin(s * 9 + phase);
    ang.push(a);
    px.push(px[i] + Math.cos(a) * L / CAT_NU); py.push(py[i] + Math.sin(a) * L / CAT_NU);
  }
  let mx = 0, my = 0; for (let i = 0; i < CAT_NU; i++) { mx += px[i]; my += py[i]; } mx /= CAT_NU; my /= CAT_NU;
  const rad = Math.max(2.2, w / 230);
  for (let i = 0; i < CAT_NU; i++) {
    const s = i / (CAT_NU - 1), taper = Math.sin(Math.PI * (0.08 + 0.92 * s)) * 0.6 + 0.4;
    const nx = -Math.sin(ang[i]), ny = Math.cos(ang[i]);
    g.fillStyle = "rgb(" + Math.round(42 + s * 150) + "," + Math.round(95 + s * 60) + "," + Math.round(160 - s * 80) + ")";
    for (let j = 0; j < CAT_NV; j++) {
      const v = (j / (CAT_NV - 1) - 0.5) * T * taper;
      let ox = 0, oy = 0;
      if (noise) {                       // deterministic scramble, the same every frame
        const r1 = Math.sin((i * 61 + j * 17) * 12.9898) * 43758.5453, r2 = Math.sin((i * 29 + j * 53) * 78.233) * 12543.123;
        ox = ((r1 - Math.floor(r1)) - 0.5) * noise; oy = ((r2 - Math.floor(r2)) - 0.5) * noise;
      }
      g.beginPath(); g.arc(w / 2 + px[i] - mx + nx * v + ox, h / 2 + py[i] - my + ny * v + oy, rad, 0, 7); g.fill();
    }
  }
  const hi = CAT_NU - 4, hx = w / 2 + px[hi] - mx - Math.sin(ang[hi]) * T * 0.14, hy = h / 2 + py[hi] - my - Math.cos(ang[hi]) * T * 0.14;
  g.beginPath(); g.arc(hx, hy, rad * 2.4, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(hx + 2, hy, rad * 1.1, 0, 7); g.fillStyle = INK; g.fill();
}

// A caterpillar that is exactly linear in q: rest shape plus a weighted sum of fixed columns
// (bend, stretch, wave, bulge). Used on the decoder slide.
function drawLinearCaterpillar(g, w, h, q) {
  const L = w * 0.62, T = Math.min(h * 0.26, w * 0.13), A = h * 0.2, rad = Math.max(2.2, w / 230);
  let hx = 0, hy = 0;
  for (let i = 0; i < CAT_NU; i++) {
    const s = i / (CAT_NU - 1), c = s - 0.5, taper = Math.sin(Math.PI * (0.08 + 0.92 * s)) * 0.6 + 0.4;
    g.fillStyle = "rgb(" + Math.round(42 + s * 150) + "," + Math.round(95 + s * 60) + "," + Math.round(160 - s * 80) + ")";
    for (let j = 0; j < CAT_NV; j++) {
      const y0 = (j / (CAT_NV - 1) - 0.5) * T * taper, x0 = c * L;
      const dx = q[1] * c * L * 0.28;
      const dy = q[0] * (4 * c * c - 0.33) * A + q[1] * (-y0 * 0.3) + q[2] * Math.sin(s * Math.PI * 3) * A * 0.55 + q[3] * y0 * Math.sin(Math.PI * s) * 0.9;
      const x = w / 2 + x0 + dx, y = h / 2 + y0 + dy;
      g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      if (i === CAT_NU - 4 && j === 4) { hx = x; hy = y; }
    }
  }
  g.beginPath(); g.arc(hx, hy, rad * 2.4, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(hx + 2, hy, rad * 1.1, 0, 7); g.fillStyle = INK; g.fill();
}

DEMOS.puppetLinear = (el) => {
  const { g, w, h } = makeCanvas(el);
  const stop = animate((dt, t) => {
    g.clearRect(0, 0, w, h);
    drawLinearCaterpillar(g, w, h, [0.8 * Math.sin(t * 0.9), 0.7 * Math.sin(t * 0.6 + 1), 0.7 * Math.sin(t * 1.3 + 2), 0.6 * Math.sin(t * 0.75 + 0.5)]);
  });
  return { destroy: stop };
};

// data-bare="1": plays by itself.  data-mode="0|1|2": plays one knob only (one column of the basis).
DEMOS.puppet = (el) => {
  const { g, w, h } = makeCanvas(el);
  const inputs = ["bend", "stretch", "wiggle"].map((k) => document.querySelector('[data-knob="' + k + '"]'));
  const bare = el.dataset.bare === "1", mode = el.dataset.mode;
  let touched = false;
  const onInput = () => { touched = true; };
  if (!bare && mode === undefined) inputs.forEach((i) => i && i.addEventListener("input", onInput));
  const stop = animate((dt, t) => {
    let k;
    if (mode !== undefined) {
      k = [0, 0, 0];
      const m = +mode; k[m] = m === 2 ? (Math.sin(t * 1.6) * 0.5 + 0.5) * 0.9 : Math.sin(t * 1.6) * 0.8;
    } else if (!touched || bare) {
      k = [Math.sin(t * 0.9) * 0.8, Math.sin(t * 0.6 + 1) * 0.5, (Math.sin(t * 0.45 + 2) * 0.5 + 0.5) * 0.9];
      if (!bare) inputs.forEach((inp, i) => { if (inp) inp.value = k[i]; });
    } else {
      k = inputs.map((inp) => parseFloat(inp.value));
    }
    g.clearRect(0, 0, w, h);
    drawCaterpillar(g, w, h, k, mode !== undefined ? 0.6 : t * 4, 1);
  });
  return { destroy: () => { stop(); inputs.forEach((i) => i && i.removeEventListener("input", onInput)); } };
};

// ================================================================ three.js helpers
function makeThree(el, w, h, o) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(2); renderer.setSize(w, h);
  el.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = "none";
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(o.fov || 32, w / h, 0.1, 100);
  const orb = { th: o.th, ph: o.ph, r: o.r, auto: o.auto === undefined ? 0.12 : o.auto, target: new THREE.Vector3(...(o.target || [0, 0, 0])) };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const labels = [];
  let drag = null, onPick = null, holding = false;
  function setRay(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    ray.setFromCamera(ndc, cam);
  }
  const dom = renderer.domElement;
  dom.addEventListener("pointerdown", (e) => {
    setRay(e);
    dom.setPointerCapture(e.pointerId);
    if (onPick && onPick(ray, true)) { holding = true; return; }
    drag = { x: e.clientX, y: e.clientY };
  });
  dom.addEventListener("pointermove", (e) => {
    if (holding) { setRay(e); onPick(ray, false); return; }
    if (!drag) return;
    orb.th += (e.clientX - drag.x) * 0.008; orb.ph = Math.max(0.25, Math.min(1.5, orb.ph - (e.clientY - drag.y) * 0.006));
    drag = { x: e.clientX, y: e.clientY }; orb.auto = 0;
  });
  const end = () => { drag = null; holding = false; };
  dom.addEventListener("pointerup", end); dom.addEventListener("pointercancel", end);
  function label(text, pos, cls) {
    const d = html(el, "div", "lbl " + (cls || ""), "", text);
    labels.push({ d, pos }); return d;
  }
  const tmp = new THREE.Vector3();
  function render(dt) {
    orb.th += orb.auto * dt;
    const s = Math.sin(orb.ph);
    cam.position.set(orb.target.x + orb.r * s * Math.cos(orb.th), orb.target.y + orb.r * Math.cos(orb.ph), orb.target.z + orb.r * s * Math.sin(orb.th));
    cam.lookAt(orb.target);
    renderer.render(scene, cam);
    for (const L of labels) {
      tmp.copy(L.pos).project(cam);
      L.d.style.left = ((tmp.x + 1) / 2 * w) + "px"; L.d.style.top = ((1 - tmp.y) / 2 * h) + "px";
    }
  }
  function dispose() {
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    renderer.dispose(); renderer.forceContextLoss();
  }
  return { renderer, scene, cam, orb, render, dispose, label, pick: (f) => { onPick = f; } };
}

function lineOf(points, color, width) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, linewidth: width || 1 }));
}

function trailLine(max, color) {
  const pos = new Float32Array(max * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setDrawRange(0, 0);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
  line.frustumCulled = false;
  let n = 0;
  return {
    line,
    push(p) {
      if (n === max) { pos.copyWithin(0, 3); n--; }
      pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; n++;
      geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true;
    },
    clear() { n = 0; geo.setDrawRange(0, 0); },
  };
}

// ================================================================ landscape3d (2 numbers)
DEMOS.landscape3d = (el) => {
  const w = el.clientWidth, h = el.clientHeight;
  const T = makeThree(el, w, h, { th: 0.9, ph: 0.95, r: 8.0, target: [0, 0.55, 0], auto: 0.1 });
  const E = (u, v) => 0.2 * (u * u + 1.3 * v * v) + 0.2 * Math.sin(2.6 * u + 0.5) * Math.cos(2.2 * v) + 0.32;
  const H = 1.25, S = 1.6;
  const geo = new THREE.PlaneGeometry(2 * S, 2 * S, 90, 90); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const lo = new THREE.Color("#2a5fa0"), hi = new THREE.Color("#e3eaf3"), cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const e = E(p.getX(i), p.getZ(i)); p.setY(i, e * H);
    cc.copy(lo).lerp(hi, Math.min(1, e / 1.25)); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const surf = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  T.scene.add(surf);
  const gridPts = [];
  for (let a = 0; a <= 16; a++) for (let b = 0; b < 48; b++) {
    const s = -S + a / 16 * 2 * S, t0 = -S + b / 48 * 2 * S, t1 = -S + (b + 1) / 48 * 2 * S;
    gridPts.push(new THREE.Vector3(s, E(s, t0) * H, t0), new THREE.Vector3(s, E(s, t1) * H, t1));
    gridPts.push(new THREE.Vector3(t0, E(t0, s) * H, s), new THREE.Vector3(t1, E(t1, s) * H, s));
  }
  T.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 16), new THREE.MeshBasicMaterial({ color: RED }));
  T.scene.add(ball);
  const trail = trailLine(400, RED); T.scene.add(trail.line);
  T.label("x<sub>1</sub>", new THREE.Vector3(S + 0.25, 0, -S));
  T.label("x<sub>2</sub>", new THREE.Vector3(-S, 0, S + 0.25));
  T.label("energy", new THREE.Vector3(-S, 1.9, -S));
  T.scene.add(lineOf([new THREE.Vector3(-S, 0, -S), new THREE.Vector3(S + 0.15, 0, -S)], 0x8c8c8c));
  T.scene.add(lineOf([new THREE.Vector3(-S, 0, -S), new THREE.Vector3(-S, 0, S + 0.15)], 0x8c8c8c));
  T.scene.add(lineOf([new THREE.Vector3(-S, 0, -S), new THREE.Vector3(-S, 1.8, -S)], 0x8c8c8c));
  let u = -1.3, v = 1.2, du = 0, dv = 0, idle = 0, touched = false;
  T.pick((ray, first) => {
    if (!first) return true;
    const hit = ray.intersectObject(surf)[0];
    if (!hit) return false;
    u = hit.point.x; v = hit.point.z; du = dv = 0; trail.clear(); touched = true; idle = 0;
    return false;                       // a click drops the ball; dragging still orbits
  });
  const stop = animate((dt) => {
    for (let k = 0; k < 4; k++) {
      const gu = (E(u + 1e-3, v) - E(u - 1e-3, v)) / 2e-3, gv = (E(u, v + 1e-3) - E(u, v - 1e-3)) / 2e-3;
      du += (-gu * 5 - du * 1.6) * dt / 4; dv += (-gv * 5 - dv * 1.6) * dt / 4;
      u = Math.max(-S, Math.min(S, u + du * dt / 4)); v = Math.max(-S, Math.min(S, v + dv * dt / 4));
    }
    idle += dt;
    if (!touched && idle > 7) { idle = 0; u = (Math.random() * 2 - 1) * 1.4; v = (Math.random() * 2 - 1) * 1.4; du = dv = 0; trail.clear(); }
    ball.position.set(u, E(u, v) * H + 0.085, v);
    trail.push(new THREE.Vector3(u, E(u, v) * H + 0.02, v));
    T.render(dt);
  });
  return { destroy: () => { stop(); T.dispose(); } };
};

// ================================================================ meshres
DEMOS.meshres = (el) => {
  const w = el.clientWidth, h = el.clientHeight - 120;
  const box = html(el, "div", "", "position:relative;width:" + w + "px;height:" + h + "px");
  const T = makeThree(box, w, h, { th: 0.6, ph: 1.2, r: 6.2, auto: 0.25 });
  const DETAIL = [0, 1, 3, 7, 15, 31];
  const bar = html(el, "div", "ctrl row", "margin-top:14px;justify-content:center");
  bar.innerHTML = '<label><span class="k" style="width:auto">Resolution</span><input type="range" min="0" max="5" step="1" value="2" style="width:230px"></label>' +
    '<span class="readout" style="white-space:nowrap"><b class="rn"></b> points &nbsp;→&nbsp; <b class="rd sec"></b> unknowns per time step</span>';
  const slider = bar.querySelector("input"), rn = bar.querySelector(".rn"), rd = bar.querySelector(".rd");
  let group = null;
  function build() {
    if (group) { T.scene.remove(group); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    const d = DETAIL[+slider.value];
    const geo = new THREE.IcosahedronGeometry(1.25, d), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const r = 1.25 * (1 + 0.2 * Math.sin(3 * v.x + 0.4) * Math.cos(2.2 * v.y) + 0.14 * Math.sin(4 * v.z + 1) + 0.1 * v.y);
      p.setXYZ(i, v.x * r, v.y * r, v.z * r);
    }
    group = new THREE.Group();
    group.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe6eef7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })));
    group.add(new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color: 0x2a5fa0, transparent: true, opacity: d > 10 ? 0.35 : 0.8 })));
    T.scene.add(group);
    const n = 10 * (d + 1) * (d + 1) + 2;
    rn.textContent = n.toLocaleString("en-US"); rd.textContent = (3 * n).toLocaleString("en-US");
  }
  slider.addEventListener("input", build); build();
  const stop = animate((dt) => T.render(dt));
  return { destroy: () => { stop(); T.dispose(); } };
};

// ================================================================ manifold
// The box is the full space (3 axes drawn, really 3n). Each "time step" a new minimum appears
// (gold). data-mode="0": the solver searches the whole box for it, every coordinate is an
// unknown. data-mode="1": the state is confined to the latent manifold; the search is short.
// Right: the current state of the object.
DEMOS.manifold = (el) => {
  const W = el.clientWidth, h = el.clientHeight, mode = +el.dataset.mode, w = 1000, ws = W - w - 40;
  const left = html(el, "div", "", "position:absolute;left:0;top:0;overflow:hidden;width:" + w + "px;height:" + h + "px;outline:1px solid #d9d9d9");
  const right = html(el, "div", "", "position:absolute;left:" + (w + 40) + "px;top:0;width:" + ws + "px");
  const T = makeThree(left, w, h, { th: 0.95, ph: 0.88, r: 6.9, target: [0, 0.1, 0], auto: 0.07, fov: 30 });
  html(right, "div", "panel-title", "margin-bottom:8px", "current state of the object");
  const R = makeCanvas(right, ws, 230);
  R.c.style.outline = "1px solid #d9d9d9";
  const read = html(left, "div", "readout", "position:absolute;right:18px;bottom:12px;font-size:28px");
  html(left, "div", "", "position:absolute;left:18px;bottom:12px;font-size:25px;line-height:1.35;color:#595959",
    '<span style="color:#c98a1b">●</span> the answer for this time step<br><span style="color:' + (mode ? "#c0282d" : "#333") + '">●</span> the solver\'s current guess' +
    (mode ? '<br><span style="color:#2a5fa0">■</span> every shape the decoder can produce' : ""));

  const B = 1.5;
  const axis = (a, b) => T.scene.add(lineOf([new THREE.Vector3(...a), new THREE.Vector3(...b)], 0x8c8c8c));
  axis([-B, -B, -B], [B + 0.3, -B, -B]); axis([-B, -B, -B], [-B, B + 0.3, -B]); axis([-B, -B, -B], [-B, -B, B + 0.3]);
  T.label("x<sub>1</sub>", new THREE.Vector3(B + 0.5, -B, -B));
  T.label("x<sub>2</sub>", new THREE.Vector3(-B, -B, B + 0.5));
  T.label("x<sub>3n</sub>", new THREE.Vector3(-B, B + 0.5, -B));


  const A = new THREE.Vector3(1.3, 0.42, 0.15), Bv = new THREE.Vector3(-0.1, 0.5, 1.3), Nn = new THREE.Vector3().crossVectors(Bv, A).normalize();
  const P = (u, v, out) => {
    const bump = 0.62 * (u * u - 0.9 * v * v) + 0.26 * Math.sin(2.4 * u + 1.2 * v);
    return out.set(0, 0, 0).addScaledVector(A, u).addScaledVector(Bv, v).addScaledVector(Nn, bump);
  };
  if (mode) {
    const geo = new THREE.PlaneGeometry(2, 2, 28, 28), tv = new THREE.Vector3(), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { P(p.getX(i), p.getY(i), tv); p.setXYZ(i, tv.x, tv.y, tv.z); }
    T.scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x9dbde0, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })));
    const gp = [], NG = 10, SG = 28;
    for (let a = 0; a <= NG; a++) for (let b = 0; b < SG; b++) {
      const s = -1 + a / NG * 2, t0 = -1 + b / SG * 2, t1 = -1 + (b + 1) / SG * 2;
      gp.push(P(s, t0, new THREE.Vector3()), P(s, t1, new THREE.Vector3()), P(t0, s, new THREE.Vector3()), P(t1, s, new THREE.Vector3()));
    }
    T.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gp), new THREE.LineBasicMaterial({ color: 0x2a5fa0 })));
    T.label("latent space", P(0.1, -1.3, new THREE.Vector3()), "small");
  }
  const col = mode ? RED : 0x333333;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: col })); T.scene.add(dot);
  const goal = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xc98a1b })); T.scene.add(goal);
  const trail = trailLine(700, col); T.scene.add(trail.line);
  const lblPos = new THREE.Vector3(), lbl = T.label(mode ? "q" : "x", lblPos, "b"); lbl.style.color = mode ? RED : "#333";
  const goalPos = new THREE.Vector3(), gl = T.label("minimum", goalPos, "small"); gl.style.color = "#c98a1b"; gl.style.fontWeight = "700";

  // one solve = one time step. Same targets in both modes; only the search differs.
  const SOLVE = mode ? 1.1 : 5.2, REST = mode ? 5.6 : 1.5, CYCLE = SOLVE + REST;
  const rnd = (k) => { const x = Math.sin(k * 127.1 + 3.3) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  const tgt = (k) => [0.78 * rnd(k), 0.78 * rnd(k + 50)];
  const s0 = new THREE.Vector3(), s1 = new THREE.Vector3(), tmp = new THREE.Vector3();
  let lastK = -1, steps = 0;
  const stop = animate((dt, t) => {
    const k = Math.floor(t / CYCLE), ph = Math.min(1, (t - k * CYCLE) / SOLVE);
    const [u0, v0] = tgt(k), [u1, v1] = tgt(k + 1);
    if (k !== lastK) { lastK = k; trail.clear(); steps = 0; }
    P(u1, v1, goal.position); goalPos.copy(goal.position); goalPos.y -= 0.3;
    let u = u1, v = v1, noise = 0;
    if (mode) {
      const e = 1 - Math.pow(1 - ph, 3); u = u0 + (u1 - u0) * e; v = v0 + (v1 - v0) * e;
      P(u, v, dot.position);
    } else {
      // the full-space search wanders through the box and settles slowly, coordinate by coordinate
      const e = ph * ph * (3 - 2 * ph), r = 1 - e;
      P(u0, v0, s0); P(u1, v1, s1);
      dot.position.lerpVectors(s0, s1, e);
      tmp.set(Math.sin(ph * 19 + k) * 0.9, Math.sin(ph * 13 + 1.7 * k) * 1.0, Math.cos(ph * 16 + 0.6 * k) * 0.9).multiplyScalar(r * Math.sin(Math.PI * Math.min(1, ph * 1.6)));
      dot.position.add(tmp);
      u = u0 + (u1 - u0) * e; v = v0 + (v1 - v0) * e; noise = Math.min(150, tmp.length() * 170);
    }
    if (ph < 1) trail.push(dot.position);
    steps = Math.min(SOLVE, t - k * CYCLE);
    lblPos.copy(dot.position); lblPos.y += 0.34;
    read.innerHTML = "unknowns: <b>" + (mode ? "K" : "3n") + "</b> &nbsp;·&nbsp; " + (ph < 1 ? "searching " : '<b style="color:#3f8f5f">solved in</b> ') + "<b>" + steps.toFixed(1) + " s</b>";
    T.render(dt);
    R.g.clearRect(0, 0, R.w, R.h);
    drawCaterpillar(R.g, R.w, R.h, [u * 0.85, 0, (v + 1) / 2 * 0.85], 0.6, 0.85, noise);
  });
  return { destroy: () => { stop(); T.dispose(); } };
};

// ================================================================ drift
// A rollout with a small error in every step. True motion: a circle.
DEMOS.drift = (el) => {
  const w = el.clientWidth, h = el.clientHeight - 90;
  const { g } = makeCanvas(el, w, h);
  const bar = html(el, "div", "ctrl row", "margin-top:16px;justify-content:center");
  bar.innerHTML = '<label><span class="k" style="width:auto">Error per step</span><input type="range" min="0" max="2" step="0.05" value="0.5" style="width:240px"></label>' +
    '<span class="readout" style="white-space:nowrap"><b class="re"></b> &nbsp;·&nbsp; step <b class="rs"></b> &nbsp;·&nbsp; total error <b class="rt red"></b></span>';
  const slider = bar.querySelector("input"), re = bar.querySelector(".re"), rs = bar.querySelector(".rs"), rt = bar.querySelector(".rt");
  const R0 = Math.min(w, h) * 0.2, cx = w / 2, cy = h / 2, DTH = 0.11, MAX = 400;
  let path = [], k = 0, x = 1, y = 0, hold = 0;
  function reset() { path = [[1, 0]]; k = 0; x = 1; y = 0; hold = 0; }
  slider.addEventListener("input", reset); reset();
  const stop = animate((dt) => {
    const eps = parseFloat(slider.value) / 100;
    if (k < MAX) {
      for (let s = 0; s < 2 && k < MAX; s++) {
        const a = DTH * (1 - eps), c = Math.cos(a), si = Math.sin(a), sc = 1 + eps * 0.3;
        const nx = (c * x - si * y) * sc, ny = (si * x + c * y) * sc;
        x = nx; y = ny; k++; path.push([x, y]);
      }
    } else { hold += dt; if (hold > 2.5) reset(); }
    const tx = Math.cos(DTH * k), ty = Math.sin(DTH * k);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = BLUE; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, R0, 0, 7); g.stroke();
    g.strokeStyle = RED; g.lineWidth = 2.5; g.beginPath();
    for (let i = 0; i < path.length; i++) { const X = cx + path[i][0] * R0, Y = cy - path[i][1] * R0; if (i === 0) g.moveTo(X, Y); else g.lineTo(X, Y); }
    g.stroke();
    g.beginPath(); g.arc(cx + tx * R0, cy - ty * R0, 13, 0, 7); g.fillStyle = BLUE; g.fill();
    g.beginPath(); g.arc(cx + x * R0, cy - y * R0, 13, 0, 7); g.fillStyle = RED; g.fill();
    g.font = "26px " + FONT; g.textAlign = "left";
    g.fillStyle = BLUE; g.fillText("● true trajectory", 20, 36);
    g.fillStyle = RED; g.fillText("● rollout of a learned step", 20, 72);
    re.textContent = (eps * 100).toFixed(2) + " %"; rs.textContent = k;
    rt.textContent = Math.round(Math.hypot(x - tx, y - ty) * 100) + " %";
  });
  return { destroy: stop };
};
