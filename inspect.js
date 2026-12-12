// Result-image tools: grain IDs without overlap, colour legend, click a grain to see why it got its class,
// click-to-zoom, and the class distribution chart. Grading itself is unchanged (pipeline.js).
'use strict';

const IT = {
  zh: {
    ids: '顯示米粒編號', zoom: '放大', unzoom: '還原', hint: '點選任一粒米可查看判定原因',
    chalkLeg: '紅色＝白粉質區域', chartT: '各類比例（依面積）', grains: '粒',
    title: n => `米粒 #${n}`, cls: '最終分類', src: '判定來源', yolo: 'YOLO11 模型（斑點偵測）', rules: 'Python 規則（形狀與透光度）',
    conf: 'YOLO 信心分數', len: '長度', wid: '寬度', asp: '長寬比', chalk: '白粉質面積', why: '判定原因', px: '像素',
    typical: '本盤代表長度',
    heat: c => `YOLO11 在這粒米上偵測到熱損斑點（信心 ${c}%）。斑點類別最先判定，所以歸為熱損害粒。`,
    dmg: c => `YOLO11 在這粒米上偵測到被害斑點（信心 ${c}%）。斑點類別最先判定，所以歸為被害粒。`,
    oddA: (a, t, l, lt) => `異型粒（細長）：長寬比 ${a} > 門檻 ${t}（中位數＋3×MAD），且長度 ${l} ≥ 代表長度 1.10 倍（${lt}）。`,
    oddG: c => `異型粒（糯米）：內部白粉質覆蓋率 ${c}% ＝ 整粒乳白不透光。`,
    broken: (l, a, b) => `碎米：長度 ${l} 介於代表長度的 ¼～¾（${a}～${b}）。`,
    chalky: c => `白粉質粒：背光下不透光（透光度 < 0.70）的面積 ${c}% ≥ 50%；長度與形狀正常。`,
    whole: (c, a, t) => `完整白米：長度與形狀正常（長寬比 ${a} ≤ ${t}），白粉質面積 ${c}% < 50%。`,
    small: (l, a) => `長度 ${l} 小於代表長度的 ¼（${a}），不算碎米；依白粉質判定。`,
  },
  en: {
    ids: 'Show grain IDs', zoom: 'Zoom in', unzoom: 'Zoom out', hint: 'Click any grain to see why it got its class',
    chalkLeg: 'red = chalky area', chartT: 'Share by class (area)', grains: 'grains',
    title: n => `Grain #${n}`, cls: 'Final class', src: 'Decided by', yolo: 'YOLO11 model (spot detection)', rules: 'Python rules (shape and translucency)',
    conf: 'YOLO confidence', len: 'Length', wid: 'Width', asp: 'Aspect ratio', chalk: 'Chalky area', why: 'Reason', px: 'px',
    typical: 'typical length in this dish',
    heat: c => `YOLO11 found a heat-damage spot on this grain (confidence ${c}%). Spot classes are checked first, so the grain is heat-damaged.`,
    dmg: c => `YOLO11 found a damage spot on this grain (confidence ${c}%). Spot classes are checked first, so the grain is damaged.`,
    oddA: (a, t, l, lt) => `Odd-shaped (slender): aspect ratio ${a} > threshold ${t} (median + 3×MAD) and length ${l} ≥ 1.10 × typical length (${lt}).`,
    oddG: c => `Odd-shaped (glutinous): inner chalky cover ${c}% = the whole grain is milky and opaque.`,
    broken: (l, a, b) => `Broken: length ${l} is between ¼ and ¾ of the typical length (${a}–${b}).`,
    chalky: c => `Chalky: ${c}% of the grain is opaque in back light (transmittance < 0.70), which is ≥ 50%; length and shape are normal.`,
    whole: (c, a, t) => `Whole: normal length and shape (aspect ratio ${a} ≤ ${t}); chalky area ${c}% < 50%.`,
    small: (l, a) => `Length ${l} is below ¼ of the typical length (${a}), so it is not counted as broken; graded by chalkiness.`,
  },
};
const it = k => (IT[typeof LANG !== 'undefined' && IT[LANG] ? LANG : 'en'])[k];
const INSPECT = { sel: null, ids: true, zoom: false, view: null };

function clsName(c) { return (typeof tr === 'function' && tr('cls')[c]) || c; }
function rgb(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }
function grainAt(res, x, y) {
  for (const r of res.rows) {
    const [x0, y0, x1, y1] = r.box;
    if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
    if (r.mask.data[(y - y0) * (x1 - x0) + (x - x0)]) return r;
  }
  return null;
}

// ---------- drawing ----------
function drawResult(canvas, res, opt) {
  cv.imshow(canvas, res.vis);                       // segmentation colours exactly as before
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
  const fs = Math.max(14, Math.round(Math.max(W, H) / 80));
  if (opt.sel) {                                    // highlight the selected grain
    const r = res.rows.find(g => g.id === opt.sel);
    if (r) {
      const cnts = new cv.MatVector(), hier = new cv.Mat();
      cv.findContours(r.mask, cnts, hier, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_NONE, new cv.Point(r.box[0], r.box[1]));
      for (let k = 0; k < cnts.size(); k++) {
        const c = cnts.get(k), d = c.data32S;
        ctx.beginPath(); ctx.moveTo(d[0], d[1]);
        for (let i = 2; i < d.length; i += 2) ctx.lineTo(d[i], d[i + 1]);
        ctx.closePath();
        ctx.lineWidth = Math.max(4, fs / 3); ctx.strokeStyle = '#000'; ctx.stroke();
        ctx.lineWidth = Math.max(2, fs / 6); ctx.strokeStyle = '#fff'; ctx.stroke();
        c.delete();
      }
      cnts.delete(); hier.delete();
    }
  }
  if (opt.ids) drawLabels(ctx, res.rows.filter(r => r.final !== 'Whole white rice' || r.id === opt.sel), fs, W, H);
  else if (opt.sel) drawLabels(ctx, res.rows.filter(r => r.id === opt.sel), fs, W, H);
  if (opt.legend) drawLegend(ctx, fs, W, H);
}

// grain numbers: try several spots around each grain and keep the first that does not cover another number
function drawLabels(ctx, rows, fs, W, H) {
  ctx.font = `bold ${fs}px Arial, sans-serif`; ctx.textBaseline = 'top';
  const placed = [], d = Math.round(fs * 0.5);
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const r of rows) {
    const t = String(r.id), w = ctx.measureText(t).width + 4, h = fs + 2;
    const half = Math.max(8, Math.sqrt(r.area) / 2);
    const cand = [[half, -half - h + d], [half, half - d], [-half - w, -half - h + d], [-half - w, half - d],
                  [-w / 2, -half - h], [-w / 2, half], [half + d, -h / 2], [-half - w - d, -h / 2]];
    let best = null;
    for (const [dx, dy] of cand) {
      const b = { x: Math.min(Math.max(r.cx + dx, 0), W - w), y: Math.min(Math.max(r.cy + dy, 0), H - h), w, h };
      if (!placed.some(p => hit(p, b))) { best = b; break; }
      if (!best) best = b;
    }
    placed.push(best);
    ctx.lineWidth = Math.max(3, fs / 4); ctx.strokeStyle = '#fff'; ctx.strokeText(t, best.x + 2, best.y + 1);
    ctx.fillStyle = '#000'; ctx.fillText(t, best.x + 2, best.y + 1);
  }
}

function drawLegend(ctx, fs, W, H) {
  const f = Math.round(fs * 0.95), pad = Math.round(f * 0.5), sw = f;
  ctx.font = `${f}px Arial, "Microsoft JhengHei", sans-serif`; ctx.textBaseline = 'middle';
  const items = RS.CLASSES.map(c => [rgb(RS.COLOR[c]), clsName(c)]).concat([['rgb(255,30,30)', it('chalkLeg')]]);
  const w = Math.max(...items.map(i => ctx.measureText(i[1]).width)) + sw + 3 * pad, lh = f + 6, h = items.length * lh + 2 * pad - 6;
  const x = pad, y = H - h - pad;
  ctx.fillStyle = 'rgba(13,17,23,0.78)'; ctx.fillRect(x, y, w, h);
  items.forEach(([col, name], i) => {
    const yy = y + pad + i * lh + f / 2;
    ctx.fillStyle = col; ctx.fillRect(x + pad, yy - sw / 2, sw, sw);
    ctx.fillStyle = '#fff'; ctx.fillText(name, x + 2 * pad + sw, yy);
  });
}

// ---------- the "why" panel ----------
function fmt(v, d = 1) { return (Math.round(v * 10 ** d) / 10 ** d).toFixed(d); }
function explain(r, st) {
  const F = st.fullLen, px = it('px'), L = `${fmt(r.length)} ${px}`;
  const chalkPct = fmt(100 * r.chalky_area / Math.max(r.area, 1));
  const thr = fmt(st.med + RS.ODD_K * st.mad, 2);
  if (r.final === 'Heat-damaged') return it('heat')(fmt(100 * r.conf, 0));
  if (r.final === 'Damaged') return it('dmg')(fmt(100 * r.conf, 0));
  if (r.final === 'Odd-shaped' && r.odd_reason === 'aspect') return it('oddA')(fmt(r.aspect, 2), thr, L, `${fmt(RS.ODD_LEN * F)} ${px}`);
  if (r.final === 'Odd-shaped') return it('oddG')(fmt(100 * r.chalky_area / Math.max(r.inner_area, 1), 0));
  if (r.final === 'Broken') return it('broken')(L, `${fmt(RS.BROKEN_MIN * F)}`, `${fmt(RS.BROKEN_MAX * F)} ${px}`);
  const base = r.final === 'Chalky' ? it('chalky')(chalkPct) : it('whole')(chalkPct, fmt(r.aspect, 2), thr);
  return r.length < RS.BROKEN_MIN * F ? it('small')(L, `${fmt(RS.BROKEN_MIN * F)} ${px}`) + ' ' + base : base;
}
function showGrainInfo(res, id) {
  const box = document.getElementById('grainInfo');
  const r = id && res.rows.find(g => g.id === id);
  if (!r) { box.style.display = 'none'; return; }
  const yolo = r.source !== 'rice', px = it('px');
  const rows = [
    [it('cls'), `<span class="sw" style="background:${rgb(RS.COLOR[r.final])}"></span><b>${clsName(r.final)}</b>`],
    [it('src'), yolo ? it('yolo') : it('rules')],
    [it('conf'), `${fmt(100 * r.conf, 0)}%`],
    [it('len'), `${fmt(r.length)} ${px} <span class="muted">(${it('typical')}: ${fmt(res.stats.fullLen)} ${px})</span>`],
    [it('wid'), `${fmt(r.width)} ${px}`],
    [it('asp'), fmt(r.aspect, 2)],
    [it('chalk'), yolo ? '—' : `${fmt(100 * r.chalky_area / Math.max(r.area, 1))}%`],
  ];
  box.innerHTML = `<h2>${it('title')(r.id)}</h2><table class="info">` +
    rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('') +
    `</table><div class="why"><b>${it('why')}:</b> ${explain(r, res.stats)}</div>`;
  box.style.display = 'block';
}

// ---------- chart ----------
function renderChart(res) {
  const el = document.getElementById('chart');
  const max = Math.max(...res.classes.map(c => c.pct), 1);
  el.innerHTML = `<div class="charth">${it('chartT')}</div>` + res.classes.map(c =>
    `<div class="crow"><span class="cl">${clsName(c.cls)}</span><span class="cbar"><i style="width:${(100 * c.pct / max).toFixed(1)}%;background:${c.color}"></i></span>` +
    `<span class="cv">${c.pct.toFixed(2)}% · ${c.n} ${it('grains')}</span></div>`).join('');
}

// ---------- wiring ----------
function renderInspect(view) {
  INSPECT.view = view;
  if (!view || !view.res) return;
  const canvas = document.getElementById('over');
  drawResult(canvas, view.res, { ids: INSPECT.ids, sel: INSPECT.sel, legend: true });
  document.getElementById('lblIds').textContent = it('ids');
  document.getElementById('zoomBtn').textContent = INSPECT.zoom ? it('unzoom') : it('zoom');
  document.getElementById('hint').textContent = it('hint');
  showGrainInfo(view.res, INSPECT.sel);
  renderChart(view.res);
}
function resetInspect() { INSPECT.sel = null; setZoom(false); }
function setZoom(on, cx, cy) {
  INSPECT.zoom = on;
  const canvas = document.getElementById('over'), wrap = document.getElementById('overwrap');
  canvas.style.width = on ? '250%' : '100%';
  wrap.classList.toggle('zoomed', on);
  document.getElementById('zoomBtn').textContent = on ? it('unzoom') : it('zoom');
  if (on && cx !== undefined) {
    const s = canvas.clientWidth / canvas.width;
    wrap.scrollLeft = cx * s - wrap.clientWidth / 2; wrap.scrollTop = cy * s - wrap.clientHeight / 2;
  }
}
function exportOverlay(res) {                        // download: numbers + legend, no selection
  const c = document.createElement('canvas');
  drawResult(c, res, { ids: true, sel: null, legend: true });
  return c;
}
document.getElementById('over').addEventListener('click', e => {
  const v = INSPECT.view; if (!v || !v.res) return;
  const canvas = e.currentTarget, rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) * canvas.width / rect.width);
  const y = Math.floor((e.clientY - rect.top) * canvas.height / rect.height);
  const g = grainAt(v.res, x, y);
  INSPECT.sel = g ? g.id : null;
  drawResult(canvas, v.res, { ids: INSPECT.ids, sel: INSPECT.sel, legend: true });
  showGrainInfo(v.res, INSPECT.sel);
});
document.getElementById('showIds').addEventListener('change', e => { INSPECT.ids = e.target.checked; renderInspect(INSPECT.view); });
document.getElementById('zoomBtn').addEventListener('click', () => {
  const v = INSPECT.view; if (!v || !v.res) return;
  const r = INSPECT.sel && v.res.rows.find(g => g.id === INSPECT.sel);
  const canvas = document.getElementById('over');
  setZoom(!INSPECT.zoom, r ? r.cx : canvas.width / 2, r ? r.cy : canvas.height / 2);
});
