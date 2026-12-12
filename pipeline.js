// RiceSight in the browser — same steps as app/run_app.py:
// YOLO11s-seg (ONNX) -> one mask per grain -> make_report.measure() -> classify() -> overlay.
// Uses onnxruntime-web (Microsoft) and OpenCV.js (opencv.org). Everything runs on the visitor's computer.
'use strict';

const RS = {
  imgsz: 1280, iou: 0.7, maxDet: 300,
  T_CUT: 0.70, CHALKY_GRAIN: 0.50, BROKEN_MIN: 0.25, BROKEN_MAX: 0.75,
  ODD_K: 3.0, ODD_LEN: 1.10, GLUT: 1.00, SAMPLE_TYPE: 'ordinary',
  NAMES: ['Damaged area', 'Heat damaged', 'rice'],
  CLASSES: ['Heat-damaged', 'Damaged', 'Odd-shaped', 'Broken', 'Chalky', 'Whole white rice'],
  COLOR: { // RGB (Python used the same colours in BGR)
    'Heat-damaged': [255, 140, 0], 'Damaged': [230, 40, 40], 'Odd-shaped': [200, 60, 200],
    'Broken': [30, 160, 230], 'Chalky': [255, 220, 60], 'Whole white rice': [80, 200, 80],
  },
  session: null, backend: '',
};

// Python's round(): halves go to the even number
function pyRound(x, nd = 0) {
  const m = Math.pow(10, nd), v = x * m, f = Math.floor(v), d = v - f;
  let r;
  if (Math.abs(d - 0.5) < 1e-9) r = (f % 2 === 0) ? f : f + 1; else r = Math.round(v);
  return r / m;
}

async function cvReady() {
  if (typeof cv === 'undefined') throw new Error('OpenCV.js not loaded');
  if (cv instanceof Promise) { window.cv = await cv; return; }
  if (cv.Mat) return;
  await new Promise(res => { cv.onRuntimeInitialized = res; });
}

async function loadModel(onStatus) {
  await cvReady();
  ort.env.wasm.wasmPaths = new URL('lib/', location.href).href;
  // several CPU cores when the page is cross-origin isolated (coi-sw.js); otherwise one
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  const url = 'model/ricesight.onnx';
  onStatus && onStatus('download', 0);
  const resp = await fetch(url + '?v=e024');
  const total = +resp.headers.get('content-length') || 20800000;
  const reader = resp.body.getReader();
  const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    onStatus && onStatus('download', Math.min(got / total, 0.99));
  }
  const buf = new Uint8Array(got); let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  onStatus && onStatus('init', 1);
  try {
    if (!navigator.gpu) throw new Error('no WebGPU');
    RS.session = await ort.InferenceSession.create(buf, { executionProviders: ['webgpu'] });
    RS.backend = 'WebGPU';
  } catch (e) {
    console.warn('WebGPU not used:', e);
    RS.session = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
    RS.backend = 'WebAssembly (CPU' + (ort.env.wasm.numThreads > 1 ? ' × ' + ort.env.wasm.numThreads + ' threads' : '') + ')';
  }
  return RS.backend;
}

// ---------- image helpers ----------
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Could not read the image file.'));
    img.src = src;
  });
}

function imageToMat(img) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  return cv.matFromImageData(ctx.getImageData(0, 0, c.width, c.height)); // RGBA
}

// transmittance T = gray / local background (grain_tools.transmittance)
function transmittance(rgba) {
  const gray = new cv.Mat(); cv.cvtColor(rgba, gray, cv.COLOR_RGBA2GRAY);
  const k = cv.Mat.ones(61, 61, cv.CV_8U);
  const bg8 = new cv.Mat(); cv.morphologyEx(gray, bg8, cv.MORPH_CLOSE, k);
  const bg = new cv.Mat(); bg8.convertTo(bg, cv.CV_32F);
  const blur = new cv.Mat(); cv.GaussianBlur(bg, blur, new cv.Size(0, 0), 25, 25, cv.BORDER_DEFAULT);
  const n = gray.rows * gray.cols, T = new Float32Array(n), g = gray.data, b = blur.data32F;
  for (let i = 0; i < n; i++) T[i] = g[i] / Math.max(b[i], 1);
  [gray, k, bg8, bg, blur].forEach(m => m.delete());
  return T;
}

// ---------- model ----------
function letterbox(rgba) {
  const H = rgba.rows, W = rgba.cols, S = RS.imgsz;
  const r = Math.min(S / H, S / W);
  const nw = pyRound(W * r), nh = pyRound(H * r);
  // like Ultralytics LetterBox(auto=True, stride=32): pad only up to a multiple of 32, not to a full square
  const dw = ((S - nw) % 32) / 2, dh = ((S - nh) % 32) / 2;
  const top = pyRound(dh - 0.1), bottom = pyRound(dh + 0.1), left = pyRound(dw - 0.1), right = pyRound(dw + 0.1);
  const inW = nw + left + right, inH = nh + top + bottom;
  const rgb = new cv.Mat(); cv.cvtColor(rgba, rgb, cv.COLOR_RGBA2RGB);
  const rs = new cv.Mat();
  if (nw !== W || nh !== H) cv.resize(rgb, rs, new cv.Size(nw, nh), 0, 0, cv.INTER_LINEAR); else rgb.copyTo(rs);
  const plane = inW * inH, data = new Float32Array(3 * plane).fill(114 / 255), d = rs.data;
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const si = (y * nw + x) * 3, di = (y + top) * inW + (x + left);
      data[di] = d[si] / 255; data[plane + di] = d[si + 1] / 255; data[2 * plane + di] = d[si + 2] / 255;
    }
  }
  rgb.delete(); rs.delete();
  return { tensor: new ort.Tensor('float32', data, [1, 3, inH, inW]), r, top, left, nw, nh, inW, inH };
}

function nms(dets) {
  dets.sort((a, b) => b.score - a.score);
  const keep = [], off = 7680;
  const area = d => (d.x2 - d.x1) * (d.y2 - d.y1);
  for (const d of dets) {
    let ok = true;
    for (const k of keep) {
      if (k.cls !== d.cls) continue;           // class-aware, like Ultralytics (agnostic=False)
      const ix = Math.max(0, Math.min(k.x2, d.x2) - Math.max(k.x1, d.x1));
      const iy = Math.max(0, Math.min(k.y2, d.y2) - Math.max(k.y1, d.y1));
      const inter = ix * iy, u = area(k) + area(d) - inter;
      if (u > 0 && inter / u > RS.iou) { ok = false; break; }
    }
    if (ok) { keep.push(d); if (keep.length >= RS.maxDet) break; }
  }
  return keep;
}

async function detect(rgba, conf) {
  const lb = letterbox(rgba);
  const out = await RS.session.run({ images: lb.tensor });
  const o0 = out.output0.data, proto = out.output1.data;
  const N = out.output0.dims[2], NC = 3, NM = 32;
  const dets = [];
  for (let a = 0; a < N; a++) {
    let best = -1, cls = 0;
    for (let c = 0; c < NC; c++) { const s = o0[(4 + c) * N + a]; if (s > best) { best = s; cls = c; } }
    if (best <= conf) continue;
    const cx = o0[a], cy = o0[N + a], w = o0[2 * N + a], h = o0[3 * N + a];
    const coef = new Float32Array(NM);
    for (let m = 0; m < NM; m++) coef[m] = o0[(4 + NC + m) * N + a];
    dets.push({ x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, score: best, cls, coef });
  }
  const keep = nms(dets);
  const H = rgba.rows, W = rgba.cols;
  for (const d of keep) {   // letterbox -> original pixels (scale_boxes), clipped
    d.x1 = Math.min(Math.max((d.x1 - lb.left) / lb.r, 0), W); d.x2 = Math.min(Math.max((d.x2 - lb.left) / lb.r, 0), W);
    d.y1 = Math.min(Math.max((d.y1 - lb.top) / lb.r, 0), H); d.y2 = Math.min(Math.max((d.y2 - lb.top) / lb.r, 0), H);
  }
  for (const k of Object.keys(out)) out[k].dispose && out[k].dispose();
  return { dets: keep, proto, lb, PH: out.output1.dims[2], PW: out.output1.dims[3] };
}

// mask logit at an original-image pixel: proto (320) -> letterbox (1280, bilinear) -> original (bilinear),
// the same two resizes Ultralytics does with retina masks.
function makeMaskSampler(det, P, H, W) {
  const { proto, lb, PH, PW } = P, NM = 32, plane = PH * PW;
  const cache = new Map();
  const protoLogit = (py, px) => {
    const key = py * PW + px;
    let v = cache.get(key);
    if (v === undefined) {
      v = 0;
      for (let m = 0; m < NM; m++) v += det.coef[m] * proto[m * plane + key];
      cache.set(key, v);
    }
    return v;
  };
  const sx1 = PW / lb.inW, sy1 = PH / lb.inH;
  const lbLogit = (ly, lx) => {             // value of the logit upsampled to the model-input size, at an integer pixel
    let fy = (ly + 0.5) * sy1 - 0.5, fx = (lx + 0.5) * sx1 - 0.5;
    if (fy < 0) fy = 0; if (fx < 0) fx = 0;
    const y0 = Math.floor(fy), x0 = Math.floor(fx), y1 = Math.min(y0 + 1, PH - 1), x1 = Math.min(x0 + 1, PW - 1);
    const wy = fy - y0, wx = fx - x0;
    return (1 - wy) * ((1 - wx) * protoLogit(y0, x0) + wx * protoLogit(y0, x1)) +
           wy * ((1 - wx) * protoLogit(y1, x0) + wx * protoLogit(y1, x1));
  };
  const sx2 = lb.nw / W, sy2 = lb.nh / H;
  return (y, x) => {                        // original pixel -> cropped letterbox region (bilinear)
    let fy = (y + 0.5) * sy2 - 0.5, fx = (x + 0.5) * sx2 - 0.5;
    if (fy < 0) fy = 0; if (fx < 0) fx = 0;
    const y0 = Math.floor(fy), x0 = Math.floor(fx);
    const y1 = Math.min(y0 + 1, lb.nh - 1), x1 = Math.min(x0 + 1, lb.nw - 1);
    const wy = fy - y0, wx = fx - x0;
    const t = lb.top, l = lb.left;
    return (1 - wy) * ((1 - wx) * lbLogit(y0 + t, x0 + l) + wx * lbLogit(y0 + t, x1 + l)) +
           wy * ((1 - wx) * lbLogit(y1 + t, x0 + l) + wx * lbLogit(y1 + t, x1 + l));
  };
}

// ---------- measuring one grain (make_report.measure) ----------
function measure(maskMat, T, W, x0, y0) {
  const h = maskMat.rows, w = maskMat.cols, md = maskMat.data;
  let area = 0; for (let i = 0; i < md.length; i++) area += md[i];
  const k5 = cv.Mat.ones(5, 5, cv.CV_8U), inner = new cv.Mat();
  cv.erode(maskMat, inner, k5);
  const chalk = cv.Mat.zeros(h, w, cv.CV_8U), id = inner.data, cd = chalk.data;
  let innerArea = 0, chalkArea = 0;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const i = yy * w + xx;
    if (id[i]) { innerArea++; if (T[(yy + y0) * W + xx + x0] < RS.T_CUT) { cd[i] = 1; chalkArea++; } }
  }
  const lab = new cv.Mat(), st = new cv.Mat(), ce = new cv.Mat();
  const n = cv.connectedComponentsWithStats(chalk, lab, st, ce, 8, cv.CV_32S);
  const regions = [];
  for (let k = 1; k < n; k++) regions.push(st.intAt(k, cv.CC_STAT_AREA));
  const cnts = new cv.MatVector(), hier = new cv.Mat();
  cv.findContours(maskMat, cnts, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE);
  let bi = 0, ba = -1;
  for (let k = 0; k < cnts.size(); k++) { const c = cnts.get(k); const a = cv.contourArea(c); if (a > ba) { ba = a; bi = k; } c.delete(); }
  const big = cnts.get(bi);
  const rr = cv.minAreaRect(big);
  const L = Math.max(rr.size.width, rr.size.height), Wd = Math.min(rr.size.width, rr.size.height);
  big.delete();
  [k5, inner, chalk, lab, st, ce, cnts, hier].forEach(m => m.delete());
  return { cx: pyRound(rr.center.x) + x0, cy: pyRound(rr.center.y) + y0, area, length: pyRound(L, 1), width: pyRound(Wd, 1),
           aspect: pyRound(L / Wd, 3), chalky_area: chalkArea, inner_area: innerArea, regions };
}

function largestPart(maskMat) {
  const lab = new cv.Mat(), st = new cv.Mat(), ce = new cv.Mat();
  const n = cv.connectedComponentsWithStats(maskMat, lab, st, ce, 8, cv.CV_32S);
  let out = null;
  if (n > 1) {
    let best = 1, ba = -1;
    for (let k = 1; k < n; k++) { const a = st.intAt(k, cv.CC_STAT_AREA); if (a > ba) { ba = a; best = k; } }
    out = cv.Mat.zeros(maskMat.rows, maskMat.cols, cv.CV_8U);
    const ld = lab.data32S, od = out.data;
    for (let i = 0; i < od.length; i++) od[i] = ld[i] === best ? 1 : 0;
  }
  [lab, st, ce].forEach(m => m.delete());
  return out;
}

// ---------- the whole AI step (run_app.ai_rows) ----------
async function aiRows(rgba, conf, T) {
  const H = rgba.rows, W = rgba.cols;
  const P = await detect(rgba, conf);
  const tModel = performance.now();
  const order = P.dets.slice().sort((a, b) => {
    const ra = RS.NAMES[a.cls] === 'rice' ? 1 : 0, rb = RS.NAMES[b.cls] === 'rice' ? 1 : 0;
    return ra - rb || b.score - a.score;
  });
  const taken = new Uint8Array(H * W);
  const rows = [];
  for (const d of order) {
    const name = RS.NAMES[d.cls];
    const x0 = Math.max(Math.trunc(d.x1) - 8, 0), y0 = Math.max(Math.trunc(d.y1) - 8, 0);
    const x1 = Math.min(Math.trunc(d.x2) + 8, W), y1 = Math.min(Math.trunc(d.y2) + 8, H);
    const w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) continue;
    const sample = makeMaskSampler(d, P, H, W);
    const m = new Uint8Array(w * h);
    let area = 0, over = 0;
    for (let y = y0; y < y1; y++) {
      if (y < d.y1 || y >= d.y2) continue;
      for (let x = x0; x < x1; x++) {
        if (x < d.x1 || x >= d.x2) continue;
        if (sample(y, x) > 0) { const i = (y - y0) * w + (x - x0); m[i] = 1; area++; if (taken[y * W + x]) over++; }
      }
    }
    if (area === 0) continue;
    if (name === 'rice' && over > 0.3 * area) continue;   // already found as a defect / duplicate
    const free = cv.Mat.zeros(h, w, cv.CV_8U), fd = free.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; fd[i] = m[i] && !taken[(y + y0) * W + x + x0] ? 1 : 0; }
    const part = largestPart(free); free.delete();
    if (!part) continue;
    let s = 0; for (let i = 0; i < part.data.length; i++) s += part.data[i];
    if (s < 80) { part.delete(); continue; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (part.data[y * w + x]) taken[(y + y0) * W + x + x0] = 1;
    const src = name === 'rice' ? 'rice' : (name === 'Damaged area' ? 'Damaged area' : 'Heat damaged');
    const meas = measure(part, T, W, x0, y0);
    if (src !== 'rice') { meas.chalky_area = 0; meas.regions = []; }   // defect spots are opaque too; not chalk
    rows.push({ id: 0, source: src, conf: d.score, mask: part, box: [x0, y0, x1, y1], ...meas });
  }
  rows.sort((a, b) => (Math.floor(a.cy / 40) - Math.floor(b.cy / 40)) || (a.cx - b.cx));
  rows.forEach((r, k) => { r.id = k + 1; });
  return { rows, tModel };
}

// ---------- shape statistics and rules (make_report.classify) ----------
function median(a) { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
function kdeMode(v) {
  const n = v.length, mean = v.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  const bw = 1.06 * sd * Math.pow(n, -0.2);
  const lo = Math.min(...v), hi = Math.max(...v);
  let best = lo, bd = -1;
  for (let i = 0; i < 500; i++) {
    const gx = lo + (hi - lo) * i / 499;
    let dsum = 0; for (const x of v) dsum += Math.exp(-0.5 * ((gx - x) / bw) ** 2);
    if (dsum > bd) { bd = dsum; best = gx; }
  }
  return best;
}
function shapeStats(rows) {
  const rice = rows.filter(r => r.source === 'rice');
  const fullLen = kdeMode(rice.map(r => r.length));
  const whole = rice.filter(r => r.length > RS.BROKEN_MAX * fullLen).map(r => r.aspect);
  const med = median(whole);
  const mad = median(whole.map(a => Math.abs(a - med))) * 1.4826;
  return { fullLen, med, mad };
}
function classify(rows, st) {
  for (const r of rows) {
    if (r.source !== 'rice') { r.final = r.source === 'Heat damaged' ? 'Heat-damaged' : 'Damaged'; r.odd_reason = ''; continue; }
    const broken = RS.BROKEN_MIN * st.fullLen <= r.length && r.length <= RS.BROKEN_MAX * st.fullLen;
    const cover = r.chalky_area / Math.max(r.inner_area, 1);
    const byAspect = !broken && r.aspect - st.med > RS.ODD_K * st.mad && r.length >= RS.ODD_LEN * st.fullLen;
    const byGlut = !broken && RS.SAMPLE_TYPE === 'ordinary' && cover >= RS.GLUT;
    r.odd_reason = byAspect ? 'aspect' : (byGlut ? 'glutinous' : '');
    r.final = r.odd_reason ? 'Odd-shaped' : broken ? 'Broken' : (r.chalky_area / r.area >= RS.CHALKY_GRAIN ? 'Chalky' : 'Whole white rice');
  }
  return rows;
}
function summarise(rows) {
  const total = rows.reduce((a, r) => a + r.area, 0) || 1;
  const classes = RS.CLASSES.map(c => {
    const sel = rows.filter(r => r.final === c);
    const col = RS.COLOR[c];
    return { cls: c, n: sel.length, pct: pyRound(100 * sel.reduce((a, r) => a + r.area, 0) / total, 2),
             color: '#' + col.map(v => v.toString(16).padStart(2, '0')).join('') };
  });
  const chalk = rows.reduce((a, r) => a + r.chalky_area, 0);
  return { classes, n: rows.length, chalk: pyRound(100 * chalk / total, 2) };
}

// ---------- coloured result picture (run_app.overlay) ----------
function overlay(rgba, rows, T) {
  const W = rgba.cols;
  const fill = rgba.clone(), fd = fill.data;
  for (const r of rows) {
    const [x0, y0, x1] = r.box, w = x1 - x0, md = r.mask.data, c = RS.COLOR[r.final];
    for (let y = 0; y < r.mask.rows; y++) for (let x = 0; x < w; x++) if (md[y * w + x]) {
      const i = ((y + y0) * W + x + x0) * 4; fd[i] = c[0]; fd[i + 1] = c[1]; fd[i + 2] = c[2];
    }
  }
  const vis = new cv.Mat(); cv.addWeighted(rgba, 0.55, fill, 0.45, 0, vis); fill.delete();
  const vd = vis.data, k5 = cv.Mat.ones(5, 5, cv.CV_8U);
  for (const r of rows) {                     // chalky pixels in red
    if (r.source !== 'rice') continue;
    const [x0, y0, x1] = r.box, w = x1 - x0, inner = new cv.Mat();
    cv.erode(r.mask, inner, k5);
    for (let y = 0; y < inner.rows; y++) for (let x = 0; x < w; x++) {
      if (!inner.data[y * w + x] || T[(y + y0) * W + x + x0] >= RS.T_CUT) continue;
      const i = ((y + y0) * W + x + x0) * 4;
      vd[i] = Math.trunc(0.4 * vd[i] + 0.6 * 255); vd[i + 1] = Math.trunc(0.4 * vd[i + 1] + 0.6 * 30); vd[i + 2] = Math.trunc(0.4 * vd[i + 2] + 0.6 * 30);
    }
    inner.delete();
  }
  k5.delete(); vis.data.set(vd);
  for (const r of rows) {
    const [x0, y0] = r.box, c = RS.COLOR[r.final];
    const cnts = new cv.MatVector(), hier = new cv.Mat();
    cv.findContours(r.mask, cnts, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE, new cv.Point(x0, y0));
    cv.drawContours(vis, cnts, -1, new cv.Scalar(c[0], c[1], c[2], 255), 2);
    cnts.delete(); hier.delete();
    if (r.final !== 'Whole white rice') {
      const p = new cv.Point(r.cx + 8, r.cy - 8);
      cv.putText(vis, String(r.id), p, cv.FONT_HERSHEY_SIMPLEX, 0.5, new cv.Scalar(255, 255, 255, 255), 2);
      cv.putText(vis, String(r.id), p, cv.FONT_HERSHEY_SIMPLEX, 0.5, new cv.Scalar(0, 0, 0, 255), 1);
    }
  }
  return vis;
}

// ---------- everything ----------
async function analyseImage(img, conf, onStep) {
  const t0 = performance.now();
  const rgba = imageToMat(img);
  onStep && onStep('model');
  await new Promise(r => setTimeout(r, 20));
  const T = transmittance(rgba);
  const { rows, tModel } = await aiRows(rgba, conf, T);
  if (rows.filter(r => r.source === 'rice').length < 5) { rgba.delete(); rows.forEach(r => r.mask.delete()); throw new Error('few'); }
  onStep && onStep('rules');
  const st = shapeStats(rows);
  classify(rows, st);
  const sum = summarise(rows);
  const vis = overlay(rgba, rows, T);
  const res = { ...sum, rows, stats: st, vis, rgba, seconds: pyRound((performance.now() - t0) / 1000, 1),
                modelSeconds: pyRound((tModel - t0) / 1000, 1) };
  return res;
}

function freeResult(res) {
  if (!res) return;
  res.rows.forEach(r => r.mask && !r.mask.isDeleted() && r.mask.delete());
  res.vis && !res.vis.isDeleted() && res.vis.delete();
  res.rgba && !res.rgba.isDeleted() && res.rgba.delete();
}
